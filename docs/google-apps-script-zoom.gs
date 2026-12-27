/**
 * Google Apps Script — Integración Zoom Pro + Google Calendar + Emails
 * para el Portal de Tutorías (Next.js + Supabase).
 *
 * Propiedades en Configuración del proyecto -> Propiedades de la secuencia de comandos:
 *   ZOOM_ACCOUNT_ID    -> Account ID de tu app Server-to-Server OAuth en Zoom Marketplace
 *   ZOOM_CLIENT_ID     -> Client ID de Zoom Marketplace
 *   ZOOM_CLIENT_SECRET -> Client Secret de Zoom Marketplace
 *   ZOOM_HOST_EMAIL    -> carlos.sanchez@estudiantes.utec.edu.uy (usuario anfitrión en Zoom)
 *   TEACHER_EMAIL      -> carlosalesanchez@gmail.com (email destino del docente; podés separar varios con coma)
 *   CALENDAR_NAME      -> clases (nombre del calendario de Google donde se registran las clases)
 *
 * Después de actualizar este código en script.google.com:
 *   Implementar -> Gestionar implementaciones -> Editar (lápiz) -> Versión: "Nueva versión" -> Implementar
 *   (así mantenés exactamente la misma URL /exec).
 */

const CALENDAR_VERSION = '2026-12-27-v4';
const CALENDAR_TZ = 'America/Montevideo';
const DEFAULT_TEACHER_EMAIL = 'carlosalesanchez@gmail.com';
const DEFAULT_ZOOM_HOST_EMAIL = 'carlos.sanchez@estudiantes.utec.edu.uy';
const DEFAULT_CALENDAR_NAME = 'clases';

function getClasesCalendar() {
  const props = PropertiesService.getScriptProperties();
  const targetName = String(props.getProperty('CALENDAR_NAME') || DEFAULT_CALENDAR_NAME).trim();
  const targetLower = targetName.toLowerCase();

  if (targetLower) {
    const exact = CalendarApp.getCalendarsByName(targetName);
    if (exact && exact.length > 0) {
      return exact[0];
    }

    const owned = CalendarApp.getAllOwnedCalendars();
    for (let i = 0; i < owned.length; i++) {
      if (String(owned[i].getName() || '').trim().toLowerCase() === targetLower) {
        return owned[i];
      }
    }
  }

  return CalendarApp.getDefaultCalendar();
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseUruguayDate(isoDateStr, isEndOfDay) {
  if (!isoDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoDateStr)) return null;
  const timePart = isEndOfDay ? '23:59:59' : '00:00:00';
  const d = new Date(`${isoDateStr}T${timePart}-03:00`);
  return isNaN(d.getTime()) ? null : d;
}

