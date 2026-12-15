/**
 * app.js — Lógica interactiva para index.html (Horarios & Zoom) y campus.html (Moodle)
 */

document.addEventListener('DOMContentLoaded', () => {
  renderDynamicMenus();
  initMobileMenu();

  if (document.getElementById('subpageShell')) {
    initSubpageSidebarShell();
  }

  if (document.getElementById('weeklyCalendarGrid')) {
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
          <a href="../index.html#perfil" class="btn btn-secondary btn-sm">🎓 Materias</a>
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
   1. PÁGINA PRINCIPAL: CALENDARIO SEMANAL + LOGIN/REGISTRO + RESERVA ZOOM
   ========================================================================== */

function initSchedulePage() {
  let slots = loadState(STORAGE_KEYS.SLOTS, DEFAULT_SLOTS);
  let bookings = loadState(STORAGE_KEYS.BOOKINGS, []);
  pruneExpiredBookings();
  let weekOffset = 0;
  let activeSlot = null;
  let pendingSlotAfterAuth = null;
  let lastCreatedBooking = null;

  const calGrid = document.getElementById('weeklyCalendarGrid');
  const calWeekLabel = document.getElementById('calWeekLabel');
  const calTodayBtn = document.getElementById('calTodayBtn');
  const calPrevWeekBtn = document.getElementById('calPrevWeekBtn');
  const calNextWeekBtn = document.getElementById('calNextWeekBtn');

  const authHeaderArea = document.getElementById('authHeaderArea');
  const bookingsAuthHint = document.getElementById('bookingsAuthHint');
  const bookingsList = document.getElementById('bookingsList');
  const resetBtn = document.getElementById('resetScheduleBtn');

  // Zoom modal
  const zoomModal = document.getElementById('zoomModal');
  const closeZoomModal = document.getElementById('closeZoomModal');
  const zoomBookingForm = document.getElementById('zoomBookingForm');
  const zoomConfirmation = document.getElementById('zoomConfirmation');
  const zoomSlotSummary = document.getElementById('zoomSlotSummary');
  const confZoomUrl = document.getElementById('confZoomUrl');
  const confMeetingId = document.getElementById('confMeetingId');
  const confPasscode = document.getElementById('confPasscode');
  const downloadIcsBtn = document.getElementById('downloadIcsBtn');
  const copyZoomBtn = document.getElementById('copyZoomBtn');

  // Auth modal
  const authModal = document.getElementById('authModal');
  const closeAuthModal = document.getElementById('closeAuthModal');
  const authErrorMsg = document.getElementById('authErrorMsg');
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');

  // Workspace & Onboarding
  const publicLanding = document.getElementById('publicLanding');
  const studentWorkspace = document.getElementById('studentWorkspace');
  const publicCalendarMount = document.getElementById('publicCalendarMount');
  const wsCalendarMount = document.getElementById('wsCalendarMount');
  const calendarModule = document.getElementById('calendarModule');
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebarMobileBtn = document.getElementById('sidebarMobileBtn');
  const sidebarUserName = document.getElementById('sidebarUserName');
  const sidebarUserMeta = document.getElementById('sidebarUserMeta');
  const wsPageTitle = document.getElementById('wsPageTitle');
  const wsWelcomeHeading = document.getElementById('wsWelcomeHeading');
  const wsAcademicSummary = document.getElementById('wsAcademicSummary');
  const wsSubjectsTags = document.getElementById('wsSubjectsTags');

  const onboardingModal = document.getElementById('onboardingModal');
  const closeOnboardingModal = document.getElementById('closeOnboardingModal');
  const onboardingForm = document.getElementById('onboardingForm');
  const onbInstitute = document.getElementById('onbInstitute');
  const onbCareer = document.getElementById('onbCareer');
  const onboardingSubjectsGroup = document.getElementById('onboardingSubjectsGroup');

  const START_HOUR = 7;
  const END_HOUR = 22;
  const HOUR_HEIGHT = 54;
  const DAYS = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
  const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function timeToMinutes(t) {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  // --- Fecha real de una reserva (no solo el día de la semana) ---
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

  function getRelativeDayLabel(startDate, now = new Date()) {
    if (!startDate) return '';
    const startDay = new Date(startDate);
    startDay.setHours(0, 0, 0, 0);
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((startDay - today) / 86400000);
    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Mañana';
    if (diff > 1) return `En ${diff} días`;
    return '';
  }

  // Al comenzar el día siguiente a la clase, la reserva se elimina
  // (se haya conectado a Zoom o no), junto con su bloque en el calendario.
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

    // Lunes a Viernes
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

  function switchWorkspaceView(viewName) {
    document.querySelectorAll('[data-ws-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.wsView === viewName);
    });
    document.querySelectorAll('.ws-panel').forEach(panel => {
      panel.style.display = panel.id === `ws-${viewName}` ? 'block' : 'none';
    });
    if (wsPageTitle) {
      wsPageTitle.textContent = viewName === 'calendar' ? 'Horarios y Zoom' : 'Mi Resumen';
    }
    if (appSidebar) appSidebar.classList.remove('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('open');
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

  function renderWorkspaceApps(user) {
    const wsAppsGrid = document.getElementById('wsAppsGrid');
    const launcherAppCount = document.getElementById('launcherAppCount');
    if (!wsAppsGrid || typeof STUDENT_APPS_CATALOG === 'undefined') return;

    const allowedCourses = getUserAllowedCourseIds(user) || [];
    const matchingApps = STUDENT_APPS_CATALOG.filter(app =>
      app.courses.some(c => allowedCourses.includes(c))
    );

    if (launcherAppCount) {
      launcherAppCount.textContent = `${matchingApps.length} ${matchingApps.length === 1 ? 'app' : 'apps'}`;
    }

    if (matchingApps.length === 0) {
      wsAppsGrid.innerHTML = `
        <div class="launcher-empty-state">
          <p>Todavía no hay aplicaciones asociadas a tus materias seleccionadas.</p>
          <button type="button" class="btn btn-primary btn-sm" id="wsEmptyEditSubjectsBtn">Elegir materias</button>
        </div>
      `;
      const emptyBtn = document.getElementById('wsEmptyEditSubjectsBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', () => openOnboardingModal(user));
      return;
    }

    const tones = ['tone-blue', 'tone-teal', 'tone-indigo', 'tone-amber', 'tone-rose', 'tone-emerald'];
    wsAppsGrid.innerHTML = matchingApps.map((app, idx) => `
      <a href="${app.href}" class="launcher-app-card" title="${app.desc}">
        <div class="launcher-app-icon ${tones[idx % tones.length]}">${app.icon}</div>
        <div class="launcher-app-name">${app.title}</div>
        <span class="launcher-app-tag">${app.tag}</span>
      </a>
    `).join('');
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

  function syncLoggedInView() {
    const user = getCurrentUser();
    if (!publicLanding || !studentWorkspace) return;

    renderDynamicMenus();
    if (user) {
      renderLauncherTopNav(user);
    }
    bindDynamicSidebarActions();

    if (user) {
      publicLanding.style.display = 'none';
      studentWorkspace.style.display = 'block';
      if (wsCalendarMount && calendarModule && calendarModule.parentElement !== wsCalendarMount) {
        wsCalendarMount.appendChild(calendarModule);
      }

      sidebarUserName.textContent = user.name;
      if (user.institute && user.career) {
        sidebarUserMeta.textContent = `${user.institute} · ${user.career}`;
        wsAcademicSummary.textContent = `Estudiando ${user.career} en ${user.institute}.`;
      } else {
        sidebarUserMeta.textContent = 'Tu espacio de estudio';
        wsAcademicSummary.textContent = 'Configura tu instituto, carrera y materias para ver tus aplicaciones.';
      }
      wsWelcomeHeading.textContent = `¡Hola, ${user.name.split(' ')[0]}!`;

      const subs = Array.isArray(user.subjects) ? user.subjects : [];
      wsSubjectsTags.innerHTML = subs.length
        ? subs.map(s => `<span class="tag">${s}</span>`).join('')
        : `<span class="tag">Sin materias seleccionadas</span>`;

      renderWorkspaceApps(user);

      if (window.location.hash === '#horarios') {
        switchWorkspaceView('calendar');
      } else if (!user.onboardingDone || window.location.hash === '#perfil') {
        openOnboardingModal(user);
      }
    } else {
      publicLanding.style.display = 'block';
      studentWorkspace.style.display = 'none';
      if (publicCalendarMount && calendarModule && calendarModule.parentElement !== publicCalendarMount) {
        publicCalendarMount.appendChild(calendarModule);
      }
    }
  }

  function populateCareersForInstitute(inst, selectedCareer = '') {
    const careers = INSTITUTES_DATA[inst] || ['General'];
    onbCareer.innerHTML = careers.map(c => `<option value="${c}" ${c === selectedCareer ? 'selected' : ''}>${c}</option>`).join('');
  }

  function openOnboardingModal(user) {
    if (!onboardingModal) return;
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
      document.getElementById('logoutBtn').addEventListener('click', () => {
        logoutUser();
        renderAuthHeader();
        syncLoggedInView();
        renderCalendar();
        renderBookings();
      });
    } else {
      authHeaderArea.innerHTML = `<button type="button" class="btn btn-ghost btn-sm" id="openAuthBtn">Iniciar sesión</button>`;
      document.getElementById('openAuthBtn').addEventListener('click', () => openAuthModal(null));
    }
  }

  function renderCalendar() {
    const monday = getWeekMonday(weekOffset);
    const saturday = new Date(monday);
    saturday.setDate(monday.getDate() + 5);

    calWeekLabel.textContent = `${monday.getDate()} ${MONTHS_ES[monday.getMonth()]} – ${saturday.getDate()} ${MONTHS_ES[saturday.getMonth()]} ${saturday.getFullYear()}`;

    const today = new Date();
    const currentUser = getCurrentUser();

    let html = `<div class="cal-head-corner"></div>`;
    for (let d = 0; d < 6; d++) {
      const dateObj = new Date(monday);
      dateObj.setDate(monday.getDate() + d);
      const isToday = dateObj.toDateString() === today.toDateString();
      html += `
        <div class="cal-day-head ${isToday ? 'today' : ''}">
          <span class="dow">${DAYS[d]}</span>
          <span class="dom">${dateObj.getDate()}</span>
        </div>
      `;
    }

    // Columna de horas
    html += `<div class="cal-time-col">`;
    for (let h = START_HOUR; h <= END_HOUR; h++) {
      html += `<div class="cal-time-label">${String(h).padStart(2, '0')}:00</div>`;
    }
    html += `</div>`;

    const DAY_NAMES_FULL = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const weekKey = monday.toISOString().slice(0, 10);
    const availableSlotMap = new Map();

    // Columnas de días (1=Lunes .. 6=Sábado)
    for (let d = 1; d <= 6; d++) {
      const dateObj = new Date(monday);
      dateObj.setDate(monday.getDate() + (d - 1));
      const summer = isSummerDate(dateObj);
      const dayBookedSlots = slots.filter(s =>
        s.dateOffset === d &&
        s.status === 'booked' &&
        (!s.weekKey || s.weekKey === weekKey)
      );

      html += `<div class="cal-day-col">`;
      for (let h = START_HOUR; h <= END_HOUR; h++) {
        html += `<div class="cal-hour-cell"></div>`;
      }

      // En período normal (desde 1 de marzo), 11:00 a 18:00 figura ocupado
      if (d <= 5 && !summer) {
        const startMin = 11 * 60 - START_HOUR * 60;
        const endMin = 18 * 60 - START_HOUR * 60;
        const topPx = (startMin / 60) * HOUR_HEIGHT + 2;
        const heightPx = ((endMin - startMin) / 60) * HOUR_HEIGHT - 4;
        html += `
          <div class="cal-event booked" style="top: ${topPx}px; height: ${heightPx}px;" title="Horario ocupado (11:00–18:00)">
            <span class="cal-event-title">Ocupado</span>
            <span class="cal-event-time">11:00–18:00</span>
          </div>
        `;
      }

      // Bloques disponibles según horario, temporada y anticipación (1 hora)
      const nowMs = Date.now();
      const dayTemplates = getScheduleSlotsForDay(d, dateObj);
      dayTemplates.forEach(tpl => {
        const sStart = timeToMinutes(tpl.start);
        const sEnd = timeToMinutes(tpl.end);
        const overlapsBooked = dayBookedSlots.some(b => {
          const bStart = timeToMinutes(b.start);
          const bEnd = timeToMinutes(b.end);
          return sStart < bEnd && sEnd > bStart;
        });
        if (overlapsBooked || tpl.allowedModalities.length === 0) return;

        const topPx = ((sStart - START_HOUR * 60) / 60) * HOUR_HEIGHT + 2;
        const heightPx = Math.max(((sEnd - sStart) / 60) * HOUR_HEIGHT - 4, 22);

        const slotStartDate = new Date(dateObj);
        slotStartDate.setHours(Math.floor(sStart / 60), sStart % 60, 0, 0);
        const diffMs = slotStartDate.getTime() - nowMs;

        // 1. Horario ya pasado -> solo gris en la grilla, sin texto
        if (diffMs <= 0) {
          html += `
            <div class="cal-event booked" style="top: ${topPx}px; height: ${heightPx}px; background: rgba(148, 163, 184, 0.18); border-color: transparent; pointer-events: none;" title="${DAY_NAMES_FULL[d]} ${tpl.start}–${tpl.end}"></div>
          `;
          return;
        }

        // 2. Falta menos de 1 hora -> solo "Solicitar por WhatsApp"
        if (diffMs < 60 * 60 * 1000) {
          const waText = encodeURIComponent(`Hola! Quisiera solicitar una clase para el ${DAY_NAMES_FULL[d]} ${dateObj.getDate()}/${dateObj.getMonth() + 1} de ${tpl.start} a ${tpl.end}.`);
          const waUrl = `https://wa.me/59899276901?text=${waText}`;
          html += `
            <a
              href="${waUrl}"
              target="_blank"
              rel="noopener"
              class="cal-event whatsapp-only"
              style="top: ${topPx}px; height: ${heightPx}px;"
              title="${DAY_NAMES_FULL[d]} ${tpl.start}–${tpl.end} · Falta menos de 1 hora: solicitar por WhatsApp"
            >
              <span class="cal-event-title">Solicitar por WhatsApp</span>
            </a>
          `;
          return;
        }

        // 3. Al menos 1 hora de anticipación -> Disponible para reservar online
        const isFreeFromBookings = (rStart, rEnd) => !dayBookedSlots.some(b => {
          const bStart = timeToMinutes(b.start);
          const bEnd = timeToMinutes(b.end);
          return rStart < bEnd && rEnd > bStart;
        });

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

        const slotId = `avail-${weekKey}-${d}-${tpl.start.replace(':', '')}`;
        const slotObj = {
          id: slotId,
          weekKey,
          dateISO: `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`,
          day: DAY_NAMES_FULL[d],
          dateOffset: d,
          start: tpl.start,
          end: tpl.end,
          canExtend2h,
          has1hBeforeFree,
          has1hAfter1hFree,
          has1hAfter2hFree,
          isSummerSlot: !!tpl.isSummerSlot,
          allowedModalities: tpl.allowedModalities,
          status: 'available'
        };
        availableSlotMap.set(slotId, slotObj);

        const modShort = tpl.allowedModalities.map(m =>
          m.value.includes('Zoom') ? 'Zoom' : m.value.includes('mi domicilio') ? 'Casa' : 'Domicilio'
        ).join(' / ');

        html += `
          <div
            class="cal-event available"
            style="top: ${topPx}px; height: ${heightPx}px;"
            data-avail-id="${slotId}"
            title="${DAY_NAMES_FULL[d]} ${tpl.start}–${tpl.end} · Opciones: ${modShort}"
          >
            <span class="cal-event-title">${tpl.isSummerSlot ? 'Verano · Disponible' : 'Disponible'}</span>
          </div>
        `;
      });

      // Bloques ya reservados
      dayBookedSlots.forEach(slot => {
        const startMin = timeToMinutes(slot.start) - START_HOUR * 60;
        const endMin = timeToMinutes(slot.end) - START_HOUR * 60;
        const topPx = (startMin / 60) * HOUR_HEIGHT + 2;
        const heightPx = Math.max(((endMin - startMin) / 60) * HOUR_HEIGHT - 4, 24);

        const myBooking = currentUser && bookings.find(b => b.slotId === slot.id && b.userEmail === currentUser.email);
        const statusClass = myBooking ? 'mine' : 'booked';
        const titleText = myBooking ? `Tu clase (${myBooking.modality || 'Zoom'})` : 'Ocupado';

        html += `
          <div
            class="cal-event ${statusClass}"
            style="top: ${topPx}px; height: ${heightPx}px;"
            data-slot-id="${slot.id}"
            title="${slot.day} ${slot.start}–${slot.end} · ${titleText}"
          >
            <span class="cal-event-title">${titleText}</span>
            <span class="cal-event-time">${slot.start}–${slot.end}</span>
          </div>
        `;
      });

      html += `</div>`;
    }

    calGrid.innerHTML = html;

    // Clic en bloque disponible -> abrir modal con modalidades permitidas
    calGrid.querySelectorAll('.cal-event.available').forEach(cell => {
      cell.addEventListener('click', () => {
        const slot = availableSlotMap.get(cell.dataset.availId);
        if (!slot) return;
        const user = getCurrentUser();
        if (!user) {
          openAuthModal(slot);
          return;
        }
        openZoomModal(slot, user);
      });
    });

    // Clic en bloque propio -> ir a Mis reservas
    calGrid.querySelectorAll('.cal-event.mine').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('bookingsPanel').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function renderBookings() {
    const user = getCurrentUser();
    if (!user) {
      bookingsAuthHint.textContent = 'Inicia sesión o crea tu usuario para reservar horarios disponibles y ver tus enlaces de Zoom.';
      bookingsList.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <p style="margin: 0; font-size: 0.9rem; color: var(--text-muted);">Debes iniciar sesión para poder reservar un horario en el calendario.</p>
          <button type="button" class="btn btn-primary btn-sm" id="panelLoginBtn">Iniciar sesión / Crear usuario</button>
        </div>
      `;
      document.getElementById('panelLoginBtn').addEventListener('click', () => openAuthModal(null));
      return;
    }

    bookingsAuthHint.textContent = `Sesión iniciada como ${user.name} (${user.email}).`;
    const now = new Date();
    // Ordenadas por fecha/hora real: la más próxima primero.
    const userBookings = bookings
      .filter(b => b.userEmail === user.email)
      .sort((a, b) => {
        const ta = getBookingStartDate(a)?.getTime() ?? Infinity;
        const tb = getBookingStartDate(b)?.getTime() ?? Infinity;
        return ta - tb;
      });
    // Próxima clase: la primera que todavía no terminó.
    const nextBooking = userBookings.find(b => {
      const end = getBookingEndDate(b);
      return end && end.getTime() > now.getTime();
    });

    if (userBookings.length === 0) {
      bookingsList.innerHTML = `<p style="margin: 0; font-size: 0.9rem; color: var(--text-muted);">Aún no tienes reservas confirmadas. Haz clic en cualquier bloque verde <strong>Disponible</strong> del calendario.</p>`;
      return;
    }

    bookingsList.innerHTML = userBookings.map(b => {
      const isNext = nextBooking && b.id === nextBooking.id;
      const startDate = getBookingStartDate(b);
      const inProgress = isNext && startDate && startDate.getTime() <= now.getTime();
      const relative = getRelativeDayLabel(startDate, now);
      const badge = isNext
        ? `<span class="booking-next-badge">${inProgress ? 'En curso ahora' : 'Próxima clase'}${relative ? ` · ${relative}` : ''}</span>`
        : '';
      return `
      <div class="booking-item ${isNext ? 'is-next' : ''}">
        <div>
          ${badge}
          <strong style="display: block;">${formatBookingDate(b)} ${b.start}–${b.end} · ${b.modality || 'Clases Online (Zoom)'} · ${b.subject}</strong>
          <span class="mono" style="font-size: 0.82rem; color: var(--text-secondary);">
            Zoom ID: ${b.zoom.meetingId} · Código: ${b.zoom.passcode}
          </span>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <a href="${b.zoom.joinUrl}" target="_blank" rel="noopener" class="btn btn-teal btn-sm">Entrar a Zoom</a>
          <button class="btn btn-secondary btn-sm" data-ics-id="${b.id}">.ics</button>
          <button class="btn btn-ghost btn-sm" data-cancel-id="${b.id}" style="color: var(--danger);">Cancelar</button>
        </div>
      </div>
      `;
    }).join('');

    bookingsList.querySelectorAll('button[data-ics-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = bookings.find(item => item.id === btn.dataset.icsId);
        if (b) downloadICSFile(b);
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
          : `¿Confirmas cancelar la clase del ${formatBookingDate(b)} ${b.start}–${b.end}? Se liberará el horario y se enviará aviso por correo.`;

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
            // Continuar con la cancelación local
          }
        }

        slots = slots.filter(s => s.id !== b.slotId);
        bookings = bookings.filter(item => item.id !== id);
        saveState(STORAGE_KEYS.SLOTS, slots);
        saveState(STORAGE_KEYS.BOOKINGS, bookings);
        renderCalendar();
        renderBookings();
      });
    });
  }

  /* --- Auth Modal Logic --- */
  function openAuthModal(slotToBookAfter) {
    pendingSlotAfterAuth = slotToBookAfter;
    authErrorMsg.style.display = 'none';
    registerForm.reset();
    loginForm.reset();
    authModal.classList.add('open');
  }

  function closeAuth() {
    authModal.classList.remove('open');
  }

  closeAuthModal.addEventListener('click', closeAuth);
  authModal.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuth();
  });

  document.querySelectorAll('[data-open-auth]').forEach(btn => {
    btn.addEventListener('click', () => openAuthModal(null));
  });

  document.querySelectorAll('[data-auth-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.authTab;
      document.querySelectorAll('[data-auth-tab]').forEach(t => t.classList.toggle('active', t.dataset.authTab === mode));
      registerForm.style.display = mode === 'register' ? 'block' : 'none';
      loginForm.style.display = mode === 'login' ? 'block' : 'none';
      authErrorMsg.style.display = 'none';
    });
  });

  function handleAuthSuccess(user) {
    closeAuth();
    renderAuthHeader();
    syncLoggedInView();
    renderCalendar();
    renderBookings();
    if (pendingSlotAfterAuth) {
      const slot = pendingSlotAfterAuth;
      pendingSlotAfterAuth = null;
      switchWorkspaceView('calendar');
      openZoomModal(slot, user);
    }
  }

  registerForm.addEventListener('submit', (e) => {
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

  loginForm.addEventListener('submit', (e) => {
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

  // Google Sign-In real (Google Identity Services)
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

  if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', () => {
      if (initGoogleAuth()) {
        window.google.accounts.id.prompt();
      } else {
        authErrorMsg.textContent = 'Cargando servicio de Google... intenta nuevamente en un segundo.';
        authErrorMsg.style.display = 'block';
      }
    });
  }

  if (!initGoogleAuth()) {
    window.addEventListener('load', initGoogleAuth);
    const gisPoll = setInterval(() => {
      if (initGoogleAuth()) clearInterval(gisPoll);
    }, 300);
    setTimeout(() => clearInterval(gisPoll), 8000);
  }

  /* --- Zoom Booking Modal --- */
  function minutesToTimeStr(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function openZoomModal(slot, user) {
    activeSlot = slot;
    lastCreatedBooking = null;
    zoomBookingForm.reset();

    const userSummary = document.getElementById('bookingUserSummary');
    const contactWrap = document.getElementById('bookingContactWrap');
    const emailGroup = document.getElementById('bookingEmailGroup');
    const phoneGroup = document.getElementById('bookingPhoneGroup');
    const emailInput = document.getElementById('studentEmail');
    const phoneInput = document.getElementById('studentPhone');

    const hasEmail = !!(user && user.email && user.email.trim());
    const hasPhone = !!(user && user.phone && user.phone.trim());

    if (userSummary && user) {
      const parts = [user.name];
      if (hasEmail) parts.push(user.email);
      if (hasPhone) parts.push(`📱 ${user.phone}`);
      userSummary.textContent = `Reservando como: ${parts.join(' · ')}`;
    }

    if (contactWrap && emailGroup && phoneGroup && emailInput && phoneInput) {
      emailGroup.style.display = hasEmail ? 'none' : 'block';
      phoneGroup.style.display = hasPhone ? 'none' : 'block';
      emailInput.required = !hasEmail;
      phoneInput.required = !hasPhone;
      emailInput.value = hasEmail ? user.email : '';
      phoneInput.value = hasPhone ? user.phone : '';
      contactWrap.style.display = (!hasEmail || !hasPhone) ? 'grid' : 'none';
    }

    const subjectSelect = document.getElementById('studentSubject');
    if (subjectSelect) {
      const userSubs = user && Array.isArray(user.subjects) ? user.subjects.filter(Boolean) : [];
      if (userSubs.length > 0) {
        subjectSelect.innerHTML = userSubs.map(s => `<option value="${s}">${s}</option>`).join('');
      } else {
        subjectSelect.innerHTML = `<option value="Sin materia registrada">Sin materia registrada (configura en Materias)</option>`;
      }
    }

    const modalitySelect = document.getElementById('studentModality');
    const durationSelect = document.getElementById('studentDuration');
    const modalityNote = document.getElementById('modalityScheduleNote');
    const rawMods = Array.isArray(slot.allowedModalities) && slot.allowedModalities.length
      ? slot.allowedModalities
      : [{ value: 'Clases Online (Zoom)', label: '💻 Clases Online (Zoom · $500/h)' }];

    const canDomicilio2h = slot.has1hBeforeFree !== false && slot.canExtend2h && slot.has1hAfter2hFree !== false;
    const canDomicilio1h = slot.has1hBeforeFree !== false && slot.has1hAfter1hFree !== false;
    const canDomicilio = canDomicilio2h || canDomicilio1h;

    let domicilioBlockedReason = '';
    const mods = rawMods.filter(m => {
      const isDom = m.value.includes('domicilio') && !m.value.includes('mi domicilio');
      if (isDom && !canDomicilio) {
        domicilioBlockedReason = '🚗 A domicilio no disponible aquí: requiere 1 hora libre antes y 1 hora libre después.';
        return false;
      }
      return true;
    });

    if (modalitySelect) {
      modalitySelect.innerHTML = mods.map(m => `<option value="${m.value}">${m.label}</option>`).join('');
    }

    const addressWrap = document.getElementById('bookingAddressWrap');
    const savedAddressRow = document.getElementById('bookingSavedAddressRow');
    const savedAddressText = document.getElementById('savedAddressText');
    const changeAddressBtn = document.getElementById('changeAddressBtn');
    const addressInputGroup = document.getElementById('bookingAddressInputGroup');
    const addressInput = document.getElementById('studentAddress');
    let editingAddress = !user.address;

    const syncDurationAndSummary = () => {
      const mod = modalitySelect ? modalitySelect.value : 'Clases Online (Zoom)';
      const isDomicilio = mod.includes('domicilio') && !mod.includes('mi domicilio');
      if (durationSelect) {
        const opt1h = durationSelect.querySelector('option[value="60"]');
        const opt2h = durationSelect.querySelector('option[value="120"]');
        const allow2h = isDomicilio ? canDomicilio2h : slot.canExtend2h;
        if (opt2h) opt2h.disabled = !allow2h;
        if (opt1h) opt1h.disabled = isDomicilio && canDomicilio2h;
        if (isDomicilio && canDomicilio2h) {
          durationSelect.value = '120';
        } else if (!allow2h) {
          durationSelect.value = '60';
        }
      }
      const dur = durationSelect ? Number(durationSelect.value) : 60;
      const startMin = timeToMinutes(slot.start);
      const endStr = dur === 120 ? minutesToTimeStr(startMin + 120) : slot.end;
      zoomSlotSummary.textContent = `${formatBookingDate(slot)} · ${slot.start} a ${endStr}`;

      if (modalityNote) {
        if (domicilioBlockedReason) {
          modalityNote.textContent = domicilioBlockedReason;
        } else if (slot.isSummerSlot) {
          modalityNote.textContent = '☀️ Verano (hasta 1 de marzo): disponible Zoom y A domicilio.';
        } else if (isDomicilio) {
          modalityNote.textContent = 'A domicilio requiere mínimo 2 horas por encuentro ($1.500) y 1h libre antes/después.';
        } else {
          modalityNote.textContent = slot.canExtend2h
            ? 'Puedes elegir 1 hora o adjuntar 2 horas seguidas.'
            : 'Máximo 1 hora disponible en esta franja.';
        }
      }

      if (addressWrap) {
        addressWrap.style.display = isDomicilio ? 'block' : 'none';
        const hasSaved = Boolean(user.address && user.address.trim());
        const showInput = !hasSaved || editingAddress;
        if (savedAddressRow) savedAddressRow.style.display = (isDomicilio && !showInput) ? 'flex' : 'none';
        if (savedAddressText && hasSaved) savedAddressText.textContent = user.address;
        if (addressInputGroup) addressInputGroup.style.display = (isDomicilio && showInput) ? 'block' : 'none';
        if (addressInput) {
          addressInput.required = isDomicilio && showInput;
          if (hasSaved && editingAddress && !addressInput.value) {
            addressInput.value = user.address;
          }
        }
      }
    };

    if (changeAddressBtn) {
      changeAddressBtn.onclick = () => {
        editingAddress = true;
        syncDurationAndSummary();
        if (addressInput) {
          addressInput.focus();
          addressInput.select();
        }
      };
    }

    if (modalitySelect) modalitySelect.onchange = syncDurationAndSummary;
    if (durationSelect) durationSelect.onchange = syncDurationAndSummary;
    syncDurationAndSummary();

    zoomBookingForm.style.display = 'flex';
    zoomConfirmation.style.display = 'none';
    zoomModal.classList.add('open');
  }

  function closeModal() {
    zoomModal.classList.remove('open');
  }

  closeZoomModal.addEventListener('click', closeModal);
  zoomModal.addEventListener('click', (e) => {
    if (e.target === zoomModal) closeModal();
  });

  zoomBookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    let user = getCurrentUser();
    if (!activeSlot || !user) return;

    const studentName = user.name;
    const emailInput = document.getElementById('studentEmail');
    const phoneInput = document.getElementById('studentPhone');
    const studentEmail = (user.email || (emailInput ? emailInput.value : '')).trim().toLowerCase();
    const studentPhone = (user.phone || (phoneInput ? phoneInput.value : '')).trim();

    if (!studentEmail || !studentPhone) return;

    const modalityEl = document.getElementById('studentModality');
    const durationEl = document.getElementById('studentDuration');
    const modality = modalityEl ? modalityEl.value : 'Clases Online (Zoom)';
    const isDomicilio = modality.includes('domicilio') && !modality.includes('mi domicilio');

    const addressEl = document.getElementById('studentAddress');
    const addressInputGroup = document.getElementById('bookingAddressInputGroup');
    const isEditingAddress = addressInputGroup && addressInputGroup.style.display !== 'none';
    const typedAddress = addressEl ? addressEl.value.trim() : '';
    const studentAddress = isDomicilio
      ? (isEditingAddress ? typedAddress : ((user.address || typedAddress).trim()))
      : '';

    if (isDomicilio && !studentAddress) {
      if (addressEl) addressEl.focus();
      return;
    }

    if (typeof updateUserContact === 'function' && (!user.email || !user.phone || (isDomicilio && studentAddress !== (user.address || '')))) {
      user = updateUserContact(user.id, {
        email: studentEmail,
        phone: studentPhone,
        address: isDomicilio ? studentAddress : undefined
      }) || user;
    }

    const durationMinutes = durationEl ? Number(durationEl.value) : 60;
    const computedEnd = durationMinutes === 120
      ? minutesToTimeStr(timeToMinutes(activeSlot.start) + 120)
      : activeSlot.end;

    const parentEmailEl = document.getElementById('parentEmail');
    const parentEmail = parentEmailEl ? parentEmailEl.value.trim().toLowerCase() : '';
    const subject = document.getElementById('studentSubject').value;
    const notes = document.getElementById('studentNotes').value.trim();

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

    let zoomData = null;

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
      zoomData = generateZoomMeetingLocal(activeSlot, studentName, subject);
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
    if (exists) {
      slots = slots.map(s => s.id === activeSlot.id ? bookedSlot : s);
    } else {
      slots.push(bookedSlot);
    }
    bookings.unshift(newBooking);
    saveState(STORAGE_KEYS.SLOTS, slots);
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    lastCreatedBooking = newBooking;

    confZoomUrl.textContent = zoomData.joinUrl;
    confZoomUrl.href = zoomData.joinUrl;
    confMeetingId.textContent = zoomData.meetingId;
    confPasscode.textContent = zoomData.passcode;

    zoomBookingForm.style.display = 'none';
    zoomConfirmation.style.display = 'block';

    renderCalendar();
    renderBookings();
  });

  downloadIcsBtn.addEventListener('click', () => {
    if (lastCreatedBooking) downloadICSFile(lastCreatedBooking);
  });

  copyZoomBtn.addEventListener('click', async () => {
    if (!lastCreatedBooking) return;
    try {
      await navigator.clipboard.writeText(lastCreatedBooking.zoom.joinUrl);
      copyZoomBtn.textContent = '¡Copiado!';
      setTimeout(() => { copyZoomBtn.textContent = 'Copiar enlace'; }, 1800);
    } catch {
      copyZoomBtn.textContent = 'Copia manual arriba';
    }
  });

  calTodayBtn.addEventListener('click', () => { weekOffset = 0; renderCalendar(); });
  calPrevWeekBtn.addEventListener('click', () => { weekOffset -= 1; renderCalendar(); });
  calNextWeekBtn.addEventListener('click', () => { weekOffset += 1; renderCalendar(); });

  resetBtn.addEventListener('click', () => {
    slots = structuredClone(DEFAULT_SLOTS);
    bookings = [];
    saveState(STORAGE_KEYS.SLOTS, slots);
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    renderCalendar();
    renderBookings();
  });

  if (sidebarMobileBtn && appSidebar && sidebarBackdrop) {
    sidebarMobileBtn.addEventListener('click', () => {
      appSidebar.classList.add('open');
      sidebarBackdrop.classList.add('open');
    });
    sidebarBackdrop.addEventListener('click', () => {
      appSidebar.classList.remove('open');
      sidebarBackdrop.classList.remove('open');
    });
  }

  const wsQuickBookBtn = document.getElementById('wsQuickBookBtn');
  if (wsQuickBookBtn) wsQuickBookBtn.addEventListener('click', () => switchWorkspaceView('calendar'));

  const wsGoCalendarBtn = document.getElementById('wsGoCalendarBtn');
  if (wsGoCalendarBtn) wsGoCalendarBtn.addEventListener('click', () => switchWorkspaceView('calendar'));

  const wsEditSubjectsBtn = document.getElementById('wsEditSubjectsBtn');
  if (wsEditSubjectsBtn) {
    wsEditSubjectsBtn.addEventListener('click', () => {
      const user = getCurrentUser();
      if (user) openOnboardingModal(user);
    });
  }

  const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
  if (sidebarLogoutBtn) {
    sidebarLogoutBtn.addEventListener('click', () => {
      logoutUser();
      renderAuthHeader();
      syncLoggedInView();
      renderCalendar();
      renderBookings();
    });
  }

  // Onboarding modal events
  if (onbInstitute) {
    onbInstitute.addEventListener('change', () => populateCareersForInstitute(onbInstitute.value));
  }
  if (closeOnboardingModal) {
    closeOnboardingModal.addEventListener('click', () => onboardingModal.classList.remove('open'));
  }
  if (onboardingForm) {
    onboardingForm.addEventListener('submit', (e) => {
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
  }

  renderAuthHeader();
  syncLoggedInView();
  renderCalendar();
  renderBookings();

  // Si la página queda abierta al cambiar de día, purgar las vencidas a las 00:00.
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  setTimeout(() => {
    if (pruneExpiredBookings()) renderCalendar();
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
      courseDescription.textContent = 'Selecciona las materias que estás estudiando en Mi Perfil Académico para ver sus materiales y aplicaciones.';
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
