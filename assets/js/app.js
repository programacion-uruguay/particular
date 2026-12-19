/**
 * app.js — Lógica interactiva para index.html (Portada, Horarios 3-Col, Panel Alumno) y campus.html (Moodle)
 */

document.addEventListener('DOMContentLoaded', () => {
  renderDynamicMenus();
  initMobileMenu();

  if (document.getElementById('subpageShell')) {
    initSubpageSidebarShell();
  }

  if (document.getElementById('calendarModule')) {
    initSchedulePage();
  }

  if (document.getElementById('courseNavList')) {
    initCampusPage();
  }
});

function initSubpageSidebarShell() {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const subpageShell = document.getElementById('subpageShell');
  const publicHdr = document.getElementById('publicSubpageHeader');
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebarMobileBtn = document.getElementById('sidebarMobileBtn');

  const isEmbed = new URLSearchParams(window.location.search).get('embed') === '1';
  if (isEmbed) {
    document.body.classList.add('ide-embedded');
    if (publicHdr) publicHdr.style.display = 'none';
    if (appSidebar) appSidebar.style.display = 'none';
    if (sidebarMobileBtn) sidebarMobileBtn.style.display = 'none';
    return;
  }

  if (!user) {
    if (publicHdr) publicHdr.style.display = 'block';
    if (appSidebar) appSidebar.style.display = 'none';
    if (sidebarMobileBtn) sidebarMobileBtn.style.display = 'none';
    return;
  }

  if (publicHdr) publicHdr.style.display = 'none';
  if (appSidebar) appSidebar.style.display = 'none';
  if (sidebarBackdrop) sidebarBackdrop.style.display = 'none';
  if (sidebarMobileBtn) sidebarMobileBtn.style.display = 'none';

  document.body.classList.add('launcher-subpage-mode');

  if (subpageShell && !document.getElementById('launcherSubpageTopbar') && typeof MENU_CONFIG !== 'undefined') {
    const currentFile = window.location.pathname.split('/').pop() || '';
    const allowedCourses = typeof getUserAllowedCourseIds === 'function' ? getUserAllowedCourseIds(user) : null;
    const navItems = MENU_CONFIG.sidebarNav.filter(item => {
      if (item.action === 'edit-profile') return false;
      if (!item.courses || allowedCourses === null) return true;
      return item.courses.some(c => allowedCourses.includes(c));
    });

    const topbar = document.createElement('header');
    topbar.id = 'launcherSubpageTopbar';
    topbar.className = 'launcher-topbar';
    topbar.innerHTML = `
      <div class="launcher-topbar-inner">
        <div class="launcher-brand-group">
          <a href="../index.html" class="brand">
            <span class="brand-mark">&lt;/&gt;</span>
            <span>Profe.dev</span>
          </a>
          <span class="launcher-user-badge">${user.name}</span>
        </div>

        <nav class="launcher-nav-pills">
          ${navItems.map(item => {
            const isActive = item.page === currentFile;
            return `<a href="../${item.href}" class="launcher-pill ${isActive ? 'active' : ''}">${item.icon} ${item.label}</a>`;
          }).join('')}
        </nav>

        <div class="launcher-actions">
          <a href="../index.html#perfil" class="btn btn-secondary btn-sm">⚙️ Mis Materias</a>
          <button type="button" class="btn btn-ghost btn-sm" id="launcherSubpageLogoutBtn" style="color: var(--danger);">Salir</button>
        </div>
      </div>
    `;

    subpageShell.insertAdjacentElement('beforebegin', topbar);

    const logoutBtn = document.getElementById('launcherSubpageLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        logoutUser();
        window.location.href = '../index.html';
      });
    }
  }
}

function renderDynamicMenus() {
  if (typeof MENU_CONFIG === 'undefined') return;
  const isSubpage = window.location.pathname.includes('/pages/');
  const prefix = isSubpage ? '../' : '';
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';

  const mainNav = document.getElementById('mainNav');
  if (mainNav) {
    mainNav.innerHTML = MENU_CONFIG.publicNav.map((item, idx) => {
      const isActive = (!isSubpage && idx === 0) || (isSubpage && item.page === currentFile);
      const href = isSubpage ? `${prefix}${item.href}` : item.href.replace('index.html', '');
      return `<a href="${href}" class="nav-link ${isActive ? 'active' : ''}">${item.label}</a>`;
    }).join('');
  }

  const sidebarNav = document.getElementById('sidebarNav');
  if (sidebarNav) {
    const allowedCourses = typeof getUserAllowedCourseIds === 'function' ? getUserAllowedCourseIds() : null;
    const visibleItems = MENU_CONFIG.sidebarNav.filter(item => {
      if (!item.courses || allowedCourses === null) return true;
      return item.courses.some(c => allowedCourses.includes(c));
    });

    sidebarNav.innerHTML = visibleItems.map(item => {
      if (item.wsView && !isSubpage) {
        return `
          <button type="button" class="sidebar-item ${item.wsView === 'overview' ? 'active' : ''}" data-ws-view="${item.wsView}">
            <span class="sidebar-icon">${item.icon}</span>
            <span>${item.label}</span>
          </button>
        `;
      }
      if (item.action === 'edit-profile' && !isSubpage) {
        return `
          <button type="button" class="sidebar-item" id="editAcademicProfileBtn">
            <span class="sidebar-icon">${item.icon}</span>
            <span>${item.label}</span>
          </button>
        `;
      }
      const isActive = isSubpage && item.page === currentFile;
      return `
        <a href="${prefix}${item.href}" class="sidebar-item ${isActive ? 'active' : ''}">
          <span class="sidebar-icon">${item.icon}</span>
          <span>${item.label}</span>
        </a>
      `;
    }).join('');
  }
}

function initMobileMenu() {
  const btn = document.getElementById('mobileMenuBtn');
  const nav = document.getElementById('mainNav');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    nav.classList.toggle('open');
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('open'));
  });
}

/* ==========================================================================
   1. PÁGINA PRINCIPAL: PORTADA + MATERIALES BENTO + SELECTOR 3-COL + WORKSPACE
   ========================================================================== */