function detectModalidadKey(data) {
  const key = String(data.modalidadKey || '').toLowerCase().trim();
  if (key === 'online' || key === 'sede' || key === 'domicilio') {
    return key;
  }
  const mod = String(data.modality || '').toLowerCase();
  if (mod.indexOf('zoom') !== -1 || mod.indexOf('online') !== -1) return 'online';
  if (mod.indexOf('domicilio') !== -1) return 'domicilio';
  return 'sede';
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || 'availability';

    if (action !== 'availability') {
      return jsonOut({ ok: false, error: 'Acción no soportada.' });
    }

    const now = new Date();
    const defaultFromStr = Utilities.formatDate(
      new Date(now.getFullYear(), now.getMonth(), 1),
      CALENDAR_TZ,
      'yyyy-MM-dd'
    );
    const defaultToDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    const defaultToStr = Utilities.formatDate(defaultToDate, CALENDAR_TZ, 'yyyy-MM-dd');

    const fromStr = params.from || defaultFromStr;
    const toStr = params.to || defaultToStr;

    const fromDate = parseUruguayDate(fromStr, false) || parseUruguayDate(defaultFromStr, false);
    let toDate = parseUruguayDate(toStr, true) || parseUruguayDate(defaultToStr, true);

    if (toDate.getTime() <= fromDate.getTime()) {
      toDate = new Date(fromDate.getTime() + 90 * 24 * 60 * 60 * 1000);
    }

    // Limitar el rango máximo a 120 días para mantener respuestas rápidas
    const maxRangeMs = 120 * 24 * 60 * 60 * 1000;
    if (toDate.getTime() - fromDate.getTime() > maxRangeMs) {
      toDate = new Date(fromDate.getTime() + maxRangeMs);
    }

    const cal = getClasesCalendar();
    const events = cal.getEvents(fromDate, toDate);
    const busy = [];

    events.forEach(ev => {
      if (ev.getMyStatus && ev.getMyStatus() === CalendarApp.GuestStatus.NO) {
        return;
      }
      if (ev.isAllDayEvent && ev.isAllDayEvent()) {
        return;
      }
      const evStart = ev.getStartTime();
      const evEnd = ev.getEndTime();
      if (!evStart || !evEnd || evEnd.getTime() <= evStart.getTime()) return;

      // Por privacidad no se devuelven títulos, descripciones ni correos
      busy.push({
        start: Utilities.formatDate(evStart, CALENDAR_TZ, "yyyy-MM-dd'T'HH:mm:ss'-03:00'"),
        end: Utilities.formatDate(evEnd, CALENDAR_TZ, "yyyy-MM-dd'T'HH:mm:ss'-03:00'"),
        startMs: evStart.getTime(),
        endMs: evEnd.getTime(),
        dateISO: Utilities.formatDate(evStart, CALENDAR_TZ, 'yyyy-MM-dd'),
        allDay: ev.isAllDayEvent()
      });
    });

    return jsonOut({
      ok: true,
      version: CALENDAR_VERSION,
      calendarName: cal.getName(),
      timezone: CALENDAR_TZ,
      from: Utilities.formatDate(fromDate, CALENDAR_TZ, 'yyyy-MM-dd'),
      to: Utilities.formatDate(toDate, CALENDAR_TZ, 'yyyy-MM-dd'),
      generatedAt: new Date().toISOString(),
      busy: busy
    });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.action === 'cancel') {
      return handleCancel(data);
    }
    return handleCreate(data);
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function handleCreate(data) {
  const props = PropertiesService.getScriptProperties();
  const teacherEmail =
    String(data.teacherEmail || '').trim() ||
    props.getProperty('TEACHER_EMAIL') ||
    DEFAULT_TEACHER_EMAIL;
  const zoomHostEmail =
    String(data.zoomHostEmail || '').trim() ||
    props.getProperty('ZOOM_HOST_EMAIL') ||
    DEFAULT_ZOOM_HOST_EMAIL;

  const studentName = data.studentName || 'Estudiante';
  const studentEmail = String(data.studentEmail || '').trim();
  const studentPhone = String(data.studentPhone || '').trim();
  const studentAddress = String(data.studentAddress || '').trim();
  const parentEmail = String(data.parentEmail || '').trim();
  const bookerEmail = String(data.bookerEmail || '').trim();
  const modalityKey = detectModalidadKey(data);
  const subject = data.subject || 'Programación';
  const notes = String(data.notes || '').trim();
  const durationMinutes = Number(data.durationMinutes) || 60;
  const fromPortal = data.source === 'particular-portal';

  const startDate = new Date(data.startTime);
  const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);
  const zoomStartTime =
    data.localStartNoTz ||
    Utilities.formatDate(startDate, CALENDAR_TZ, "yyyy-MM-dd'T'HH:mm:ss");

  const cal = getClasesCalendar();

  // Para clientes legacy sin Postgres anti-solape, seguimos verificando Calendar
  if (!fromPortal) {
    const conflictingEvents = cal
      .getEvents(startDate, endDate)
      .filter(ev => {
        if (ev.getMyStatus && ev.getMyStatus() === CalendarApp.GuestStatus.NO) return false;
        return ev.getStartTime().getTime() < endDate.getTime() && ev.getEndTime().getTime() > startDate.getTime();
      });
    if (conflictingEvents.length > 0) {
      return jsonOut({
        ok: false,
        conflict: true,
        error: 'Ese horario acaba de ser ocupado en Google Calendar. Elegí otro bloque disponible.'
      });
    }
  }

  let zoomResult = {
    joinUrl: '',
    meetingId: 'Presencial',
    numericId: '',
    passcode: ''
  };

  if (modalityKey === 'online') {
    if (data.skipZoomCreation && data.existingJoinUrl) {
      zoomResult = {
        joinUrl: String(data.existingJoinUrl).trim(),
        meetingId: 'Enlace manual',
        numericId: '',
        passcode: ''
      };
    } else {
      zoomResult = createZoomMeeting({
        topic: `Clase Particular: ${subject} (${studentName})`,
        startTimeLocal: zoomStartTime,
        durationMinutes: durationMinutes,
        hostEmail: zoomHostEmail
      });
    }
  }

  const modalityLabel =
    modalityKey === 'online'
      ? 'Zoom / Online'
      : modalityKey === 'domicilio'
        ? 'A domicilio'
        : 'En mi casa (La Blanqueada)';

  // 1. Registrar evento en Google Calendar del docente (aparece en tu calendario y Zoom)
  const calDescription = [
    `Alumno: ${studentName}`,
    studentEmail ? `Email alumno: ${studentEmail}` : '',
    studentPhone ? `Celular: ${studentPhone}` : '',
    modalityKey === 'domicilio' && studentAddress ? `Dirección: ${studentAddress}` : '',
    parentEmail ? `Email padre/tutor: ${parentEmail}` : '',
    `Modalidad: ${modalityLabel}`,
    `Materia / Curso: ${subject}`,
    notes ? `Notas: ${notes}` : '',
    zoomResult.joinUrl ? `Enlace Zoom: ${zoomResult.joinUrl}` : '',
    zoomResult.meetingId && zoomResult.meetingId !== 'Presencial' && zoomResult.meetingId !== 'Enlace manual'
      ? `ID Zoom: ${zoomResult.meetingId}${zoomResult.passcode ? ` | Código: ${zoomResult.passcode}` : ''}`
      : '',
    `Política de suspensión: Cancelación sin cargo hasta 1 hora antes del inicio.`
  ].filter(Boolean).join('\n');

  const calLocation =
    modalityKey === 'online'
      ? zoomResult.joinUrl || 'Zoom'
      : modalityKey === 'domicilio'
        ? studentAddress || 'A domicilio'
        : 'La Blanqueada, Montevideo';

  const calEvent = cal.createEvent(
    `Clase ${subject} — ${studentName} (${modalityLabel})`,
    startDate,
    endDate,
    {
      description: calDescription,
      location: calLocation
    }
  );

  // 2. Email específico para el docente (carlosalesanchez@gmail.com)
  const dateFormatted = Utilities.formatDate(startDate, CALENDAR_TZ, 'dd/MM/yyyy');
  const startFormatted = Utilities.formatDate(startDate, CALENDAR_TZ, 'HH:mm');
  const endFormatted = Utilities.formatDate(endDate, CALENDAR_TZ, 'HH:mm');
  const horarioTexto = `${dateFormatted} de ${startFormatted} a ${endFormatted} (${durationMinutes} min)`;

  let teacherSubject = '';
  let teacherLines = [];

  const teacherEmailsLower = teacherEmail
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

  const showParentEmail =
    parentEmail && teacherEmailsLower.indexOf(parentEmail.toLowerCase()) === -1;

  if (modalityKey === 'online') {
    teacherSubject = `Reservado por Zoom — ${studentName} (${dateFormatted} ${startFormatted})`;
    teacherLines = [
      `Hola Carlos,`,
      ``,
      `Reservado por Zoom. Mandar / compartir este link al alumno:`,
      ``,
      `• Enlace de Zoom: ${zoomResult.joinUrl}`,
      zoomResult.meetingId && zoomResult.meetingId !== 'Enlace manual'
        ? `• ID de reunión: ${zoomResult.meetingId}`
        : '',
      zoomResult.passcode ? `• Código de acceso: ${zoomResult.passcode}` : '',
      ``,
      `• Alumno: ${studentName}`,
      studentEmail ? `• Email alumno: ${studentEmail}` : '',
      showParentEmail ? `• Email tutor: ${parentEmail}` : '',
      studentPhone ? `• Celular: ${studentPhone}` : '',
      `• Fecha y horario: ${horarioTexto}`,
      `• Materia / Curso: ${subject}`,
      notes ? `• Notas: ${notes}` : '',
      ``,
      `La reunión también quedó creada en tu cuenta de Zoom y en Google Calendar.`
    ];
  } else if (modalityKey === 'domicilio') {
    teacherSubject = `Reservado a domicilio — ${studentName} (${dateFormatted} ${startFormatted})`;
    teacherLines = [
      `Hola Carlos,`,
      ``,
      `Se reservó una clase A DOMICILIO:`,
      ``,
      `• Dirección: ${studentAddress || '(sin dirección registrada)'}`,
      `• Fecha y horario: ${horarioTexto} (+ margen ±30 min traslado)`,
      `• Alumno: ${studentName}`,
      studentPhone ? `• Celular: ${studentPhone}` : '',
      studentEmail ? `• Email alumno: ${studentEmail}` : '',
      showParentEmail ? `• Email tutor: ${parentEmail}` : '',
      `• Materia / Curso: ${subject}`,
      notes ? `• Notas: ${notes}` : ''
    ];
  } else {
    teacherSubject = `Reservado en mi casa — ${studentName} (${dateFormatted} ${startFormatted})`;
    teacherLines = [
      `Hola Carlos,`,
      ``,
      `Se reservó una clase EN TU CASA (La Blanqueada):`,
      ``,
      `• Fecha y horario: ${horarioTexto}`,
      `• Alumno: ${studentName}`,
      studentPhone ? `• Celular: ${studentPhone}` : '',
      studentEmail ? `• Email alumno: ${studentEmail}` : '',
      showParentEmail ? `• Email tutor: ${parentEmail}` : '',
      `• Materia / Curso: ${subject}`,
      notes ? `• Notas: ${notes}` : ''
    ];
  }

  if (teacherEmail) {
    MailApp.sendEmail({
      to: teacherEmail,
      subject: teacherSubject,
      body: teacherLines.filter(line => line !== '').join('\n')
    });
  }

  // 3. Email de confirmación para el alumno / tutor / usuario logueado (sin exponer dirección literal en domicilio)
  const studentRecipients = Array.from(
    new Set(
      [studentEmail, parentEmail, bookerEmail].filter(
        e => e && teacherEmailsLower.indexOf(e.toLowerCase()) === -1
      )
    )
  );

  if (studentRecipients.length > 0) {
    const sSubject =
      modalityKey === 'online'
        ? `Confirmación clase por Zoom (${dateFormatted} ${startFormatted})`
        : modalityKey === 'domicilio'
          ? `Confirmación clase a domicilio (${dateFormatted} ${startFormatted})`
          : `Confirmación clase en La Blanqueada (${dateFormatted} ${startFormatted})`;

    const sLines = [
      `Hola,`,
      ``,
      `Se confirmó tu reserva de clase particular:`,
      `• Alumno: ${studentName}`,
      `• Fecha y horario: ${horarioTexto}`,
      `• Modalidad: ${modalityKey === 'online' ? 'Zoom / Online' : modalityKey === 'domicilio' ? 'En tu domicilio registrado' : 'En casa (La Blanqueada, Montevideo)'}`,
      `• Materia / Curso: ${subject}`,
      ``,
      modalityKey === 'online' && zoomResult.joinUrl ? `• Enlace de Zoom: ${zoomResult.joinUrl}` : '',
      modalityKey === 'online' && zoomResult.meetingId && zoomResult.meetingId !== 'Enlace manual'
        ? `• ID de reunión: ${zoomResult.meetingId}`
        : '',
      modalityKey === 'online' && zoomResult.passcode ? `• Código de acceso: ${zoomResult.passcode}` : '',
      ``,
      `Podés ver tus enlaces y fechas también desde tu portal. Cancelación sin cargo hasta 1 hora antes.`,
      ``,
      `Saludos,`,
      `Profe.dev`
    ].filter(line => line !== '').join('\n');

    MailApp.sendEmail({
      to: studentRecipients.join(','),
      subject: sSubject,
      body: sLines
    });
  }

  return jsonOut({
    ok: true,
    calendarEventId: calEvent.getId(),
    ...zoomResult
  });
}

