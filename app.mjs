import { archivedCheckpointLabels, checkpointPhrasesPerLesson, courseCheckpoints, courseItems, courseLessons, lessonCurriculum, plannedCourseSize, speechTurns } from './course.mjs';
import { allCards, revisedCityIds } from './practice.mjs';
import {
  addSessionAnswer, canOpenCheckpoint, canOpenCheckpointDictation, canOpenLesson, checkpointScores, standardPassScore, checkpointLimitMs, checkpointSize, checkpointTimeLeft, correctActivityAnswers, dictationOrder, dictationSources,
  activityProgress, courseStageProgress, createState, drawCheckpoint, explainAnswer, extendTranslationSession, finishCheckpoint, gradeAnswer,
  isActivityPassed, isCheckpointCompleted, isCheckpointPassed, isUnaided as correct, italianVoice,
  isLessonCompleted, isLessonStepCompleted, isLessonStepReady, isPracticedReviewCard, legacyDictationKey,
  lessonStageIds, migrateStudyState, recordAttempt, reviewCards, translationSetsForLesson,
  addStudyTime, studyDateKey, studyOverview, studySeries, reviewIntervals,
} from './study.mjs';

const icons = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3"/>',
  flame: '<path d="M12 22c5 0 8-3.5 8-8 0-3.2-1.4-5-3.6-7 .1 2.4-.9 3.2-1.9 3.8 0-3.7-1.7-6.7-5-9C9.8 7.6 4 9.4 4 14c0 4.5 3 8 8 8Z"/><path d="M9 19c0-1.6 1.5-3 3-5 1.3 2 3 3.4 3 5a3 3 0 0 1-6 0Z"/>',
  mountain: '<path d="m2 19 8-14 8 14H2zm12-7 3-5 6 12h-5M7 11l3 2 2-2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14H6a2 2 0 0 0 0 4h14M4 19a2 2 0 0 1 2-2h14M8 8h8m-8 4h5"/>',
  repeat: '<path d="M20 7H7a4 4 0 0 0-4 4m13-8 4 4-4 4M4 17h13a4 4 0 0 0 4-4M8 13l-4 4 4 4"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1m-6 7 2 2 4-4m-6 8h6"/>',
  chart: '<path d="M4 3v17h17M9 16v-4m5 4V8m5 8V5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  zap: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  heart: '<path d="M19.4 5.7a4.2 4.2 0 0 0-6 .1L12 7l-1.4-1.2a4.2 4.2 0 0 0-6 5.9l7.4 7.1 7.4-7.1a4.2 4.2 0 0 0 0-6Z"/>',
  coffee: '<path d="M4 9h13v4a4.5 4.5 0 0 1-4.5 4.5h-4A4.5 4.5 0 0 1 4 13zm13 1h2a2 2 0 0 1 0 4h-2M3 21h17M8 6V3m4 3V3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  link: '<path d="m10 14 4-4m-6 2-2 2a3.5 3.5 0 1 0 5 5l2-2m3-5 2-2a3.5 3.5 0 0 0-5-5l-2 2"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9zm13 0a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  bulb: '<path d="M9 18h6m-5 3h4m-5-6c0-2-3-2.7-3-6a6 6 0 1 1 12 0c0 3.3-3 4-3 6"/>',
  speech: '<path d="M20 11a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3A7.5 7.5 0 1 1 20 11Z"/><path d="M9 11h.01m3.5 0h.01m3.5 0h.01"/>',
  flag: '<path d="M5 21V4m0 1c4-5 9 4 14 0v10c-5 4-10-5-14 0"/>',
  spark: '<path d="M12 2.5 14 8l5.5 2-5.5 2-2 5.5-2-5.5-5.5-2L10 8zM19 14v6m-3-3h6"/>',
  moon: '<path d="M20.5 15.1A8.7 8.7 0 0 1 8.9 3.5 8.8 8.8 0 1 0 20.5 15.1Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
};

// Keep the original keys for progress, backups and theme after the rename.
const storageKey = location.protocol === 'file:'
  ? `parla.en.progress.v1:${location.pathname.replace(/\/Monte-Bre\.html$/i, '/Parla.html')}`
  : 'parla.en.progress.v1';
const backupKey = `${storageKey}.backup`;
const themeKey = 'parla.en.theme.v1';
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');
const main = document.querySelector('#main');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const announcement = document.querySelector('#announcement');
const shortcuts = document.querySelector('#shortcuts');
let saved = load();
let storageAvailable = true;
const checkpointsById = new Map(courseCheckpoints.map(checkpoint => [checkpoint.id, checkpoint]));
const courseNumbers = new Map(courseItems.map(({ lesson, checkpoint, number }) => [(lesson ?? checkpoint).id, number]));
const legacyTranslationActivities = new Set(['day1-ticino', 'day1-combine']);
const audioShortcut = 'F2';
const audioControl = 'button[data-action="speak"]';
let checkpointSession = null;
let checkpointTimer;
const routes = [
  { id: 'course', text: 'Lessons', icon: 'book' },
  { id: 'review', text: 'Review', icon: 'repeat' },
  { id: 'progress', text: 'Progress', icon: 'chart' },
];
const translationsByLesson = new Map(courseLessons.map(lesson => [lesson.id, translationSetsForLesson(lesson)]));
const activitiesByKey = new Map(courseLessons.flatMap(lesson => {
  const queue = translationsByLesson.get(lesson.id);
  const { dictation } = lessonCurriculum[lesson.id];
  return [
    ...queue.map(set => [set.id, { lesson, set, queue, step: 'translate' }]),
    [dictation.id, { lesson, set: dictation, step: 'listen' }],
  ];
}));

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function themeLabel(dark) {
  return `${icon(dark ? 'moon' : 'sun', 17)}<span>${dark ? 'Dark' : 'Light'} mode</span>`;
}

function applyTheme(theme) {
  const dark = theme !== 'light';
  root.dataset.theme = dark ? 'dark' : 'light';
  themeColor.setAttribute('content', dark ? '#151619' : '#f6f7fa');
  const toggle = topbar.querySelector('.theme-toggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(dark));
    const hint = toggle.querySelector('.key-tip');
    toggle.innerHTML = themeLabel(dark);
    if (hint) toggle.append(hint);
  }
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function readProgress(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data?.sessions && data.results && data.review && data.attempts) return migrateStudyState(data);
  } catch { /* A fresh state also works when storage is disabled. */ }
  return null;
}

function load() {
  return readProgress(storageKey) ?? createState();
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {
    storageAvailable = false;
    announcement.textContent = 'Your browser blocked local progress storage.';
  }
}

function replaceProgress(next, message) {
  const current = readProgress(storageKey) ?? saved;
  try {
    localStorage.setItem(backupKey, JSON.stringify(current));
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    announcement.textContent = 'Your browser couldn’t back up and update your progress.';
    return;
  }
  saved = next;
  chartDate = new Date();
  announcement.textContent = message;
  navigate('course');
}

// Only count time on a lesson or exercise while this window has focus.
// A heartbeat saves long reading sessions without counting idle tabs.
let activeSince = null;
let lastInteraction = 0;
let studyScreen = false;
const idleLimit = 60_000;

function flushClock(now = Date.now()) {
  if (activeSince === null) return;
  const end = Math.min(now, lastInteraction + idleLimit);
  if (end > activeSince) {
    addStudyTime(saved, activeSince, end);
    persist();
  }
  activeSince = end < now ? null : now;
}

function pauseClock() {
  flushClock();
  activeSince = null;
}

function resumeClock() {
  if (!studyScreen || document.hidden || !document.hasFocus() || document.querySelector('dialog[open]')) return;
  const now = Date.now();
  if (now - lastInteraction > idleLimit) flushClock(now);
  lastInteraction = now;
  activeSince ??= now;
}

function syncClock() {
  const studying = !!main.querySelector('.lesson-module:not(:has(.lesson-result)), .translation-card');
  if (studyScreen === studying) return;
  studyScreen = studying;
  if (studying) resumeClock();
  else pauseClock();
}

for (const event of ['pointerdown', 'keydown', 'input', 'wheel']) {
  document.addEventListener(event, resumeClock, { capture: true, passive: true });
}
window.addEventListener('blur', pauseClock);
window.addEventListener('focus', resumeClock);
document.addEventListener('visibilitychange', () => document.hidden ? pauseClock() : resumeClock());
document.addEventListener('toggle', event => {
  if (event.target.matches('dialog')) event.target.open ? pauseClock() : resumeClock();
}, true);
setInterval(() => {
  if (activeSince !== null) flushClock();
  if (progressDate && progressDate !== studyDateKey(Date.now())) render();
}, 10_000);

function currentRoute() {
  let [page, id, step] = location.hash.slice(1).split('/');
  const checkpoint = checkpointsById.get(id);
  const oldDictation = (page === 'session' || page === 'results') && id === legacyDictationKey;
  let lesson;
  if (page === 'lesson') lesson = topic(id);
  if (page === 'session' || page === 'results') {
    lesson = oldDictation || legacyTranslationActivities.has(id) ? courseLessons[1] : activitiesByKey.get(id)?.lesson;
  }
  const expiredTest = page === 'session' && (id === 'test' || archivedCheckpointLabels.has(id) ||
    (checkpoint && (checkpointSession?.key !== id || !canOpenCheckpoint(saved, checkpoint))));
  let target;
  if (page === 'day') {
    if (id === '1' && step === 'finish') target = checkpointHref();
    else if (id === '1' && step === 'ticino' && !isLessonLocked(courseLessons[1])) target = 'lesson/2/learn';
    else if (id === '1' && ['speak', 'write'].includes(step)) target = lessonResumeHref(courseLessons[0]);
    else if (id === '1' && ['study', 'translate', 'listen'].includes(step)) {
      target = `lesson/1/${step === 'study' ? 'translate' : step}`;
    } else target = 'course';
  } else if (lesson && isLessonLocked(lesson)) target = 'course';
  else if (checkpoint && !canOpenCheckpoint(saved, checkpoint)) target = 'course';
  else if (checkpoint?.format && step === 'listen' && (page === 'checkpoint' || page === 'results') &&
      !canOpenCheckpointDictation(checkpoint.format, saved.results[id])) {
    target = page === 'results' && saved.results[id] ? `results/${id}/translate` : checkpointHref(checkpoint);
  }
  else if (oldDictation) target = lessonResumeHref(lesson);
  else if (lesson && page === 'lesson' && !lessonStageIds().includes(step)) {
    target = step && lessonCompleted(lesson) ? 'course' : lessonResumeHref(lesson);
  }
  else if (page === 'test' || expiredTest || (page === 'checkpoint' && !id)) target = checkpointHref(checkpoint);
  if (target) {
    history.replaceState(history.state, '', `#${target}`);
    [page, id, step] = target.split('/');
  }
  return { page: !page || page === 'main' ? 'course' : page, id, step };
}

function navigate(path) {
  if (location.hash === `#${path}`) renderDestination();
  else location.hash = path;
}