function initSchedulePage() {
  let slots = loadState(STORAGE_KEYS.SLOTS, DEFAULT_SLOTS);
  let bookings = loadState(STORAGE_KEYS.BOOKINGS, []);
  let weekOffset = 0;
  let selectedDayOffset = (() => {
    const d = new Date().getDay();
    return (d >= 1 && d <= 6) ? d : 1;
  })();
  let modalityFilter = 'all';
  let hasUserPickedDay = false;
  let quickDayOffset = null;
  let quickSlotId = null;
  let activeSlot = null;
  let editingAddress = false;
  let pendingSlotAfterAuth = null;
  let pendingBookingDraft = null;
  let lastCreatedBooking = null;

  // Scheduler elements
  const calWeekLabel = document.getElementById('calWeekLabel');
  const calTodayBtn = document.getElementById('calTodayBtn');
  const calPrevWeekBtn = document.getElementById('calPrevWeekBtn');
  const calNextWeekBtn = document.getElementById('calNextWeekBtn');
  const schedModalityFilter = document.getElementById('schedModalityFilter');
  const schedDaysList = document.getElementById('schedDaysList');
  const schedDayAvailabilitySummary = document.getElementById('schedDayAvailabilitySummary');
  const schedTimelineHeading = document.getElementById('schedTimelineHeading');
  const schedTimelineSub = document.getElementById('schedTimelineSub');
  const schedTimelineList = document.getElementById('schedTimelineList');

  // Sticky Summary & Form elements
  const bookingSummaryPanel = document.getElementById('bookingSummaryPanel');
  const zoomSlotSummary = document.getElementById('zoomSlotSummary');
  const bookingEmptyState = document.getElementById('bookingEmptyState');
  const bookingPostAuthBanner = document.getElementById('bookingPostAuthBanner');
  const zoomBookingForm = document.getElementById('zoomBookingForm');
  const durationSegmented = document.getElementById('durationSegmented');
  const studentDuration = document.getElementById('studentDuration');
  const modalityCardsGroup = document.getElementById('modalityCardsGroup');
  const studentModality = document.getElementById('studentModality');
  const modalityScheduleNote = document.getElementById('modalityScheduleNote');
  const bookingUserSummary = document.getElementById('bookingUserSummary');
  const bookingGuestHint = document.getElementById('bookingGuestHint');
  const bookingContactWrap = document.getElementById('bookingContactWrap');
  const bookingEmailGroup = document.getElementById('bookingEmailGroup');
  const bookingPhoneGroup = document.getElementById('bookingPhoneGroup');
  const studentEmailInput = document.getElementById('studentEmail');
  const studentPhoneInput = document.getElementById('studentPhone');
  const bookingAddressWrap = document.getElementById('bookingAddressWrap');
  const bookingSavedAddressRow = document.getElementById('bookingSavedAddressRow');
  const savedAddressText = document.getElementById('savedAddressText');
  const changeAddressBtn = document.getElementById('changeAddressBtn');
  const bookingAddressInputGroup = document.getElementById('bookingAddressInputGroup');
  const studentAddressInput = document.getElementById('studentAddress');
  const studentSubjectInput = document.getElementById('studentSubject');
  const parentEmailInput = document.getElementById('parentEmail');
  const studentNotesInput = document.getElementById('studentNotes');
  const bookingPriceLine = document.getElementById('bookingPriceLine');
  const bookingTotalAmount = document.getElementById('bookingTotalAmount');
  const confirmBookingSubmitBtn = document.getElementById('confirmBookingSubmitBtn');

  // Confirmation card elements
  const zoomConfirmation = document.getElementById('zoomConfirmation');
  const confSuccessHeading = document.getElementById('confSuccessHeading');
  const confZoomRows = document.getElementById('confZoomRows');
  const confZoomUrl = document.getElementById('confZoomUrl');
  const confMeetingId = document.getElementById('confMeetingId');
  const confPasscode = document.getElementById('confPasscode');
  const confLocationRow = document.getElementById('confLocationRow');
  const confLocationText = document.getElementById('confLocationText');
  const downloadIcsBtn = document.getElementById('downloadIcsBtn');
  const copyZoomBtn = document.getElementById('copyZoomBtn');
  const goMyClassesBtn = document.getElementById('goMyClassesBtn');
  const bookAnotherBtn = document.getElementById('bookAnotherBtn');

  // Auth / Workspace / Hero / Materials elements
  const authHeaderArea = document.getElementById('authHeaderArea');
  const bookingsAuthHint = document.getElementById('bookingsAuthHint');
  const bookingsList = document.getElementById('bookingsList');
  const wsClassesCount = document.getElementById('wsClassesCount');
  const resetBtn = document.getElementById('resetScheduleBtn');
  const publicLanding = document.getElementById('publicLanding');
  const studentWorkspace = document.getElementById('studentWorkspace');
  const publicCalendarMount = document.getElementById('publicCalendarMount');
  const wsCalendarMount = document.getElementById('wsCalendarMount');
  const calendarModule = document.getElementById('calendarModule');
  const sidebarUserName = document.getElementById('sidebarUserName');
  const sidebarUserMeta = document.getElementById('sidebarUserMeta');
  const wsWelcomeHeading = document.getElementById('wsWelcomeHeading');
  const wsAcademicSummary = document.getElementById('wsAcademicSummary');
  const wsSubjectsTags = document.getElementById('wsSubjectsTags');
  const wsNextClassBanner = document.getElementById('wsNextClassBanner');

  // Modals
  const authModal = document.getElementById('authModal');
  const closeAuthModal = document.getElementById('closeAuthModal');
  const authContextNote = document.getElementById('authContextNote');
  const authErrorMsg = document.getElementById('authErrorMsg');
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');

  const onboardingModal = document.getElementById('onboardingModal');
  const closeOnboardingModal = document.getElementById('closeOnboardingModal');
  const onboardingForm = document.getElementById('onboardingForm');
  const onbInstitute = document.getElementById('onbInstitute');
  const onbCareer = document.getElementById('onbCareer');
  const onboardingSubjectsGroup = document.getElementById('onboardingSubjectsGroup');

  const START_HOUR = 7;
  const END_HOUR = 22;
  const DAYS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  const DAY_NAMES_FULL = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function timeToMinutes(t) {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  function minutesToTimeStr(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function formatUYU(amount) {
    return '$' + String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseLocalDateTime(datePart, timeStr) {
    if (!datePart) return null;
    const d = new Date(`${datePart}T${timeStr || '00:00'}:00`);
    return isNaN(d.getTime()) ? null : d;
  }

  function getBookingStartDate(b) {
    if (b.startISO) {
      const d = new Date(b.startISO);
      if (!isNaN(d.getTime())) return d;
    }
    if (b.dateISO) {
      const d = parseLocalDateTime(b.dateISO, b.start);
      if (d) return d;
    }
    const slot = slots.find(s => s.id === b.slotId);
    if (slot && slot.dateISO) {
      const d = parseLocalDateTime(slot.dateISO, b.start || slot.start);
      if (d) return d;
    }
    if (b.weekKey && b.dateOffset) {
      const monday = parseLocalDateTime(b.weekKey, '00:00');
      if (monday) {
        monday.setDate(monday.getDate() + b.dateOffset - 1);
        const [h, m] = (b.start || '00:00').split(':').map(Number);
        monday.setHours(h || 0, m || 0, 0, 0);
        return monday;
      }
    }
    return null;
  }

  function getBookingEndDate(b) {
    if (b.endISO) {
      const d = new Date(b.endISO);
      if (!isNaN(d.getTime())) return d;
    }
    const start = getBookingStartDate(b);
    if (!start) return null;
    return new Date(start.getTime() + (b.durationMinutes || 60) * 60 * 1000);
  }

  function formatBookingDate(b) {
    const d = getBookingStartDate(b);
    if (!d) return b.day || '';
    const pad2 = n => String(n).padStart(2, '0');
    const weekday = d.toLocaleDateString('es-UY', { weekday: 'long' });
    const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    return `${capitalized} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function pruneExpiredBookings() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const expired = bookings.filter(b => {
      const end = getBookingEndDate(b);
      return end && end.getTime() <= startOfToday.getTime();
    });
    if (expired.length === 0) return false;
    const expiredIds = new Set(expired.map(b => b.id));
    const expiredSlotIds = new Set(expired.map(b => b.slotId).filter(Boolean));
    bookings = bookings.filter(b => !expiredIds.has(b.id));
    slots = slots.filter(s => !expiredSlotIds.has(s.id));
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    saveState(STORAGE_KEYS.SLOTS, slots);
    return true;
  }

  function isSummerDate(dateObj) {
    // Verano: hasta el 1 de marzo (diciembre, enero y febrero)
    const m = dateObj.getMonth();
    return m === 11 || m === 0 || m === 1;
  }

  function getAllowedModalitiesForSlot(dayOffset, startMin, dateObj) {
    const summer = isSummerDate(dateObj);
    const mods = [];

    // Sábado (6): Zoom 07:00-22:00, A domicilio 07:00-22:00 (no En mi casa)
    if (dayOffset === 6) {
      if (startMin >= 7 * 60 && startMin < 22 * 60) {
        mods.push({ value: 'Clases Online (Zoom)', label: '💻 Clases Online (Zoom · $500/h)' });
        mods.push({ value: 'A domicilio (Montevideo)', label: '🚗 A domicilio ($750/h · mín. 2h)' });
      }
      return mods;
    }

    // Lunes a Viernes (1..5)
    // Zoom: 07:00-10:00 y 18:00-23:00 (y en verano 10:00-18:00 libre también)
    if ((startMin >= 7 * 60 && startMin < 10 * 60) || (startMin >= 18 * 60 && startMin < 23 * 60)) {
      mods.push({ value: 'Clases Online (Zoom)', label: '💻 Clases Online (Zoom · $500/h)' });
    } else if (summer && startMin >= 10 * 60 && startMin < 18 * 60) {
      mods.push({ value: 'Clases Online (Zoom)', label: '💻 Clases Online (Zoom · $500/h)' });
    }

    // Presencial en mi casa: L-V 08:00-10:00 (en verano 10:00-18:00 NO se permite en mi casa)
    if (startMin >= 8 * 60 && startMin < 10 * 60) {
      mods.push({ value: 'Presencial en mi domicilio', label: '🏠 Presencial en mi domicilio ($600/h)' });
    }

    // A domicilio: L-V 18:00-22:00 (y en verano 10:00-18:00 también)
    if (startMin >= 18 * 60 && startMin < 22 * 60) {
      mods.push({ value: 'A domicilio (Montevideo)', label: '🚗 A domicilio ($750/h · mín. 2h)' });
    } else if (summer && startMin >= 10 * 60 && startMin < 18 * 60) {
      mods.push({ value: 'A domicilio (Montevideo)', label: '🚗 A domicilio ($750/h · mín. 2h)' });
    }

    return mods;
  }

  function getScheduleSlotsForDay(dayOffset, dateObj) {
    const summer = isSummerDate(dateObj);
    const list = [];

    if (dayOffset === 6) {
      for (let h = 7; h < 22; h++) {
        const start = `${String(h).padStart(2, '0')}:00`;
        const end = `${String(h + 1).padStart(2, '0')}:00`;
        list.push({ start, end, allowedModalities: getAllowedModalitiesForSlot(dayOffset, h * 60, dateObj) });
      }
      return list;
    }

    const morning = [
      { start: '07:00', end: '08:00' },
      { start: '08:00', end: '09:00' },
      { start: '09:00', end: '10:00' }
    ];
    morning.forEach(s => {
      list.push({ ...s, allowedModalities: getAllowedModalitiesForSlot(dayOffset, timeToMinutes(s.start), dateObj) });
    });

    if (summer) {
      const summerMid = [
        { start: '10:00', end: '11:00' },
        { start: '11:00', end: '12:00' },
        { start: '12:00', end: '13:00' },
        { start: '13:00', end: '14:00' },
        { start: '14:00', end: '15:00' },
        { start: '15:00', end: '16:00' },
        { start: '16:00', end: '17:00' },
        { start: '17:00', end: '18:00' }
      ];
      summerMid.forEach(s => {
        list.push({ ...s, isSummerSlot: true, allowedModalities: getAllowedModalitiesForSlot(dayOffset, timeToMinutes(s.start), dateObj) });
      });
    }

    const evening = [
      { start: '18:00', end: '19:00' },
      { start: '19:00', end: '20:00' },
      { start: '20:00', end: '21:00' },
      { start: '21:00', end: '22:00' },
      { start: '22:00', end: '23:00' }
    ];
    evening.forEach(s => {
      list.push({ ...s, allowedModalities: getAllowedModalitiesForSlot(dayOffset, timeToMinutes(s.start), dateObj) });
    });

    return list;
  }

  /* ---- Cálculo real de agenda por día ---- */
  function computeDaySchedule(targetWeekOffset, d) {
    const monday = getWeekMonday(targetWeekOffset);
    const dateObj = new Date(monday);
    dateObj.setDate(monday.getDate() + (d - 1));
    const weekKey = monday.toISOString().slice(0, 10);
    const summer = isSummerDate(dateObj);
    const currentUser = getCurrentUser();
    const nowMs = Date.now();

    const dayBookedSlots = slots.filter(s =>
      s.dateOffset === d &&
      s.status === 'booked' &&
      (!s.weekKey || s.weekKey === weekKey)
    );

    const dayTemplates = getScheduleSlotsForDay(d, dateObj);
    const isFreeFromBookings = (rStart, rEnd) => !dayBookedSlots.some(b => {
      const bStart = timeToMinutes(b.start);
      const bEnd = timeToMinutes(b.end);
      return rStart < bEnd && rEnd > bStart;
    });

    const timelineItems = [];
    const availableSlots = [];

    if (d <= 5 && !summer) {
      timelineItems.push({
        kind: 'booked',
        sortMin: 11 * 60,
        start: '11:00',
        end: '18:00',
        title: 'Ocupado (horario regular)'
      });
    }

    dayBookedSlots.forEach(slot => {
      const myBooking = currentUser && bookings.find(b => b.slotId === slot.id && b.userEmail === currentUser.email);
      timelineItems.push({
        kind: myBooking ? 'mine' : 'booked',
        sortMin: timeToMinutes(slot.start),
        start: slot.start,
        end: slot.end,
        title: myBooking ? `Tu clase · ${myBooking.modality || 'Zoom'}` : 'Ocupado',
        booking: myBooking || null
      });
    });

    dayTemplates.forEach(tpl => {
      const sStart = timeToMinutes(tpl.start);
      const sEnd = timeToMinutes(tpl.end);
      const overlapsBooked = !isFreeFromBookings(sStart, sEnd);
      if (overlapsBooked || tpl.allowedModalities.length === 0) return;

      const slotStartDate = new Date(dateObj);
      slotStartDate.setHours(Math.floor(sStart / 60), sStart % 60, 0, 0);
      const diffMs = slotStartDate.getTime() - nowMs;

      if (diffMs <= 0) {
        timelineItems.push({
          kind: 'past',
          sortMin: sStart,
          start: tpl.start,
          end: tpl.end
        });
        return;
      }

      if (diffMs < 60 * 60 * 1000) {
        const waText = encodeURIComponent(`Hola! Quisiera solicitar una clase para el ${DAY_NAMES_FULL[d]} ${dateObj.getDate()}/${dateObj.getMonth() + 1} de ${tpl.start} a ${tpl.end}.`);
        timelineItems.push({
          kind: 'whatsapp',
          sortMin: sStart,
          start: tpl.start,
          end: tpl.end,
          waUrl: `https://wa.me/59899276901?text=${waText}`
        });
        return;
      }

      const nextHourEnd = sStart + 120;
      const canExtend2h = dayTemplates.some(nt => {
        const nStart = timeToMinutes(nt.start);
        const nEnd = timeToMinutes(nt.end);
        if (nStart !== sEnd || nEnd < nextHourEnd) return false;
        const nextStartDate = new Date(dateObj);
        nextStartDate.setHours(Math.floor(nStart / 60), nStart % 60, 0, 0);
        if (nextStartDate.getTime() - nowMs < 60 * 60 * 1000) return false;
        return isFreeFromBookings(nStart, nextHourEnd);
      }) && getAllowedModalitiesForSlot(d, sEnd, dateObj).length > 0;

      const has1hBeforeFree = isFreeFromBookings(sStart - 60, sStart);
      const has1hAfter1hFree = isFreeFromBookings(sEnd, sEnd + 60);
      const has1hAfter2hFree = isFreeFromBookings(sStart + 120, sStart + 180);

      const canDomicilio2h = has1hBeforeFree && canExtend2h && has1hAfter2hFree;
      const canDomicilio1h = has1hBeforeFree && has1hAfter1hFree;
      const canDomicilio = canDomicilio2h || canDomicilio1h;

      let domicilioBlockedReason = '';
      const effectiveModalities = tpl.allowedModalities.filter(m => {
        const isDom = m.value.includes('domicilio') && !m.value.includes('mi domicilio');
        if (isDom && !canDomicilio) {
          domicilioBlockedReason = '🚗 A domicilio no disponible aquí: requiere 1 hora libre antes y 1 hora libre después.';
          return false;
        }
        return true;
      });

      const slotObj = {
        id: `avail-${weekKey}-${d}-${tpl.start.replace(':', '')}`,
        weekKey,
        dateISO: `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`,
        day: DAY_NAMES_FULL[d],
        dateNum: dateObj.getDate(),
        monthLabel: MONTHS_ES[dateObj.getMonth()],
        dateOffset: d,
        start: tpl.start,
        end: tpl.end,
        canExtend2h,
        has1hBeforeFree,
        has1hAfter1hFree,
        has1hAfter2hFree,
        canDomicilio2h,
        canDomicilio1h,
        canDomicilio,
        domicilioBlockedReason,
        isSummerSlot: !!tpl.isSummerSlot,
        allowedModalities: tpl.allowedModalities,
        effectiveModalities,
        status: 'available'
      };

      availableSlots.push(slotObj);
      timelineItems.push({
        kind: 'available',
        sortMin: sStart,
        start: tpl.start,
        end: tpl.end,
        slot: slotObj
      });
    });

    timelineItems.sort((a, b) => a.sortMin - b.sortMin);

    return {
      dayOffset: d,
      dayName: DAY_NAMES_FULL[d],
      shortName: DAYS[d - 1],
      dateObj,
      weekKey,
      summer,
      totalTemplateCount: dayTemplates.length,
      availableSlots,
      timelineItems
    };
  }

  function slotMatchesFilter(slot, filterKey) {
    if (!slot) return false;
    if (filterKey === 'all') return true;
    const mods = slot.effectiveModalities || slot.allowedModalities || [];
    if (filterKey === 'zoom') return mods.some(m => m.value.includes('Zoom'));
    if (filterKey === 'presencial') return mods.some(m => m.value.includes('mi domicilio'));
    if (filterKey === 'domicilio') return mods.some(m => m.value.includes('domicilio') && !m.value.includes('mi domicilio'));
    return true;
  }

  /* ---- Hero Code Card & Live Heatmap ---- */
  function renderHeroVisuals() {
    const codePre = document.getElementById('heroCodePreview');
    if (codePre) {
      const sample = [
        'def buscar_binario(lista, objetivo):',
        '    izq, der = 0, len(lista) - 1',
        '    while izq <= der:',
        '        medio = (izq + der) // 2',
        '        if lista[medio] == objetivo:',
        '            return medio  # Encontrado O(log n)',
        '        elif lista[medio] < objetivo:',
        '            izq = medio + 1',
        '        else:',
        '            der = medio - 1',
        '    return -1'
      ].join('\n');
      codePre.innerHTML = typeof highlightCode === 'function' ? highlightCode(sample) : sample;
    }

    renderHeroHeatmap();
  }

  function renderHeroHeatmap() {
    const captionEl = document.getElementById('heroHeatmapCaption');
    const quickDaysEl = document.getElementById('heroQuickDays');
    const quickDayLabelEl = document.getElementById('heroQuickDayLabel');
    const quickSlotsEl = document.getElementById('heroQuickSlots');
    const quickSelEl = document.getElementById('heroQuickSelection');
    const quickContinueBtn = document.getElementById('heroQuickContinueBtn');

    let quickWeekOffset = 0;
    let weekDays = [1, 2, 3, 4, 5, 6].map(d => computeDaySchedule(0, d));
    let totalFreeWeek = weekDays.reduce((acc, day) => acc + day.availableSlots.length, 0);

    if (totalFreeWeek === 0 && quickDaysEl && quickSlotsEl) {
      const nextWeekDays = [1, 2, 3, 4, 5, 6].map(d => computeDaySchedule(1, d));
      const nextWeekTotal = nextWeekDays.reduce((acc, day) => acc + day.availableSlots.length, 0);
      if (nextWeekTotal > 0) {
        quickWeekOffset = 1;
        weekDays = nextWeekDays;
        totalFreeWeek = nextWeekTotal;
      }
    }

    if (captionEl) {
      if (totalFreeWeek > 0) {
        captionEl.textContent = quickWeekOffset === 0
          ? `${totalFreeWeek} bloques libres esta semana`
          : `${totalFreeWeek} bloques libres la próxima semana`;
      } else {
        captionEl.textContent = 'Revisá la próxima semana en la agenda';
      }
    }

    if (quickDaysEl && quickSlotsEl) {
      const currentDayHasFree = quickDayOffset !== null
        && weekDays.some(d => d.dayOffset === quickDayOffset && d.availableSlots.length > 0);
      if (!currentDayHasFree) {
        const firstFreeDay = weekDays.find(d => d.availableSlots.length > 0) || weekDays[0];
        quickDayOffset = firstFreeDay ? firstFreeDay.dayOffset : 1;
        quickSlotId = null;
      }

      const activeQuickDay = weekDays.find(d => d.dayOffset === quickDayOffset) || weekDays[0];
      const freeSlots = activeQuickDay ? activeQuickDay.availableSlots : [];
      const shownSlots = freeSlots.slice(0, 6);

      if (!quickSlotId || !shownSlots.some(s => s.id === quickSlotId)) {
        quickSlotId = shownSlots[0] ? shownSlots[0].id : null;
      }
      const chosenQuickSlot = shownSlots.find(s => s.id === quickSlotId) || null;

      quickDaysEl.innerHTML = weekDays.map(day => {
        const count = day.availableSlots.length;
        const isActive = day.dayOffset === quickDayOffset;
        return `
          <button
            type="button"
            class="hq-day-btn ${isActive ? 'active' : ''}"
            data-qday="${day.dayOffset}"
            ${count === 0 ? 'disabled' : ''}
            title="${day.dayName}: ${count} ${count === 1 ? 'horario libre' : 'horarios libres'}"
          >
            <span class="hq-day-short">${day.shortName}</span>
            <span class="hq-day-count">${day.dateObj.getDate()} · ${count}</span>
          </button>
        `;
      }).join('');

      if (quickDayLabelEl && activeQuickDay) {
        const weekTag = quickWeekOffset === 1 ? ' (próxima semana)' : '';
        quickDayLabelEl.innerHTML = freeSlots.length > 0
          ? `Próximos horarios libres${weekTag} — <strong>${activeQuickDay.dayName} ${activeQuickDay.dateObj.getDate()} ${MONTHS_ES[activeQuickDay.dateObj.getMonth()]}</strong>`
          : `Sin horarios libres en <strong>${activeQuickDay.dayName} ${activeQuickDay.dateObj.getDate()}</strong>`;
      }

      if (shownSlots.length > 0) {
        quickSlotsEl.innerHTML = shownSlots.map(s => `
          <button
            type="button"
            class="hq-slot-btn ${s.id === quickSlotId ? 'active' : ''}"
            data-qslot="${s.id}"
          >${s.start} hs</button>
        `).join('');
      } else {
        quickSlotsEl.innerHTML = '<div class="hq-empty">No quedan bloques libres esta semana. Revisá la próxima semana en la agenda.</div>';
      }

      if (quickSelEl) {
        quickSelEl.textContent = chosenQuickSlot && activeQuickDay
          ? `${activeQuickDay.shortName} ${activeQuickDay.dateObj.getDate()} · ${chosenQuickSlot.start} hs`
          : 'Sin selección';
      }

      if (quickContinueBtn) {
        quickContinueBtn.disabled = false;
        quickContinueBtn.textContent = chosenQuickSlot ? 'Continuar con esta hora →' : 'Ver próxima semana →';
        quickContinueBtn.onclick = () => {
          if (chosenQuickSlot && activeQuickDay) {
            weekOffset = quickWeekOffset;
            selectedDayOffset = activeQuickDay.dayOffset;
            hasUserPickedDay = true;
            modalityFilter = 'all';
            schedModalityFilter?.querySelectorAll('.sched-filter-btn').forEach(b =>
              b.classList.toggle('active', b.dataset.modFilter === 'all')
            );
            activeSlot = chosenQuickSlot;
            renderCalendar();
            populateBookingPanel(chosenQuickSlot);
          } else {
            weekOffset = 1;
            hasUserPickedDay = false;
            activeSlot = null;
            renderCalendar();
          }
          document.getElementById('horarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      }

      quickDaysEl.querySelectorAll('.hq-day-btn[data-qday]').forEach(btn => {
        btn.addEventListener('click', () => {
          quickDayOffset = Number(btn.dataset.qday);
          quickSlotId = null;
          renderHeroHeatmap();
        });
      });

      quickSlotsEl.querySelectorAll('.hq-slot-btn[data-qslot]').forEach(btn => {
        btn.addEventListener('click', () => {
          quickSlotId = btn.dataset.qslot;
          renderHeroHeatmap();
        });
      });
      return;
    }

    const heatmapEl = document.getElementById('heroWeeklyHeatmap');
    if (!heatmapEl) return;

    const bands = [
      { label: '07–10h', minStart: 7 * 60, minEnd: 10 * 60 },
      { label: '10–14h', minStart: 10 * 60, minEnd: 14 * 60 },
      { label: '14–18h', minStart: 14 * 60, minEnd: 18 * 60 },
      { label: '18–23h', minStart: 18 * 60, minEnd: 23 * 60 }
    ];

    let html = `<div></div>`;
    weekDays.forEach(day => {
      html += `<div class="hm-head-cell">${day.shortName} ${day.dateObj.getDate()}</div>`;
    });

    bands.forEach(band => {
      html += `<div class="hm-row-label">${band.label}</div>`;
      weekDays.forEach(day => {
        const count = day.availableSlots.filter(s => {
          const m = timeToMinutes(s.start);
          return m >= band.minStart && m < band.minEnd;
        }).length;
        const cls = count >= 3 ? 'hm-high' : count === 2 ? 'hm-mid' : count === 1 ? 'hm-low' : 'hm-none';
        html += `
          <button
            type="button"
            class="hm-cell ${cls}"
            data-hm-day="${day.dayOffset}"
            title="${day.dayName}: ${count} ${count === 1 ? 'horario libre' : 'horarios libres'} en ${band.label}"
          >${count > 0 ? count : '—'}</button>
        `;
      });
    });

    heatmapEl.innerHTML = html;

    heatmapEl.querySelectorAll('.hm-cell[data-hm-day]').forEach(cell => {
      if (cell.classList.contains('hm-none')) return;
      cell.addEventListener('click', () => {
        weekOffset = 0;
        selectedDayOffset = Number(cell.dataset.hmDay);
        hasUserPickedDay = true;
        activeSlot = null;
        renderCalendar();
        document.getElementById('horarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---- Grilla Bento Visual de Materiales ---- */
  function buildBentoPreviewHtml(item) {
    switch (item.previewType) {
      case 'cards-sort':
        return `
          <div class="pv-cards-sort">
            <img src="assets/img/baraja/07-oros.png" alt="7 de Oros" class="pv-playing-card is-focus" />
            <div class="pv-swap-arrow">⇄</div>
            <img src="assets/img/baraja/02-espadas.png" alt="2 de Espadas" class="pv-playing-card is-focus" />
            <img src="assets/img/baraja/11-copas.png" alt="11 de Copas" class="pv-playing-card" />
            <img src="assets/img/baraja/01-espadas.png" alt="1 de Espadas" class="pv-playing-card" />
          </div>
        `;
      case 'stack-lifo':
        return `
          <div class="pv-stack">
            <div class="pv-stack-well">
              <div class="pv-stack-item top">42 ← tope</div>
              <div class="pv-stack-item">18</div>
              <div class="pv-stack-item">07</div>
            </div>
            <div class="pv-op-badges">
              <span class="pv-op-push">+ push(42)</span>
              <span class="pv-op-pop">− pop()</span>
            </div>
          </div>
        `;
      case 'binary-search':
        return `
          <div class="pv-binsearch">
            <div class="pv-bs-cells">
              <span class="pv-bs-cell dim">2</span>
              <span class="pv-bs-cell dim">5</span>
              <span class="pv-bs-cell mid">10</span>
              <span class="pv-bs-cell">18</span>
              <span class="pv-bs-cell">27</span>
            </div>
            <div class="pv-bs-ptrs">
              <span style="color: var(--text-muted);">izq</span>
              <span style="color: var(--accent-teal);">▲ medio</span>
              <span style="color: var(--accent-primary);">der</span>
            </div>
          </div>
        `;
      case 'bst-tree':
        return `
          <div class="pv-tree-wrap">
            <svg width="118" height="92" viewBox="0 0 118 92" aria-hidden="true">
              <line x1="59" y1="18" x2="30" y2="48" stroke="#A8A89E" stroke-width="2" />
              <line x1="59" y1="18" x2="88" y2="48" stroke="#A8A89E" stroke-width="2" />
              <line x1="30" y1="48" x2="16" y2="76" stroke="#A8A89E" stroke-width="1.5" />
              <line x1="88" y1="48" x2="102" y2="76" stroke="#A8A89E" stroke-width="1.5" />
              <circle cx="59" cy="18" r="13" fill="#14532D" />
              <text x="59" y="22" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700" font-family="monospace">15</text>
              <circle cx="30" cy="48" r="12" fill="#166534" />
              <text x="30" y="52" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700" font-family="monospace">8</text>
              <circle cx="88" cy="48" r="12" fill="#166534" />
              <text x="88" y="52" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700" font-family="monospace">24</text>
              <circle cx="16" cy="76" r="10" fill="#ECFDF3" stroke="#1E1E1C" />
              <text x="16" y="80" text-anchor="middle" fill="#0E0E0E" font-size="9" font-weight="700" font-family="monospace">4</text>
              <circle cx="102" cy="76" r="10" fill="#ECFDF3" stroke="#1E1E1C" />
              <text x="102" y="80" text-anchor="middle" fill="#0E0E0E" font-size="9" font-weight="700" font-family="monospace">30</text>
            </svg>
            <div class="pv-ll-row">
              <div class="pv-ll-node"><span>10</span><span>→</span></div>
              <div class="pv-ll-node"><span>20</span><span>∅</span></div>
            </div>
          </div>
        `;
      case 'queue-fifo':
        return `
          <div class="pv-queue">
            <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--accent-primary);font-weight:700;">sale</span>
            <span class="pv-queue-box front">A</span>
            <span class="pv-queue-box">B</span>
            <span class="pv-queue-box">C</span>
            <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--accent-teal);font-weight:700;">← entra</span>
          </div>
        `;
      case 'hash-table':
        return `
          <div class="pv-hash">
            <div class="pv-hash-row"><span class="pv-hash-bucket">0</span><span>→</span><span class="pv-hash-val">14</span></div>
            <div class="pv-hash-row"><span class="pv-hash-bucket">1</span><span>→</span><span style="color:var(--text-muted);">∅</span></div>
            <div class="pv-hash-row"><span class="pv-hash-bucket">2</span><span>→</span><span class="pv-hash-val">23</span><span>→</span><span class="pv-hash-val">9</span></div>
          </div>
        `;
      case 'complexity-table':
        return `
          <table class="pv-table" aria-hidden="true">
            <thead><tr><th>TAD</th><th>Prom.</th><th>Peor</th></tr></thead>
            <tbody>
              <tr><td>ABB</td><td>O(log n)</td><td>O(n)</td></tr>
              <tr><td>Hash</td><td>O(1)</td><td>O(n)</td></tr>
              <tr><td>Pila</td><td>O(1)</td><td>O(1)</td></tr>
            </tbody>
          </table>
        `;
      case 'pseudocode':
        return `
          <div class="pv-pseudo">
            <div><span class="tok-kw">Algoritmo</span> Promedio</div>
            <div>&nbsp;&nbsp;<span class="tok-kw">Leer</span> a, b</div>
            <div>&nbsp;&nbsp;<span class="tok-kw">Escribir</span> (a + b) / <span class="tok-num">2</span></div>
            <div><span class="tok-kw">FinAlgoritmo</span></div>
          </div>
        `;
      default:
        return `
          <div class="pv-moodle">
            <div class="pv-moodle-bar">
              <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:700;margin-bottom:5px;">
                <span>Progreso del curso</span><span style="color:var(--accent-teal);">75%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:75%;"></div></div>
            </div>
            <div class="pv-moodle-chips">
              <span class="pv-moodle-chip">📄 Guía PDF</span>
              <span class="pv-moodle-chip">📝 Práctico</span>
              <span class="pv-moodle-chip">💻 Sandbox JS</span>
              <span class="pv-moodle-chip">🔢 Base 2/16</span>
            </div>
          </div>
        `;
    }
  }

  function renderMaterialsBento(containerEl, filterBarEl, userCourseIds = null) {
    if (!containerEl || typeof VISUAL_MATERIALS_CATALOG === 'undefined') return;
    let activeFilter = 'all';

    const draw = () => {
      let items = VISUAL_MATERIALS_CATALOG.filter(item => {
        if (userCourseIds && userCourseIds.length > 0) {
          if (!item.courses.some(c => userCourseIds.includes(c))) return false;
        }
        if (activeFilter !== 'all') {
          return item.courses.includes(activeFilter);
        }
        return true;
      });

      const countBadge = document.getElementById('launcherAppCount');
      if (containerEl.id === 'wsAppsGrid' && countBadge) {
        countBadge.textContent = `${items.length} ${items.length === 1 ? 'recurso' : 'recursos'}`;
      }

      if (items.length === 0) {
        containerEl.innerHTML = `
          <div class="launcher-empty-state">
            <p style="margin: 0 0 12px;">Todavía no hay recursos asignados a esta combinación.</p>
            ${userCourseIds ? '<button type="button" class="btn btn-primary btn-sm" id="wsEmptyEditSubjectsBtn">Elegir materias</button>' : ''}
          </div>
        `;
        const emptyBtn = document.getElementById('wsEmptyEditSubjectsBtn');
        const user = getCurrentUser();
        if (emptyBtn && user) emptyBtn.addEventListener('click', () => openOnboardingModal(user));
        return;
      }

      containerEl.innerHTML = items.map((item, idx) => `
        <article class="bento-card">
          <div>
            <div class="bento-card-head">
              <span class="bento-index-num">N.º ${String(idx + 1).padStart(2, '0')}</span>
              <span class="bento-tag-mono">${item.tag}</span>
            </div>
            <div class="bento-preview">${buildBentoPreviewHtml(item)}</div>
            <h3>${item.title}</h3>
            <p>${item.subtitle}</p>
          </div>
          <div class="bento-card-actions">
            <span class="bento-level-label">${item.levelLabel}</span>
            <div style="display:flex;align-items:center;gap:12px;">
              ${item.secondaryHref ? `<a href="${item.secondaryHref}" class="bento-secondary-link">${item.secondaryLabel}</a>` : ''}
              <a href="${item.href}" class="bento-open-link">Abrir →</a>
            </div>
          </div>
        </article>
      `).join('');
    };

    if (filterBarEl) {
      filterBarEl.querySelectorAll('.mat-filter-chip').forEach(btn => {
        btn.onclick = () => {
          activeFilter = btn.dataset.matFilter || 'all';
          filterBarEl.querySelectorAll('.mat-filter-chip').forEach(b =>
            b.classList.toggle('active', b === btn)
          );
          draw();
        };
      });
    }

    draw();
  }

  /* ---- Selector de Horarios en 3 Columnas ---- */
  function syncTimelineSelectionHighlight(selectedSlot, durationMinutes) {
    if (!schedTimelineList) return;
    const chips = schedTimelineList.querySelectorAll('.sched-chip.available');
    const selectedStartMin = selectedSlot ? timeToMinutes(selectedSlot.start) : -1;
    const secondHourStr = (selectedSlot && durationMinutes === 120)
      ? minutesToTimeStr(selectedStartMin + 60)
      : null;

    chips.forEach(chip => {
      const id = chip.dataset.availId;
      const chipStart = chip.dataset.startTime;
      const isPrimary = !!(selectedSlot && id === selectedSlot.id);
      const isSecondHour = !!(secondHourStr && chipStart === secondHourStr);
      chip.classList.toggle('selected', isPrimary);
      chip.classList.toggle('selected-ext', isSecondHour);

      const statusSpan = chip.querySelector('.sched-chip-status');
      if (statusSpan) {
        if (isPrimary) {
          statusSpan.textContent = durationMinutes === 120 ? '✓ 1ª hora' : '✓ Seleccionado';
        } else if (isSecondHour) {
          statusSpan.textContent = '✓ 2ª hora incluida';
        } else {
          statusSpan.textContent = chip.dataset.defaultLabel || 'Disponible';
        }
      }
    });
  }

  function populateBookingPanel(slot, draftOverrides = null) {
    if (!bookingSummaryPanel || !zoomBookingForm) return;
    activeSlot = slot;
    lastCreatedBooking = null;

    const user = getCurrentUser();

    if (zoomConfirmation) zoomConfirmation.style.display = 'none';
    if (!slot) {
      const monday = getWeekMonday(weekOffset);
      const dateObj = new Date(monday);
      dateObj.setDate(monday.getDate() + (selectedDayOffset - 1));
      if (zoomSlotSummary) {
        zoomSlotSummary.textContent = `${DAY_NAMES_FULL[selectedDayOffset]} ${dateObj.getDate()} ${MONTHS_ES[dateObj.getMonth()]} · Sin libres`;
      }
      zoomBookingForm.style.display = 'none';
      if (bookingEmptyState) bookingEmptyState.style.display = 'block';
      syncTimelineSelectionHighlight(null, 60);
      return;
    }

    if (bookingEmptyState) bookingEmptyState.style.display = 'none';
    zoomBookingForm.style.display = 'flex';

    // Reset manual form inputs when switching slots (unless restoring a draft)
    if (!draftOverrides) {
      if (parentEmailInput) parentEmailInput.value = '';
      if (studentNotesInput) studentNotesInput.value = '';
      if (studentAddressInput) studentAddressInput.value = '';
    } else {
      if (parentEmailInput && draftOverrides.parentEmail) parentEmailInput.value = draftOverrides.parentEmail;
      if (studentNotesInput && draftOverrides.notes) studentNotesInput.value = draftOverrides.notes;
    }

    // Materias del alumno
    if (studentSubjectInput) {
      const defaultSubjects = [
        'Programación 1 (Pascal / Python / C / Pseudocódigo)',
        'Programación 2 / EDA / Algoritmos (C++ / Java / C#)',
        'Programación 3 y 4 / POO / Avanzada (.NET / Java / PHP)',
        'Desarrollo Web (HTML / CSS / JS / React / Node)',
        'Bases de Datos (SQL / T-SQL / NoSQL)',
        'Otro / Consulta de Obligatorio'
      ];
      const userSubs = user && Array.isArray(user.subjects) ? user.subjects.filter(Boolean) : [];
      const listToUse = userSubs.length > 0 ? userSubs : defaultSubjects;
      studentSubjectInput.innerHTML = listToUse.map(s => `<option value="${s}">${s}</option>`).join('');
      if (draftOverrides && draftOverrides.subject && listToUse.includes(draftOverrides.subject)) {
        studentSubjectInput.value = draftOverrides.subject;
      }
    }

    // Modalidades permitidas según reglas reales
    const rawMods = Array.isArray(slot.allowedModalities) && slot.allowedModalities.length
      ? slot.allowedModalities
      : [{ value: 'Clases Online (Zoom)', label: '💻 Clases Online (Zoom · $500/h)' }];

    const canDomicilio2h = slot.canDomicilio2h !== false && slot.has1hBeforeFree !== false && slot.canExtend2h && slot.has1hAfter2hFree !== false;
    const canDomicilio1h = slot.canDomicilio1h !== false && slot.has1hBeforeFree !== false && slot.has1hAfter1hFree !== false;
    const canDomicilio = canDomicilio2h || canDomicilio1h;

    let domicilioBlockedReason = slot.domicilioBlockedReason || '';
    const mods = rawMods.filter(m => {
      const isDom = m.value.includes('domicilio') && !m.value.includes('mi domicilio');
      if (isDom && !canDomicilio) {
        domicilioBlockedReason = '🚗 A domicilio no disponible aquí: requiere 1 hora libre antes y 1 hora libre después.';
        return false;
      }
      return true;
    });

    if (studentModality) {
      studentModality.innerHTML = mods.map(m => `<option value="${m.value}">${m.label}</option>`).join('');
      if (draftOverrides && draftOverrides.modality && mods.some(m => m.value === draftOverrides.modality)) {
        studentModality.value = draftOverrides.modality;
      } else if (modalityFilter !== 'all') {
        const matched = mods.find(m =>
          modalityFilter === 'zoom' ? m.value.includes('Zoom')
          : modalityFilter === 'presencial' ? m.value.includes('mi domicilio')
          : (m.value.includes('domicilio') && !m.value.includes('mi domicilio'))
        );
        if (matched) studentModality.value = matched.value;
      }
    }

    if (modalityCardsGroup) {
      const modMeta = (value) => {
        if (value.includes('Zoom')) return { title: 'Online por Zoom', sub: 'Enlace automático al instante', price: '$500/h' };
        if (value.includes('mi domicilio')) return { title: 'Presencial en mi domicilio', sub: 'La Blanqueada · Montevideo', price: '$600/h' };
        return { title: 'A domicilio', sub: 'Voy a tu casa · mín. 2 h', price: '$750/h' };
      };
      modalityCardsGroup.innerHTML = mods.map(m => {
        const meta = modMeta(m.value);
        return `
          <button type="button" class="mod-choice-card" data-mod-value="${m.value}">
            <div>
              <div class="mod-choice-title">${meta.title}</div>
              <div class="mod-choice-sub">${meta.sub}</div>
            </div>
            <span class="mod-choice-price">${meta.price}</span>
          </button>
        `;
      }).join('');
    }

    editingAddress = !(user && user.address && user.address.trim());
    if (draftOverrides && draftOverrides.studentAddress && user && draftOverrides.studentAddress !== (user.address || '')) {
      editingAddress = true;
    }

    let pendingDurationOverride = draftOverrides ? Number(draftOverrides.durationMinutes) : null;

    const syncPanelState = () => {
      const mod = studentModality ? studentModality.value : 'Clases Online (Zoom)';
      const isDomicilio = mod.includes('domicilio') && !mod.includes('mi domicilio');

      if (studentDuration) {
        const opt1h = studentDuration.querySelector('option[value="60"]');
        const opt2h = studentDuration.querySelector('option[value="120"]');
        const allow2h = isDomicilio ? canDomicilio2h : slot.canExtend2h;
        if (opt2h) opt2h.disabled = !allow2h;
        if (opt1h) opt1h.disabled = isDomicilio && canDomicilio2h;

        if (pendingDurationOverride) {
          if (pendingDurationOverride === 120 && allow2h) {
            studentDuration.value = '120';
          } else if (pendingDurationOverride === 60 && !(isDomicilio && canDomicilio2h)) {
            studentDuration.value = '60';
          }
          pendingDurationOverride = null;
        }

        if (isDomicilio && canDomicilio2h) {
          studentDuration.value = '120';
        } else if (!allow2h) {
          studentDuration.value = '60';
        }
      }

      const dur = studentDuration ? Number(studentDuration.value) : 60;

      if (durationSegmented && studentDuration) {
        const opt1h = studentDuration.querySelector('option[value="60"]');
        const opt2h = studentDuration.querySelector('option[value="120"]');
        durationSegmented.querySelectorAll('.dur-seg-btn').forEach(btn => {
          const val = btn.dataset.dur;
          btn.classList.toggle('active', Number(val) === dur);
          btn.disabled = val === '60' ? !!(opt1h && opt1h.disabled) : !!(opt2h && opt2h.disabled);
        });
      }

      if (modalityCardsGroup) {
        modalityCardsGroup.querySelectorAll('.mod-choice-card').forEach(card => {
          card.classList.toggle('active', card.dataset.modValue === mod);
        });
      }

      const startMin = timeToMinutes(slot.start);
      const endStr = dur === 120 ? minutesToTimeStr(startMin + 120) : slot.end;
      if (zoomSlotSummary) {
        zoomSlotSummary.textContent = `${slot.day} ${slot.dateNum} ${slot.monthLabel} · ${slot.start} a ${endStr}`;
      }

      if (modalityScheduleNote) {
        if (domicilioBlockedReason) {
          modalityScheduleNote.textContent = domicilioBlockedReason;
        } else if (slot.isSummerSlot) {
          modalityScheduleNote.textContent = '☀️ Verano (hasta 1 de marzo): disponible Zoom y A domicilio.';
        } else if (isDomicilio) {
          modalityScheduleNote.textContent = 'A domicilio requiere mínimo 2 horas por encuentro ($1.500) y 1h libre antes/después.';
        } else {
          modalityScheduleNote.textContent = slot.canExtend2h
            ? 'Podés elegir 1 hora o extender a 2 horas seguidas.'
            : 'Máximo 1 hora disponible en esta franja.';
        }
      }

      // Total estimado
      const unitRate = mod.includes('Zoom') ? 500 : mod.includes('mi domicilio') ? 600 : 750;
      const hoursCount = dur / 60;
      const totalUyu = unitRate * hoursCount;
      if (bookingPriceLine) {
        bookingPriceLine.textContent = `${hoursCount} h × ${formatUYU(unitRate)} UYU`;
      }
      if (bookingTotalAmount) {
        bookingTotalAmount.textContent = formatUYU(totalUyu);
      }

      // Usuario logueado vs visitante sin sesión (mantener .required siempre alineado a style.display)
      if (!user) {
        if (bookingUserSummary) bookingUserSummary.style.display = 'none';
        if (bookingGuestHint) bookingGuestHint.style.display = 'block';
        if (bookingContactWrap) bookingContactWrap.style.display = 'none';
        if (studentEmailInput) studentEmailInput.required = false;
        if (studentPhoneInput) studentPhoneInput.required = false;

        if (bookingAddressWrap) bookingAddressWrap.style.display = isDomicilio ? 'block' : 'none';
        if (bookingSavedAddressRow) bookingSavedAddressRow.style.display = 'none';
        if (bookingAddressInputGroup) bookingAddressInputGroup.style.display = isDomicilio ? 'block' : 'none';
        if (studentAddressInput) {
          studentAddressInput.required = isDomicilio;
          if (draftOverrides && draftOverrides.studentAddress && !studentAddressInput.value) {
            studentAddressInput.value = draftOverrides.studentAddress;
          }
        }
      } else {
        if (bookingGuestHint) bookingGuestHint.style.display = 'none';
        const hasEmail = !!(user.email && user.email.trim());
        const hasPhone = !!(user.phone && user.phone.trim());
        if (bookingUserSummary) {
          const parts = [user.name];
          if (hasEmail) parts.push(user.email);
          if (hasPhone) parts.push(`📱 ${user.phone}`);
          bookingUserSummary.textContent = `Reservando como: ${parts.join(' · ')}`;
          bookingUserSummary.style.display = 'block';
        }
        if (bookingContactWrap && bookingEmailGroup && bookingPhoneGroup && studentEmailInput && studentPhoneInput) {
          bookingEmailGroup.style.display = hasEmail ? 'none' : 'block';
          bookingPhoneGroup.style.display = hasPhone ? 'none' : 'block';
          studentEmailInput.required = !hasEmail;
          studentPhoneInput.required = !hasPhone;
          studentEmailInput.value = hasEmail ? user.email : '';
          studentPhoneInput.value = hasPhone ? user.phone : '';
          bookingContactWrap.style.display = (!hasEmail || !hasPhone) ? 'grid' : 'none';
        }
        if (bookingAddressWrap) {
          bookingAddressWrap.style.display = isDomicilio ? 'block' : 'none';
          const hasSaved = Boolean(user.address && user.address.trim());
          const showInput = !hasSaved || editingAddress;
          if (bookingSavedAddressRow) bookingSavedAddressRow.style.display = (isDomicilio && !showInput) ? 'flex' : 'none';
          if (savedAddressText && hasSaved) savedAddressText.textContent = user.address;
          if (bookingAddressInputGroup) bookingAddressInputGroup.style.display = (isDomicilio && showInput) ? 'block' : 'none';
          if (studentAddressInput) {
            studentAddressInput.required = isDomicilio && showInput;
            if (draftOverrides && draftOverrides.studentAddress && !studentAddressInput.value) {
              studentAddressInput.value = draftOverrides.studentAddress;
            } else if (hasSaved && editingAddress && !studentAddressInput.value) {
              studentAddressInput.value = user.address;
            }
          }
        }
      }

      syncTimelineSelectionHighlight(slot, dur);
    };

    if (durationSegmented && studentDuration) {
      durationSegmented.querySelectorAll('.dur-seg-btn').forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          studentDuration.value = btn.dataset.dur;
          syncPanelState();
        };
      });
    }

    if (modalityCardsGroup && studentModality) {
      modalityCardsGroup.querySelectorAll('.mod-choice-card').forEach(card => {
        card.onclick = () => {
          studentModality.value = card.dataset.modValue;
          syncPanelState();
        };
      });
    }

    if (changeAddressBtn) {
      changeAddressBtn.onclick = () => {
        editingAddress = true;
        syncPanelState();
        if (studentAddressInput) {
          studentAddressInput.focus();
          studentAddressInput.select();
        }
      };
    }

    if (studentModality) studentModality.onchange = syncPanelState;
    if (studentDuration) studentDuration.onchange = syncPanelState;
    syncPanelState();
  }

  function renderCalendar() {
    if (!schedDaysList || !schedTimelineList) return;

    const monday = getWeekMonday(weekOffset);
    const saturday = new Date(monday);
    saturday.setDate(monday.getDate() + 5);

    if (calWeekLabel) {
      calWeekLabel.textContent = `${monday.getDate()} ${MONTHS_ES[monday.getMonth()]} – ${saturday.getDate()} ${MONTHS_ES[saturday.getMonth()]} ${saturday.getFullYear()}`;
    }

    const daySchedules = [1, 2, 3, 4, 5, 6].map(d => computeDaySchedule(weekOffset, d));

    // En la primera carga de semana 0, si el día actual no tiene libres, saltar al próximo día libre de esa semana
    if (weekOffset === 0 && !hasUserPickedDay) {
      const currDaySched = daySchedules.find(ds => ds.dayOffset === selectedDayOffset);
      if (currDaySched && currDaySched.availableSlots.length === 0) {
        const firstFree = daySchedules.find(ds => ds.dayOffset >= selectedDayOffset && ds.availableSlots.length > 0)
          || daySchedules.find(ds => ds.availableSlots.length > 0);
        if (firstFree) selectedDayOffset = firstFree.dayOffset;
      }
    }

    const todayStr = new Date().toDateString();

    // Columna 1: Tarjetas de día con barra de disponibilidad
    schedDaysList.innerHTML = daySchedules.map(ds => {
      const isToday = ds.dateObj.toDateString() === todayStr;
      const isActive = ds.dayOffset === selectedDayOffset;
      const matchingCount = ds.availableSlots.filter(s => slotMatchesFilter(s, modalityFilter)).length;
      const freeCount = modalityFilter === 'all' ? ds.availableSlots.length : matchingCount;
      const pct = ds.totalTemplateCount > 0 ? Math.round((freeCount / ds.totalTemplateCount) * 100) : 0;

      return `
        <button type="button" class="sched-day-card ${isActive ? 'active' : ''}" data-day-offset="${ds.dayOffset}">
          <div class="sched-day-left">
            <span class="sched-day-dom">${ds.dateObj.getDate()}</span>
            <div>
              <span class="sched-day-name">${ds.dayName}</span>
              <span class="sched-day-sub">${isToday ? 'Hoy' : MONTHS_ES[ds.dateObj.getMonth()]}</span>
            </div>
          </div>
          <div class="sched-day-right">
            <span class="sched-day-free-lbl">${freeCount} ${freeCount === 1 ? 'libre' : 'libres'}</span>
            <div class="sched-occ-track">
              <div class="sched-occ-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
        </button>
      `;
    }).join('');

    schedDaysList.querySelectorAll('.sched-day-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedDayOffset = Number(btn.dataset.dayOffset);
        hasUserPickedDay = true;
        activeSlot = null;
        renderCalendar();
      });
    });

    const activeDay = daySchedules.find(ds => ds.dayOffset === selectedDayOffset) || daySchedules[0];

    if (schedDayAvailabilitySummary) {
      const count = activeDay.availableSlots.length;
      schedDayAvailabilitySummary.textContent = count > 0
        ? `${activeDay.dayName}: ${count} ${count === 1 ? 'horario libre' : 'horarios libres'} para reservar.`
        : `${activeDay.dayName}: sin horarios disponibles online.`;
    }

    if (schedTimelineHeading) {
      schedTimelineHeading.textContent = `02 · ${activeDay.dayName} ${activeDay.dateObj.getDate()} ${MONTHS_ES[activeDay.dateObj.getMonth()]}`;
    }
    if (schedTimelineSub) {
      schedTimelineSub.textContent = activeDay.summer
        ? 'Horario extendido de verano (10:00–18:00 habilitado)'
        : activeDay.dayOffset === 6
          ? 'Sábados: 07:00 a 22:00 (Zoom y A domicilio)'
          : 'Lunes a Viernes: 07:00–10:00 y 18:00–23:00';
    }

    // Columna 2: Línea de tiempo de fichas horarias
    const availMap = new Map();
    schedTimelineList.innerHTML = activeDay.timelineItems.map(item => {
      if (item.kind === 'past') {
        return `
          <div class="sched-slot-row">
            <span class="sched-hour-label">${item.start}</span>
            <div class="sched-chip past" title="${activeDay.dayName} ${item.start}–${item.end}"></div>
          </div>
        `;
      }
      if (item.kind === 'booked') {
        return `
          <div class="sched-slot-row">
            <span class="sched-hour-label">${item.start}</span>
            <div class="sched-chip booked">
              <span class="sched-chip-main">${item.title}</span>
              <span class="mono" style="font-size:0.75rem;">${item.start}–${item.end}</span>
            </div>
          </div>
        `;
      }
      if (item.kind === 'mine') {
        return `
          <div class="sched-slot-row">
            <span class="sched-hour-label">${item.start}</span>
            <button type="button" class="sched-chip mine" data-go-classes="true">
              <span class="sched-chip-main">✓ ${item.title}</span>
              <span class="mono" style="font-size:0.75rem;">${item.start}–${item.end} · Ver</span>
            </button>
          </div>
        `;
      }
      if (item.kind === 'whatsapp') {
        return `
          <div class="sched-slot-row">
            <span class="sched-hour-label">${item.start}</span>
            <a href="${item.waUrl}" target="_blank" rel="noopener" class="sched-chip whatsapp">
              <span class="sched-chip-main">Solicitar por WhatsApp (&lt; 1 h)</span>
              <span class="mono" style="font-size:0.75rem;">${item.start}–${item.end}</span>
            </a>
          </div>
        `;
      }

      const slot = item.slot;
      availMap.set(slot.id, slot);
      const dimmed = !slotMatchesFilter(slot, modalityFilter);
      const defaultLbl = slot.isSummerSlot ? 'Verano · Disponible' : 'Disponible';
      const modIcons = slot.effectiveModalities.map(m => {
        if (m.value.includes('Zoom')) return '<span class="sched-chip-pill">Zoom</span>';
        if (m.value.includes('mi domicilio')) return '<span class="sched-chip-pill">Presencial</span>';
        return '<span class="sched-chip-pill">Domicilio</span>';
      }).join('');

      return `
        <div class="sched-slot-row">
          <span class="sched-hour-label">${slot.start}</span>
          <button
            type="button"
            class="sched-chip available ${dimmed ? 'dimmed' : ''}"
            data-avail-id="${slot.id}"
            data-start-time="${slot.start}"
            data-default-label="${defaultLbl}"
          >
            <span class="sched-chip-main">
              <span class="sched-chip-status">${defaultLbl}</span>
              <span class="mono" style="font-size:0.76rem; opacity:0.85;">${slot.start}–${slot.end}</span>
            </span>
            <span class="sched-chip-icons">${modIcons}</span>
          </button>
        </div>
      `;
    }).join('');

    schedTimelineList.querySelectorAll('.sched-chip.available').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = availMap.get(btn.dataset.availId);
        if (chosen) {
          populateBookingPanel(chosen);
          if (window.innerWidth <= 1120 && bookingSummaryPanel) {
            bookingSummaryPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      });
    });

    schedTimelineList.querySelectorAll('.sched-chip.mine').forEach(btn => {
      btn.addEventListener('click', () => {
        if (getCurrentUser()) {
          switchWorkspaceView('classes');
        }
      });
    });

    // Asegurar que haya un slot seleccionado válido en este día
    let slotToSelect = activeSlot && availMap.get(activeSlot.id) ? availMap.get(activeSlot.id) : null;
    if (!slotToSelect) {
      slotToSelect = activeDay.availableSlots.find(s => slotMatchesFilter(s, modalityFilter))
        || activeDay.availableSlots[0]
        || null;
    }

    if (zoomConfirmation && zoomConfirmation.style.display === 'block') {
      // Mantener confirmación visible hasta que el usuario cambie de slot/día o pulse "Reservar otro horario"
    } else {
      populateBookingPanel(slotToSelect);
    }
  }

  /* ---- Mis Clases (Tarjetas con cuenta regresiva) ---- */
  function formatCountdownBadge(startISO) {
    const diffMs = new Date(startISO).getTime() - Date.now();
    if (diffMs <= 0) return { label: 'Finalizada', isPast: true };
    const totalMin = Math.floor(diffMs / 60000);
    if (totalMin < 60) return { label: `En ${totalMin} min`, isPast: false };
    const totalHours = Math.floor(totalMin / 60);
    if (totalHours < 24) return { label: `Hoy · en ${totalHours} h`, isPast: false };
    const days = Math.floor(totalHours / 24);
    return { label: `En ${days} ${days === 1 ? 'día' : 'días'}`, isPast: false };
  }

  function renderNextClassBanner() {
    if (!wsNextClassBanner) return;
    const user = getCurrentUser();
    if (!user) return;
    const nowMs = Date.now();
    const upcoming = bookings
      .filter(b => b.userEmail === user.email && new Date(b.endISO).getTime() > nowMs)
      .sort((a, b) => new Date(a.startISO).getTime() - new Date(b.startISO).getTime())[0];

    if (!upcoming) {
      wsNextClassBanner.innerHTML = `
        <div>
          <strong style="display: block; font-size: 1rem; color: var(--accent-primary);">Todavía no tenés clases agendadas</strong>
          <span style="font-size: 0.86rem; color: var(--text-secondary);">Consultá los horarios disponibles esta semana y reservá en 1 minuto.</span>
        </div>
        <button type="button" class="btn btn-teal btn-sm" id="wsBannerReserveBtn">📅 Reservar clase ahora</button>
      `;
      document.getElementById('wsBannerReserveBtn')?.addEventListener('click', () => switchWorkspaceView('calendar'));
      return;
    }

    const countdown = formatCountdownBadge(upcoming.startISO);
    const isZoom = (upcoming.modality || '').includes('Zoom') && upcoming.zoom?.joinUrl;

    wsNextClassBanner.innerHTML = `
      <div>
        <span class="class-countdown-badge" style="margin-bottom: 6px; display: inline-block;">Próxima clase · ${countdown.label}</span>
        <strong style="display: block; font-size: 1.02rem; color: var(--accent-primary);">
          ${formatBookingDate(upcoming)} ${upcoming.start}–${upcoming.end} · ${upcoming.subject}
        </strong>
        <span style="font-size: 0.84rem; color: var(--text-secondary);">
          ${upcoming.modality || 'Clases Online (Zoom)'}${upcoming.studentAddress ? ` · 📍 ${upcoming.studentAddress}` : ''}
        </span>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${isZoom ? `<a href="${upcoming.zoom.joinUrl}" target="_blank" rel="noopener" class="btn btn-teal btn-sm">Entrar a Zoom</a>` : ''}
        <button type="button" class="btn btn-secondary btn-sm" id="wsBannerClassesBtn">Ver Mis clases</button>
      </div>
    `;
    document.getElementById('wsBannerClassesBtn')?.addEventListener('click', () => switchWorkspaceView('classes'));
  }

  function renderBookings() {
    renderNextClassBanner();
    const user = getCurrentUser();
    if (!bookingsList || !bookingsAuthHint) return;

    if (!user) {
      if (wsClassesCount) wsClassesCount.textContent = '0';
      bookingsAuthHint.textContent = 'Iniciá sesión para gestionar tus clases reservadas.';
      bookingsList.innerHTML = '';
      return;
    }

    bookingsAuthHint.textContent = `Sesión activa: ${user.name}${user.email ? ` (${user.email})` : ''}`;
    const userBookings = bookings
      .filter(b => b.userEmail === user.email)
      .sort((a, b) => {
        const ta = getBookingStartDate(a)?.getTime() ?? Infinity;
        const tb = getBookingStartDate(b)?.getTime() ?? Infinity;
        return ta - tb;
      });
    if (wsClassesCount) wsClassesCount.textContent = String(userBookings.length);

    if (userBookings.length === 0) {
      bookingsList.innerHTML = `
        <div class="launcher-empty-state">
          <p style="margin: 0 0 12px;">Aún no tenés reservas confirmadas.</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyBookingsReserveBtn">Elegir un horario</button>
        </div>
      `;
      document.getElementById('emptyBookingsReserveBtn')?.addEventListener('click', () => switchWorkspaceView('calendar'));
      return;
    }

    bookingsList.innerHTML = userBookings.map(b => {
      const countdown = formatCountdownBadge(b.startISO);
      const isZoom = (b.modality || 'Zoom').includes('Zoom') && b.zoom && b.zoom.joinUrl;
      return `
        <article class="class-booking-card">
          <div>
            <div class="class-booking-top">
              <div>
                <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--accent-teal); font-weight: 700;">
                  ${formatBookingDate(b)} · ${b.start}–${b.end} (${b.durationMinutes || 60} min)
                </div>
                <h3 style="font-size: 1.05rem; margin-top: 4px;">${b.subject}</h3>
              </div>
              <span class="class-countdown-badge ${countdown.isPast ? 'is-past' : ''}">${countdown.label}</span>
            </div>

            <div class="class-booking-meta" style="margin-top: 10px;">
              <div><strong>Modalidad:</strong> ${b.modality || 'Clases Online (Zoom)'}</div>
              ${b.studentAddress ? `<div><strong>Dirección:</strong> 📍 ${b.studentAddress}</div>` : ''}
              ${isZoom ? `<div class="mono" style="font-size: 0.78rem;">Zoom ID: ${b.zoom.meetingId} · Código: ${b.zoom.passcode}</div>` : ''}
            </div>
          </div>

          <div class="class-booking-actions">
            ${isZoom ? `<a href="${b.zoom.joinUrl}" target="_blank" rel="noopener" class="btn btn-teal btn-sm">Entrar a Zoom</a>` : ''}
            ${isZoom ? `<button type="button" class="btn btn-secondary btn-sm" data-copy-booking-id="${b.id}">Copiar enlace</button>` : ''}
            <button type="button" class="btn btn-secondary btn-sm" data-ics-id="${b.id}">.ics</button>
            <button type="button" class="btn btn-ghost btn-sm" data-cancel-id="${b.id}" style="color: var(--danger); margin-left: auto;">Cancelar</button>
          </div>
        </article>
      `;
    }).join('');

    bookingsList.querySelectorAll('button[data-ics-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = bookings.find(item => item.id === btn.dataset.icsId);
        if (b) downloadICSFile(b);
      });
    });

    bookingsList.querySelectorAll('button[data-copy-booking-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const b = bookings.find(item => item.id === btn.dataset.copyBookingId);
        if (!b || !b.zoom?.joinUrl) return;
        try {
          await navigator.clipboard.writeText(b.zoom.joinUrl);
          btn.textContent = '¡Copiado!';
          setTimeout(() => { btn.textContent = 'Copiar enlace'; }, 1600);
        } catch {
          btn.textContent = 'Enlace arriba';
        }
      });
    });

    bookingsList.querySelectorAll('button[data-cancel-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.cancelId;
        const b = bookings.find(item => item.id === id);
        if (!b) return;

        const diffMs = new Date(b.startISO).getTime() - Date.now();
        const lateCancel = diffMs < 60 * 60 * 1000;
        const msg = lateCancel
          ? 'Falta menos de 1 hora para tu clase. Según la política de suspensión, las cancelaciones dentro de la última hora se computan como clase dictada.\n\n¿Deseas cancelar igualmente?'
          : `¿Confirmás cancelar la clase del ${formatBookingDate(b)} ${b.start}–${b.end}? Se liberará el horario y se enviará aviso por correo.`;

        if (!window.confirm(msg)) return;

        btn.disabled = true;
        btn.textContent = 'Cancelando...';

        if (typeof ZOOM_APPS_SCRIPT_URL === 'string' && ZOOM_APPS_SCRIPT_URL.trim()) {
          try {
            const numericId = b.zoom?.numericId || String(b.zoom?.meetingId || '').replace(/\s+/g, '');
            await fetch(ZOOM_APPS_SCRIPT_URL.trim(), {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({
                action: 'cancel',
                calendarEventId: b.calendarEventId || '',
                meetingNumericId: numericId,
                studentName: b.studentName,
                studentEmail: b.studentEmail,
                parentEmail: b.parentEmail || '',
                modality: b.modality || '',
                subject: b.subject || '',
                startTime: b.startISO,
                lateCancel
              })
            });
          } catch {
            // Continuar con cancelación local
          }
        }

        slots = slots.filter(s => s.id !== b.slotId);
        bookings = bookings.filter(item => item.id !== id);
        saveState(STORAGE_KEYS.SLOTS, slots);
        saveState(STORAGE_KEYS.BOOKINGS, bookings);
        renderCalendar();
        renderHeroHeatmap();
        renderBookings();
      });
    });
  }

  /* ---- Workspace Switching & Logged-in View ---- */
  function switchWorkspaceView(viewName) {
    document.querySelectorAll('[data-ws-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.wsView === viewName);
    });
    document.querySelectorAll('.ws-panel').forEach(panel => {
      panel.style.display = panel.id === `ws-${viewName}` ? 'block' : 'none';
    });
  }

  function bindDynamicSidebarActions() {
    document.querySelectorAll('[data-ws-view]').forEach(btn => {
      btn.onclick = () => switchWorkspaceView(btn.dataset.wsView);
    });
    const editProfileBtn = document.getElementById('editAcademicProfileBtn');
    if (editProfileBtn) {
      editProfileBtn.onclick = () => {
        const current = getCurrentUser();
        if (current) openOnboardingModal(current);
      };
    }
  }

  function renderLauncherTopNav(user) {
    const navEl = document.getElementById('launcherNavPills');
    if (!navEl || typeof MENU_CONFIG === 'undefined') return;
    const allowedCourses = typeof getUserAllowedCourseIds === 'function' ? getUserAllowedCourseIds(user) : null;
    const navItems = MENU_CONFIG.sidebarNav.filter(item => {
      if (item.action === 'edit-profile') return false;
      if (!item.courses || allowedCourses === null) return true;
      return item.courses.some(c => allowedCourses.includes(c));
    });

    navEl.innerHTML = navItems.map(item => {
      if (item.wsView) {
        return `<button type="button" class="launcher-pill ${item.wsView === 'overview' ? 'active' : ''}" data-ws-view="${item.wsView}">${item.icon} ${item.label}</button>`;
      }
      return `<a href="${item.href}" class="launcher-pill">${item.icon} ${item.label}</a>`;
    }).join('');
  }

  function applyHashToWorkspace(user) {
    const h = window.location.hash;
    if (h === '#horarios') {
      switchWorkspaceView('calendar');
    } else if (h === '#mis-clases') {
      switchWorkspaceView('classes');
    } else if (h === '#materiales-ws' || h === '#materiales') {
      switchWorkspaceView('materials');
    } else if (h === '#resumen') {
      switchWorkspaceView('overview');
    } else if (h === '#perfil' || !user.onboardingDone) {
      if (!pendingBookingDraft) openOnboardingModal(user);
    }
  }

  function syncLoggedInView() {
    const user = getCurrentUser();
    if (!publicLanding || !studentWorkspace) return;

    renderDynamicMenus();
    if (user) renderLauncherTopNav(user);
    bindDynamicSidebarActions();

    if (user) {
      publicLanding.style.display = 'none';
      studentWorkspace.style.display = 'block';
      if (wsCalendarMount && calendarModule && calendarModule.parentElement !== wsCalendarMount) {
        wsCalendarMount.appendChild(calendarModule);
      }

      if (sidebarUserName) sidebarUserName.textContent = user.name;
      if (sidebarUserMeta && wsAcademicSummary) {
        if (user.institute && user.career) {
          sidebarUserMeta.textContent = `${user.institute} · ${user.career}`;
          wsAcademicSummary.textContent = `Estudiando ${user.career} en ${user.institute}.`;
        } else {
          sidebarUserMeta.textContent = 'Tu espacio de estudio';
          wsAcademicSummary.textContent = 'Configurá tu instituto, carrera y materias para personalizar tus recursos.';
        }
      }
      if (wsWelcomeHeading) wsWelcomeHeading.textContent = `¡Hola, ${user.name.split(' ')[0]}!`;

      const subs = Array.isArray(user.subjects) ? user.subjects : [];
      if (wsSubjectsTags) {
        wsSubjectsTags.innerHTML = subs.length
          ? subs.map(s => `<span class="tag">${s}</span>`).join('')
          : `<span class="tag">Sin materias seleccionadas</span>`;
      }

      const allowedCourseIds = getUserAllowedCourseIds(user) || [];
      renderMaterialsBento(document.getElementById('wsAppsGrid'), null, allowedCourseIds.length ? allowedCourseIds : []);
      renderMaterialsBento(document.getElementById('wsMaterialsBento'), document.getElementById('wsMatFilters'), null);

      applyHashToWorkspace(user);
    } else {
      publicLanding.style.display = 'block';
      studentWorkspace.style.display = 'none';
      if (publicCalendarMount && calendarModule && calendarModule.parentElement !== publicCalendarMount) {
        publicCalendarMount.appendChild(calendarModule);
      }
    }
  }

  /* ---- Onboarding Modal ---- */
  function populateCareersForInstitute(inst, selectedCareer = '') {
    if (!onbCareer) return;
    const careers = INSTITUTES_DATA[inst] || ['General'];
    onbCareer.innerHTML = careers.map(c => `<option value="${c}" ${c === selectedCareer ? 'selected' : ''}>${c}</option>`).join('');
  }

  function openOnboardingModal(user) {
    if (!onboardingModal || !onbInstitute || !onboardingSubjectsGroup) return;
    const institutes = Object.keys(INSTITUTES_DATA);
    const currentInst = user?.institute && INSTITUTES_DATA[user.institute] ? user.institute : institutes[0];
    onbInstitute.innerHTML = institutes.map(inst => `<option value="${inst}" ${inst === currentInst ? 'selected' : ''}>${inst}</option>`).join('');
    populateCareersForInstitute(currentInst, user?.career || '');

    const selectedSubs = new Set(user?.subjects || []);
    onboardingSubjectsGroup.innerHTML = SUBJECTS_LIST.map(sub => `
      <label class="chip-option">
        <input type="checkbox" value="${sub}" ${selectedSubs.has(sub) ? 'checked' : ''} />
        <span>${sub}</span>
      </label>
    `).join('');

    onboardingModal.classList.add('open');
  }

  function renderAuthHeader() {
    const user = getCurrentUser();
    if (!authHeaderArea) return;

    if (user) {
      authHeaderArea.innerHTML = `
        <span class="user-pill">
          <span>👤 ${user.name.split(' ')[0]}</span>
          <button type="button" id="logoutBtn" style="background:none;border:none;color:var(--text-secondary);cursor:pointer;font-size:0.78rem;padding:0 2px;" title="Cerrar sesión">Salir</button>
        </span>
      `;
      document.getElementById('logoutBtn')?.addEventListener('click', () => {
        logoutUser();
        renderAuthHeader();
        syncLoggedInView();
        renderCalendar();
        renderBookings();
      });
    } else {
      authHeaderArea.innerHTML = `<button type="button" class="btn btn-ghost btn-sm" id="openAuthBtn">Iniciar sesión</button>`;
      document.getElementById('openAuthBtn')?.addEventListener('click', () => openAuthModal(null));
    }
  }

  /* ---- Auth Modal ---- */
  function openAuthModal(slotToBookAfter) {
    pendingSlotAfterAuth = slotToBookAfter;
    if (authContextNote) {
      authContextNote.textContent = slotToBookAfter
        ? `Iniciá sesión o creá tu usuario para confirmar tu clase del ${slotToBookAfter.day} (${slotToBookAfter.start}).`
        : 'Creá tu usuario o ingresá con tu cuenta para confirmar horarios y gestionar tus clases.';
    }
    if (authErrorMsg) authErrorMsg.style.display = 'none';
    if (registerForm) registerForm.reset();
    if (loginForm) loginForm.reset();
    if (authModal) authModal.classList.add('open');
  }

  function closeAuth() {
    if (authModal) authModal.classList.remove('open');
  }

  closeAuthModal?.addEventListener('click', closeAuth);
  authModal?.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuth();
  });

  document.querySelectorAll('[data-open-auth]').forEach(btn => {
    btn.addEventListener('click', () => openAuthModal(null));
  });

  document.querySelectorAll('[data-auth-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.authTab;
      document.querySelectorAll('[data-auth-tab]').forEach(t => t.classList.toggle('active', t.dataset.authTab === mode));
      if (registerForm) registerForm.style.display = mode === 'register' ? 'block' : 'none';
      if (loginForm) loginForm.style.display = mode === 'login' ? 'block' : 'none';
      if (authErrorMsg) authErrorMsg.style.display = 'none';
    });
  });

  function handleAuthSuccess(user) {
    closeAuth();
    let activeUser = user;

    if (pendingBookingDraft && pendingBookingDraft.studentAddress && !activeUser.address && typeof updateUserContact === 'function') {
      activeUser = updateUserContact(activeUser.id, {
        email: activeUser.email,
        phone: activeUser.phone,
        address: pendingBookingDraft.studentAddress
      }) || activeUser;
    }

    renderAuthHeader();
    syncLoggedInView();
    renderBookings();

    if (pendingBookingDraft) {
      const draft = pendingBookingDraft;
      pendingBookingDraft = null;
      pendingSlotAfterAuth = null;
      weekOffset = draft.weekOffset;
      selectedDayOffset = draft.dayOffset;
      hasUserPickedDay = true;
      switchWorkspaceView('calendar');
      renderCalendar();

      const daySched = computeDaySchedule(weekOffset, selectedDayOffset);
      const matchedSlot = daySched.availableSlots.find(s => s.id === draft.slotId) || daySched.availableSlots[0] || null;
      populateBookingPanel(matchedSlot, draft);
      if (bookingPostAuthBanner) bookingPostAuthBanner.style.display = 'block';
      bookingSummaryPanel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (pendingSlotAfterAuth) {
      const slot = pendingSlotAfterAuth;
      pendingSlotAfterAuth = null;
      switchWorkspaceView('calendar');
      renderCalendar();
      populateBookingPanel(slot);
    } else {
      renderCalendar();
    }
  }

  registerForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registerUser({
      name: document.getElementById('regName').value,
      email: document.getElementById('regEmail').value,
      phone: document.getElementById('regPhone')?.value || '',
      password: document.getElementById('regPassword').value,
      level: document.getElementById('regLevel').value
    });
    if (!res.ok) {
      authErrorMsg.textContent = res.error;
      authErrorMsg.style.display = 'block';
      return;
    }
    handleAuthSuccess(res.user);
  });

  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = loginUser({
      email: document.getElementById('loginEmail').value,
      password: document.getElementById('loginPassword').value
    });
    if (!res.ok) {
      authErrorMsg.textContent = res.error;
      authErrorMsg.style.display = 'block';
      return;
    }
    handleAuthSuccess(res.user);
  });

  // Google Sign-In
  const googleLoginBtn = document.getElementById('googleLoginBtn');
  const gSiContainer = document.getElementById('gSiButtonContainer');
  let googleInitialized = false;

  function initGoogleAuth() {
    if (googleInitialized) return true;
    if (!window.google?.accounts?.id || !GOOGLE_CLIENT_ID) return false;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID.trim(),
      callback: (response) => {
        const payload = decodeJwtPayload(response.credential);
        if (payload && payload.email) {
          const res = loginWithGoogleProfile({
            name: payload.name || payload.email.split('@')[0],
            email: payload.email,
            picture: payload.picture
          });
          if (res.ok) handleAuthSuccess(res.user);
        }
      }
    });

    if (gSiContainer && googleLoginBtn) {
      googleLoginBtn.style.display = 'none';
      gSiContainer.style.display = 'flex';
      gSiContainer.style.justifyContent = 'center';
      window.google.accounts.id.renderButton(gSiContainer, {
        theme: 'outline',
        size: 'large',
        width: 380,
        text: 'continue_with',
        locale: 'es'
      });
    }
    googleInitialized = true;
    return true;
  }

  googleLoginBtn?.addEventListener('click', () => {
    if (initGoogleAuth()) {
      window.google.accounts.id.prompt();
    } else if (authErrorMsg) {
      authErrorMsg.textContent = 'Cargando servicio de Google... intentá nuevamente en un segundo.';
      authErrorMsg.style.display = 'block';
    }
  });

  if (!initGoogleAuth()) {
    window.addEventListener('load', initGoogleAuth);
    const gisPoll = setInterval(() => {
      if (initGoogleAuth()) clearInterval(gisPoll);
    }, 300);
    setTimeout(() => clearInterval(gisPoll), 8000);
  }

  /* ---- Envío de Reserva en el Panel Fijo ---- */
  let isSubmittingBooking = false;
  zoomBookingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeSlot || isSubmittingBooking) return;

    const modality = studentModality ? studentModality.value : 'Clases Online (Zoom)';
    const isDomicilio = modality.includes('domicilio') && !modality.includes('mi domicilio');
    const durationMinutes = studentDuration ? Number(studentDuration.value) : 60;
    const subject = studentSubjectInput ? studentSubjectInput.value : 'Programación';
    const parentEmail = parentEmailInput ? parentEmailInput.value.trim().toLowerCase() : '';
    const notes = studentNotesInput ? studentNotesInput.value.trim() : '';

    let user = getCurrentUser();
    const typedAddress = studentAddressInput ? studentAddressInput.value.trim() : '';

    // Si no está logueado: validar dirección (si es A domicilio) y pedir login manteniendo la selección
    if (!user) {
      if (isDomicilio && !typedAddress) {
        studentAddressInput?.focus();
        return;
      }
      pendingBookingDraft = {
        weekOffset,
        dayOffset: selectedDayOffset,
        slotId: activeSlot.id,
        modality,
        durationMinutes,
        subject,
        parentEmail,
        notes,
        studentAddress: isDomicilio ? typedAddress : ''
      };
      openAuthModal(activeSlot);
      return;
    }

    if (bookingPostAuthBanner) bookingPostAuthBanner.style.display = 'none';

    const studentName = user.name;
    const studentEmail = (user.email || (studentEmailInput ? studentEmailInput.value : '')).trim().toLowerCase();
    const studentPhone = (user.phone || (studentPhoneInput ? studentPhoneInput.value : '')).trim();
    if (!studentEmail || !studentPhone) return;

    const isEditingAddr = bookingAddressInputGroup && bookingAddressInputGroup.style.display !== 'none';
    const studentAddress = isDomicilio
      ? (isEditingAddr ? typedAddress : ((user.address || typedAddress).trim()))
      : '';

    if (isDomicilio && !studentAddress) {
      studentAddressInput?.focus();
      return;
    }

    const computedEnd = durationMinutes === 120
      ? minutesToTimeStr(timeToMinutes(activeSlot.start) + 120)
      : activeSlot.end;

    // Evitar doble reserva si el bloque ya fue marcado como ocupado
    const reqStartMin = timeToMinutes(activeSlot.start);
    const reqEndMin = timeToMinutes(computedEnd);
    const alreadyBooked = slots.some(s =>
      s.status === 'booked' &&
      (s.id === activeSlot.id || (
        s.dateOffset === activeSlot.dateOffset &&
        (!s.weekKey || s.weekKey === (activeSlot.weekKey || '')) &&
        reqStartMin < timeToMinutes(s.end) &&
        reqEndMin > timeToMinutes(s.start)
      ))
    );
    if (alreadyBooked) {
      renderCalendar();
      return;
    }

    isSubmittingBooking = true;
    if (confirmBookingSubmitBtn) {
      confirmBookingSubmitBtn.disabled = true;
      confirmBookingSubmitBtn.textContent = 'Confirmando reserva...';
    }

    if (typeof updateUserContact === 'function' && (!user.email || !user.phone || (isDomicilio && studentAddress !== (user.address || '')))) {
      user = updateUserContact(user.id, {
        email: studentEmail,
        phone: studentPhone,
        address: isDomicilio ? studentAddress : undefined
      }) || user;
    }

    let startDate;
    let endDate;
    if (activeSlot.dateISO) {
      const [y, mo, da] = activeSlot.dateISO.split('-').map(Number);
      const [sh, sm] = activeSlot.start.split(':').map(Number);
      const [eh, em] = computedEnd.split(':').map(Number);
      startDate = new Date(y, mo - 1, da, sh, sm, 0, 0);
      endDate = new Date(y, mo - 1, da, eh, em, 0, 0);
    } else {
      startDate = getNextDateForOffset(activeSlot.dateOffset, activeSlot.start);
      endDate = getNextDateForOffset(activeSlot.dateOffset, computedEnd);
    }

    const pad2 = (n) => String(n).padStart(2, '0');
    const localDatePart = `${startDate.getFullYear()}-${pad2(startDate.getMonth() + 1)}-${pad2(startDate.getDate())}`;
    const localStartNoTz = `${localDatePart}T${activeSlot.start}:00`;
    const startTimeUy = `${localStartNoTz}-03:00`;

    const payload = {
      studentName,
      studentEmail,
      studentPhone,
      studentAddress,
      parentEmail,
      modality,
      subject,
      notes,
      day: activeSlot.day,
      start: activeSlot.start,
      end: computedEnd,
      topic: `Clase Particular (${modality}): ${subject} (${studentName})`,
      startTime: startTimeUy,
      localStartNoTz,
      durationMinutes
    };

    let calendarEventId = '';
    let zoomData = null;

    try {
      if (typeof ZOOM_APPS_SCRIPT_URL === 'string' && ZOOM_APPS_SCRIPT_URL.trim()) {
        try {
          const resp = await fetch(ZOOM_APPS_SCRIPT_URL.trim(), {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data && data.ok) {
              calendarEventId = data.calendarEventId || '';
              zoomData = {
                joinUrl: data.joinUrl || '',
                meetingId: data.meetingId || 'Presencial',
                numericId: data.numericId || '',
                passcode: data.passcode || '-',
                topic: payload.topic
              };
            }
          }
        } catch {
          // Fallback si hay error de red
        }
      }

      if (!zoomData) {
        try {
          const resp = await fetch('/api/zoom-booking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data && data.joinUrl) zoomData = data;
          }
        } catch {
          // Modo estático GitHub Pages
        }
      }

      if (!zoomData) {
        zoomData = modality.includes('Zoom')
          ? generateZoomMeetingLocal(activeSlot, studentName, subject)
          : { meetingId: 'Presencial', numericId: '', passcode: '-', joinUrl: '', topic: payload.topic };
      }
    } finally {
      isSubmittingBooking = false;
      if (confirmBookingSubmitBtn) {
        confirmBookingSubmitBtn.disabled = false;
        confirmBookingSubmitBtn.textContent = 'Confirmar reserva →';
      }
    }

    const newBooking = {
      id: `bk-${Date.now()}`,
      slotId: activeSlot.id,
      calendarEventId,
      weekKey: activeSlot.weekKey || '',
      dateISO: activeSlot.dateISO || `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`,
      day: activeSlot.day,
      dateOffset: activeSlot.dateOffset,
      start: activeSlot.start,
      end: computedEnd,
      durationMinutes,
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
      userEmail: user.email,
      studentName,
      studentEmail,
      studentPhone,
      studentAddress,
      parentEmail,
      modality,
      subject,
      notes,
      zoom: zoomData
    };

    const bookedSlot = { ...activeSlot, end: computedEnd, status: 'booked', modality };
    const exists = slots.some(s => s.id === activeSlot.id);
    slots = exists ? slots.map(s => s.id === activeSlot.id ? bookedSlot : s) : [...slots, bookedSlot];

    bookings.unshift(newBooking);
    saveState(STORAGE_KEYS.SLOTS, slots);
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    lastCreatedBooking = newBooking;

    const isZoomClass = modality.includes('Zoom') && zoomData.joinUrl;
    if (confSuccessHeading) {
      confSuccessHeading.textContent = isZoomClass
        ? '✓ ¡Clase reservada y sala Zoom creada!'
        : '✓ ¡Clase confirmada y agendada!';
    }
    if (confZoomRows) confZoomRows.style.display = isZoomClass ? 'block' : 'none';
    if (confZoomUrl) {
      confZoomUrl.textContent = zoomData.joinUrl || '';
      confZoomUrl.href = zoomData.joinUrl || '#';
    }
    if (confMeetingId) confMeetingId.textContent = zoomData.meetingId || '-';
    if (confPasscode) confPasscode.textContent = zoomData.passcode || '-';
    if (confLocationRow && confLocationText) {
      confLocationRow.style.display = isZoomClass ? 'none' : 'flex';
      confLocationText.textContent = studentAddress || modality;
    }
    if (copyZoomBtn) copyZoomBtn.style.display = isZoomClass ? 'inline-flex' : 'none';
    if (goMyClassesBtn) goMyClassesBtn.style.display = 'inline-flex';

    zoomBookingForm.style.display = 'none';
    if (zoomConfirmation) zoomConfirmation.style.display = 'block';

    renderCalendar();
    renderHeroHeatmap();
    renderBookings();
  });

  downloadIcsBtn?.addEventListener('click', () => {
    if (lastCreatedBooking) downloadICSFile(lastCreatedBooking);
  });

  copyZoomBtn?.addEventListener('click', async () => {
    if (!lastCreatedBooking?.zoom?.joinUrl) return;
    try {
      await navigator.clipboard.writeText(lastCreatedBooking.zoom.joinUrl);
      copyZoomBtn.textContent = '¡Copiado!';
      setTimeout(() => { copyZoomBtn.textContent = 'Copiar enlace'; }, 1800);
    } catch {
      copyZoomBtn.textContent = 'Copia manual arriba';
    }
  });

  bookAnotherBtn?.addEventListener('click', () => {
    if (zoomConfirmation) zoomConfirmation.style.display = 'none';
    activeSlot = null;
    renderCalendar();
  });

  goMyClassesBtn?.addEventListener('click', () => {
    if (getCurrentUser()) switchWorkspaceView('classes');
  });

  /* ---- Controles del Selector, Precios e Institutos ---- */
  schedModalityFilter?.querySelectorAll('.sched-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      modalityFilter = btn.dataset.modFilter || 'all';
      schedModalityFilter.querySelectorAll('.sched-filter-btn').forEach(b =>
        b.classList.toggle('active', b === btn)
      );
      activeSlot = null;
      renderCalendar();
    });
  });

  document.querySelectorAll('[data-pick-modality]').forEach(btn => {
    btn.addEventListener('click', () => {
      modalityFilter = btn.dataset.pickModality || 'all';
      schedModalityFilter?.querySelectorAll('.sched-filter-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.modFilter === modalityFilter)
      );
      activeSlot = null;
      renderCalendar();
      document.getElementById('horarios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.getElementById('instituteFilterTabs')?.querySelectorAll('[data-inst-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.instFilter;
      document.querySelectorAll('#instituteFilterTabs [data-inst-filter]').forEach(b =>
        b.classList.toggle('active', b === btn)
      );
      document.querySelectorAll('#institutesGrid [data-inst-group]').forEach(card => {
        card.style.display = (f === 'all' || card.dataset.instGroup === f) ? '' : 'none';
      });
    });
  });

  calTodayBtn?.addEventListener('click', () => {
    weekOffset = 0;
    const d = new Date().getDay();
    selectedDayOffset = (d >= 1 && d <= 6) ? d : 1;
    hasUserPickedDay = false;
    activeSlot = null;
    renderCalendar();
  });

  calPrevWeekBtn?.addEventListener('click', () => {
    weekOffset -= 1;
    activeSlot = null;
    renderCalendar();
  });

  calNextWeekBtn?.addEventListener('click', () => {
    weekOffset += 1;
    activeSlot = null;
    renderCalendar();
  });

  resetBtn?.addEventListener('click', () => {
    slots = structuredClone(DEFAULT_SLOTS);
    bookings = [];
    saveState(STORAGE_KEYS.SLOTS, slots);
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    activeSlot = null;
    renderCalendar();
    renderHeroHeatmap();
    renderBookings();
  });

  document.getElementById('wsClassesNewBookingBtn')?.addEventListener('click', () => switchWorkspaceView('calendar'));

  document.getElementById('wsEditSubjectsBtn')?.addEventListener('click', () => {
    const user = getCurrentUser();
    if (user) openOnboardingModal(user);
  });

  document.getElementById('sidebarLogoutBtn')?.addEventListener('click', () => {
    logoutUser();
    renderAuthHeader();
    syncLoggedInView();
    renderCalendar();
    renderHeroHeatmap();
    renderBookings();
  });

  // Onboarding modal events
  onbInstitute?.addEventListener('change', () => populateCareersForInstitute(onbInstitute.value));
  closeOnboardingModal?.addEventListener('click', () => onboardingModal.classList.remove('open'));
  onboardingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    const subjects = Array.from(onboardingSubjectsGroup.querySelectorAll('input:checked')).map(i => i.value);
    updateUserAcademicProfile(user.email, {
      institute: onbInstitute.value,
      career: onbCareer.value,
      phone: document.getElementById('onbPhone')?.value || '',
      subjects
    });
    onboardingModal.classList.remove('open');
    if (window.location.hash === '#perfil') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    syncLoggedInView();
  });

  window.addEventListener('hashchange', () => {
    const user = getCurrentUser();
    if (user) applyHashToWorkspace(user);
  });

  pruneExpiredBookings();
  renderAuthHeader();
  renderHeroVisuals();
  renderMaterialsBento(document.getElementById('publicMaterialsBento'), document.getElementById('publicMatFilters'), null);
  syncLoggedInView();
  renderCalendar();
  renderBookings();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  setTimeout(() => {
    if (pruneExpiredBookings()) {
      renderCalendar();
      renderHeroHeatmap();
    }
    renderBookings();
  }, Math.max(tomorrow.getTime() - Date.now(), 0) + 1000);
}

