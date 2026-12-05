/**
 * app.js — Lógica interactiva para index.html (Horarios & Zoom) y campus.html (Moodle)
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();

  if (document.getElementById('scheduleGrid')) {
    initSchedulePage();
  }

  if (document.getElementById('courseNavList')) {
    initCampusPage();
  }
});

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
   1. PÁGINA PRINCIPAL: HORARIOS Y RESERVA AUTOMÁTICA POR ZOOM
   ========================================================================== */

function initSchedulePage() {
  let slots = loadState(STORAGE_KEYS.SLOTS, DEFAULT_SLOTS);
  let bookings = loadState(STORAGE_KEYS.BOOKINGS, []);
  let selectedDay = 'Todos';
  let activeSlot = null;
  let lastCreatedBooking = null;

  const scheduleGrid = document.getElementById('scheduleGrid');
  const bookingsList = document.getElementById('bookingsList');
  const dayFilters = document.getElementById('dayFilters');
  const resetBtn = document.getElementById('resetScheduleBtn');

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

  function renderSchedule() {
    const filtered = selectedDay === 'Todos'
      ? slots
      : slots.filter(s => s.day === selectedDay);

    scheduleGrid.innerHTML = filtered.map(slot => {
      const isAvail = slot.status === 'available';
      return `
        <article class="slot-card ${isAvail ? 'available' : 'booked'}">
          <div class="slot-top">
            <span class="slot-day">${slot.day}</span>
            <span class="slot-status ${isAvail ? 'available' : 'booked'}">
              ${isAvail ? 'Disponible' : 'Reservado'}
            </span>
          </div>
          <div class="slot-time">${slot.start} – ${slot.end}</div>
          <div class="slot-meta">${slot.modality} · ${slot.focus}</div>
          <button
            class="btn ${isAvail ? 'btn-primary' : 'btn-secondary'} btn-sm"
            data-slot-id="${slot.id}"
            ${isAvail ? '' : 'disabled'}
            style="margin-top: 4px;"
          >
            ${isAvail ? 'Reservar por Zoom' : 'Horario ocupado'}
          </button>
        </article>
      `;
    }).join('');

    scheduleGrid.querySelectorAll('button[data-slot-id]:not([disabled])').forEach(btn => {
      btn.addEventListener('click', () => {
        const slot = slots.find(s => s.id === btn.dataset.slotId);
        if (slot) openZoomModal(slot);
      });
    });
  }

  function renderBookings() {
    if (bookings.length === 0) {
      bookingsList.innerHTML = `<p style="margin: 0; font-size: 0.9rem; color: var(--text-muted);">Aún no tienes reservas realizadas en esta sesión. Haz clic en cualquier horario disponible arriba.</p>`;
      return;
    }

    bookingsList.innerHTML = bookings.map(b => `
      <div class="booking-item">
        <div>
          <strong style="display: block;">${b.day} ${b.start}–${b.end} · ${b.subject}</strong>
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
    `).join('');

    bookingsList.querySelectorAll('button[data-ics-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = bookings.find(item => item.id === btn.dataset.icsId);
        if (b) downloadICSFile(b);
      });
    });

    bookingsList.querySelectorAll('button[data-cancel-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cancelId;
        const b = bookings.find(item => item.id === id);
        if (b) {
          slots = slots.map(s => s.id === b.slotId ? { ...s, status: 'available' } : s);
          bookings = bookings.filter(item => item.id !== id);
          saveState(STORAGE_KEYS.SLOTS, slots);
          saveState(STORAGE_KEYS.BOOKINGS, bookings);
          renderSchedule();
          renderBookings();
        }
      });
    });
  }

  function openZoomModal(slot) {
    activeSlot = slot;
    lastCreatedBooking = null;
    zoomSlotSummary.textContent = `${slot.day} · ${slot.start} a ${slot.end} (${slot.modality})`;
    zoomBookingForm.reset();
    zoomBookingForm.style.display = 'block';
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
    if (!activeSlot) return;

    const studentName = document.getElementById('studentName').value.trim();
    const studentEmail = document.getElementById('studentEmail').value.trim();
    const subject = document.getElementById('studentSubject').value;
    const notes = document.getElementById('studentNotes').value.trim();

    const startDate = getNextDateForOffset(activeSlot.dateOffset, activeSlot.start);
    const endDate = getNextDateForOffset(activeSlot.dateOffset, activeSlot.end);

    let zoomData = null;

    // Intentar crear reunión real si server.js está corriendo con credenciales Zoom
    try {
      const resp = await fetch('/api/zoom-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: `Clase Particular: ${subject} (${studentName})`,
          startTime: startDate.toISOString(),
          durationMinutes: 60,
          studentEmail
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.joinUrl) zoomData = data;
      }
    } catch {
      // Modo estático / sin backend: usamos generador local
    }

    if (!zoomData) {
      zoomData = generateZoomMeetingLocal(activeSlot, studentName, subject);
    }

    const newBooking = {
      id: `bk-${Date.now()}`,
      slotId: activeSlot.id,
      day: activeSlot.day,
      start: activeSlot.start,
      end: activeSlot.end,
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
      studentName,
      studentEmail,
      subject,
      notes,
      zoom: zoomData
    };

    slots = slots.map(s => s.id === activeSlot.id ? { ...s, status: 'booked' } : s);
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

    renderSchedule();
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

  dayFilters.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      dayFilters.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      selectedDay = pill.dataset.day;
      renderSchedule();
    });
  });

  resetBtn.addEventListener('click', () => {
    slots = structuredClone(DEFAULT_SLOTS);
    bookings = [];
    saveState(STORAGE_KEYS.SLOTS, slots);
    saveState(STORAGE_KEYS.BOOKINGS, bookings);
    renderSchedule();
    renderBookings();
  });

  renderSchedule();
  renderBookings();
}