function topic(id) { return courseLessons.find(lesson => lesson.id === id) ?? courseItems[Number(id) - 1]?.lesson; }
function lessonHref(lesson) { return `lesson/${courseNumbers.get(lesson.id)}`; }
function checkpointHref(checkpoint = courseCheckpoints[0]) { return checkpoint ? `checkpoint/${checkpoint.id}` : 'course'; }
function checkpointTitle(checkpoint) { return checkpoint.title ?? `Checkpoint ${checkpoint.number}`; }
function lessonLabel(id) { return `Lesson ${courseNumbers.get(id)}`; }
function courseCompletion() {
  return courseItems.map(({ lesson, checkpoint }) => lesson ? lessonCompleted(lesson) : isCheckpointCompleted(saved, checkpoint));
}
function dueCards() { return reviewCards(saved); }
function isLessonLocked(lesson) { return !canOpenLesson(saved, lesson); }
function keyArea(key) { return key === 'review' ? 'review' : 'course'; }
function activityHref({ lesson, step }) { return `${lessonHref(lesson)}/${step}`; }
function sessionFor(key) { return checkpointsById.has(key) ? (checkpointSession?.key === key ? checkpointSession : null) : saved.sessions[key]; }

function routeArea({ page, id }) {
  if (page === 'session' || page === 'results') return keyArea(id);
  return routes.some(route => route.id === page) ? page : 'course';
}

function renderChrome(route) {
  const area = routeArea(route);
  const count = dueCards().filter(item => item.ready).length;
  const completion = courseCompletion();
  const done = completion.filter(Boolean).length;
  const stages = courseStageProgress(completion);
  sidebar.innerHTML = `
    <a class="brand" href="#course" aria-label="Monte Brè — Italian course">
      <span class="brand-icon">${icon('mountain', 26)}</span><span class="wordmark">Monte Brè</span>
    </a>
    <nav class="nav" aria-label="Navigation">${routes.map(item => `
      <a class="nav-link${area === item.id ? ' active' : ''}" href="#${item.id}"${area === item.id ? ' aria-current="page"' : ''}>
        ${icon(item.icon, 19)}<span>${item.text}</span>${item.id === 'review' && count ? `<span class="nav-count">${count}</span>` : ''}
      </a>`).join('')}</nav>
    <a class="sidebar-progress" href="#progress">
      <span class="sidebar-progress-heading">Course progress <span>${Math.round(100 * done / plannedCourseSize)}%</span></span>
      <span class="mini-progress" aria-hidden="true">${stages.map(progressTrack).join('')}</span>
      <span class="sidebar-progress-note">${done === plannedCourseSize ? 'Course complete' : `${done} of ${plannedCourseSize} lessons complete`}</span>
    </a>`;
  const label = routes.find(item => item.id === area).text;
  const sub = route.page === 'lesson' ? topic(route.id)?.title : route.page === 'session' ? 'Exercises'
    : route.page === 'results' ? 'Results' : route.page === 'checkpoint' ? 'Checkpoint' : null;
  const dark = root.dataset.theme === 'dark';
  topbar.innerHTML = `<div class="breadcrumb"><span class="breadcrumb-root"><span class="italian-flag" aria-hidden="true"></span>Italian</span>${icon('chevron', 13)}
    <span>${label}</span>${sub ? `${icon('chevron', 13)}<span>${esc(sub)}</span>` : ''}</div>
    <div class="topbar-actions">
      <button class="theme-toggle" type="button" aria-pressed="${dark}">${themeLabel(dark)}</button>
      <button class="shortcut-toggle" type="button" aria-haspopup="dialog" aria-controls="shortcuts"
        aria-keyshortcuts="Alt+/" title="Keyboard shortcuts (Alt + /)">Shortcuts <kbd>?</kbd></button></div>`;
}

function sectionHeader(title, text) {
  return `<div class="page-heading"><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>`;
}

function primaryLink(href, text) {
  return `<a class="button primary" href="#${href}">${text}${icon('arrow', 18)}</a>`;
}

function formatTestTime(seconds) {
  const part = value => String(value).padStart(2, '0');
  return `${part(Math.floor(seconds / 60))}:${part(seconds % 60)}`;
}

function checkpointTimerText(ms) {
  const time = formatTestTime(Math.ceil(Math.abs(ms) / 1000));
  if (ms > 0) return `Time left ${time}`;
  return `Time’s up · ${ms < 0 ? '−' : ''}${time}`;
}

function previousCheckpointFormat(result, checkpoint) {
  return Boolean(checkpoint?.format && result?.answers?.length === 36);
}

function checkpointResultStatus(result, checkpoint) {
  if (!result || previousCheckpointFormat(result, checkpoint)) {
    return checkpoint.format
      ? `Not started · Translation 0/${checkpoint.format.translations} · Dictation 0/${checkpoint.format.dictations}`
      : 'Not started';
  }
  if (result.timedOut) return 'Not passed · time ran out';
  const score = `${result.correct} of ${result.total ?? result.answers.length}`;
  const scores = checkpointScores(result, checkpoint);
  if (scores?.length === 1) return `Not passed · Translation ${scores[0]}/${checkpoint.format.translations} · Dictation locked`;
  const label = scores ? `Translation ${scores[0]}/${checkpoint.format.translations} · Dictation ${scores[1] ?? 0}/${checkpoint.format.dictations}` : score;
  return isCheckpointPassed(result, checkpoint) ? label : `Not passed · ${label}`;
}

function checkpointRequirement(checkpoint) {
  return checkpoint.format
    ? `at least ${checkpoint.format.passPerPart} of ${checkpoint.format.translations} correct in each part`
    : `at least ${standardPassScore} of ${checkpointSize(checkpoint)} correct`;
}

function stageTab(index, title, active, done, href, locked = false) {
  const attrs = `class="nav-link${active ? ' active' : ''}${done ? ' is-complete' : ''}"${active ? ' aria-current="step"' : ''}`;
  const label = `<span class="day-step-number" aria-hidden="true">${index + 1}</span><span>${title}</span>
    ${done ? `${icon('check', 14)}<span class="sr-only">, step completed</span>` : ''}`;
  if (href) return `<li><a ${attrs} href="#${href}">${label}</a></li>`;
  return `<li><span ${attrs}${locked ? ' aria-disabled="true"' : ''}>${label}</span></li>`;
}

function checkpointStages(checkpoint, current, scores, path) {
  const tabs = ['Translation', 'Dictation'].map((title, index) => {
    const locked = index === 1 && !(scores?.[0] >= checkpoint.format.passPerPart);
    const done = !locked && scores?.[index] >= checkpoint.format.passPerPart;
    const href = path && !locked ? `${path}/${index ? 'listen' : 'translate'}` : null;
    return stageTab(index, title, index === current, done, href, locked);
  });
  return `<nav class="lesson-stages" aria-label="Checkpoint steps"><ol>${tabs.join('')}</ol></nav>`;
}

function renderCheckpoint(checkpoint, step) {
  const result = saved.results[checkpoint.id];
  const previous = previousCheckpointFormat(result, checkpoint);
  const unfinished = checkpoint.lessons.find(lesson => !lessonCompleted(lesson));
  const lastLesson = checkpoint.lessons.at(-1);
  const followingLesson = courseLessons[courseLessons.indexOf(lastLesson) + 1];
  const format = checkpoint.format;
  const listening = step === 'listen';
  const tabs = format ? checkpointStages(checkpoint, Number(listening), checkpointScores(result, checkpoint), checkpointHref(checkpoint)) : '';
  const sampling = format
    ? listening
      ? `After translation, type ${format.dictations} different phrases in Italian. Audio plays automatically. Press <kbd>F2</kbd> to replay.`
      : `Translate ${format.translations} random phrases from all four lessons. Score ${format.passPerPart}/${format.translations} to unlock dictation.`
    : `You’ll get ${checkpointPhrasesPerLesson} random phrases from each lesson in mixed order.`;
  const archivedLinks = checkpoint.number === 1 ? [...archivedCheckpointLabels].filter(([id]) => saved.results[id])
    .map(([id, label]) => `<a class="button text-button" href="#results/${id}">Previous result · ${label}</a>`).join('') : '';
  return `<div class="focused-page">${back('course', 'Back to lessons')}
    ${sectionHeader(checkpointTitle(checkpoint), lessonLabel(checkpoint.id))}
    <section class="panel">${tabs}<div class="day-panel">
      <p class="day-instruction">${sampling}</p>
      <p class="day-instruction">${format && !listening ? '' : `Get ${checkpointRequirement(checkpoint)}. `}${checkpointLimitMs(checkpoint.id) / 1000} seconds per phrase. Late answers earn no points. Leaving resets the attempt.</p>
      <div class="page-actions">
        ${unfinished ? primaryLink(lessonHref(unfinished), `Continue lesson ${courseNumbers.get(unfinished.id)}`)
          : `<button class="button primary" type="button" data-action="start-checkpoint" data-key="${checkpoint.id}">${format && listening ? 'Start from translation' : result && !previous ? 'Try again' : 'Start checkpoint'}${icon('arrow', 18)}</button>`}
        ${result ? `<a class="button secondary" href="#results/${checkpoint.id}">${previous ? `Previous format · ${result.correct}/${result.answers.length}` : `Last result · ${checkpointResultStatus(result, checkpoint)}`}</a>` : ''}
        ${followingLesson && !isLessonLocked(followingLesson) ? `<a class="button secondary" href="#${lessonHref(followingLesson)}">Go to lesson ${courseNumbers.get(followingLesson.id)}</a>` : ''}
        ${archivedLinks}
      </div>
    </div></section></div>`;
}

function renderLessonCard(lesson) {
  const locked = isLessonLocked(lesson);
  const done = lessonCompleted(lesson);
  const status = locked ? '' : lessonStatus(lesson, done);
  const content = `
      <span class="topic-icon ${lesson.color}">${icon(lesson.icon, 22)}</span>
      <span class="lesson-copy"><span class="lesson-meta">${lessonLabel(lesson.id)}${status ? ` <span class="lesson-status">· ${status}</span>` : ''}</span>
      <strong>${lesson.title}</strong><span class="lesson-subtitle">${lesson.subtitle}</span></span>
      <span class="card-arrow">${locked ? icon('lock', 17) : done ? icon('check', 18) : (status ? 'Continue' : 'Start') + icon('arrow', 18)}</span>`;
  return locked ? `<div class="lesson-card is-locked" role="group" aria-disabled="true">${content}</div>`
    : `<a class="lesson-card ${done ? 'is-complete' : 'next-card'}" href="#${lessonHref(lesson)}">${content}</a>`;
}

function renderCheckpointCard(checkpoint) {
  const unlocked = canOpenCheckpoint(saved, checkpoint);
  const last = saved.results[checkpoint.id];
  const result = previousCheckpointFormat(last, checkpoint) ? null : last;
  const done = isCheckpointCompleted(saved, checkpoint);
  const phraseCount = checkpointSize(checkpoint);
  const tasks = checkpoint.format
    ? `${checkpoint.format.translations} translations + ${checkpoint.format.dictations} dictations` : `${phraseCount} phrases`;
  const subtitle = unlocked && result ? checkpointResultStatus(result, checkpoint) : tasks;
  const status = done ? 'Passed' : unlocked && !result ? 'Not started' : '';
  const checkpointCard = `<span class="topic-icon blue">${icon('flag', 22)}</span>
    <span class="lesson-copy"><span class="lesson-meta">${lessonLabel(checkpoint.id)}${status ? ` <span class="lesson-status">· ${status}</span>` : ''}</span>
      <strong>${checkpointTitle(checkpoint)}</strong><span class="lesson-subtitle">${subtitle} · ${checkpointLimitMs(checkpoint.id) / 1000} seconds per phrase</span></span>
    <span class="card-arrow">${!unlocked ? icon('lock', 17) : done ? icon('check', 18) : (result ? 'Try again' : 'Start') + icon('arrow', 18)}</span>`;
  return unlocked ? `<a class="lesson-card ${done ? 'is-complete' : 'next-card'}" href="#${checkpointHref(checkpoint)}">${checkpointCard}</a>`
    : `<div class="lesson-card is-locked" role="group" aria-disabled="true">${checkpointCard}</div>`;
}