/* ==========================================================================
   2. AULA VIRTUAL ESTILO MOODLE (campus.html)
   ========================================================================== */

function initCampusPage() {
  let courses = loadState(STORAGE_KEYS.COURSES, DEFAULT_COURSES);
  DEFAULT_COURSES.forEach(defCourse => {
    if (!courses.some(c => c.id === defCourse.id)) {
      courses.push(defCourse);
    }
  });
  const allowedCourses = typeof getUserAllowedCourseIds === 'function' ? getUserAllowedCourseIds() : null;
  if (allowedCourses !== null) {
    courses = courses.filter(c => allowedCourses.includes(c.id));
  }

  let completed = loadState(STORAGE_KEYS.COMPLETED, {});
  let activeCourseId = courses.length > 0 ? courses[0].id : null;

  const courseNavList = document.getElementById('courseNavList');
  const courseLevel = document.getElementById('courseLevel');
  const courseTitle = document.getElementById('courseTitle');
  const courseDescription = document.getElementById('courseDescription');
  const courseProgressText = document.getElementById('courseProgressText');
  const courseProgressFill = document.getElementById('courseProgressFill');
  const modulesContainer = document.getElementById('modulesContainer');
  const quizContainer = document.getElementById('quizContainer');
  const matModuleSelect = document.getElementById('matModuleSelect');

  const materialModal = document.getElementById('materialModal');
  const closeMaterialModal = document.getElementById('closeMaterialModal');
  const materialModalType = document.getElementById('materialModalType');
  const materialModalTitle = document.getElementById('materialModalTitle');
  const materialModalContent = document.getElementById('materialModalContent');

  let searchQuery = '';
  const materialsCountBadge = document.getElementById('materialsCountBadge');
  const materialSearchInput = document.getElementById('materialSearchInput');

  function getActiveCourse() {
    return courses.find(c => c.id === activeCourseId) || courses[0];
  }

  function renderCourseSidebar() {
    courseNavList.innerHTML = courses.map(c => `
      <button class="course-pill ${c.id === activeCourseId ? 'active' : ''}" data-course-id="${c.id}">
        <span>${c.title}</span>
      </button>
    `).join('');

    courseNavList.querySelectorAll('.course-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCourseId = btn.dataset.courseId;
        renderCourseSidebar();
        renderActiveCourse();
      });
    });
  }

  function updateProgress(course) {
    const allMats = course.modules.flatMap(m => m.materials);
    if (materialsCountBadge) materialsCountBadge.textContent = String(allMats.length);
    if (allMats.length === 0) {
      courseProgressText.textContent = '0%';
      courseProgressFill.style.width = '0%';
      return;
    }
    const doneCount = allMats.filter(m => completed[m.id]).length;
    const pct = Math.round((doneCount / allMats.length) * 100);
    courseProgressText.textContent = `${pct}% (${doneCount}/${allMats.length})`;
    courseProgressFill.style.width = `${pct}%`;
  }

  function renderActiveCourse() {
    const course = getActiveCourse();
    if (!course) {
      courseLevel.textContent = 'Sin materias asignadas';
      courseTitle.textContent = 'Configura tus materias';
      courseDescription.textContent = 'Selecciona las materias que estás estudiando en Mis Materias para ver sus materiales y aplicaciones.';
      if (materialsCountBadge) materialsCountBadge.textContent = '0';
      courseProgressText.textContent = '0%';
      courseProgressFill.style.width = '0%';
      document.querySelectorAll('.app-tile[data-courses]').forEach(tile => { tile.style.display = 'none'; });
      const appsBadge = document.querySelector('.segmented-btn[data-tab="apps"] .badge-pill');
      if (appsBadge) appsBadge.textContent = '0';
      modulesContainer.innerHTML = `
        <div class="card" style="text-align: center; padding: 28px;">
          <p style="margin: 0 0 14px; color: var(--text-secondary);">No tienes materias configuradas con materiales en el Aula Virtual.</p>
          <a href="../index.html#perfil" class="btn btn-primary btn-sm">Elegir mis materias</a>
        </div>
      `;
      return;
    }

    courseLevel.textContent = course.level;
    courseTitle.textContent = course.title;
    courseDescription.textContent = course.description;
    updateProgress(course);

    // Filtrar aplicaciones según la materia activa
    let visibleApps = 0;
    document.querySelectorAll('.app-tile[data-courses]').forEach(tile => {
      const list = tile.dataset.courses.split(',');
      const match = list.includes(course.id);
      tile.style.display = match ? 'block' : 'none';
      if (match) visibleApps++;
    });
    const appsBadge = document.querySelector('.segmented-btn[data-tab="apps"] .badge-pill');
    if (appsBadge) appsBadge.textContent = String(visibleApps);

    const q = searchQuery.trim().toLowerCase();

    // Módulos (filtrados por búsqueda si aplica)
    modulesContainer.innerHTML = course.modules.map(mod => {
      const mats = q
        ? mod.materials.filter(m => m.title.toLowerCase().includes(q) || m.type.toLowerCase().includes(q) || mod.title.toLowerCase().includes(q))
        : mod.materials;

      if (q && mats.length === 0) return '';

      return `
        <article class="module-card">
          <button class="module-header" type="button">
            <div class="module-title-group">
              <h3>${mod.title}</h3>
              <p>${mod.subtitle}</p>
            </div>
            <span class="mono" style="color: var(--text-muted); font-size: 0.9rem;">▾</span>
          </button>
          <div class="module-body">
            ${mats.map(mat => {
              const typeClass = mat.type.toLowerCase().includes('app')
                ? 'app'
                : mat.type.toLowerCase().includes('práctico') ? 'practico' : '';
              const isChecked = !!completed[mat.id];
              return `
                <div class="material-row">
                  <div class="material-left">
                    <input type="checkbox" class="material-check" data-mat-check="${mat.id}" ${isChecked ? 'checked' : ''} title="Marcar como completado" />
                    <span class="material-type ${typeClass}">${mat.type}</span>
                    <span class="material-title">${mat.title}</span>
                  </div>
                  <button class="btn btn-secondary btn-sm" data-open-mat="${mat.id}">Abrir</button>
                </div>
              `;
            }).join('')}
          </div>
        </article>
      `;
    }).join('') || `<div class="card"><p style="margin:0;color:var(--text-muted);">No se encontraron materiales para "${searchQuery}".</p></div>`;

    // Accordion toggle
    modulesContainer.querySelectorAll('.module-header').forEach(hdr => {
      hdr.addEventListener('click', () => {
        hdr.closest('.module-card').classList.toggle('collapsed');
      });
    });

    // Checkboxes
    modulesContainer.querySelectorAll('input[data-mat-check]').forEach(chk => {
      chk.addEventListener('change', () => {
        completed[chk.dataset.matCheck] = chk.checked;
        saveState(STORAGE_KEYS.COMPLETED, completed);
        updateProgress(course);
      });
    });

    // Open material
    const allMats = course.modules.flatMap(m => m.materials);
    modulesContainer.querySelectorAll('button[data-open-mat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mat = allMats.find(m => m.id === btn.dataset.openMat);
        if (!mat) return;
        if (mat.actionTab === 'apps') {
          switchCampusTab('apps');
          return;
        }
        materialModalType.textContent = mat.type;
        materialModalTitle.textContent = mat.title;
        materialModalContent.textContent = mat.content;
        materialModal.classList.add('open');
      });
    });

    // Select de módulos en Gestión Docente
    matModuleSelect.innerHTML = course.modules.map(m => `<option value="${m.id}">${m.title}</option>`).join('');

    // Quiz del curso
    renderQuiz(course);
  }

  function renderQuiz(course) {
    const questions = course.quiz || [];
    if (questions.length === 0) {
      quizContainer.innerHTML = `<p style="color: var(--text-muted); margin: 0;">No hay preguntas cargadas para este curso todavía.</p>`;
      return;
    }

    quizContainer.innerHTML = questions.map((q, qIdx) => `
      <div style="margin-bottom: 18px; padding-bottom: 16px; border-bottom: 1px solid var(--border-light);">
        <p style="font-weight: 600; margin: 0 0 10px;">${qIdx + 1}. ${q.question}</p>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          ${q.options.map((opt, oIdx) => `
            <button class="btn btn-secondary btn-sm" style="justify-content: flex-start; text-align: left;" data-q="${qIdx}" data-o="${oIdx}">
              ${opt}
            </button>
          `).join('')}
        </div>
        <div id="quiz-fb-${qIdx}" style="margin-top: 8px; font-size: 0.88rem;"></div>
      </div>
    `).join('');

    quizContainer.querySelectorAll('button[data-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qIdx = Number(btn.dataset.q);
        const oIdx = Number(btn.dataset.o);
        const q = questions[qIdx];
        const fb = document.getElementById(`quiz-fb-${qIdx}`);
        if (oIdx === q.correct) {
          fb.innerHTML = `<span style="color: var(--accent-teal); font-weight: 600;">✓ ¡Correcto!</span> ${q.explanation}`;
        } else {
          fb.innerHTML = `<span style="color: var(--danger); font-weight: 600;">✕ Incorrecto.</span> ${q.explanation}`;
        }
      });
    });
  }

  // Tabs (Top Studio Bar segmented-btn)
  function switchCampusTab(tabName) {
    document.querySelectorAll('.segmented-btn[data-tab], .campus-tab[data-tab]').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.style.display = p.id === `tab-${tabName}` ? 'block' : 'none';
    });
  }

  document.querySelectorAll('.segmented-btn[data-tab], .campus-tab[data-tab]').forEach(tab => {
    tab.addEventListener('click', () => switchCampusTab(tab.dataset.tab));
  });

  if (materialSearchInput) {
    materialSearchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      switchCampusTab('materials');
      renderActiveCourse();
    });
  }

  // App Launcher tiles
  document.querySelectorAll('.app-tile[data-app-launch]').forEach(tile => {
    tile.addEventListener('click', () => {
      const appKey = tile.dataset.appLaunch;
      document.querySelectorAll('.app-tile[data-app-launch]').forEach(t => {
        t.classList.toggle('active', t.dataset.appLaunch === appKey);
      });
      document.querySelectorAll('.app-workspace-panel').forEach(panel => {
        panel.style.display = panel.id === `app-panel-${appKey}` ? 'block' : 'none';
      });
    });
  });

  // Modal de material
  closeMaterialModal.addEventListener('click', () => materialModal.classList.remove('open'));
  materialModal.addEventListener('click', (e) => {
    if (e.target === materialModal) materialModal.classList.remove('open');
  });

  // App 1: Sandbox JS
  const PRESETS = {
    binary: `// Búsqueda Binaria en arreglo ordenado\nfunction binarySearch(arr, target) {\n  let low = 0, high = arr.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n\nconst datos = [3, 8, 15, 23, 42, 56, 78];\nconsole.log("Índice del 42:", binarySearch(datos, 42));`,
    factorial: `// Factorial Recursivo\nfunction factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}\n\nfor (let i = 1; i <= 6; i++) {\n  console.log(i + "! =", factorial(i));\n}`,
    bubble: `// Ordenamiento Burbuja\nfunction bubbleSort(arr) {\n  const a = [...arr];\n  for (let i = 0; i < a.length; i++) {\n    for (let j = 0; j < a.length - i - 1; j++) {\n      if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];\n    }\n  }\n  return a;\n}\n\nconsole.log("Ordenado:", bubbleSort([64, 25, 12, 22, 11]));`
  };

  const presetSelect = document.getElementById('presetSelect');
  const codeEditor = document.getElementById('codeEditor');
  const consoleOutput = document.getElementById('consoleOutput');
  const runCodeBtn = document.getElementById('runCodeBtn');

  codeEditor.value = PRESETS.binary;
  presetSelect.addEventListener('change', () => {
    codeEditor.value = PRESETS[presetSelect.value];
  });

  runCodeBtn.addEventListener('click', () => {
    const logs = [];
    const customConsole = {
      log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
    };
    try {
      const fn = new Function('console', codeEditor.value);
      fn(customConsole);
      consoleOutput.textContent = logs.length ? logs.join('\n') : '(Ejecutado sin salida en consola)';
    } catch (err) {
      consoleOutput.textContent = 'Error: ' + err.message;
    }
  });

  // App 2: Conversor Numérico
  const convDec = document.getElementById('convDec');
  const convBin = document.getElementById('convBin');
  const convHex = document.getElementById('convHex');

  convDec.addEventListener('input', () => {
    const val = parseInt(convDec.value, 10);
    if (!isNaN(val) && val >= 0) {
      convBin.value = val.toString(2);
      convHex.value = val.toString(16).toUpperCase();
    }
  });

  convBin.addEventListener('input', () => {
    const val = parseInt(convBin.value, 2);
    if (!isNaN(val) && /^[01]+$/.test(convBin.value)) {
      convDec.value = val.toString(10);
      convHex.value = val.toString(16).toUpperCase();
    }
  });

  convHex.addEventListener('input', () => {
    const val = parseInt(convHex.value, 16);
    if (!isNaN(val) && /^[0-9a-fA-F]+$/.test(convHex.value)) {
      convDec.value = val.toString(10);
      convBin.value = val.toString(2);
    }
  });

  // Tab 3: Gestión Docente (Agregar material)
  const addMaterialForm = document.getElementById('addMaterialForm');
  addMaterialForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const course = getActiveCourse();
    const modId = matModuleSelect.value;
    const type = document.getElementById('matTypeSelect').value;
    const title = document.getElementById('matTitleInput').value.trim();
    const content = document.getElementById('matContentInput').value.trim();

    const mod = course.modules.find(m => m.id === modId);
    if (mod) {
      mod.materials.push({
        id: `mat-${Date.now()}`,
        type,
        title,
        content
      });
      saveState(STORAGE_KEYS.COURSES, courses);
      addMaterialForm.reset();
      renderActiveCourse();
      switchCampusTab('materials');
    }
  });

  renderCourseSidebar();
  renderActiveCourse();

  const urlTab = new URLSearchParams(window.location.search).get('tab');
  if (urlTab && ['materials', 'apps', 'teacher'].includes(urlTab)) {
    switchCampusTab(urlTab);
  }
}
