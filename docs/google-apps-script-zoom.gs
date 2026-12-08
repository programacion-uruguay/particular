/**
 * Google Apps Script — Reserva y Cancelación Real de Zoom Pro + Google Calendar + Email
 *
 * Propiedades requeridas en Configuración del proyecto -> Propiedades de la secuencia de comandos:
 *   ZOOM_ACCOUNT_ID   -> Account ID de tu app Server-to-Server OAuth en Zoom Marketplace
 *   ZOOM_CLIENT_ID    -> Client ID de Zoom Marketplace
 *   ZOOM_CLIENT_SECRET-> Client Secret de Zoom Marketplace
 *   TEACHER_EMAIL     -> Tu correo (ej. tucorreo@gmail.com) para recibir copia de cada reserva/cancelación
 */

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.action === 'cancel') {
      return handleCancel(data);
    }
    return handleCreate(data);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleCreate(data) {
  const props = PropertiesService.getScriptProperties();
  const teacherEmail = props.getProperty('TEACHER_EMAIL') || Session.getEffectiveUser().getEmail();

  const studentName = data.studentName || 'Estudiante';
  const studentEmail = data.studentEmail || '';
  const studentPhone = data.studentPhone || '';
  const studentAddress = data.studentAddress || '';
  const parentEmail = data.parentEmail || '';
  const modality = data.modality || 'Clases Online (Zoom)';
  const subject = data.subject || 'Programación';
  const notes = data.notes || '';
  const durationMinutes = Number(data.durationMinutes) || 60;

  const startDate = new Date(data.startTime);
  const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);
  // Zoom con timezone 'America/Montevideo' espera hora local sin 'Z' (ej. 2026-12-08T07:00:00)
  const zoomStartTime = data.localStartNoTz || Utilities.formatDate(startDate, 'America/Montevideo', "yyyy-MM-dd'T'HH:mm:ss");

  let zoomResult = {
    joinUrl: '',
    meetingId: 'Presencial',
    numericId: '',
    passcode: '-'
  };

  if (modality.indexOf('Zoom') !== -1) {
    zoomResult = createZoomMeeting({
      topic: `Clase Particular: ${subject} (${studentName})`,
      startTimeLocal: zoomStartTime,
      durationMinutes: durationMinutes
    });
  }

  // 1. Registrar evento en tu Google Calendar
  const descriptionLines = [
    `Alumno: ${studentName}`,
    `Email alumno: ${studentEmail}`,
    `Celular: ${studentPhone}`,
    studentAddress ? `Dirección: ${studentAddress}` : '',
    parentEmail ? `Email padre/tutor: ${parentEmail}` : '',
    `Modalidad: ${modality}`,
    `Materia: ${subject}`,
    notes ? `Notas: ${notes}` : '',
    zoomResult.joinUrl ? `Enlace Zoom: ${zoomResult.joinUrl}` : '',
    zoomResult.meetingId !== 'Presencial' ? `ID Zoom: ${zoomResult.meetingId} | Código: ${zoomResult.passcode}` : '',
    `Política de suspensión: Cancelación sin cargo hasta 1 hora antes del inicio.`
  ].filter(Boolean).join('\n');

  const guests = [studentEmail, parentEmail].filter(Boolean).join(',');
  const calEvent = CalendarApp.getDefaultCalendar().createEvent(
    `Clase ${subject} — ${studentName} (${modality})`,
    startDate,
    endDate,
    {
      description: descriptionLines,
      location: zoomResult.joinUrl || studentAddress || modality,
      guests: guests || undefined,
      sendInvites: Boolean(guests)
    }
  );

  // 2. Enviar correo con los datos de la cita y enlace real de Zoom
  const dateFormatted = Utilities.formatDate(startDate, 'America/Montevideo', 'dd/MM/yyyy HH:mm');
  const emailSubject = `Confirmación de clase: ${subject} (${dateFormatted})`;
  const emailBody = [
    `Hola,`,
    ``,
    `Se confirmó una nueva reserva de clase particular:`,
    `• Alumno: ${studentName}`,
    `• Celular: ${studentPhone}`,
    studentAddress ? `• Dirección: ${studentAddress}` : '',
    `• Fecha y hora: ${dateFormatted} (${durationMinutes} min)`,
    `• Modalidad: ${modality}`,
    `• Materia: ${subject}`,
    notes ? `• Tema / dudas: ${notes}` : '',
    ``,
    zoomResult.joinUrl ? `Enlace de Zoom: ${zoomResult.joinUrl}` : '',
    zoomResult.meetingId !== 'Presencial' ? `ID de reunión: ${zoomResult.meetingId}` : '',
    zoomResult.passcode !== '-' ? `Código de acceso: ${zoomResult.passcode}` : '',
    ``,
    `Política de suspensión: Puedes cancelar o reprogramar sin cargo hasta 1 hora antes del inicio.`,
    ``,
    `Saludos,`,
    `Profe.dev`
  ].filter(Boolean).join('\n');

  const recipients = [teacherEmail, parentEmail, studentEmail].filter(Boolean);
  const uniqueRecipients = Array.from(new Set(recipients));
  if (uniqueRecipients.length > 0) {
    MailApp.sendEmail({
      to: uniqueRecipients.join(','),
      subject: emailSubject,
      body: emailBody
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({
      ok: true,
      calendarEventId: calEvent.getId(),
      ...zoomResult
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleCancel(data) {
  const props = PropertiesService.getScriptProperties();
  const teacherEmail = props.getProperty('TEACHER_EMAIL') || Session.getEffectiveUser().getEmail();

  const studentName = data.studentName || 'Estudiante';
  const studentEmail = data.studentEmail || '';
  const parentEmail = data.parentEmail || '';
  const subject = data.subject || 'Programación';
  const modality = data.modality || '';
  const meetingNumericId = String(data.meetingNumericId || '').replace(/\s+/g, '');
  const calendarEventId = data.calendarEventId || '';

  let zoomDeleted = false;
  let zoomDeleteStatus = 0;

  // 1. Borrar reunión en Zoom si existe (requiere scope meeting:delete:meeting en Zoom Marketplace)
  if (meetingNumericId && meetingNumericId !== 'Presencial') {
    try {
      const token = getZoomAccessToken();
      const delResp = UrlFetchApp.fetch(`https://api.zoom.us/v2/meetings/${encodeURIComponent(meetingNumericId)}`, {
        method: 'delete',
        headers: { Authorization: `Bearer ${token}` },
        muteHttpExceptions: true
      });
      zoomDeleteStatus = delResp.getResponseCode();
      zoomDeleted = zoomDeleteStatus === 204 || zoomDeleteStatus === 200;
    } catch (e) {
      // Ignorar si ya fue eliminada en Zoom
    }
  }

  // 2. Borrar evento en Google Calendar
  if (calendarEventId) {
    try {
      const ev = CalendarApp.getEventById(calendarEventId);
      if (ev) ev.deleteEvent();
    } catch (e) {
      // Ignorar si no existe
    }
  } else if (data.startTime) {
    try {
      const startDate = new Date(data.startTime);
      const endDate = new Date(startDate.getTime() + 120 * 60 * 1000);
      const events = CalendarApp.getDefaultCalendar().getEvents(startDate, endDate);
      events.forEach(ev => {
        if (ev.getTitle().indexOf(studentName) !== -1) {
          ev.deleteEvent();
        }
      });
    } catch (e) {}
  }

  // 3. Enviar email de cancelación
  const startDate = data.startTime ? new Date(data.startTime) : new Date();
  const dateFormatted = Utilities.formatDate(startDate, 'America/Montevideo', 'dd/MM/yyyy HH:mm');
  const emailSubject = `Clase cancelada: ${subject} — ${studentName} (${dateFormatted})`;
  const emailBody = [
    `Hola,`,
    ``,
    `Se canceló la siguiente clase particular y el horario quedó nuevamente disponible:`,
    `• Alumno: ${studentName}`,
    `• Fecha y hora: ${dateFormatted}`,
    `• Modalidad: ${modality}`,
    `• Materia: ${subject}`,
    data.lateCancel ? `• Aviso: Cancelada con menos de 1 hora de anticipación (sujeta a política de suspensión).` : '',
    ``,
    `Saludos,`,
    `Profe.dev`
  ].filter(Boolean).join('\n');

  const recipients = [teacherEmail, parentEmail, studentEmail].filter(Boolean);
  const uniqueRecipients = Array.from(new Set(recipients));
  if (uniqueRecipients.length > 0) {
    MailApp.sendEmail({
      to: uniqueRecipients.join(','),
      subject: emailSubject,
      body: emailBody
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, cancelled: true, zoomDeleted, zoomDeleteStatus }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getZoomAccessToken() {
  const props = PropertiesService.getScriptProperties();
  const accountId = props.getProperty('ZOOM_ACCOUNT_ID');
  const clientId = props.getProperty('ZOOM_CLIENT_ID');
  const clientSecret = props.getProperty('ZOOM_CLIENT_SECRET');

  if (!accountId || !clientId || !clientSecret) {
    throw new Error('Faltan credenciales de Zoom en Propiedades del script.');
  }

  const basicAuth = Utilities.base64Encode(`${clientId}:${clientSecret}`);
  const resp = UrlFetchApp.fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`,
    {
      method: 'post',
      headers: { Authorization: `Basic ${basicAuth}` },
      muteHttpExceptions: true
    }
  );

  const json = JSON.parse(resp.getContentText());
  if (!json.access_token) {
    throw new Error('No se pudo obtener token de Zoom: ' + resp.getContentText());
  }
  return json.access_token;
}

function createZoomMeeting({ topic, startTimeLocal, durationMinutes }) {
  const token = getZoomAccessToken();
  const resp = UrlFetchApp.fetch('https://api.zoom.us/v2/users/me/meetings', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${token}` },
    payload: JSON.stringify({
      topic: topic,
      type: 2, // Reunión programada
      start_time: startTimeLocal,
      duration: durationMinutes,
      timezone: 'America/Montevideo',
      settings: {
        host_video: true,
        participant_video: true,
        join_before_host: false,
        waiting_room: true
      }
    }),
    muteHttpExceptions: true
  });

  const meeting = JSON.parse(resp.getContentText());
  if (!meeting.join_url) {
    throw new Error('Error creando reunión Zoom: ' + resp.getContentText());
  }

  const idStr = String(meeting.id);
  const formattedId = idStr.length >= 9
    ? `${idStr.slice(0, 3)} ${idStr.slice(3, 6)} ${idStr.slice(6)}`
    : idStr;

  return {
    joinUrl: meeting.join_url,
    meetingId: formattedId,
    numericId: idStr,
    passcode: meeting.password || ''
  };
}