function progressTrack({ done, size }) {
  return `<span class="stage-track" aria-hidden="true"><span style="width:${100 * done / size}%"></span></span>`;
}

function renderCourseStage(stage) {
  const items = courseItems.slice(stage.first - 1, stage.last);
  const cards = items.map(({ lesson, checkpoint }) => lesson ? renderLessonCard(lesson) : renderCheckpointCard(checkpoint));
  return `<details class="course-stage${stage.complete ? ' is-complete' : ''}${stage.current ? ' is-current' : ''}"${stage.current ? ' open' : ''}>
    <summary>
      <svg class="scenery" aria-hidden="true"><use href="#lake"/></svg>
      <span class="stage-copy">
        <span class="stage-meta"><span class="level">${stage.level}</span>Stage ${stage.number} · Lessons ${stage.first}–${stage.last}</span>
        <strong>${esc(stage.title)}</strong>
        <span class="stage-score">${progressTrack(stage)}${stage.done} / ${stage.size}</span>
      </span>
      ${stage.complete ? completedMark() : ''}
      ${icon('chevron', 18)}
    </summary>
    ${cards.length ? `<div class="lesson-grid">${cards.join('')}</div>` : `<p class="stage-preview">${esc(stage.goal)}</p>`}
    ${items.length < stage.size ? `<p class="stage-note">${items.length ? 'More lessons are planned for this stage.' : 'Lessons for this stage are coming later.'}</p>` : ''}
  </details>`;
}

function renderCourse() {
  const stages = courseStageProgress(courseCompletion());
  return `<div class="course-heading">${sectionHeader('Lessons')}
      <label class="lesson-search">${icon('search', 18)}
        <input id="lesson-search" type="search" autocomplete="off" aria-label="Search by lesson number, topic or phrase" placeholder="Search lessons…" aria-keyshortcuts="/">
        <kbd aria-hidden="true">/</kbd>
      </label></div>
    <div id="search-results" role="status" class="muted"></div>
    <section class="course-stages" aria-label="Course stages">
      ${stages.map(renderCourseStage).join('')}
    </section>`;
}

function filterLessons(field) {
  const query = field.value.toLowerCase().trim();
  if (query) window.scrollTo(0, 0);
  const number = query.match(/^(?:lesson\s*)?(\d+)$/)?.[1];
  let matches = 0;
  for (const group of main.querySelectorAll('.course-stage')) {
    if (!group.hasAttribute('data-expanded')) group.dataset.expanded = String(group.open);
    let found = 0;
    for (const card of group.querySelectorAll('.lesson-card')) {
      const copy = card.querySelector('.lesson-copy');
      const text = [...copy.children].map(el => el.textContent).join(' ').toLowerCase();
      card.hidden = number ? Number(text.match(/\d+/)[0]) !== Number(number) : !text.includes(query);
      if (!card.hidden) found++;
    }
    matches += found;
    group.hidden = !found;
    group.open = query ? !!found : group.dataset.expanded === 'true';
    if (!query) delete group.dataset.expanded;
  }
  main.querySelector('.course-stages').classList.toggle('filtered', !!query);
  main.querySelector('#search-results').textContent = !query ? '' : !matches ? 'No matches. Try a lesson number or another word.'
    : `${matches} ${matches === 1 ? 'lesson' : 'lessons'} found`;
  bindKeyTips();
}

function back(href, label) {
  return `<a class="back-link" href="#${href}">${icon('back', 17)}${label}</a>`;
}

function audioButton(text, label = 'Play phrase', speaker = '') {
  return `<button class="audio-button" type="button" data-action="speak" data-text="${esc(text)}" data-speaker="${esc(speaker)}" aria-label="${esc(label)}" aria-keyshortcuts="${audioShortcut}" title="${esc(label)} (${audioShortcut})">${icon('sound', 20)}</button>`;
}

function completedMark() {
  return `<span class="task-check" role="img" aria-label="Completed">${icon('check', 15)}</span>`;
}

function renderLessonDictation(lesson) {
  const { dictation: set } = lessonCurriculum[lesson.id];
  const active = saved.sessions[set.id];
  const result = saved.results[set.id];
  const score = active ? sessionScore(active, [set]) : activityProgress(saved, [set]).solved;
  const passed = activityPassed(set);
  const label = active && passed ? 'Retry · ' : !active && result?.passedBeforeExpansion ? 'Previous format · ' : '';
  return `<p class="day-instruction">${lesson.shuffleDictation ? 'The phrases are shuffled. ' : ''}Listen and type each phrase in Italian. Press <kbd>${audioShortcut}</kbd> to replay.</p>
  <div class="day-translation-list"><div class="day-practice-row">
    <div><strong>${set.cards.length} phrases from translation practice</strong>${passed ? completedMark() : ''}
      <p class="muted">${label}${score} of ${set.cards.length} correct</p></div>
    ${active ? `<a class="button primary" href="#session/${set.id}" aria-label="Continue · ${set.title}">Continue${icon('arrow', 18)}</a>`
      : `<button class="button primary" type="button" data-action="start" data-key="${set.id}">${result?.passedBeforeExpansion ? 'Practice new phrases' : result ? passed ? 'Repeat' : 'Fix mistakes' : 'Start'}${icon('arrow', 18)}
        <span class="sr-only"> · ${set.title}</span></button>`}
  </div></div>`;
}

function activityPassed(set) {
  return isActivityPassed(saved, set);
}

function pendingTranslation(lesson) {
  const sets = translationsByLesson.get(lesson.id);
  return sets.find(set => saved.sessions[set.id]) ?? sets.find(set => !activityPassed(set));
}

function translationCount(queue) {
  return queue.reduce((count, set) => count + set.cards.length, 0);
}

function sessionScore(session, sets) {
  const answers = [...(session.credited ?? []), ...session.answers];
  return correctActivityAnswers({ cards: sets.flatMap(set => set.cards) }, { answers }).length;
}

function lessonReference({ title, entries }) {
  return `<details class="day-activity lesson-reference">
    <summary><strong>${esc(title)}</strong><span class="muted">With audio</span>${icon('chevron', 15)}</summary>
    <div class="reference-grid" role="group" aria-label="${esc(title)}">
      ${entries.map(([label, word]) => `<button type="button" data-action="speak" data-text="${esc(word)}"
        aria-label="Play ${esc(label)} · ${esc(word)}" aria-keyshortcuts="${audioShortcut}">
        <strong>${esc(label)}</strong><span lang="it">${esc(word)}</span>${icon('sound', 15)}
      </button>`).join('')}
    </div>
  </details>`;
}