function handleCancel(data) {
  const props = PropertiesService.getScriptProperties();
  const teacherEmail =
    String(data.teacherEmail || '').trim() ||
    props.getProperty('TEACHER_EMAIL') ||
    DEFAULT_TEACHER_EMAIL;

  const studentName = data.studentName || 'Estudiante';
  const studentEmail = String(data.studentEmail || '').trim();
  const parentEmail = String(data.parentEmail || '').trim();
  const subject = data.subject || 'Programación';
  const modality = data.modality || '';
  const rawNumeric = String(data.meetingNumericId || data.meetingId || '').replace(/\D+/g, '');
  const urlMatch = String(data.joinUrl || '').match(/\/j\/(\d{9,})/);
  const meetingNumericId = rawNumeric.length >= 9 ? rawNumeric : (urlMatch ? urlMatch[1] : '');
  const calendarEventId = data.calendarEventId || '';

  let zoomDeleted = false;
  let zoomDeleteStatus = 0;

  if (meetingNumericId && meetingNumericId !== 'Presencial') {
    try {
      const token = getZoomAccessToken();
      const delResp = UrlFetchApp.fetch(
        `https://api.zoom.us/v2/meetings/${encodeURIComponent(meetingNumericId)}`,
        {
          method: 'delete',
          headers: { Authorization: `Bearer ${token}` },
          muteHttpExceptions: true
        }
      );
      zoomDeleteStatus = delResp.getResponseCode();
      zoomDeleted = zoomDeleteStatus === 204 || zoomDeleteStatus === 200;
    } catch (e) {}
  }

  let calendarDeleted = false;
  if (calendarEventId) {
    try {
      const ev = CalendarApp.getEventById(calendarEventId);
      if (ev) {
        ev.deleteEvent();
        calendarDeleted = true;
      }
    } catch (e) {}
  }

  if (!calendarDeleted && data.startTime) {
    try {
      const startDate = new Date(data.startTime);
      const durMin = Math.max(60, Number(data.durationMinutes) || 120);
      const searchStart = new Date(startDate.getTime() - 15 * 60 * 1000);
      const searchEnd = new Date(startDate.getTime() + (durMin + 15) * 60 * 1000);
      const studentLower = String(studentName || '').trim().toLowerCase();
      const joinUrlStr = String(data.joinUrl || '').trim();
      const formattedIdStr = String(data.meetingId || '').trim();

      const clasesCal = getClasesCalendar();
      const defaultCal = CalendarApp.getDefaultCalendar();
      const calendarsToCheck =
        clasesCal.getId() === defaultCal.getId()
          ? [clasesCal]
          : [clasesCal, defaultCal];

      calendarsToCheck.forEach(calObj => {
        const events = calObj.getEvents(searchStart, searchEnd);
        events.forEach(ev => {
          const title = String(ev.getTitle() || '');
          const desc = String(ev.getDescription() || '');
          const loc = String(ev.getLocation() || '');
          const descCompact = desc.replace(/\s+/g, '');

          const matchesStudent =
            studentLower &&
            (title.toLowerCase().indexOf(studentLower) !== -1 ||
              desc.toLowerCase().indexOf(studentLower) !== -1);
          const matchesZoom =
            (meetingNumericId &&
              (descCompact.indexOf(meetingNumericId) !== -1 ||
                loc.indexOf(meetingNumericId) !== -1)) ||
            (formattedIdStr && desc.indexOf(formattedIdStr) !== -1) ||
            (joinUrlStr &&
              (loc.indexOf(joinUrlStr) !== -1 || desc.indexOf(joinUrlStr) !== -1));

          if (matchesStudent || matchesZoom) {
            ev.deleteEvent();
            calendarDeleted = true;
          }
        });
      });
    } catch (e) {}
  }

  const startDate = data.startTime ? new Date(data.startTime) : new Date();
  const dateFormatted = Utilities.formatDate(startDate, CALENDAR_TZ, 'dd/MM/yyyy HH:mm');
  const emailSubject = `Clase cancelada: ${subject} — ${studentName} (${dateFormatted})`;
  const emailBody = [
    `Hola,`,
    ``,
    `Se canceló la siguiente clase y el horario quedó nuevamente disponible:`,
    `• Alumno: ${studentName}`,
    `• Fecha y hora: ${dateFormatted}`,
    `• Modalidad: ${modality}`,
    `• Materia / Curso: ${subject}`,
    data.lateCancel ? `• Aviso: Cancelada con menos de 1 hora de anticipación.` : '',
    ``,
    `Saludos,`,
    `Profe.dev`
  ].filter(Boolean).join('\n');

  const recipients = Array.from(new Set([teacherEmail, parentEmail, studentEmail].filter(Boolean)));
  if (recipients.length > 0) {
    MailApp.sendEmail({
      to: recipients.join(','),
      subject: emailSubject,
      body: emailBody
    });
  }

  return jsonOut({
    ok: true,
    cancelled: true,
    zoomDeleted,
    zoomDeleteStatus,
    calendarDeleted
  });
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

function postZoomMeetingRequest(userIdOrEmail, token, meetingPayload) {
  const resp = UrlFetchApp.fetch(
    `https://api.zoom.us/v2/users/${encodeURIComponent(userIdOrEmail)}/meetings`,
    {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: `Bearer ${token}` },
      payload: JSON.stringify(meetingPayload),
      muteHttpExceptions: true
    }
  );

  const rawText = resp.getContentText();
  let json = {};
  try {
    json = JSON.parse(rawText);
  } catch (e) {}

  return {
    status: resp.getResponseCode(),
    rawText,
    meeting: json
  };
}

function createZoomMeeting({ topic, startTimeLocal, durationMinutes, hostEmail }) {
  const token = getZoomAccessToken();
  const meetingPayload = {
    topic: topic,
    type: 2, // Reunión programada (aparece en tu app de Zoom)
    start_time: startTimeLocal,
    duration: durationMinutes,
    timezone: CALENDAR_TZ,
    settings: {
      host_video: true,
      participant_video: true,
      join_before_host: false,
      waiting_room: true
    }
  };

  let attempt = null;
  if (hostEmail) {
    attempt = postZoomMeetingRequest(hostEmail, token, meetingPayload);
  }

  if (!attempt || !attempt.meeting || !attempt.meeting.join_url) {
    const meAttempt = postZoomMeetingRequest('me', token, meetingPayload);
    if (meAttempt.meeting && meAttempt.meeting.join_url) {
      attempt = meAttempt;
    } else {
      const hostErr = attempt ? `[host=${hostEmail} HTTP ${attempt.status}: ${attempt.rawText}] ` : '';
      throw new Error(
        `Error creando reunión Zoom: ${hostErr}[me HTTP ${meAttempt.status}: ${meAttempt.rawText}]`
      );
    }
  }

  const meeting = attempt.meeting;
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