/* ==========================================================================
   2. AULA VIRTUAL ESTILO MOODLE (campus.html)
   ========================================================================== */

function initCampusPage() {
  let courses = loadState(STORAGE_KEYS.COURSES, DEFAULT_COURSES);
  let completed = loadState(STORAGE_KEYS.COMPLETED, {});
  let activeCourseId = courses[0].id;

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

  function getActiveCourse() {
    return courses.find(c => c.id === activeCourseId) || courses[0];
  }

  function renderCourseSidebar() {
    courseNavList.innerHTML = courses.map(c => `
      <button class="course-nav-btn ${c.id === activeCourseId ? 'active' : ''}" data-course-id="${c.id}">
        <strong>${c.title}</strong>
        <span>${c.modules.length} módulo(s)</span>
      </button>
    `).join('');

    courseNavList.querySelectorAll('.course-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCourseId = btn.dataset.courseId;
        renderCourseSidebar();
        renderActiveCourse();
      });
    });
  }

  function updateProgress(course) {
    const allMats = course.modules.flatMap(m => m.materials);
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
    courseLevel.textContent = course.level;
    courseTitle.textContent = course.title;
    courseDescription.textContent = course.description;
    updateProgress(course);

    // Módulos
    modulesContainer.innerHTML = course.modules.map(mod => `
      <article class="module-card">
        <button class="module-header" type="button">
          <div class="module-title-group">
            <h3>${mod.title}</h3>
            <p>${mod.subtitle}</p>
          </div>
          <span class="mono" style="color: var(--text-muted); font-size: 0.9rem;">▾</span>
        </button>
        <div class="module-body">
          ${mod.materials.map(mat => {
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
    `).join('');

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

  // Tabs
  function switchCampusTab(tabName) {
    document.querySelectorAll('.campus-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.style.display = p.id === `tab-${tabName}` ? 'block' : 'none';
    });
  }

  document.querySelectorAll('.campus-tab').forEach(tab => {
    tab.addEventListener('click', () => switchCampusTab(tab.dataset.tab));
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
}