function conjugationTable(verbs) {
  const people = ['io', 'tu', 'lui / lei', 'noi', 'voi', 'loro'];
  return `<details class="day-activity lesson-reference">
    <summary><strong>Present tense conjugations</strong><span class="muted">With audio</span>${icon('chevron', 15)}</summary>
    <div class="day-activity-body verb-table">
      <table aria-label="Verb conjugations">
        <thead><tr><th scope="col">Person</th>${verbs.map(([infinitive, meaning]) =>
          `<th scope="col"><span lang="it">${esc(infinitive)}</span><small>${esc(meaning)}</small></th>`).join('')}</tr></thead>
        <tbody>${people.map((person, index) => `<tr><th scope="row" lang="it">${person}</th>
          ${verbs.map(([, , forms]) => {
            const phrase = `${index === 2 ? 'lei' : person} ${forms[index]}`;
            return `<td><button type="button" data-action="speak" data-text="${esc(phrase)}"
              aria-label="Play ${esc(phrase)}" aria-keyshortcuts="${audioShortcut}">
              <span lang="it">${esc(forms[index])}</span>${icon('sound', 15)}</button></td>`;
          }).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
  </details>`;
}

function renderLessonModels(lesson) {
  const grid = examples => `<div class="examples-grid">${examples.map(([italian, english, note]) => `<div class="example-row">${audioButton(italian, `Play · ${english}`)}
      <div><strong lang="it">${esc(italian)}</strong><p>${esc(english)}</p></div>
      ${note ? `<span class="example-note muted">${esc(note)}</span>` : ''}</div>`).join('')}</div>`;
  const split = lesson.extraExamplesStart;
  return `<p class="day-instruction">${lesson.explain}</p>
    <div class="examples-heading"><h3>Examples</h3><span class="muted"><kbd>F2</kbd> Replay audio</span></div>
    ${grid(lesson.examples.slice(0, split))}
    ${split ? `<div class="examples-heading"><h3>Vocabulary for practice</h3></div>${grid(lesson.examples.slice(split))}` : ''}
    ${lesson.reference ? lessonReference(lesson.reference) : ''}
    ${lesson.conjugations ? conjugationTable(lesson.conjugations) : ''}`;
}

function renderLessonTranslation(lesson) {
  const queue = translationsByLesson.get(lesson.id);
  const pending = pendingTranslation(lesson);
  const total = translationCount(queue);
  const base = queue[0].cards.length;
  const current = pending && saved.sessions[pending.id];
  const progress = current ? sessionScore(current, queue) : activityProgress(saved, queue).solved;
  const passed = queue.every(activityPassed);
  const attempt = current && passed ? 'Retry · ' : !current && pending && saved.results[pending.id]?.passedBeforeExpansion ? 'Previous format · ' : '';
  const label = !pending ? 'Repeat translation' : current ? 'Continue'
    : saved.results[pending.id]?.passedBeforeExpansion ? 'Practice new phrases'
    : saved.results[pending.id] ? 'Fix mistakes' : progress ? 'Continue' : 'Start translation';
  return `<p class="day-instruction">First translate ${base} lesson phrases, then ${total - base} more for practice.</p>
    <div class="day-translation-list"><div class="day-practice-row">
      <div><strong>Translation practice</strong>${passed ? completedMark() : ''}<p class="muted">${attempt}${progress} of ${total} correct</p></div>
      <button class="button primary" type="button" data-action="start-lesson-translation" data-key="${lesson.id}">
        ${label}${icon('arrow', 18)}
      </button>
    </div></div>`;
}

const lessonSteps = [
  { id: 'learn', title: 'Explanation', view: renderLessonModels },
  { id: 'translate', title: 'Translation', view: renderLessonTranslation },
  { id: 'listen', title: 'Dictation', view: renderLessonDictation },
];

function stepsForLesson(lesson) {
  const ids = lessonStageIds(lesson);
  return lessonSteps.filter(({ id }) => ids.includes(id));
}

function lessonStepReady(lesson, step) {
  return isLessonStepReady(saved, lesson, step);
}

function lessonStepCompleted(lesson, step) {
  return isLessonStepCompleted(saved, lesson, step);
}

function reachableLessonStep(lesson, requested) {
  const steps = stepsForLesson(lesson);
  const index = Math.max(0, steps.findIndex(({ id }) => id === requested));
  return steps.slice(0, index).find(({ id }) => !lessonStepCompleted(lesson, id)) ?? steps[index];
}

function lessonResumeHref(lesson) {
  const steps = stepsForLesson(lesson);
  const step = steps.find(({ id }) => !lessonStepCompleted(lesson, id)) ?? steps[0];
  const activity = step.id === 'translate' ? pendingTranslation(lesson)
    : step.id === 'listen' ? lessonCurriculum[lesson.id].dictation : null;
  if (activity && saved.sessions[activity.id]) return `session/${activity.id}`;
  return `${lessonHref(lesson)}/${step.id}`;
}

function lessonCompleted(lesson) {
  return isLessonCompleted(saved, lesson);
}

function lessonStatus(lesson, done) {
  if (done) return 'Lesson complete';
  if (!lessonStepCompleted(lesson, 'learn')) return '';
  const translated = lessonStepCompleted(lesson, 'translate');
  const sets = translated ? [lessonCurriculum[lesson.id].dictation] : translationsByLesson.get(lesson.id);
  const { solved, total } = activityProgress(saved, sets);
  return `${translated ? 'Dictation' : 'Translation'} ${solved}/${total}`;
}

function renderLessonStages(lesson, current) {
  let locked = false;
  return `<ol>${stepsForLesson(lesson).map(({ id, title }, index) => {
    const done = !locked && lessonStepCompleted(lesson, id);
    const tab = stageTab(index, title, id === current, done, locked ? null : `${lessonHref(lesson)}/${id}`, locked);
    locked ||= !done;
    return tab;
  }).join('')}</ol>`;
}

function renderLessonNext(lesson, step) {
  const steps = stepsForLesson(lesson);
  const next = steps[steps.findIndex(({ id }) => id === step) + 1];
  const [destination, nextLabel] = next ? [`${lessonHref(lesson)}/${next.id}`, `Next · ${next.title}`]
    : ['course', 'Back to lessons'];
  const ready = lessonStepReady(lesson, step);
  if (!next && !ready) return '';
  const message = step === 'translate' && !ready ? 'Get every phrase right without a hint.' : '';
  return `${message ? `<span class="muted" role="status">${message}</span>` : ''}
    <button class="button primary" type="button" data-action="finish-step" data-key="${lesson.id}" data-step="${step}" data-next="${destination}"${ready ? '' : ' disabled'}>${nextLabel}${icon('arrow', 18)}</button>`;
}

function renderIntegratedLesson(lesson, step, exercise = '') {
  const current = reachableLessonStep(lesson, step);
  return `<div class="lesson-page${exercise ? ' practising' : ''}">${back('course', 'Back to lessons')}
    ${sectionHeader(lesson.title, exercise ? '' : `${lessonLabel(lesson.id)} · ${lesson.subtitle}`)}
    <div class="panel lesson-module">
      <nav class="lesson-stages" aria-label="Lesson steps">${renderLessonStages(lesson, current.id)}</nav>
      <section class="day-panel" aria-labelledby="day-step-title" data-lesson-panel="${lesson.id}" data-step="${current.id}">
        <h2 id="day-step-title" class="${exercise ? 'sr-only' : ''}" tabindex="-1">${current.id === 'learn' ? 'How it works' : current.title}</h2>
        ${step && current.id !== step && stepsForLesson(lesson).some(item => item.id === step) ? '<p class="day-instruction">Finish the current step first.</p>' : ''}
        ${exercise || current.view(lesson)}
        ${exercise ? '' : `<div class="day-next">${renderLessonNext(lesson, current.id)}</div>`}
      </section>
    </div>
  </div>`;
}

function cancelSessionControl(key) {
  return `<button class="button secondary" type="button" data-action="ask-cancel-lesson" data-key="${key}">Cancel attempt</button>
    <dialog class="panel lesson-dialog" id="cancel-lesson" aria-labelledby="cancel-lesson-title" aria-describedby="cancel-lesson-info">
      <h2 id="cancel-lesson-title">Cancel this attempt?</h2>
      <p id="cancel-lesson-info">Next time you’ll start from the first phrase. Checked answers still count towards your stats and review queue.</p>
      <form method="dialog" class="page-actions">
        <button class="button primary" autofocus>Keep going <kbd class="key-tip">Esc</kbd></button>
        <button class="button secondary" type="button" data-action="cancel-lesson" data-key="${key}" aria-keyshortcuts="Alt+X">Cancel attempt <kbd class="key-tip">Alt+X</kbd></button>
      </form>
    </dialog>`;
}

function renderReviewQueue(items) {
  const dates = Map.groupBy(items, item => item.daysUntil);
  const relativeDate = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<section class="panel list-panel"><h2>Review queue</h2>
    ${[...dates].map(([offset, scheduled]) => {
      const label = relativeDate.format(offset, 'day');
      const byLesson = Map.groupBy(scheduled, item => item.lessonId);
      return `<section class="review-date">
        <h3>${label[0].toUpperCase() + label.slice(1)} <span class="review-count">${scheduled.length}</span></h3>
        ${[...byLesson].map(([lessonId, cards]) => `<div class="review-lesson">
          ${courseNumbers.has(lessonId) ? `<h4>${lessonLabel(lessonId)}</h4>` : ''}
          ${cards.map(item => `<div class="list-row">
            <div class="review-phrase"><span>${esc(item.card.en)}</span><small class="muted">${esc(item.title)}</small></div>
            ${offset === 0 && !item.ready ? `<span class="muted">Due at ${time.format(item.due)}</span>` : ''}
          </div>`).join('')}
        </div>`).join('')}
      </section>`;
    }).join('')}
  </section>`;
}

function renderReview() {
  const items = dueCards();
  const ready = items.filter(item => item.ready).length;
  const laterToday = items.some(item => item.daysUntil === 0 && !item.ready);
  const start = saved.sessions.review ? primaryLink('session/review', 'Continue review')
    : items.length ? `<button class="button primary" data-action="start" data-key="review">${ready ? 'Start review' : 'Review now'}${icon('arrow', 18)}</button>`
      : primaryLink('course', 'Back to lessons');
  return `${sectionHeader('Review')}
    <section class="panel feature-panel"><span class="topic-icon sage">${icon('repeat', 23)}</span>
      <div><h2>${ready ? `${ready} ${ready === 1 ? 'phrase' : 'phrases'} ready to review` : laterToday ? 'Next review later today'
        : items.length ? 'All done for today' : 'Nothing to review yet'}</h2>
      <p>${ready ? 'Practise the phrases you missed in your lessons.' : items.length ? 'You can wait for the next review or practise now.' : 'Phrases you missed or needed a hint for will appear here.'}</p></div>${start}
    </section>
    <p class="review-intervals muted">Review intervals in days <strong>${reviewIntervals.join(' → ')}</strong></p>
    ${items.length ? renderReviewQueue(items) : ''}`;
}

function renderProgressRow({ lesson, checkpoint }) {
  if (checkpoint) {
    const title = `${lessonLabel(checkpoint.id)} · ${checkpointTitle(checkpoint)}`;
    if (!canOpenCheckpoint(saved, checkpoint)) return `<div class="list-row is-locked" role="group" aria-disabled="true">
      <span>${title}</span><span class="muted">${icon('lock', 15)}</span></div>`;
    const result = saved.results[checkpoint.id];
    const status = `${isCheckpointCompleted(saved, checkpoint) ? 'Passed · ' : ''}${checkpointResultStatus(result, checkpoint)}`;
    return `<a class="list-row" href="#${checkpointHref(checkpoint)}"><span>${title}</span><span class="muted">${status}${icon('chevron', 15)}</span></a>`;
  }
  const title = `${lessonLabel(lesson.id)} · ${lesson.title}`;
  if (isLessonLocked(lesson)) return `<div class="list-row is-locked" role="group" aria-disabled="true">
    <span>${title}</span><span class="muted">${icon('lock', 15)}</span></div>`;
  const translation = activityProgress(saved, translationsByLesson.get(lesson.id));
  const dictation = activityProgress(saved, [lessonCurriculum[lesson.id].dictation]);
  const counts = `Translation ${translation.solved}/${translation.total} · Dictation ${dictation.solved}/${dictation.total}`;
  const started = lessonStepCompleted(lesson, 'learn') || translation.solved || dictation.solved;
  return `<a class="list-row" href="#${lessonHref(lesson)}"><span>${title}</span>
    <span class="muted">${lessonCompleted(lesson) ? completedMark() : ''}${started ? counts : 'Not started'}${icon('chevron', 15)}</span></a>`;
}

let chartDate = new Date();
let chartMode = 'daily';
let progressDate = null;

function studyDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return ms && !seconds ? '<1s' : `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes}m ${seconds % 60}s` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function renderActivityChart() {
  const byDay = chartMode === 'daily';
  const year = chartDate.getFullYear();
  const month = chartDate.getMonth();
  const now = new Date();
  const current = year === now.getFullYear() && (!byDay || month === now.getMonth());
  const period = byDay ? chartDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : year;
  const values = studySeries(saved, year, byDay ? month : null);
  const total = values.reduce((a, b) => a + b, 0);
  const peak = Math.max(...values);
  const unit = peak > 3_600_000 ? 3_600_000 : peak > 60_000 || !peak ? 60_000 : 1000;
  const step = Math.max(1, Math.ceil(peak / unit / 3));
  const scale = 3 * step * unit;
  const suffix = unit === 1000 ? 's' : unit === 60_000 ? 'm' : 'h';
  const months = new Intl.DateTimeFormat('en-GB', { month: 'short' });
  const bars = values.map((ms, index) => {
    const date = byDay ? new Date(year, month, index + 1) : new Date(year, index, 1);
    const highlight = current && (byDay ? now.getDate() === index + 1 : now.getMonth() === index);
    const label = byDay ? String(index + 1) : months.format(date);
    const showLabel = !byDay || index % 5 === 0 || index === values.length - 1 && index % 5 >= 3;
    const detail = `${byDay ? label + ' ' + months.format(date) : label + ' ' + year} · ${studyDuration(ms)}`;
    return `<div class="activity-bar${highlight ? ' current' : ''}" role="img" aria-label="${esc(detail)}"
      data-tip="${esc(detail)}" ${ms ? 'tabindex="0"' : ''} style="--bar-height:${100 * ms / scale}%">
      ${ms ? '<span></span>' : ''}<small aria-hidden="true">${showLabel ? label : ''}</small>
    </div>`;
  }).join('');
  return `<div class="activity-head">
    <h2>Study activity</h2>
    <div class="activity-mode" role="group" aria-label="Group study time">
      <button data-chart="daily" aria-pressed="${byDay}">Daily</button>
      <button data-chart="monthly" aria-pressed="${!byDay}">Monthly</button>
    </div>
  </div>
  <div class="activity-period">
    <button data-chart="prev" aria-label="Previous ${byDay ? 'month' : 'year'}">${icon('back', 16)}</button>
    <strong aria-live="polite">${period}</strong>
    <button data-chart="next" aria-label="Next ${byDay ? 'month' : 'year'}" ${current ? 'disabled' : ''}>${icon('arrow', 16)}</button>
    <span>${esc(studyDuration(total))} this ${byDay ? 'month' : 'year'}</span>
  </div>
  <div class="activity-plot" role="group" aria-label="Study time in ${period}">
    ${[3, 2, 1, 0].map(n => `<div aria-hidden="true" class="activity-line" style="bottom:${n * 100 / 3}%"><span>${n ? n * step + suffix : '0'}</span></div>`).join('')}
    ${bars}
    ${total ? '' : '<p class="chart-empty">No study time recorded for this period</p>'}
  </div>`;
}

function changeChart(action) {
  if (action === 'daily' || action === 'monthly') {
    if (chartMode === action) return;
    chartMode = action;
    chartDate = new Date();
  } else {
    const delta = action === 'prev' ? -1 : 1;
    chartDate = chartMode === 'daily' ? new Date(chartDate.getFullYear(), chartDate.getMonth() + delta, 1)
      : new Date(chartDate.getFullYear() + delta, 0, 1);
  }
  const panel = main.querySelector('.activity-panel');
  panel.innerHTML = renderActivityChart();
  bindKeyTips();
  (panel.querySelector(`[data-chart="${action}"]:enabled`) ?? panel.querySelector('[data-chart="prev"]')).focus({ preventScroll: true });
}

function renderProgress() {
  const completion = courseCompletion();
  const done = completion.filter(Boolean).length;
  const stats = studyOverview(saved);
  const accuracy = saved.attempts.total ? `${Math.round(saved.attempts.correct / saved.attempts.total * 100)}%` : '—';
  const hasProgress = stats.total > 0 || saved.attempts.total > 0
    || [saved.sessions, saved.results, saved.review, saved.completedLessonSteps, saved.lessonChecks, saved.dayWriting].some(items => Object.keys(items).length);
  const hasBackup = Boolean(readProgress(backupKey));
  return `${sectionHeader('Your progress')}
    <div class="stats-grid">
      <div class="panel stat"><span>${icon('book', 18)}Word forms learned</span><strong>${stats.forms.toLocaleString('en-GB')}</strong></div>
      <div class="panel stat"><span>${icon('clock', 18)}Total study time</span><strong>${esc(studyDuration(stats.total))}</strong></div>
      <div class="panel stat"><span>${icon('calendar', 18)}Studied today</span><strong>${esc(studyDuration(stats.today))}</strong></div>
      <div class="panel stat"><span>${icon('flame', 18)}Current streak</span><strong>${stats.streak} <small>${stats.streak === 1 ? 'day' : 'days'}</small></strong></div>
    </div>
    <section class="panel activity-panel" aria-label="Study activity">${renderActivityChart()}</section>
    <details class="stats-help"><summary>How these numbers work</summary>
      <p>Word forms come from the main Italian answer when you translate or take dictation correctly without help. Vivo and vivi count separately. Repeats and names do not count.</p>
      <p>Time runs only during lessons and exercises. It pauses when you leave the window or stop interacting for one minute. Earlier versions did not track time.</p>
      <p>A day counts towards your streak after an answer or one minute of study. Past days use dates from saved results. Your streak stays active until the end of today.</p>
    </details>
    <div class="course-totals">
      <span>${icon('book', 16)}<strong>${done} / ${plannedCourseSize}</strong> lessons complete</span>
      <span>${icon('check', 16)}<strong>${accuracy}</strong> correct without hints</span>
      <span>${icon('repeat', 16)}<strong>${dueCards().length}</strong> in review</span>
    </div>
    <section class="progress-stages" aria-label="Lesson progress">${courseStageProgress(completion).map(stage => `
      <details class="panel list-panel"${stage.current ? ' open' : ''}>
        <summary><span>Stage ${stage.number} · ${esc(stage.title)}</span>
          <span class="stage-score">${progressTrack(stage)}${stage.done} / ${stage.size}</span>${icon('chevron', 16)}</summary>
        ${courseItems.slice(stage.first - 1, stage.last).map(renderProgressRow).join('')}
      </details>`).join('')}</section>
    ${hasProgress || hasBackup ? `<div class="page-actions">
      ${hasProgress ? '<button class="button secondary" type="button" data-action="reset-progress">Start over</button>' : ''}
      ${hasBackup ? '<button class="button text-button" type="button" data-action="restore-progress">Restore previous progress</button>' : ''}
      ${hasProgress ? '<span class="muted">A backup of your current progress will be saved before the reset.</span>' : ''}
    </div>` : ''}`;
}

function startCheckpoint(key) {
  const checkpoint = checkpointsById.get(key);
  if (!checkpoint || !canOpenCheckpoint(saved, checkpoint)) return navigate(checkpointHref(checkpoint));
  if (!checkpoint.lessons.every(lessonCompleted)) return navigate(checkpointHref(checkpoint));
  const previous = saved.lastCheckpointIdsByKey ??= {};
  const ids = drawCheckpoint(checkpoint, previous[key]).map(card => card.id);
  previous[key] = ids;
  const startedAt = Date.now();
  checkpointSession = {
    key, mode: 'test', title: checkpointTitle(checkpoint), ids, answers: [], draft: '', hint: false,
    startedAt, questionStartedAt: startedAt,
  };
  persist();
  navigate(`session/${key}`);
}

function createSession(key, { repeatReinforcement = false } = {}) {
  const activity = activitiesByKey.get(key);
  if (!activity && keyArea(key) === 'course') return navigate('course');
  if (activity && isLessonLocked(activity.lesson)) return navigate('course');
  if (activity && reachableLessonStep(activity.lesson, activity.step).id !== activity.step) return navigate(activityHref(activity));
  if (saved.sessions[key]) return navigate(`session/${key}`);
  const mode = activity?.set.mode ?? (activity ? 'lesson' : key);
  let cards = activity?.set.cards ?? [];
  const repair = activity && !repeatReinforcement && saved.results[key] && !activityPassed(activity.set);
  const credited = repair ? correctActivityAnswers(activity.set, saved.results[key]) : [];
  if (repair) {
    const solved = new Set(credited.map(answer => answer.id));
    cards = cards.filter(card => !solved.has(card.id));
  }
  if (mode === 'day-dictation') cards = dictationOrder(activity.lesson, cards);
  if (mode === 'review') {
    const items = dueCards();
    const ready = items.filter(item => item.ready);
    cards = (ready.length ? ready : items).map(item => item.card);
  }
  if (!cards.length) return;
  const session = {
    mode, title: (mode === 'lesson' ? activity.lesson.title : activity?.set.title) ?? 'Review',
    ids: cards.map(card => card.id), answers: [], draft: '', hint: false, exposed: false, feedback: null,
    ...(repair ? { credited } : {}),
    ...(repeatReinforcement ? { repeatReinforcement } : {}),
  };
  if (activity?.queue) extendTranslationSession(saved, activity.queue, key, session);
  saved.sessions[key] = session;
  persist();
  navigate(`session/${key}`);
}

function highlight(parts) {
  return parts.map(part => part.changed ? `<mark>${esc(part.text)}</mark>` : esc(part.text)).join('');
}

function renderAnswer(card, attempt) {
  const explanation = explainAnswer(attempt.text, card, attempt.grade);
  const alternatives = card.answers.filter(answer => answer !== explanation.expected);
  return `<div class="answer-line"><strong lang="it">${highlight(explanation.expectedParts)}</strong>${audioButton(explanation.expected)}</div>
    ${attempt.text && attempt.grade !== 'correct' ? `<p class="your-answer">Your answer <span lang="it">${highlight(explanation.answerParts)}</span></p>` : ''}
    ${explanation.message ? `<p class="answer-diagnosis">${esc(explanation.message)}</p>` : card.note ? `<p class="answer-note">${esc(card.note)}</p>` : ''}
    ${alternatives.length ? `<details class="answer-variants"><summary>Other accepted answers</summary><ul lang="it">${alternatives.map(answer => `<li>${esc(answer)}</li>`).join('')}</ul></details>` : ''}`;
}

function renderSession(key, session) {
  const feedback = session.feedback;
  const current = session.answers.length - Number(Boolean(feedback));
  const id = revisedCityIds.get(session.ids[current]) ?? session.ids[current];
  const card = allCards.get(id);
  const testing = session.mode === 'test';
  const checkpoint = checkpointsById.get(key);
  const dictation = dictationSources.has(id);
  const mixed = testing && checkpoint?.format;
  const partNumber = mixed && dictation ? current + 1 - mixed.translations : current + 1;
  const partSize = mixed ? (dictation ? mixed.dictations : mixed.translations) : session.ids.length;
  const activity = activitiesByKey.get(key);
  if (!card && !feedback) return activity ? renderIntegratedLesson(activity.lesson, activity.step)
    : checkpoint ? renderCheckpoint(checkpoint) : renderReview();
  const queuedRetry = !testing && feedback && !correct(feedback);
  const finishedSoon = current + 1 === session.ids.length;
  const total = activity ? translationCount(activity.queue ?? [activity.set]) : session.ids.length;
  const solved = activity ? sessionScore(session, activity.queue ?? [activity.set]) : session.answers.length;
  const nextLabel = queuedRetry && session.ids[current + 1] === id ? 'Try this phrase again'
    : !finishedSoon ? 'Next phrase' : activity?.queue ? 'Go to dictation' : 'View results';
  const returnHref = activity ? activityHref(activity) : key;
  const response = (() => {
    if (feedback && !testing) {
      const status = { correct: feedback.hint ? 'Correct with a hint' : 'Correct', accent: 'Check the accent', incorrect: 'Compare with the example', skipped: 'See the example' }[feedback.grade];
      const passed = correct(feedback);
      return `<div class="answer-feedback ${passed ? 'good' : 'try-again'}" role="status">
        <span class="feedback-status">${icon(passed ? 'check' : 'bulb', 18)} ${status}</span>
        ${card ? renderAnswer(card, feedback) : ''}
        ${queuedRetry ? '<p>This phrase will come back at the end of this round.</p>' : ''}
        <div class="translation-actions"><button class="button primary" data-action="next" data-key="${key}">${nextLabel}${icon('arrow', 18)}</button></div>
      </div>`;
    }
    if (session.exposed && !activity) {
      return `<div class="answer-feedback oral"><div class="answer-line"><strong lang="it">${esc(card.answers[0])}</strong>${audioButton(card.answers[0])}</div>
        ${card.note ? `<p>${esc(card.note)}</p>` : ''}<div class="translation-actions">
        <button class="button primary" data-action="oral-correct" data-key="${key}">${icon('check', 18)}I got it right</button>
        <button class="button secondary" data-action="oral-retry" data-key="${key}">Review again</button></div></div>`;
    }
    return `<form class="translation-form" id="translation" data-key="${key}">
      <label for="answer">${dictation ? 'What did you hear?' : 'Your translation'}</label>
      <input id="answer" name="answer" lang="it" type="text" autocomplete="off" spellcheck="false" maxlength="260" placeholder="${/\d/.test(dictation ? allCards.get(card.sourceId)?.en : card.en) ? 'Write numbers in Italian words…' : 'Type in Italian…'}" value="${esc(session.draft)}" required aria-describedby="${dictation ? 'dictation-help ' : ''}answer-help">
      <div class="input-tools"><div class="accents" aria-label="Italian letters and apostrophe">${['à', 'è', 'é', 'ì', 'ò', 'ù', '’'].map(letter => `<button type="button" data-action="accent" data-letter="${letter}" aria-label="Insert ${letter}">${letter}</button>`).join('')}</div>
        <span id="answer-help" class="muted enter-hint"><kbd>F8</kbd> accent</span></div>
      ${session.hint ? `<p class="inline-hint" role="status">${icon('bulb', 18)} ${esc(card.hint)}</p>` : ''}
      <div class="translation-actions">
        <button class="button primary" type="submit">${testing ? (finishedSoon ? 'View results' : mixed && current + 1 === mixed.translations ? 'Finish translation' : 'Next') : 'Check'}${icon('arrow', 18)}<kbd class="key-tip" aria-hidden="true">Enter</kbd></button>
        ${testing ? `<button type="button" class="button text-button" data-action="skip" data-key="${key}">Skip</button>`
          : dictation ? `<button type="button" class="button secondary" data-action="skip" data-key="${key}">Show text</button>`
            : `${card.hint && !session.hint ? `<button type="button" class="button secondary" data-action="hint" data-key="${key}">${icon('bulb', 17)}Hint</button>` : ''}
             ${activity ? '' : `<button type="button" class="button text-button" data-action="oral" data-key="${key}">Check spoken answer</button>`}`}
      </div></form>`;
  })();
  const navigation = activity
    ? `<div class="lesson-session-actions">${back(returnHref, 'Back to lesson')}${cancelSessionControl(key)}</div>`
    : testing ? back(checkpointHref(checkpoint), 'Exit checkpoint') : back(returnHref, `Back to ${session.title}`);
  const title = activity
    ? `<h3>${activity.queue ? 'Translation practice' : esc(activity.set.title)}</h3>`
    : `<h1>${esc(session.title)}</h1>`;
  const stages = mixed ? checkpointStages(checkpoint, Number(dictation),
    dictation ? [session.answers.slice(0, mixed.translations).filter(correct).length] : []) : '';
  const exercise = `${navigation}
    <div class="session-heading">${title}<span>
      ${testing ? `<span class="test-timer" role="timer" data-test-timer>${checkpointTimerText(checkpointTimeLeft(session, Date.now()))}</span>` : ''}
      ${activity ? `${solved} of ${total} correct` : `Phrase ${partNumber} of ${partSize}`}</span></div>
    ${stages ? `<div class="panel checkpoint-exercise">${stages}` : ''}
    <progress class="session-progress" value="${mixed ? partNumber - 1 : solved}" max="${mixed ? partSize : total}" aria-label="${mixed ? 'Exercises completed in this part' : 'Exercises completed'}"></progress>
    <section class="${mixed ? '' : 'panel '}translation-card" aria-label="Exercise">
      ${card && !dictation ? `<div class="translation-direction">English ${icon('arrow', 15)} Italian</div>` : ''}
      <h2>${card ? esc(card.en) : 'Answer saved'}</h2>
      ${dictation && card && !feedback ? `<div class="page-actions">${audioButton(card.answers[0], 'Play dictation')}
        <span id="dictation-help" class="sr-only">${audioShortcut} to play</span></div>` : ''}
      ${response}</section>${stages ? '</div>' : ''}`;
  return activity ? renderIntegratedLesson(activity.lesson, activity.step, exercise)
    : `<div class="focused-page session-page">${exercise}</div>`;
}

function finish(key, now = Date.now()) {
  const session = sessionFor(key);
  if (!session) return;
  if (checkpointsById.has(key)) {
    if (!finishCheckpoint(saved, session, now)) return;
    checkpointSession = null;
    clearInterval(checkpointTimer);
    persist();
    return navigate(`results/${key}`);
  }
  const activity = activitiesByKey.get(key);
  const answers = [...(session.credited ?? []), ...session.answers];
  const sets = activity ? activity.queue ?? [activity.set] : [];
  for (const set of sets) {
    const solved = correctActivityAnswers(set, { answers });
    saved.results[set.id] = { title: set.title, correct: solved.length, answers: solved, mode: set.mode ?? 'lesson', date: now };
  }
  if (!activity) {
    saved.results[key] = {
      title: session.title, correct: answers.filter(correct).length, answers, mode: session.mode, date: now,
    };
  }
  delete saved.sessions[key];
  persist();
  if (sets.some(set => !activityPassed(set))) return navigate(activityHref(activity));
  if (activity?.queue) return navigate(`${lessonHref(activity.lesson)}/listen`);
  navigate(`results/${key}`);
}

function register(key, grade, text = '') {
  const session = sessionFor(key);
  if (!session || session.feedback || session.answers.length >= session.ids.length) return;
  const now = Date.now();
  const id = session.ids[session.answers.length];
  const attempt = { id, grade, text, hint: session.hint };
  addSessionAnswer(session, attempt, now);
  if (session.mode === 'test') {
    session.draft = '';
    const format = checkpointsById.get(key)?.format;
    if (session.answers.length === session.ids.length ||
        (session.answers.length === format?.translations && !canOpenCheckpointDictation(format, session))) return finish(key, now);
  } else {
    const reviewing = session.mode === 'review';
    recordAttempt(saved, attempt, undefined, { reviewing });
    session.feedback = attempt;
    session.exposed = false;
    persist();
  }
  render();
  exerciseControl()?.focus();
}

function renderResults(key, result, step) {
  const testing = result.mode === 'test';
  const missed = result.answers.filter(attempt => !correct(attempt));
  const entries = key === 'review' ? [...new Map(missed.map(attempt => [attempt.id, attempt])).values()]
    : testing ? result.answers : missed;
  const details = entries.filter(attempt =>
    allCards.has(attempt.id) && (key !== 'review' || isPracticedReviewCard(saved, attempt.id)));
  const activity = activitiesByKey.get(key);
  const queuedMisses = testing ? missed.some(({ id }) => saved.review[dictationSources.get(id) ?? id]) : activity && missed.length;
  const checkpoint = checkpointsById.get(key);
  const resultLabel = checkpoint ? lessonLabel(checkpoint.id) : archivedCheckpointLabels.get(key);
  const dictation = activity?.step === 'listen';
  const finishedLesson = dictation && lessonCompleted(activity.lesson);
  const title = finishedLesson ? 'Lesson complete' : dictation ? 'Dictation results'
    : activity ? 'Round complete' : testing ? 'Checkpoint results' : 'Review complete';
  const after = activity ? activityHref(activity) : testing ? checkpointHref(checkpoint) : keyArea(key);
  const passed = checkpoint ? isCheckpointPassed(result, checkpoint) : testing && !result.timedOut;
  const scores = checkpointScores(result, checkpoint);
  const translationOnly = scores?.length === 1;
  const partIndex = Number(step === 'listen');
  const tabs = scores ? checkpointStages(checkpoint, partIndex, scores, `results/${key}`) : '';
  const visibleAnswers = scores ? details.filter(answer => Number(dictationSources.has(answer.id)) === partIndex) : details;
  const earlierFormat = previousCheckpointFormat(result, checkpoint);
  const score = activity ? activityProgress(saved, activity.queue ?? [activity.set])
    : { solved: result.correct, total: result.total ?? result.answers.length };
  let nextLink = passed ? primaryLink('course', 'Back to lessons')
    : primaryLink(after, testing ? 'Back to checkpoint' : 'Go to review');
  if (dictation) {
    nextLink = finishedLesson ? primaryLink('course', 'Back to lessons')
      : primaryLink(after, result.passedBeforeExpansion ? 'Practice new phrases' : 'Fix mistakes');
  } else if (activity) {
    nextLink = pendingTranslation(activity.lesson) ? primaryLink(after, 'Continue translation')
      : primaryLink(`${lessonHref(activity.lesson)}/listen`, 'Go to dictation');
  }
  const content = `<section class="${activity ? 'lesson-result' : 'panel result-panel'}">
      ${activity ? `<h3>${title}</h3>` : `<span class="topic-icon sage">${icon('flag', 23)}</span>`}
      ${result.timedOut ? '<p class="result-missed">Time’s up. Checkpoint not passed.</p>' : ''}
      ${checkpoint && !result.timedOut && !earlierFormat ? passed
        ? '<p class="result-correct">Checkpoint passed</p>'
        : translationOnly ? `<p class="result-missed">Translation not passed. You need ${checkpoint.format.passPerPart}/${checkpoint.format.translations} to unlock dictation.</p>`
        : `<p class="result-missed">Checkpoint not passed. You need ${checkpointRequirement(checkpoint)}.</p>` : ''}
      ${earlierFormat ? '<p class="muted">Previous format · 36 translations. Complete the new checkpoint to earn the current pass.</p>' : ''}
      <strong class="result-score">${score.solved}<small> / ${score.total}</small></strong><p>${checkpoint ? 'Correct and on time' : 'Correct without hints'}</p>
      ${scores && !translationOnly ? `<p>${scores.map((score, index) => `<span class="${score >= checkpoint.format.passPerPart ? 'result-correct' : 'result-missed'}">${index ? 'Dictation' : 'Translation'} · ${score}/${index ? checkpoint.format.dictations : checkpoint.format.translations}</span>`).join(' &nbsp; ')}</p>` : ''}
      ${Number.isFinite(result.durationMs) ? `<p>Time · ${formatTestTime(Math.floor(result.durationMs / 1000))}</p>` : ''}
      ${queuedMisses ? '<p class="muted">Missed phrases have been added to your review queue.</p>' : ''}
      <div class="page-actions">${nextLink}
        ${queuedMisses ? '<a class="button secondary" href="#review">Go to review</a>' : ''}</div>
    </section>
    ${details.length ? `<section class="panel list-panel result-list"><h2>${testing ? 'Answers' : key === 'review' ? 'Mistakes this round' : 'What to review'}</h2>${tabs}${visibleAnswers.map(attempt => {
      const card = allCards.get(attempt.id);
      const status = attempt.late && attempt.grade === 'correct' ? 'Correct answer, but too late · 0 points'
        : attempt.late ? 'Time’s up · 0 points'
          : correct(attempt) ? 'Correct' : attempt.hint ? 'With a hint' : attempt.grade === 'skipped' ? 'Skipped' : activity ? 'Review again' : 'Incorrect';
      const source = allCards.get(dictationSources.get(card.id));
      return `<div class="result-row"><div><span class="${correct(attempt) ? 'result-correct' : 'result-missed'}">${status}</span>${dictation ? '' : `<h3>${esc((source ?? card).en)}</h3>`}
      ${renderAnswer(card, attempt)}</div></div>`;
    }).join('')}</section>` : ''}`;
  return activity ? renderIntegratedLesson(activity.lesson, activity.step, content)
    : `<div class="focused-page">${back(after, 'Back')}${sectionHeader(title, testing ? resultLabel : esc(result.title))}${content}</div>`;
}

function render() {
  if (location.hash === '#progress') pauseClock();
  stopSpeech();
  const route = currentRoute();
  clearInterval(checkpointTimer);
  if (route.page !== 'session' || route.id !== checkpointSession?.key) checkpointSession = null;
  renderChrome(route);
  const activity = activitiesByKey.get(route.id);
  const checkpoint = checkpointsById.get(route.id);
  const available = activity || checkpoint || archivedCheckpointLabels.has(route.id) || ['review', 'test'].includes(route.id);
  let view;
  if (activity && (route.page === 'session' || route.page === 'results') &&
    reachableLessonStep(activity.lesson, activity.step).id !== activity.step) {
    view = renderIntegratedLesson(activity.lesson, activity.step);
  }
  if ((route.page === 'session' || route.page === 'results') && legacyTranslationActivities.has(route.id)) {
    view = renderIntegratedLesson(courseLessons[1], 'translate');
  }
  if (route.page === 'checkpoint' && checkpoint) view = renderCheckpoint(checkpoint, route.step);
  if (route.page === 'lesson' && topic(route.id)) view = renderIntegratedLesson(topic(route.id), route.step);
  if (route.page === 'review') view = renderReview();
  if (route.page === 'progress') {
    if (!progressDate || progressDate !== studyDateKey(Date.now())) chartDate = new Date();
    progressDate = studyDateKey(Date.now());
    view = renderProgress();
  } else progressDate = null;
  const session = route.page === 'session' && sessionFor(route.id);
  if (!view && available && session) view = renderSession(route.id, session);
  if (!view && available && route.page === 'results' && saved.results[route.id]) view = renderResults(route.id, saved.results[route.id], route.step);
  if (!view && (route.page === 'session' || route.page === 'results') && available && !activity) {
    view = route.id === 'review' ? renderReview() : renderCheckpoint(checkpoint ?? courseCheckpoints[0]);
  }
  if (!view && (route.page === 'session' || route.page === 'results') && activity) {
    view = renderIntegratedLesson(activity.lesson, activity.step);
  }
  main.innerHTML = (view ?? renderCourse()) + (!storageAvailable ? '<p class="storage-warning">Your progress will only last until you close this page. The browser blocked storage.</p>' : '');
  syncClock();
  updateVoiceTitles();
  bindKeyTips();
  const timer = main.querySelector('[data-test-timer]');
  if (timer && checkpointSession) {
    const session = checkpointSession;
    const updateTimer = () => {
      if (location.hash !== `#session/${session.key}` || checkpointSession !== session) return;
      const timeLeft = checkpointTimeLeft(session, Date.now());
      timer.classList.toggle('is-late', timeLeft <= 0);
      timer.textContent = checkpointTimerText(timeLeft);
    };
    checkpointTimer = setInterval(updateTimer, 250);
    const audio = main.querySelector('.translation-card .audio-button');
    if (audio) speak(audio.dataset.text, audio);
    updateTimer();
  }
}

let playback;

function updateVoiceTitles() {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  for (const button of main.querySelectorAll(audioControl)) {
    const turns = speechTurns(button.dataset.text, button.dataset.speaker);
    const names = turns.map(turn => italianVoice(voices, turn.speaker)?.name).filter(Boolean);
    const label = button.getAttribute('aria-label');
    button.title = `${label} (${audioShortcut})` + (names.length ? ' · ' + names.join(' → ') : '');
  }
}

function stopSpeech() {
  if (!playback) return;
  const { button, synth, onVoices, timer, utterance } = playback;
  playback = null;
  clearTimeout(timer);
  synth.removeEventListener('voiceschanged', onVoices);
  button.classList.remove('speaking');
  if (utterance) synth.cancel();
}

function audioWarning(button, warning) {
  announcement.textContent = warning;
  const message = document.createElement('p');
  message.className = 'audio-warning';
  message.textContent = warning;
  button.parentElement.insertAdjacentElement('afterend', message);
  button.classList.add('audio-unavailable');
}

function speak(text, button) {
  stopSpeech();
  main.querySelector('.audio-warning')?.remove();
  main.querySelector('.audio-unavailable')?.classList.remove('audio-unavailable');
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) {
    audioWarning(button, 'This browser doesn’t support speech playback.');
    return;
  }

  const request = { button, synth, onVoices: playWhenReady };
  const turns = speechTurns(text, button.dataset.speaker);
  playback = request;
  button.classList.add('speaking');

  function playWhenReady() {
    if (playback !== request || request.utterance) return;
    const voices = synth.getVoices();
    if (!italianVoice(voices)) return;
    clearTimeout(request.timer);
    synth.removeEventListener('voiceschanged', playWhenReady);
    playTurn(voices, 0);
  }

  function playTurn(voices, index) {
    const turn = turns[index];
    const voice = italianVoice(voices, turn.speaker);
    const utterance = new SpeechSynthesisUtterance(turn.text);
    request.utterance = utterance;
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = 0.88;
    utterance.onend = utterance.onerror = event => {
      if (playback !== request || request.utterance !== utterance) return;
      if (!event.error && index + 1 < turns.length) return playTurn(voices, index + 1);
      playback = null;
      button.classList.remove('speaking');
      if (event.error && !['interrupted', 'canceled'].includes(event.error)) {
        audioWarning(button, 'Couldn’t play the phrase. Try again.');
      }
    };
    synth.speak(utterance);
  }

  // Chromium may populate the voice list only after the first playback request.
  synth.addEventListener('voiceschanged', playWhenReady);
  request.timer = setTimeout(() => {
    if (playback !== request) return;
    stopSpeech();
    audioWarning(button, 'No Italian voice is available. Check your browser or system speech settings.');
  }, 2000);
  playWhenReady();
}

