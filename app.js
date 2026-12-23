
'use strict';

/* =========================================================
   SCHOOL OS 2.4
   APPLICATION CORE
   LocalStorage • Schedule • Tutors • Grades • Homework
   Calendar • Statistics • Goals • Profile • Backup
   ========================================================= */

(() => {
  /* =======================================================
     01. CONFIGURATION
     ======================================================= */

  // Ключ оставлен прежним, чтобы сохранить данные версии 2.3.
  const STORAGE_KEY = 'school_os_23_data';
  const DATA_VERSION = 2;

  const SUBJECTS = [
    'Английский язык',
    'Кембридж',
    'Алгебра',
    'Геометрия',
    'Основы дизайна',
    'Русский язык',
    'Литература',
    'История',
    'Химия',
    'Биология',
    'География',
    'Физика',
    'Теория вероятности',
    'Обществознание',
    'Информатика',
    'ОБЗР',
    'Физкультура',
    'Музыка',
    'Технология ИКТ'
  ];

  const DAYS = [
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
    'Воскресенье'
  ];

  const SHORT_DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  const MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель',
    'Май', 'Июнь', 'Июль', 'Август',
    'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  const MONTHS_GENITIVE = [
    'января', 'февраля', 'марта', 'апреля',
    'мая', 'июня', 'июля', 'августа',
    'сентября', 'октября', 'ноября', 'декабря'
  ];

  const DEFAULT_SCHEDULE = [
    [
      'Английский язык',
      'Кембридж',
      'Геометрия',
      'Основы дизайна',
      'Русский язык',
      'Литература',
      'История'
    ],
    [
      'Алгебра',
      'Химия',
      'Биология',
      'География',
      'Физика',
      'Теория вероятности',
      'Обществознание'
    ],
    [
      'Алгебра',
      'Английский язык',
      'Русский язык',
      'Литература',
      'Информатика',
      'ОБЗР',
      'История'
    ],
    [
      'Биология',
      'Геометрия',
      'География',
      'История',
      'Химия',
      'Кембридж',
      'Физкультура'
    ],
    [
      'Физкультура',
      'Русский язык',
      'Физика',
      'Алгебра',
      'Английский язык',
      'Музыка',
      'Технология ИКТ'
    ]
  ];

  const DEFAULT_GRADE_TYPES = [
    'Контрольная работа',
    'Самостоятельная работа',
    'Домашняя работа',
    'Устный ответ',
    'Тест',
    'Практическая работа',
    'Проект',
    'Другое'
  ];

  /* =======================================================
     02. HELPERS
     ======================================================= */

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const uid = () =>
    'id_' + Date.now().toString(36) +
    Math.random().toString(36).slice(2, 9);

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);

  const formatNumber = number =>
    Number(number).toFixed(2).replace('.', ',');

  const todayISO = () => toISO(new Date());

  function toISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function parseDate(value) {
    if (!value) return new Date();

    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) return new Date();

    return new Date(year, month - 1, day);
  }

  function addDays(date, amount) {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
  }

  function startOfWeek(date) {
    const result = new Date(date);
    const day = (result.getDay() + 6) % 7;

    result.setDate(result.getDate() - day);
    result.setHours(0, 0, 0, 0);

    return result;
  }

  function formatDate(date, includeYear = false) {
    const day = date.getDate();
    const month = MONTHS_GENITIVE[date.getMonth()];
    const year = includeYear ? ` ${date.getFullYear()}` : '';

    return `${day} ${month}${year}`;
  }

  function getDayIndex(date) {
    return (date.getDay() + 6) % 7;
  }

  function average(numbers) {
    if (!numbers.length) return null;

    return numbers.reduce((sum, number) => sum + number, 0) /
      numbers.length;
  }

  function gradeFromAverage(value) {
    if (value === null || !Number.isFinite(value)) return null;

    if (value >= 4.5) return 5;
    if (value >= 3.5) return 4;
    if (value >= 2.5) return 3;

    return 2;
  }

  function gradeClass(value) {
    if (value === null || value === undefined) return 'grade-none';

    const grade = gradeFromAverage(Number(value));

    return `grade-${grade ?? 2}`;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function safeNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
  }

  function debounce(callback, delay = 200) {
    let timeout;

    return (...args) => {
      clearTimeout(timeout);

      timeout = setTimeout(() => {
        callback(...args);
      }, delay);
    };
  }

  function normalizeLesson(lesson, index) {
    if (typeof lesson === 'string') {
      return {
        id: uid(),
        subject: lesson,
        type: 'school',
        tutorName: '',
        tutorDescription: '',
        lessonNumber: index + 1,
        room: '',
        startTime: '',
        endTime: ''
      };
    }

    return {
      id: lesson.id || uid(),
      subject: String(lesson.subject || 'Новый предмет'),
      type: lesson.type === 'tutor' ? 'tutor' : 'school',
      tutorName: String(lesson.tutorName || ''),
      tutorDescription: String(lesson.tutorDescription || ''),
      lessonNumber: index + 1,
      room: String(lesson.room || ''),
      startTime: String(lesson.startTime || ''),
      endTime: String(lesson.endTime || '')
    };
  }

  /* =======================================================
     03. DEFAULT DATA
     ======================================================= */

  function createDefaultSchedule() {
    return DEFAULT_SCHEDULE.map(day =>
      day.map((subject, index) => ({
        id: uid(),
        subject,
        type: 'school',
        tutorName: '',
        tutorDescription: '',
        lessonNumber: index + 1,
        room: '',
        startTime: '',
        endTime: ''
      }))
    );
  }

  function createDefaultData() {
    return {
      version: DATA_VERSION,

      profile: null,

      settings: {
        theme: 'dark',
        animations: true
      },

      schedule: createDefaultSchedule(),

      grades: [],
      homework: [],
      events: [],
      goals: [],
      subjectGoals: {},
      scheduleOverrides: {}
    };
  }

  function normalizeData(data) {
    const defaults = createDefaultData();

    if (!data || typeof data !== 'object') {
      return defaults;
    }

    const schedule = Array.isArray(data.schedule)
      ? data.schedule
      : defaults.schedule;

    return {
      ...defaults,
      ...data,

      version: DATA_VERSION,

      settings: {
        ...defaults.settings,
        ...(data.settings || {})
      },

      schedule: Array.from({ length: 5 }, (_, dayIndex) => {
        const day = schedule[dayIndex];

        if (!Array.isArray(day)) return [];

        return day.map(normalizeLesson);
      }),

      grades: Array.isArray(data.grades) ? data.grades : [],
      homework: Array.isArray(data.homework) ? data.homework : [],
      events: Array.isArray(data.events) ? data.events : [],
      goals: Array.isArray(data.goals) ? data.goals : [],

      subjectGoals: data.subjectGoals || {},
      scheduleOverrides: data.scheduleOverrides || {}
    };
  }

  /* =======================================================
     04. STORAGE
     ======================================================= */

  let data = loadData();

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) return createDefaultData();

      return normalizeData(JSON.parse(raw));
    } catch (error) {
      console.error('School OS: ошибка загрузки данных', error);
      return createDefaultData();
    }
  }

  const saveData = debounce(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('School OS: ошибка сохранения', error);

      showToast(
        'Не удалось сохранить данные. Проверь свободное место.',
        'error'
      );
    }
  }, 100);

  function saveImmediately() {
    try {
      data.version = DATA_VERSION;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error(error);
      showToast('Ошибка сохранения данных', 'error');
    }
  }

  function updateData(callback) {
    callback(data);
    saveData();
  }

  /* =======================================================
     05. APPLICATION STATE
     ======================================================= */

  let selectedDate = new Date();
  let weekStart = startOfWeek(selectedDate);

  let calendarDate = new Date();
  let calendarSelectedDate = todayISO();

  let activeSubject = null;
  let activeLessonDate = todayISO();

  let homeworkFilter = 'all';

  let editingGradeId = null;
  let editingHomeworkId = null;
  let editingEventId = null;
  let editingGoalId = null;

  let currentPage = 'home';

  /* =======================================================
     06. TOASTS
     ======================================================= */

  function showToast(message, type = 'success') {
    const container = $('#toast-container');

    if (!container) return;

    const toast = document.createElement('div');

    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-8px)';

      setTimeout(() => toast.remove(), 250);
    }, 2600);
  }

  /* =======================================================
     07. THEME
     ======================================================= */

  function applyTheme() {
    const preference = data.settings.theme || 'dark';

    let theme = preference;

    if (preference === 'system') {
      theme = window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    }

    document.documentElement.dataset.theme = theme;

    const themeSelect = $('#theme-select');
    const settingsTheme = $('#settings-theme');

    if (themeSelect) themeSelect.value = preference;
    if (settingsTheme) settingsTheme.value = preference;

    const themeColor = theme === 'light' ? '#f5f6fa' : '#0c0d13';
    const metaTheme = $('meta[name="theme-color"]');

    if (metaTheme) metaTheme.content = themeColor;
  }

  function setTheme(theme) {
    if (!['dark', 'light', 'system'].includes(theme)) return;

    data.settings.theme = theme;

    applyTheme();
    saveData();
  }

  function setAnimations(enabled) {
    data.settings.animations = Boolean(enabled);

    document.documentElement.classList.toggle(
      'reduce-motion',
      !enabled
    );

    saveData();
  }

  /* =======================================================
     08. NAVIGATION
     ======================================================= */

  function navigate(page) {
    const target = $(`#page-${page}`);

    if (!target) {
      console.warn('Неизвестная страница:', page);
      return;
    }

    $$('.page').forEach(section => {
      section.classList.remove('active');
    });

    target.classList.add('active');

    currentPage = page;

    $$('.nav-item').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === page
      );
    });

    $$('.menu-link').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === page
      );
    });

    closeMenu();

    window.scrollTo({
      top: 0,
      behavior: data.settings.animations ? 'smooth' : 'instant'
    });

    renderPage(page);
  }

  function renderPage(page) {
    switch (page) {
      case 'home':
        renderSchedule();
        break;

      case 'grades':
        renderGrades();
        break;

      case 'subject':
        renderSubject();
        break;

      case 'statistics':
        renderStatistics();
        break;

      case 'profile':
        renderProfile();
        break;

      case 'homework':
        renderAllHomework();
        break;

      case 'calendar':
        renderCalendar();
        break;

      case 'goals':
        renderGoals();
        break;

      case 'settings':
        renderSettings();
        break;

      case 'backup':
        break;
    }
  }

  function openMenu() {
    $('#side-menu')?.classList.add('open');
    $('#menu-overlay')?.classList.remove('hidden');

    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    $('#side-menu')?.classList.remove('open');
    $('#menu-overlay')?.classList.add('hidden');

    document.body.style.overflow = '';
  }

  /* =======================================================
     09. PROFILE
     ======================================================= */

  function getProfile() {
    return data.profile;
  }

  function saveProfile(profile) {
    data.profile = {
      firstName: String(profile.firstName || '').trim(),
      lastName: String(profile.lastName || '').trim(),
      className: String(profile.className || '').trim(),
      schoolYear: String(profile.schoolYear || '').trim(),
      specialization: String(profile.specialization || '').trim()
    };

    saveImmediately();
  }

  function showApplication() {
    $('#onboarding')?.classList.add('hidden');
    $('#application')?.classList.remove('hidden');

    applyTheme();
    renderSchedule();
  }

  function showOnboarding() {
    $('#application')?.classList.add('hidden');
    $('#onboarding')?.classList.remove('hidden');
  }

  function renderProfile() {
    const profile = getProfile();

    if (!profile) return;

    const fullName = `${profile.firstName} ${profile.lastName}`.trim();

    $('#profile-full-name').textContent = fullName || 'Ученик';
    $('#profile-class').textContent = profile.className || 'Класс не указан';
    $('#profile-name-value').textContent = fullName || '—';
    $('#profile-class-value').textContent = profile.className || '—';
    $('#profile-year-value').textContent = profile.schoolYear || '—';
    $('#profile-specialization-value').textContent =
      profile.specialization || '—';

    $('#profile-avatar').textContent =
      profile.firstName?.charAt(0).toUpperCase() || 'S';

    const themeSelect = $('#theme-select');
    const animationsToggle = $('#animations-toggle');

    if (themeSelect) themeSelect.value = data.settings.theme;
    if (animationsToggle) {
      animationsToggle.checked = data.settings.animations;
    }
  }

  function openProfileEditor() {
    const profile = data.profile || {};

    openModal('Редактировать профиль', `
      <form id="edit-profile-form" class="form">

        <div class="form-row">
          <label>Имя</label>
          <input name="firstName" required value="${escapeHTML(profile.firstName || '')}">
        </div>

        <div class="form-row">
          <label>Фамилия</label>
          <input name="lastName" required value="${escapeHTML(profile.lastName || '')}">
        </div>

        <div class="form-row">
          <label>Класс</label>
          <input name="className" required value="${escapeHTML(profile.className || '')}">
        </div>

        <div class="form-row">
          <label>Учебный год</label>
          <input name="schoolYear" required value="${escapeHTML(profile.schoolYear || '')}">
        </div>

        <div class="form-row">
          <label>Специализация</label>
          <select name="specialization" required>
            ${[
              'Физико-математическое',
              'Гуманитарное',
              'Естественно-научное',
              'Социально-экономическое',
              'Универсальное',
              'Другое'
            ].map(item => `
              <option ${profile.specialization === item ? 'selected' : ''}>
                ${item}
              </option>
            `).join('')}
          </select>
        </div>

        <button class="primary-button full-width" type="submit">
          Сохранить изменения
        </button>
      </form>
    `);

    $('#edit-profile-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      saveProfile({
        firstName: form.get('firstName'),
        lastName: form.get('lastName'),
        className: form.get('className'),
        schoolYear: form.get('schoolYear'),
        specialization: form.get('specialization')
      });

      closeModal();
      renderProfile();

      showToast('Профиль обновлён');
    });
  }

  /* =======================================================
     10. SCHEDULE
     ======================================================= */

  function getScheduleForDate(date) {
    const key = toISO(date);

    if (data.scheduleOverrides[key]) {
      return data.scheduleOverrides[key].map(normalizeLesson);
    }

    const dayIndex = getDayIndex(date);

    if (dayIndex >= 5) return [];

    return data.schedule[dayIndex] || [];
  }

  function renderSchedule() {
    const today = new Date();

    const firstDay = new Date(weekStart);
    const lastDay = addDays(firstDay, 6);

    const weekLabel = $('#week-label');
    const currentMonth = $('#current-month');

    if (weekLabel) {
      weekLabel.textContent =
        `${formatDate(firstDay)} — ${formatDate(lastDay)}`;
    }

    if (currentMonth) {
      currentMonth.textContent =
        `${MONTHS[selectedDate.getMonth()].toUpperCase()} ${selectedDate.getFullYear()}`;
    }

    const calendar = $('#week-calendar');

    if (!calendar) return;

    calendar.innerHTML = '';

    for (let index = 0; index < 7; index++) {
      const date = addDays(weekStart, index);
      const dateISO = toISO(date);

      const button = document.createElement('button');

      button.className = 'day-button';

      if (dateISO === toISO(selectedDate)) {
        button.classList.add('selected');
      }

      if (dateISO === todayISO()) {
        button.classList.add('today');
      }

      button.innerHTML = `
        <span class="day-name">${SHORT_DAYS[index]}</span>
        <span class="day-number">${date.getDate()}</span>
      `;

      button.addEventListener('click', () => {
        selectedDate = new Date(date);
        renderSchedule();
      });

      calendar.appendChild(button);
    }

    const selectedTitle = $('#selected-day-title');
    const selectedLabel = $('#selected-date-label');

    if (selectedTitle) {
      selectedTitle.textContent = DAYS[getDayIndex(selectedDate)];
    }

    if (selectedLabel) {
      selectedLabel.textContent =
        formatDate(selectedDate, true).toUpperCase();
    }

    const lessons = getScheduleForDate(selectedDate);
    const list = $('#schedule-list');

    if (!list) return;

    list.innerHTML = '';

    $('#schedule-empty')?.classList.toggle(
      'hidden',
      lessons.length > 0
    );

    lessons.forEach((lesson, index) => {
      const card = document.createElement('article');

      card.className = 'lesson-card';

      const time = lesson.startTime
        ? `${lesson.startTime}${lesson.endTime ? ' – ' + lesson.endTime : ''}`
        : `Урок ${index + 1}`;

      const tutorMeta = lesson.type === 'tutor'
        ? `
          <span class="lesson-type-badge tutor">Репетитор</span>
          ${lesson.tutorName
            ? `<span>${escapeHTML(lesson.tutorName)}</span>`
            : ''}
        `
        : `<span class="lesson-type-badge school">Школьный предмет</span>`;

      card.innerHTML = `
        <div class="lesson-number">${index + 1}</div>

        <div class="lesson-info">
          <div class="lesson-name">${escapeHTML(lesson.subject)}</div>

          <div class="lesson-meta">
            <span>${escapeHTML(time)}</span>

            ${lesson.room
              ? `<span class="lesson-room">Кабинет ${escapeHTML(lesson.room)}</span>`
              : ''}
          </div>

          <div class="lesson-meta lesson-extra-meta">
            ${tutorMeta}
          </div>
        </div>

        <span class="lesson-arrow">›</span>
      `;

      card.addEventListener('click', () => {
        openSubject(lesson.subject, toISO(selectedDate));
      });

      list.appendChild(card);
    });
  }

  function moveWeek(amount) {
    weekStart = addDays(weekStart, amount * 7);
    selectedDate = new Date(weekStart);

    renderSchedule();
  }

  function selectToday() {
    selectedDate = new Date();
    weekStart = startOfWeek(selectedDate);

    renderSchedule();
  }

  /* =======================================================
     11. SCHEDULE EDITOR
     ======================================================= */

  function openScheduleEditor() {
    const dayNames = DAYS.slice(0, 5);
    let activeDay = 0;

    function buildEditor() {
      const lessons = data.schedule[activeDay] || [];

      return `
        <div class="schedule-editor">

          <div class="schedule-editor-toolbar">
            <div class="homework-filters">
              ${dayNames.map((day, index) => `
                <button type="button"
                  class="filter-button ${index === activeDay ? 'active' : ''}"
                  data-edit-day="${index}">
                  ${SHORT_DAYS[index]}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="schedule-editor-list">
            ${lessons.length ? lessons.map((lesson, index) => `
              <div class="schedule-editor-row" data-lesson-index="${index}">

                <div class="lesson-number">${index + 1}</div>

                <div class="schedule-editor-fields">

                  <div class="schedule-editor-toolbar">
                    <select class="schedule-lesson-type"
                      data-index="${index}">
                      <option value="school"
                        ${lesson.type !== 'tutor' ? 'selected' : ''}>
                        Школьный предмет
                      </option>
                      <option value="tutor"
                        ${lesson.type === 'tutor' ? 'selected' : ''}>
                        Репетитор
                      </option>
                    </select>
                  </div>

                  <div class="schedule-editor-subject">
                    <input
                      class="schedule-subject"
                      data-index="${index}"
                      value="${escapeHTML(lesson.subject)}"
                      placeholder="Предмет или дисциплина"
                      list="school-subject-options">
                  </div>

                  <div class="tutor-details ${lesson.type === 'tutor' ? '' : 'hidden'}"
                    data-tutor-details="${index}">

                    <input
                      class="schedule-tutor-name"
                      data-index="${index}"
                      value="${escapeHTML(lesson.tutorName || '')}"
                      placeholder="Имя репетитора">

                    <input
                      class="schedule-tutor-description"
                      data-index="${index}"
                      value="${escapeHTML(lesson.tutorDescription || '')}"
                      placeholder="Описание занятия (необязательно)">
                  </div>

                  <div class="lesson-meta schedule-editor-meta">
                    <input class="schedule-room"
                      data-index="${index}"
                      placeholder="Кабинет"
                      value="${escapeHTML(lesson.room || '')}">

                    <input class="schedule-start"
                      data-index="${index}"
                      type="time"
                      aria-label="Начало урока"
                      value="${escapeHTML(lesson.startTime || '')}">

                    <input class="schedule-end"
                      data-index="${index}"
                      type="time"
                      aria-label="Конец урока"
                      value="${escapeHTML(lesson.endTime || '')}">
                  </div>
                </div>

                <button type="button"
                  class="icon-button schedule-editor-delete remove-schedule-lesson"
                  data-index="${index}"
                  aria-label="Удалить занятие">
                  ×
                </button>
              </div>
            `).join('') : `
              <div class="schedule-editor-empty">
                На этот день пока нет занятий.
              </div>
            `}
          </div>

          <datalist id="school-subject-options">
            ${SUBJECTS.map(subject => `
              <option value="${escapeHTML(subject)}"></option>
            `).join('')}
          </datalist>

          <div class="schedule-editor-actions">
            <button type="button" id="add-schedule-lesson"
              class="secondary-button full-width schedule-editor-add">
              + Добавить занятие
            </button>

            <button type="button" id="save-schedule"
              class="primary-button full-width mt-10">
              Сохранить расписание
            </button>
          </div>
        </div>
      `;
    }

    openModal('Изменить расписание', buildEditor());

    function collectLessons() {
      const result = [...(data.schedule[activeDay] || [])]
        .map(normalizeLesson);

      $$('.schedule-subject', $('#modal-content')).forEach(input => {
        const index = Number(input.dataset.index);

        if (!result[index]) return;

        result[index].subject = input.value.trim();

        const getValue = selector =>
          $(`${selector}[data-index="${index}"]`, $('#modal-content'))?.value || '';

        result[index].type =
          getValue('.schedule-lesson-type') === 'tutor'
            ? 'tutor'
            : 'school';

        result[index].tutorName = getValue('.schedule-tutor-name').trim();
        result[index].tutorDescription =
          getValue('.schedule-tutor-description').trim();

        result[index].room = getValue('.schedule-room');
        result[index].startTime = getValue('.schedule-start');
        result[index].endTime = getValue('.schedule-end');
      });

      return result
        .filter(lesson => lesson.subject)
        .map((lesson, index) => ({
          ...lesson,
          lessonNumber: index + 1
        }));
    }

    function refreshEditor() {
      $('#modal-content').innerHTML = buildEditor();
    }

    $('#modal-content').addEventListener('change', event => {
      const typeSelect = event.target.closest('.schedule-lesson-type');

      if (!typeSelect) return;

      const index = Number(typeSelect.dataset.index);
      const details = $(`[data-tutor-details="${index}"]`, $('#modal-content'));

      if (details) {
        details.classList.toggle('hidden', typeSelect.value !== 'tutor');
      }
    });

    $('#modal-content').addEventListener('click', event => {
      const dayButton = event.target.closest('[data-edit-day]');

      if (dayButton) {
        data.schedule[activeDay] = collectLessons();
        activeDay = Number(dayButton.dataset.editDay);

        refreshEditor();
        return;
      }

      if (event.target.closest('#add-schedule-lesson')) {
        const lessons = collectLessons();

        lessons.push({
          id: uid(),
          subject: SUBJECTS[0],
          type: 'school',
          tutorName: '',
          tutorDescription: '',
          room: '',
          startTime: '',
          endTime: '',
          lessonNumber: lessons.length + 1
        });

        data.schedule[activeDay] = lessons;

        refreshEditor();
        return;
      }

      const removeButton = event.target.closest('.remove-schedule-lesson');

      if (removeButton) {
        const lessons = collectLessons();

        lessons.splice(Number(removeButton.dataset.index), 1);

        data.schedule[activeDay] = lessons.map((lesson, index) => ({
          ...lesson,
          lessonNumber: index + 1
        }));

        refreshEditor();
        return;
      }

      if (event.target.closest('#save-schedule')) {
        data.schedule[activeDay] = collectLessons();

        saveImmediately();

        closeModal();
        renderSchedule();

        showToast('Расписание сохранено');
      }
    });
  }

  /* =======================================================
     12. SUBJECTS
     ======================================================= */

  function getSubjectGrades(subject) {
    return data.grades
      .filter(grade => grade.subject === subject)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function getSubjectAverage(subject) {
    const grades = getSubjectGrades(subject);

    return average(grades.map(item => Number(item.value)));
  }

  function getAllSubjects() {
    const result = [...SUBJECTS];

    data.schedule.forEach(day => {
      day.forEach(lesson => {
        if (lesson.subject && !result.includes(lesson.subject)) {
          result.push(lesson.subject);
        }
      });
    });

    data.grades.forEach(grade => {
      if (!result.includes(grade.subject)) {
        result.push(grade.subject);
      }
    });

    return result;
  }

  function renderGrades() {
    const subjects = getAllSubjects();
    const allValues = data.grades.map(grade => Number(grade.value));
    const overall = average(allValues);

    $('#overall-average').textContent =
      overall === null ? '—' : formatNumber(overall);

    $('#subjects-count').textContent =
      `${subjects.length} предметов`;

    const list = $('#subjects-list');

    list.innerHTML = '';

    subjects.forEach(subject => {
      const subjectAverage = getSubjectAverage(subject);
      const count = getSubjectGrades(subject).length;
      const grade = gradeFromAverage(subjectAverage);

      const card = document.createElement('article');

      card.className = 'subject-card';

      card.innerHTML = `
        <div>
          <div class="subject-card-name">${escapeHTML(subject)}</div>
          <div class="subject-card-meta">
            ${count} ${pluralize(count, 'оценка', 'оценки', 'оценок')}
            ${subjectAverage !== null
              ? ` · Средний ${formatNumber(subjectAverage)}`
              : ''}
          </div>
        </div>

        <div class="subject-card-grade ${gradeClass(subjectAverage)}">
          ${grade === null
            ? '<span class="grade-empty-square" aria-label="Нет оценок"></span>'
            : grade}
        </div>
      `;

      card.addEventListener('click', () => {
        openSubject(subject, todayISO());
      });

      list.appendChild(card);
    });
  }

  function pluralize(number, one, few, many) {
    const n = Math.abs(number) % 100;
    const last = n % 10;

    if (n > 10 && n < 20) return many;
    if (last > 1 && last < 5) return few;
    if (last === 1) return one;

    return many;
  }

  function openSubject(subject, date = todayISO()) {
    activeSubject = subject;
    activeLessonDate = date;

    navigate('subject');
  }

  /* =======================================================
     13. SUBJECT DETAIL
     ======================================================= */

  function renderSubject() {
    if (!activeSubject) {
      navigate('grades');
      return;
    }

    $('#subject-title').textContent = activeSubject;

    const grades = getSubjectGrades(activeSubject);
    const subjectAverage = getSubjectAverage(activeSubject);
    const roundedGrade = gradeFromAverage(subjectAverage);

    $('#subject-average').textContent =
      subjectAverage === null ? '—' : formatNumber(subjectAverage);

    $('#subject-grade').textContent = roundedGrade ?? '—';

    $('#subject-grade').className =
      `grade-badge ${gradeClass(subjectAverage)}`;

    $('#subject-average-description').textContent =
      subjectAverage === null
        ? 'Нет оценок'
        : `На основании ${grades.length} ${pluralize(
            grades.length,
            'оценки',
            'оценок',
            'оценок'
          )}`;

    const progress = subjectAverage === null
      ? 0
      : clamp(subjectAverage / 5 * 100, 0, 100);

    $('#subject-progress').style.width = `${progress}%`;

    const history = $('#grade-history');

    history.innerHTML = '';

    if (!grades.length) {
      history.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">★</div>
          <h3>Нет оценок</h3>
          <p>Добавь первую оценку по предмету.</p>
        </div>
      `;
    }

    grades.forEach(grade => {
      const entry = document.createElement('div');

      entry.className = 'grade-entry';

      entry.innerHTML = `
        <div class="grade-entry-value ${gradeClass(grade.value)}">
          ${escapeHTML(grade.value)}
        </div>

        <div>
          <div class="grade-entry-title">
            ${escapeHTML(grade.type || 'Оценка')}
          </div>

          <div class="grade-entry-meta">
            ${formatDate(parseDate(grade.date), true)}
            ${grade.comment ? ' · ' + escapeHTML(grade.comment) : ''}
          </div>
        </div>

        <div class="grade-entry-actions">
          <button type="button"
            data-edit-grade="${grade.id}"
            aria-label="Редактировать оценку">✎</button>

          <button type="button"
            data-delete-grade="${grade.id}"
            aria-label="Удалить оценку">×</button>
        </div>
      `;

      history.appendChild(entry);
    });

    const goal = safeNumber(data.subjectGoals[activeSubject], 5);

    $('#subject-goal-value').textContent = formatNumber(goal);

    renderSubjectHomework();
    drawSubjectChart();
  }

  /* =======================================================
     14. GRADE CRUD
     ======================================================= */

  function openGradeEditor(grade = null) {
    editingGradeId = grade?.id || null;

    const isEditing = Boolean(grade);
    const today = todayISO();

    openModal(
      isEditing ? 'Изменить оценку' : 'Новая оценка',
      `
        <form id="grade-form" class="form">

          <div class="form-row">
            <label>Предмет</label>
            <select name="subject" required>
              ${getAllSubjects().map(subject => `
                <option ${subject === (grade?.subject || activeSubject) ? 'selected' : ''}>
                  ${escapeHTML(subject)}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-row">
            <label>Оценка</label>
            <select name="value" required>
              ${[2, 3, 4, 5].map(value => `
                <option value="${value}"
                  ${Number(grade?.value || 5) === value ? 'selected' : ''}>
                  ${value}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-row">
            <label>Тип работы</label>
            <select name="type">
              ${DEFAULT_GRADE_TYPES.map(type => `
                <option ${grade?.type === type ? 'selected' : ''}>
                  ${type}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-row">
            <label>Дата</label>
            <input name="date" type="date"
              value="${escapeHTML(grade?.date || activeLessonDate || today)}"
              required>
          </div>

          <div class="form-row">
            <label>Комментарий</label>
            <textarea name="comment"
              placeholder="Дополнительная информация...">${escapeHTML(grade?.comment || '')}</textarea>
          </div>

          <button class="primary-button full-width" type="submit">
            ${isEditing ? 'Сохранить изменения' : 'Добавить оценку'}
          </button>
        </form>
      `
    );

    $('#grade-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const gradeData = {
        id: editingGradeId || uid(),
        subject: String(form.get('subject')),
        value: Number(form.get('value')),
        type: String(form.get('type')),
        date: String(form.get('date')),
        comment: String(form.get('comment') || '').trim()
      };

      if (!Number.isFinite(gradeData.value) ||
          gradeData.value < 2 ||
          gradeData.value > 5) {
        showToast('Некорректная оценка', 'error');
        return;
      }

      if (editingGradeId) {
        const index = data.grades.findIndex(
          item => item.id === editingGradeId
        );

        if (index !== -1) data.grades[index] = gradeData;
      } else {
        data.grades.push(gradeData);
      }

      saveImmediately();

      activeSubject = gradeData.subject;

      closeModal();
      renderPage(currentPage);

      showToast(
        editingGradeId ? 'Оценка изменена' : 'Оценка добавлена'
      );

      editingGradeId = null;
    });
  }

  function deleteGrade(id) {
    const grade = data.grades.find(item => item.id === id);

    if (!grade) return;
    if (!confirm('Удалить эту оценку?')) return;

    data.grades = data.grades.filter(item => item.id !== id);

    saveImmediately();
    renderPage(currentPage);

    showToast('Оценка удалена');
  }

  /* =======================================================
     15. SUBJECT GOALS
     ======================================================= */

  function editSubjectGoal() {
    if (!activeSubject) return;

    const current = safeNumber(data.subjectGoals[activeSubject], 5);

    openModal('Цель по предмету', `
      <form id="subject-goal-form" class="form">

        <div class="form-row">
          <label>Желаемый средний балл</label>

          <input name="goal"
            type="number"
            min="2"
            max="5"
            step="0.01"
            value="${current.toFixed(2)}"
            required>
        </div>

        <button class="primary-button full-width" type="submit">
          Сохранить цель
        </button>
      </form>
    `);

    $('#subject-goal-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);
      const value = Number(form.get('goal'));

      if (!Number.isFinite(value) || value < 2 || value > 5) {
        showToast('Укажи значение от 2 до 5', 'error');
        return;
      }

      data.subjectGoals[activeSubject] = value;

      saveImmediately();
      closeModal();
      renderSubject();

      showToast('Цель обновлена');
    });
  }

  /* =======================================================
     16. HOMEWORK CRUD
     ======================================================= */

  function getSubjectHomework(subject) {
    return data.homework
      .filter(item => item.subject === subject)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function openHomeworkEditor(subject, date, homework = null) {
    editingHomeworkId = homework?.id || null;

    openModal(
      homework ? 'Изменить задание' : 'Новое домашнее задание',
      `
        <form id="homework-form" class="form">

          <div class="form-row">
            <label>Предмет</label>

            <select name="subject" required>
              ${getAllSubjects().map(item => `
                <option ${item === (homework?.subject || subject) ? 'selected' : ''}>
                  ${escapeHTML(item)}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="form-row">
            <label>Название задания</label>
            <input name="title"
              value="${escapeHTML(homework?.title || '')}"
              placeholder="Например, упражнения 12–15"
              required>
          </div>

          <div class="form-row">
            <label>Описание</label>
            <textarea name="description"
              placeholder="Подробности задания...">${escapeHTML(homework?.description || '')}</textarea>
          </div>

          <div class="form-row">
            <label>Дата урока</label>
            <input name="date"
              type="date"
              value="${escapeHTML(homework?.date || date || todayISO())}"
              required>
          </div>

          <button class="primary-button full-width" type="submit">
            ${homework ? 'Сохранить изменения' : 'Добавить задание'}
          </button>
        </form>
      `
    );

    $('#homework-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const item = {
        id: editingHomeworkId || uid(),
        subject: String(form.get('subject')),
        title: String(form.get('title')).trim(),
        description: String(form.get('description') || '').trim(),
        date: String(form.get('date')),
        completed: homework?.completed || false,
        createdAt: homework?.createdAt || Date.now()
      };

      if (!item.title || !item.date) {
        showToast('Заполни обязательные поля', 'error');
        return;
      }

      if (editingHomeworkId) {
        const index = data.homework.findIndex(
          entry => entry.id === editingHomeworkId
        );

        if (index !== -1) data.homework[index] = item;
      } else {
        data.homework.push(item);
      }

      saveImmediately();

      closeModal();
      renderPage(currentPage);

      showToast(
        editingHomeworkId ? 'Задание изменено' : 'Задание добавлено'
      );

      editingHomeworkId = null;
    });
  }

  function toggleHomework(id) {
    const item = data.homework.find(entry => entry.id === id);

    if (!item) return;

    item.completed = !item.completed;

    saveImmediately();
    renderPage(currentPage);
  }

  function deleteHomework(id) {
    if (!confirm('Удалить это домашнее задание?')) return;

    data.homework = data.homework.filter(item => item.id !== id);

    saveImmediately();
    renderPage(currentPage);

    showToast('Задание удалено');
  }

  function homeworkHTML(item) {
    return `
      <div class="homework-item ${item.completed ? 'completed' : ''}">

        <input
          class="homework-checkbox"
          type="checkbox"
          data-toggle-homework="${item.id}"
          ${item.completed ? 'checked' : ''}
          aria-label="Отметить задание выполненным">

        <div class="homework-item-content">
          <div class="homework-item-title">
            ${escapeHTML(item.title)}
          </div>

          ${item.description ? `
            <div class="homework-item-description">
              ${escapeHTML(item.description)}
            </div>
          ` : ''}

          <div class="homework-item-meta">
            <span>${escapeHTML(item.subject)}</span>
            <span>${formatDate(parseDate(item.date), true)}</span>
          </div>

          <div class="grade-entry-actions mt-10">
            <button type="button" data-edit-homework="${item.id}">✎</button>
            <button type="button" data-delete-homework="${item.id}">×</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSubjectHomework() {
    const list = $('#subject-homework');

    if (!list) return;

    const items = getSubjectHomework(activeSubject);

    list.innerHTML = '';

    const addButton = document.createElement('button');

    addButton.className = 'secondary-button full-width';
    addButton.textContent = '+ Добавить задание';

    addButton.addEventListener('click', () => {
      openHomeworkEditor(activeSubject, activeLessonDate);
    });

    list.appendChild(addButton);

    if (!items.length) {
      const empty = document.createElement('p');

      empty.className = 'muted';
      empty.style.marginTop = '15px';
      empty.textContent = 'Для этого предмета пока нет заданий.';

      list.appendChild(empty);
      return;
    }

    items.forEach(item => {
      const wrapper = document.createElement('div');

      wrapper.innerHTML = homeworkHTML(item);
      list.appendChild(wrapper.firstElementChild);
    });
  }

  function renderAllHomework() {
    const list = $('#all-homework-list');

    if (!list) return;

    let items = [...data.homework];

    if (homeworkFilter === 'active') {
      items = items.filter(item => !item.completed);
    }

    if (homeworkFilter === 'completed') {
      items = items.filter(item => item.completed);
    }

    items.sort((a, b) => a.date.localeCompare(b.date));

    list.innerHTML = '';

    $('#homework-empty')?.classList.toggle(
      'hidden',
      items.length > 0
    );

    items.forEach(item => {
      const wrapper = document.createElement('div');

      wrapper.innerHTML = homeworkHTML(item);
      list.appendChild(wrapper.firstElementChild);
    });

    $$('.filter-button[data-homework-filter]').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.homeworkFilter === homeworkFilter
      );
    });
  }

  /* =======================================================
     17. CALENDAR
     ======================================================= */

  function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    $('#calendar-month-label').textContent =
      `${MONTHS[month]} ${year}`;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const offset = (firstDay.getDay() + 6) % 7;
    const totalCells = Math.ceil((offset + lastDay.getDate()) / 7) * 7;

    const grid = $('#calendar-grid');

    grid.innerHTML = '';

    for (let index = 0; index < totalCells; index++) {
      const date = new Date(year, month, index - offset + 1);
      const dateISO = toISO(date);

      const button = document.createElement('button');

      button.className = 'calendar-day';

      if (date.getMonth() !== month) {
        button.classList.add('other-month');
      }

      if (dateISO === todayISO()) {
        button.classList.add('today');
      }

      if (dateISO === calendarSelectedDate) {
        button.classList.add('selected');
      }

      if (data.events.some(event => event.date === dateISO)) {
        button.classList.add('has-event');
      }

      button.textContent = date.getDate();

      button.addEventListener('click', () => {
        calendarSelectedDate = dateISO;
        calendarDate = new Date(date);

        renderCalendar();
      });

      grid.appendChild(button);
    }

    renderCalendarEvents();
  }

  function renderCalendarEvents() {
    const container = $('#calendar-events');

    const events = data.events
      .filter(event => event.date === calendarSelectedDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

    container.innerHTML = '';

    if (!events.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">▦</div>
          <h3>Нет событий</h3>
          <p>На эту дату ничего не запланировано.</p>
        </div>
      `;
      return;
    }

    events.forEach(event => {
      const card = document.createElement('div');

      card.className = 'recommendation-card';

      card.innerHTML = `
        <strong>${escapeHTML(event.title)}</strong>
        <p>
          ${event.time ? escapeHTML(event.time) + ' · ' : ''}
          ${escapeHTML(event.description || 'Учебное событие')}
        </p>

        <div class="grade-entry-actions mt-10">
          <button data-edit-event="${event.id}">✎</button>
          <button data-delete-event="${event.id}">×</button>
        </div>
      `;

      container.appendChild(card);
    });
  }

  function openEventEditor(event = null) {
    editingEventId = event?.id || null;

    openModal(
      event ? 'Изменить событие' : 'Новое событие',
      `
        <form id="event-form" class="form">

          <div class="form-row">
            <label>Название</label>
            <input name="title"
              value="${escapeHTML(event?.title || '')}"
              placeholder="Например, контрольная работа"
              required>
          </div>

          <div class="form-row">
            <label>Дата</label>
            <input name="date" type="date"
              value="${escapeHTML(event?.date || calendarSelectedDate)}"
              required>
          </div>

          <div class="form-row">
            <label>Время</label>
            <input name="time" type="time"
              value="${escapeHTML(event?.time || '')}">
          </div>

          <div class="form-row">
            <label>Описание</label>
            <textarea name="description"
              placeholder="Дополнительная информация...">${escapeHTML(event?.description || '')}</textarea>
          </div>

          <button class="primary-button full-width" type="submit">
            Сохранить событие
          </button>
        </form>
      `
    );

    $('#event-form').addEventListener('submit', eventHandler => {
      eventHandler.preventDefault();

      const form = new FormData(eventHandler.currentTarget);

      const item = {
        id: editingEventId || uid(),
        title: String(form.get('title')).trim(),
        date: String(form.get('date')),
        time: String(form.get('time') || ''),
        description: String(form.get('description') || '').trim()
      };

      if (editingEventId) {
        const index = data.events.findIndex(
          entry => entry.id === editingEventId
        );

        if (index !== -1) data.events[index] = item;
      } else {
        data.events.push(item);
      }

      calendarSelectedDate = item.date;
      calendarDate = parseDate(item.date);

      saveImmediately();

      closeModal();
      renderCalendar();

      showToast('Событие сохранено');
      editingEventId = null;
    });
  }

  function deleteEvent(id) {
    if (!confirm('Удалить событие?')) return;

    data.events = data.events.filter(item => item.id !== id);

    saveImmediately();
    renderCalendar();

    showToast('Событие удалено');
  }

  /* =======================================================
     18. GENERAL GOALS
     ======================================================= */

  function renderGoals() {
    const list = $('#goals-list');

    list.innerHTML = '';

    $('#goals-empty')?.classList.toggle(
      'hidden',
      data.goals.length > 0
    );

    data.goals.forEach(goal => {
      const card = document.createElement('div');

      card.className = 'goal-item';

      const progress = clamp(safeNumber(goal.progress), 0, 100);

      card.innerHTML = `
        <div class="goal-item-header">
          <div class="goal-item-title">
            ${escapeHTML(goal.title)}
          </div>

          <span class="muted">${progress}%</span>
        </div>

        ${goal.description ? `
          <p class="muted mt-10">${escapeHTML(goal.description)}</p>
        ` : ''}

        <div class="goal-item-progress">
          <div class="progress-track">
            <div class="progress-fill" style="width:${progress}%"></div>
          </div>
        </div>

        <div class="goal-item-footer">
          <span>${goal.date ? formatDate(parseDate(goal.date), true) : 'Без срока'}</span>

          <div class="grade-entry-actions">
            <button data-progress-goal="${goal.id}">↗</button>
            <button data-edit-goal="${goal.id}">✎</button>
            <button data-delete-goal="${goal.id}">×</button>
          </div>
        </div>
      `;

      list.appendChild(card);
    });
  }

  function openGoalEditor(goal = null) {
    editingGoalId = goal?.id || null;

    openModal(
      goal ? 'Изменить цель' : 'Новая учебная цель',
      `
        <form id="goal-form" class="form">

          <div class="form-row">
            <label>Название цели</label>
            <input name="title"
              value="${escapeHTML(goal?.title || '')}"
              placeholder="Например, улучшить алгебру"
              required>
          </div>

          <div class="form-row">
            <label>Описание</label>
            <textarea name="description">${escapeHTML(goal?.description || '')}</textarea>
          </div>

          <div class="form-row">
            <label>Срок выполнения</label>
            <input name="date" type="date"
              value="${escapeHTML(goal?.date || '')}">
          </div>

          <div class="form-row">
            <label>Прогресс (%)</label>
            <input name="progress" type="number"
              min="0" max="100"
              value="${safeNumber(goal?.progress)}">
          </div>

          <button class="primary-button full-width" type="submit">
            Сохранить цель
          </button>
        </form>
      `
    );

    $('#goal-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const item = {
        id: editingGoalId || uid(),
        title: String(form.get('title')).trim(),
        description: String(form.get('description') || '').trim(),
        date: String(form.get('date') || ''),
        progress: clamp(safeNumber(form.get('progress')), 0, 100)
      };

      if (!item.title) return;

      if (editingGoalId) {
        const index = data.goals.findIndex(
          entry => entry.id === editingGoalId
        );

        if (index !== -1) data.goals[index] = item;
      } else {
        data.goals.push(item);
      }

      saveImmediately();

      closeModal();
      renderGoals();

      showToast('Цель сохранена');
      editingGoalId = null;
    });
  }

  function editGoalProgress(id) {
    const goal = data.goals.find(item => item.id === id);

    if (!goal) return;

    openModal('Прогресс цели', `
      <form id="goal-progress-form" class="form">
        <div class="form-row">
          <label>Прогресс от 0 до 100%</label>
          <input name="progress" type="number"
            min="0" max="100"
            value="${goal.progress}">
        </div>

        <button class="primary-button full-width" type="submit">
          Обновить прогресс
        </button>
      </form>
    `);

    $('#goal-progress-form').addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      goal.progress = clamp(
        safeNumber(form.get('progress')),
        0,
        100
      );

      saveImmediately();

      closeModal();
      renderGoals();

      showToast('Прогресс обновлён');
    });
  }

  function deleteGoal(id) {
    if (!confirm('Удалить эту цель?')) return;

    data.goals = data.goals.filter(item => item.id !== id);

    saveImmediately();
    renderGoals();

    showToast('Цель удалена');
  }

  /* =======================================================
     19. STATISTICS
     ======================================================= */

  function renderStatistics() {
    const grades = data.grades;
    const values = grades.map(item => Number(item.value));
    const overall = average(values);

    $('#stats-average').textContent =
      overall === null ? '—' : formatNumber(overall);

    $('#stats-grades-count').textContent = grades.length;

    const subjects = getAllSubjects()
      .map(subject => ({
        subject,
        average: getSubjectAverage(subject),
        count: getSubjectGrades(subject).length
      }))
      .filter(item => item.average !== null)
      .sort((a, b) => b.average - a.average);

    $('#stats-best-subject').textContent =
      subjects[0]?.subject || '—';

    $('#stats-weak-subject').textContent =
      subjects.length ? subjects[subjects.length - 1].subject : '—';

    const container = $('#statistics-subjects');

    container.innerHTML = '';

    subjects.forEach(item => {
      const card = document.createElement('div');

      card.className = 'subject-card';

      card.innerHTML = `
        <div>
          <div class="subject-card-name">
            ${escapeHTML(item.subject)}
          </div>

          <div class="subject-card-meta">
            ${item.count} оценок
          </div>
        </div>

        <div class="subject-card-grade ${gradeClass(item.average)}">
          ${formatNumber(item.average)}
        </div>
      `;

      container.appendChild(card);
    });

    renderRecommendations(subjects);
    drawOverallChart();
  }

  function renderRecommendations(subjects) {
    const container = $('#statistics-recommendations');

    container.innerHTML = '';

    if (!subjects.length) {
      container.innerHTML = `
        <div class="recommendation-card">
          <strong>Пока недостаточно данных</strong>
          <p>Добавляй оценки, чтобы получать статистику.</p>
        </div>
      `;
      return;
    }

    const weakest = subjects[subjects.length - 1];
    const strongest = subjects[0];

    const recommendations = [];

    if (weakest.average < 4) {
      recommendations.push({
        title: `Обрати внимание на предмет: ${weakest.subject}`,
        text: `Текущий средний балл — ${formatNumber(weakest.average)}. Попробуй уделить этому предмету немного больше внимания.`
      });
    }

    recommendations.push({
      title: `Сильный предмет: ${strongest.subject}`,
      text: `Средний балл — ${formatNumber(strongest.average)}. Продолжай поддерживать результат.`
    });

    recommendations.forEach(item => {
      const card = document.createElement('div');

      card.className = 'recommendation-card';

      card.innerHTML = `
        <strong>${escapeHTML(item.title)}</strong>
        <p>${escapeHTML(item.text)}</p>
      `;

      container.appendChild(card);
    });
  }

  /* =======================================================
     20. CHART ENGINE
     ======================================================= */

  function drawChart(canvas, values, labels) {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    const width = Math.max(
      280,
      canvas.parentElement.clientWidth - 34
    );

    const height = 170;
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    canvas.style.width = '100%';
    canvas.style.height = `${height}px`;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);

    const muted = styles.getPropertyValue('--text-muted').trim();
    const accent = styles.getPropertyValue('--accent').trim();
    const border = styles.getPropertyValue('--border-strong').trim();

    const left = 27;
    const right = 12;
    const top = 13;
    const bottom = 28;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const min = 1;
    const max = 5;

    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';

    for (let value = 2; value <= 5; value++) {
      const y = top + chartHeight -
        ((value - min) / (max - min)) * chartHeight;

      ctx.strokeStyle = border;
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(width - right, y);
      ctx.stroke();

      ctx.fillText(String(value), left - 9, y + 3);
    }

    if (!values.length) {
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.fillText('Пока нет данных', width / 2, height / 2);
      return;
    }

    const points = values.map((value, index) => {
      const x = values.length === 1
        ? left + chartWidth / 2
        : left + (index / (values.length - 1)) * chartWidth;

      const y = top + chartHeight -
        ((value - min) / (max - min)) * chartHeight;

      return { x, y, value };
    });

    const gradient = ctx.createLinearGradient(0, top, 0, height);

    gradient.addColorStop(0, 'rgba(167,139,250,0.22)');
    gradient.addColorStop(1, 'rgba(167,139,250,0)');

    ctx.beginPath();
    ctx.moveTo(points[0].x, top + chartHeight);

    points.forEach(point => ctx.lineTo(point.x, point.y));

    ctx.lineTo(points[points.length - 1].x, top + chartHeight);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();

    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    points.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });

    ctx.fillStyle = muted;
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';

    points.forEach((point, index) => {
      if (values.length > 7 && index % 2 !== 0) return;

      ctx.fillText(labels[index] || '', point.x, height - 8);
    });
  }

  function drawSubjectChart() {
    if (!activeSubject) return;

    const grades = getSubjectGrades(activeSubject).reverse();
    const values = grades.map(item => Number(item.value));

    const labels = grades.map(item => {
      const date = parseDate(item.date);
      return `${date.getDate()}.${date.getMonth() + 1}`;
    });

    drawChart($('#subject-chart'), values, labels);
  }

  function drawOverallChart() {
    const sorted = [...data.grades]
      .sort((a, b) => a.date.localeCompare(b.date));

    const values = sorted.map(item => Number(item.value));

    const labels = sorted.map(item => {
      const date = parseDate(item.date);
      return `${date.getDate()}.${date.getMonth() + 1}`;
    });

    drawChart($('#overall-chart'), values, labels);
  }

  /* =======================================================
     21. SETTINGS
     ======================================================= */

  function renderSettings() {
    const theme = $('#settings-theme');
    const animations = $('#settings-animations');

    if (theme) theme.value = data.settings.theme;
    if (animations) animations.checked = data.settings.animations;
  }

  /* =======================================================
     22. MODAL ENGINE
     ======================================================= */

  function openModal(title, content) {
    $('#modal-title').textContent = title;
    $('#modal-content').innerHTML = content;

    $('#modal-overlay').classList.remove('hidden');

    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    $('#modal-overlay').classList.add('hidden');
    $('#modal-content').innerHTML = '';

    document.body.style.overflow = '';
  }

  /* =======================================================
     23. WHAT'S NEW
     ======================================================= */

  function openWhatsNew() {
    openModal('Что нового в School OS 2.4?', `
      <div class="whats-new-content">

        <div class="whats-new-item">
          <span class="lesson-type-badge school">Расписание</span>
          <h3>Редактор расписания</h3>
          <p>
            Теперь расписание можно изменять прямо в приложении:
            добавлять, удалять и редактировать занятия, указывать
            кабинеты и время.
          </p>
        </div>

        <div class="whats-new-item">
          <span class="lesson-type-badge tutor">Репетиторы</span>
          <h3>Занятия с репетиторами</h3>
          <p>
            Добавляй занятия с репетиторами в общее расписание.
            Можно указать имя преподавателя, дисциплину и описание.
          </p>
        </div>

        <div class="whats-new-item">
          <span class="lesson-type-badge school">Интерфейс</span>
          <h3>Обновлённый внешний вид</h3>
          <p>
            Более объёмные карточки, аккуратные тени,
            улучшенные состояния кнопок и плавные переходы.
          </p>
        </div>

        <div class="whats-new-item">
          <span class="lesson-type-badge school">Оценки</span>
          <h3>Улучшенное отображение оценок</h3>
          <p>
            Если оценок ещё нет, в общем списке отображается
            пустой индикатор, а на странице предмета — сообщение
            «Нет оценок».
          </p>
        </div>

        <div class="whats-new-item">
          <span class="lesson-type-badge school">Сохранение</span>
          <h3>Сохранение прежних данных</h3>
          <p>
            Твои оценки, домашние задания, цели и профиль
            сохраняются при обновлении приложения.
          </p>
        </div>

        <button type="button"
          class="primary-button full-width"
          id="whats-new-close">
          Понятно
        </button>
      </div>
    `);

    $('#whats-new-close')?.addEventListener('click', closeModal);
  }

  /* =======================================================
     24. BACKUP AND RESTORE
     ======================================================= */

  function exportData() {
    saveImmediately();

    const content = JSON.stringify(data, null, 2);

    const blob = new Blob(
      [content],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `school-os-backup-${todayISO()}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast('Резервная копия создана');
  }

  async function importData(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Некорректный файл');
      }

      if (!Array.isArray(parsed.grades) ||
          !Array.isArray(parsed.schedule) ||
          !Array.isArray(parsed.homework)) {
        throw new Error('Файл не является резервной копией School OS');
      }

      if (!confirm(
        'Восстановить данные из файла? Текущие данные будут заменены.'
      )) {
        return;
      }

      data = normalizeData(parsed);

      saveImmediately();
      applyTheme();

      if (data.profile) {
        showApplication();
        navigate('home');
      } else {
        showOnboarding();
      }

      showToast('Данные успешно восстановлены');

    } catch (error) {
      console.error(error);
      showToast('Не удалось прочитать резервную копию', 'error');
    }
  }

  /* =======================================================
     25. EVENT DELEGATION
     ======================================================= */

  function bindGlobalEvents() {
    document.addEventListener('click', event => {
      const navigationButton = event.target.closest('[data-page]');

      if (navigationButton) {
        navigate(navigationButton.dataset.page);
        return;
      }

      const editGrade = event.target.closest('[data-edit-grade]');

      if (editGrade) {
        const grade = data.grades.find(
          item => item.id === editGrade.dataset.editGrade
        );

        if (grade) openGradeEditor(grade);
        return;
      }

      const deleteGradeButton = event.target.closest('[data-delete-grade]');

      if (deleteGradeButton) {
        deleteGrade(deleteGradeButton.dataset.deleteGrade);
        return;
      }

      const toggleHomeworkButton =
        event.target.closest('[data-toggle-homework]');

      if (toggleHomeworkButton) {
        toggleHomework(toggleHomeworkButton.dataset.toggleHomework);
        return;
      }

      const editHomework = event.target.closest('[data-edit-homework]');

      if (editHomework) {
        const homework = data.homework.find(
          item => item.id === editHomework.dataset.editHomework
        );

        if (homework) {
          openHomeworkEditor(
            homework.subject,
            homework.date,
            homework
          );
        }
        return;
      }

      const deleteHomeworkButton =
        event.target.closest('[data-delete-homework]');

      if (deleteHomeworkButton) {
        deleteHomework(deleteHomeworkButton.dataset.deleteHomework);
        return;
      }

      const editEvent = event.target.closest('[data-edit-event]');

      if (editEvent) {
        const item = data.events.find(
          eventItem => eventItem.id === editEvent.dataset.editEvent
        );

        if (item) openEventEditor(item);
        return;
      }

      const deleteEventButton =
        event.target.closest('[data-delete-event]');

      if (deleteEventButton) {
        deleteEvent(deleteEventButton.dataset.deleteEvent);
        return;
      }

      const editGoal = event.target.closest('[data-edit-goal]');

      if (editGoal) {
        const item = data.goals.find(
          goal => goal.id === editGoal.dataset.editGoal
        );

        if (item) openGoalEditor(item);
        return;
      }

      const deleteGoalButton =
        event.target.closest('[data-delete-goal]');

      if (deleteGoalButton) {
        deleteGoal(deleteGoalButton.dataset.deleteGoal);
        return;
      }

      const progressGoal = event.target.closest('[data-progress-goal]');

      if (progressGoal) {
        editGoalProgress(progressGoal.dataset.progressGoal);
      }
    });

    $('#menu-button')?.addEventListener('click', openMenu);
    $('#close-menu')?.addEventListener('click', closeMenu);
    $('#menu-overlay')?.addEventListener('click', closeMenu);

    $('#header-profile-button')?.addEventListener('click', () => {
      navigate('profile');
    });

    $('#previous-week')?.addEventListener('click', () => {
      moveWeek(-1);
    });

    $('#next-week')?.addEventListener('click', () => {
      moveWeek(1);
    });

    $('#today-button')?.addEventListener('click', selectToday);

    $('#add-grade-button')?.addEventListener('click', () => {
      openGradeEditor();
    });

    $('#edit-subject-goal')?.addEventListener('click', editSubjectGoal);

    $('#add-event-button')?.addEventListener('click', () => {
      openEventEditor();
    });

    $('#add-goal-button')?.addEventListener('click', () => {
      openGoalEditor();
    });

    $('#calendar-prev')?.addEventListener('click', () => {
      calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() - 1,
        1
      );

      renderCalendar();
    });

    $('#calendar-next')?.addEventListener('click', () => {
      calendarDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() + 1,
        1
      );

      renderCalendar();
    });

    $('#edit-profile-button')?.addEventListener(
      'click',
      openProfileEditor
    );

    $('#theme-select')?.addEventListener('change', event => {
      setTheme(event.target.value);

      if ($('#settings-theme')) {
        $('#settings-theme').value = event.target.value;
      }
    });

    $('#settings-theme')?.addEventListener('change', event => {
      setTheme(event.target.value);

      if ($('#theme-select')) {
        $('#theme-select').value = event.target.value;
      }
    });

    $('#animations-toggle')?.addEventListener('change', event => {
      setAnimations(event.target.checked);

      if ($('#settings-animations')) {
        $('#settings-animations').checked = event.target.checked;
      }
    });

    $('#settings-animations')?.addEventListener('change', event => {
      setAnimations(event.target.checked);

      if ($('#animations-toggle')) {
        $('#animations-toggle').checked = event.target.checked;
      }
    });

    $('#export-data-button')?.addEventListener('click', exportData);

    $('#import-data-input')?.addEventListener('change', event => {
      importData(event.target.files[0]);
      event.target.value = '';
    });

    // Старый пункт в настройках, если он присутствует в HTML.
    $('#edit-schedule-button')?.addEventListener(
      'click',
      openScheduleEditor
    );

    // Новый пункт в боковом меню версии 2.4.
    $('#edit-schedule-menu-button')?.addEventListener(
      'click',
      openScheduleEditor
    );

    $('#whats-new-button')?.addEventListener('click', openWhatsNew);

    $('#modal-close')?.addEventListener('click', closeModal);

    $('#modal-overlay')?.addEventListener('click', event => {
      if (event.target === $('#modal-overlay')) {
        closeModal();
      }
    });

    $$('.filter-button[data-homework-filter]').forEach(button => {
      button.addEventListener('click', () => {
        homeworkFilter = button.dataset.homeworkFilter;
        renderAllHomework();
      });
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeModal();
        closeMenu();
      }
    });

    window.addEventListener('resize', debounce(() => {
      if (currentPage === 'subject') drawSubjectChart();
      if (currentPage === 'statistics') drawOverallChart();
    }, 150));

    const colorScheme = window.matchMedia(
      '(prefers-color-scheme: light)'
    );

    colorScheme.addEventListener?.('change', () => {
      if (data.settings.theme === 'system') {
        applyTheme();
      }
    });

    window.addEventListener('beforeunload', saveImmediately);
  }

  /* =======================================================
     26. ONBOARDING
     ======================================================= */

  function bindOnboarding() {
    $('#profile-form')?.addEventListener('submit', event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const profile = {
        firstName: form.get('firstName'),
        lastName: form.get('lastName'),
        className: form.get('className'),
        schoolYear: form.get('schoolYear'),
        specialization: form.get('specialization')
      };

      if (!profile.firstName ||
          !profile.lastName ||
          !profile.className ||
          !profile.schoolYear ||
          !profile.specialization) {
        showToast('Заполни все поля', 'error');
        return;
      }

      saveProfile(profile);

      showApplication();
      navigate('home');

      showToast('Добро пожаловать в School OS');
    });
  }

  /* =======================================================
     27. DATA VALIDATION
     ======================================================= */

  function validateStoredData() {
    data.grades = data.grades.filter(item =>
      item &&
      typeof item.subject === 'string' &&
      Number(item.value) >= 2 &&
      Number(item.value) <= 5 &&
      item.date
    );

    data.homework = data.homework.filter(item =>
      item &&
      typeof item.title === 'string' &&
      item.date
    );

    data.events = data.events.filter(item =>
      item &&
      typeof item.title === 'string' &&
      item.date
    );

    data.goals = data.goals.filter(item =>
      item &&
      typeof item.title === 'string'
    );

    data.schedule = Array.from({ length: 5 }, (_, dayIndex) => {
      const day = data.schedule[dayIndex];

      if (!Array.isArray(day)) return [];

      return day
        .filter(item =>
          item &&
          (typeof item.subject === 'string' || typeof item === 'string')
        )
        .map(normalizeLesson);
    });

    data.scheduleOverrides = Object.fromEntries(
      Object.entries(data.scheduleOverrides || {}).map(([date, lessons]) => [
        date,
        Array.isArray(lessons)
          ? lessons.map(normalizeLesson)
          : []
      ])
    );

    saveData();
  }

  /* =======================================================
     28. APPLICATION INITIALIZATION
     ======================================================= */

  function initialize() {
    validateStoredData();

    applyTheme();
    setAnimations(data.settings.animations);

    bindGlobalEvents();
    bindOnboarding();

    if (data.profile) {
      showApplication();
      navigate('home');
    } else {
      showOnboarding();
    }

    console.info('School OS 2.4 initialized successfully');
  }

  /* =======================================================
     29. START
     ======================================================= */

  initialize();

})();