function shortcutAudio(focus) {
  const selected = focus?.closest(audioControl);
  if (selected) return selected;
  const group = focus?.closest('.example-row, .day-activity, .translation-card, .result-row');
  if (group) return group.querySelector(audioControl);
  return main.querySelector(`.translation-card ${audioControl}, .example-row ${audioControl}`);
}

function openTask(group) {
  group.open = true;
  group.querySelector(audioControl)?.focus();
}

function moveControl(direction) {
  const controls = [...main.querySelectorAll('a[href], summary, button:enabled, input:enabled')]
    .filter(item => item.getClientRects().length);
  const index = controls.indexOf(document.activeElement);
  const target = index === -1 ? controls[direction > 0 ? 0 : controls.length - 1] : controls[index + direction];
  target?.focus();
}

function changeStep(direction) {
  const current = main.querySelector('.lesson-stages [aria-current="step"]')?.closest('li');
  const target = direction > 0 ? current?.nextElementSibling : current?.previousElementSibling;
  target?.querySelector('a[href]')?.click();
}

function goBack(focus) {
  if (playback) return stopSpeech();
  const details = focus.closest('details[open]');
  if (details) {
    details.open = false;
    details.querySelector('summary').focus();
    return;
  }
  const backLink = main.querySelector('.lesson-session-actions .back-link') ?? main.querySelector('.back-link');
  if (backLink) backLink.click();
  else if (!focusNextCard()) navigate('course');
}

function cycleAccent(field) {
  const at = field.selectionStart;
  if (!at || at !== field.selectionEnd) return;
  const letter = field.value[at - 1];
  const next = { a: 'à', à: 'a', e: 'è', è: 'é', é: 'e', i: 'ì', ì: 'i', o: 'ò', ò: 'o', u: 'ù', ù: 'u' }[letter.toLowerCase()];
  if (!next) return;
  field.setRangeText(letter === letter.toLowerCase() ? next : next.toUpperCase(), at - 1, at, 'end');
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

function continueLesson(focus) {
  if (focus.id === 'answer') return focus.form.requestSubmit();
  const next = main.querySelector('[data-action="finish-step"]:enabled');
  if (next) return next.click();
  const control = exerciseControl();
  if (control?.matches('button, a')) control.click();
  else control?.focus();
}

// Keep each badge and its actual action together. Reserve prefixes for long
// lists so that a one-letter command never has to wait for a second key.
const keyTips = new Map();
const prefixes = 'JKWXYZ';
const extraKeys = [...prefixes].flatMap(first => [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(last => first + last));
let prefix = '';
let prefixTimer;

function clearPrefix() {
  clearTimeout(prefixTimer);
  prefix = '';
  main.querySelectorAll('.key-tip.pending').forEach(tip => tip.classList.remove('pending'));
}

function bindKeyTips() {
  clearPrefix();
  const previous = new Map();
  for (const [key, control] of keyTips) {
    if (!control.isConnected) continue;
    previous.set(control, key);
    control.removeAttribute('aria-keyshortcuts');
    if (control.matches(audioControl)) control.setAttribute('aria-keyshortcuts', audioShortcut);
  }
  keyTips.clear();
  document.querySelectorAll('kbd[data-key-tip]').forEach(tip => tip.remove());
  const answering = !!main.querySelector('#answer');
  const bound = new Set();
  function bind(control, key, alt = answering) {
    if (!control || !key || control.disabled || bound.has(control)) return;
    const chord = alt ? 'Alt+' + key : key;
    if (keyTips.has(chord)) return;
    keyTips.set(chord, control);
    bound.add(control);
    if (key.length === 1) {
      control.setAttribute('aria-keyshortcuts', control.matches(audioControl) ? audioShortcut + ' ' + chord : chord);
    }
    if (control.closest('.lesson-stages')) return; // The step number is already visible.
    const host = control.labels?.[0] ?? control;
    const tip = document.createElement('kbd');
    tip.setAttribute('aria-hidden', 'true');
    tip.dataset.keyTip = chord;
    tip.className = 'key-tip';
    tip.textContent = chord;
    host.append(tip);
  }
  sidebar.querySelectorAll('.nav-link').forEach((link, i) => bind(link, answering ? String(i + 1) : 'LRP'[i], answering));
  bind(topbar.querySelector('.theme-toggle'), answering ? '4' : 'T', answering);
  topbar.querySelector('.shortcut-toggle kbd').textContent = answering ? 'Alt+/' : '?';
  if (!answering) {
    for (const link of main.querySelectorAll('.lesson-stages a')) bind(link, link.querySelector('.day-step-number').textContent);
  }
  bind(main.querySelector('.back-link'), 'B', answering);
  bind(main.querySelector('.lesson-session-actions .back-link'), 'Q');
  for (const [action, key] of Object.entries({ daily: 'D', monthly: 'M', prev: 'U', next: 'O' })) {
    bind(main.querySelector(`[data-chart="${action}"]`), key);
  }
  bind(main.querySelector('.translation-card .audio-button'), audioShortcut, false);
  bind(main.querySelector('a.next-card, [data-action="finish-step"], [data-action="next"], :is(.result-panel,.lesson-result) .primary'), 'N');
  bind(main.querySelector('.day-practice-row :is(a,button), .feature-panel .primary, .focused-page .page-actions .primary'), 'S');
  for (const [action, key] of Object.entries({
    'ask-cancel-lesson': 'C', hint: 'H', oral: 'O', skip: 'S', 'oral-correct': 'G', 'oral-retry': 'A',
  })) bind(main.querySelector(`[data-action="${action}"]`), key);

  // Assign the main task headings first. Opening a disclosure must not
  // change any other task's key, even if it contains more audio controls.
  const keys = [...'ADFGHUIOEQVC', ...extraKeys];
  const groups = [
    '.course-stage > summary, .progress-stages summary, .day-activity > summary, .day-lesson-prompts summary, .example-row button',
    'a.lesson-card, a.list-row, a.button, summary, [data-action="speak"]',
  ];
  const items = new Set(groups.flatMap(selector => [...main.querySelectorAll(selector)]));
  for (const control of items) {
    const container = control.matches('summary') ? control.parentElement.parentElement : control;
    if (bound.has(control) || control.disabled || control.closest('[hidden]') || container.closest('details:not([open])')) {
      items.delete(control);
    } else if (previous.has(control)) {
      bind(control, previous.get(control));
    }
  }
  const available = keys.filter(key => !keyTips.has(key));
  for (const control of items) {
    if (!bound.has(control)) bind(control, available.shift());
  }
}

function useKeyTip(event, run) {
  const letter = /^[a-z]$/i.test(event.key) ? event.key.toUpperCase()
    : /^(Key[A-Z]|Digit[0-9])$/.test(event.code) && event.code.at(-1);
  const first = prefix;
  if (first) clearPrefix();
  if (!letter) return;
  const key = (event.altKey ? 'Alt+' : '') + first + letter;
  const control = keyTips.get(key);
  if (control?.getClientRects().length && !control.disabled) {
    return run(() => {
      if (control.matches('.nav-link') && sidebar.contains(control)) return openSection(control.hash.slice(1));
      if (control.matches('summary, [data-action="speak"]')) control.focus();
      if (control.matches('.day-activity:not([open]) > summary')) {
        return openTask(control.parentElement);
      }
      control.click();
    });
  }
  if (first || event.altKey || !prefixes.includes(letter)) return;
  const tips = [...main.querySelectorAll(`[data-key-tip^="${letter}"]`)].filter(tip => tip.getClientRects().length);
  if (tips.length) run(() => {
    prefix = letter;
    tips.forEach(tip => tip.classList.add('pending'));
    prefixTimer = setTimeout(clearPrefix, 2000);
  });
}

const shortcutActions = {
  Digit1: () => openSection('course'),
  Digit2: () => openSection('review'),
  Digit3: () => openSection('progress'),
  Digit4: () => topbar.querySelector('.theme-toggle').click(),
  Slash: () => shortcuts.showModal(),
  KeyH: () => main.querySelector('[data-action="hint"]')?.click(),
  KeyO: () => main.querySelector('[data-action="oral"]')?.click(),
  KeyS: () => main.querySelector('[data-action="skip"]')?.click(),
  KeyC: () => main.querySelector('[data-action="ask-cancel-lesson"]')?.click(),
};

function openSection(section) {
  if (location.hash === `#${section}`) {
    if (!focusNextCard()) exerciseControl()?.focus();
    return;
  }
  sidebar.querySelector(`.nav-link[href="#${section}"]`).click();
}

// A checkpoint is the only exercise that cannot be resumed after leaving.
document.addEventListener('click', event => {
  if (!checkpointSession || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.hash === '#main' || link.hash === location.hash) return;
  event.preventDefault();
  const dialog = document.querySelector('#leave-checkpoint');
  dialog.onclose = () => {
    if (dialog.returnValue === 'leave') navigate(link.hash.slice(1));
  };
  dialog.returnValue = '';
  dialog.showModal();
});

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.metaKey) return;
  const focus = document.activeElement;
  const editing = focus.matches('input[type="text"], input[type="search"]') || focus.isContentEditable;
  const run = action => {
    event.preventDefault();
    if (!event.repeat) action();
  };
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    const confirm = dialog.querySelector('[aria-keyshortcuts="Alt+X"]');
    if (confirm && event.altKey && !event.ctrlKey && !event.shiftKey && event.code === 'KeyX') run(() => confirm.click());
    return;
  }
  if (event.altKey) {
    if (event.ctrlKey || event.shiftKey) return;
    const action = shortcutActions[event.code];
    if (action) return run(action);
    return useKeyTip(event, run);
  }
  if (event.ctrlKey) {
    if (event.key === 'Enter' && !event.shiftKey && focus.id !== 'lesson-search') run(() => continueLesson(focus));
    return;
  }
  if (event.key === '?' && !editing) return run(() => shortcuts.showModal());
  if (event.shiftKey) return;
  const search = main.querySelector('#lesson-search');
  if (search && !editing && (event.key === '/' || event.code === 'Slash')) return run(() => {
    window.scrollTo(0, 0);
    search.select();
  });
  if (focus === search) {
    const match = main.querySelector('.course-stage[open]:not([hidden]) a.lesson-card:not([hidden])');
    if (match && event.key === 'Enter') return run(() => match.click());
    if (match && event.key === 'ArrowDown') return run(() => match.focus());
    if (event.key === 'Escape') return run(() => {
      search.value = '';
      filterLessons(search);
      if (!focusNextCard()) main.focus();
    });
    return;
  }
  if (event.key === audioShortcut) {
    const button = shortcutAudio(focus);
    if (button) run(() => {
      const group = button.closest('details.day-activity');
      if (group && !group.open) openTask(group);
      speak(button.dataset.text, button);
    });
    return;
  }
  if (event.key === 'Escape') return run(() => prefix ? clearPrefix() : goBack(focus));
  if (editing) {
    if (event.key === 'F8') run(() => cycleAccent(focus));
    return;
  }
  if (!event.repeat) useKeyTip(event, run);
  if (event.defaultPrevented) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    return moveControl(event.key === 'ArrowDown' ? 1 : -1);
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    if (main.querySelector('.lesson-stages')) run(() => changeStep(event.key === 'ArrowRight' ? 1 : -1));
    return;
  }
  if (event.key !== 'Enter') return;
  if (event.repeat) return event.preventDefault();
  if (focus.matches('.day-activity:not([open]) > summary')) {
    run(() => openTask(focus.parentElement));
  }
});

main.addEventListener('toggle', event => {
  if (playback && !event.target.open && event.target.contains(playback.button)) stopSpeech();
  if (event.target.matches('details')) bindKeyTips();
}, true);

function exerciseControl() {
  const control = main.querySelector(
    '.translation-card :is(#answer, [data-action="next"], [data-action="oral-correct"]), ' +
    ':is(.lesson-result, .result-panel) .page-actions .primary'
  );
  if (control) return control;

  const chart = main.querySelector('.activity-mode [aria-pressed="true"]');
  if (chart) {
    const lesson = main.querySelector('details[open] a.list-row');
    return lesson && lesson.getBoundingClientRect().bottom < window.innerHeight - 16 ? lesson : chart;
  }
  const panel = main.querySelector('[data-lesson-panel]');
  if (!panel) return main.querySelector('.feature-panel .primary, .focused-page .page-actions .primary, details[open] a.list-row, .course-stage > summary');
  if (panel.dataset.step === 'learn') return panel.querySelector('.example-row button');
  const next = panel.querySelector('[data-action="finish-step"]:enabled');
  if (next) return next;
  return panel.querySelector('.day-practice-row :is(a, button)');
}

main.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'lesson-search') return filterLessons(field);
  if (field.id !== 'answer') return;
  const { key } = field.form.dataset;
  const session = sessionFor(key);
  if (session) {
    session.draft = field.value;
    if (session.mode !== 'test') persist();
  }
});

main.addEventListener('submit', event => {
  if (event.target.id !== 'translation') return;
  event.preventDefault();
  const { key } = event.target.dataset;
  const session = sessionFor(key);
  if (!session) return;
  const field = event.target.elements.answer;
  const card = allCards.get(session.ids[session.answers.length]);
  const grade = gradeAnswer(field.value, card.answers, card.cityWords);
  if (grade === 'empty') {
    field.setCustomValidity(dictationSources.has(card.id) ? 'Type what you heard.' : 'Enter your translation.');
    field.reportValidity();
    field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
    return;
  }
  register(key, grade, field.value.trim());
});

function insertAccent(letter) {
  const field = main.querySelector('#answer');
  if (!field) return;
  const { selectionStart: start, selectionEnd: end, value } = field;
  if (value.length - (end - start) + letter.length <= field.maxLength) {
    field.setRangeText(letter, start, end, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  field.focus();
}

main.addEventListener('click', event => {
  const chartControl = event.target.closest('button[data-chart]');
  if (chartControl) return changeChart(chartControl.dataset.chart);
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, key, text, letter } = button.dataset;
  if (action === 'speak') return speak(text, button);
  if (action === 'start') return createSession(key);
  if (action === 'start-checkpoint') return startCheckpoint(key);
  if (action === 'start-lesson-translation') {
    const lesson = topic(key);
    const pending = pendingTranslation(lesson);
    return createSession((pending ?? translationsByLesson.get(key)[0]).id, { repeatReinforcement: !pending });
  }
  if (action === 'finish-step') {
    const { step, next } = button.dataset;
    const lesson = topic(key);
    if (isLessonLocked(lesson) || reachableLessonStep(lesson, step).id !== step || !lessonStepReady(lesson, step)) return;
    if (step === 'learn' && !lessonStepCompleted(lesson, step)) {
      (saved.completedLessonSteps[key] ??= {})[step] = true;
      persist();
    }
    return navigate(next);
  }
  if (action === 'accent') return insertAccent(letter);
  if (action === 'reset-progress') return replaceProgress(createState(), 'Progress reset. You can start the first lesson.');
  if (action === 'restore-progress') {
    const backup = readProgress(backupKey);
    if (backup) replaceProgress(backup, 'Previous progress restored.');
    return;
  }
  const session = sessionFor(key);
  if (!session) return;
  const activity = activitiesByKey.get(key);
  if (action === 'ask-cancel-lesson' && activity) {
    main.querySelector('#cancel-lesson').showModal();
    return;
  }
  if (action === 'cancel-lesson' && activity) {
    delete saved.sessions[key];
    persist();
    announcement.textContent = 'Attempt cancelled. You can start again from the first phrase.';
    navigate(activityHref(activity));
    main.querySelector('[data-action="start"]')?.focus();
    return;
  }
  if (action === 'hint') session.hint = true;
  if (action === 'oral' && !activity) session.exposed = true;
  if (action === 'oral-correct' && !activity) return register(key, 'correct');
  if (action === 'oral-retry' || action === 'skip') return register(key, 'skipped');
  if (action === 'next' && session.feedback) {
    if (session.answers.length === session.ids.length) return finish(key);
    Object.assign(session, { draft: '', hint: false, exposed: false, feedback: null });
  }
  persist();
  render();
  exerciseControl()?.focus();
});

topbar.addEventListener('click', event => {
  if (event.target.closest('.shortcut-toggle')) return shortcuts.showModal();
  if (!event.target.closest('.theme-toggle')) return;
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try {
    localStorage.setItem(themeKey, theme);
  } catch { /* The choice still applies to the open tab. */ }
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

function focusNextCard() {
  const search = main.querySelector('#lesson-search');
  if (search?.value) {
    search.value = '';
    filterLessons(search);
  }
  const card = main.querySelector('a.lesson-card.next-card');
  if (!card) return false;
  card.closest('.course-stage').open = true;
  card.focus({ preventScroll: true });
  if (card.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight - 20) window.scrollTo(0, 0);
  else card.scrollIntoView({ block: 'center', inline: 'nearest' });
  return true;
}

// Selecting the current section again does not trigger hashchange.
sidebar.addEventListener('click', event => {
  if (location.hash !== '#course' || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.target.closest('a[href="#course"]') && focusNextCard()) event.preventDefault();
});

function renderDestination() {
  render();
  if (focusNextCard()) return;
  window.scrollTo(0, 0);
  const control = exerciseControl();
  if (control) control.focus();
  else (main.querySelector('#day-step-title') ?? main).focus({ preventScroll: true });
}
window.addEventListener('hashchange', renderDestination);
window.addEventListener('pagehide', () => {
  pauseClock();
  stopSpeech();
  checkpointSession = null;
  clearInterval(checkpointTimer);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) render();
  resumeClock();
  if (main.querySelector('.course-stages')) requestAnimationFrame(focusNextCard);
});
window.addEventListener('storage', event => {
  if (event.key === themeKey || event.key === null) applyTheme(event.newValue);
  if (event.key === storageKey) {
    activeSince = null;
    saved = load();
    render();
    resumeClock();
  }
});

// Start loading the browser's voices before the first playback request.
window.speechSynthesis?.addEventListener('voiceschanged', updateVoiceTitles);
window.speechSynthesis?.getVoices();
applyTheme(root.dataset.theme);
render();
exerciseControl()?.focus();
