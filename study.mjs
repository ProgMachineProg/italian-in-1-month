import { archivedCheckpointGroups, archivedCheckpointLabels, checkpointPhrasesPerLesson, courseCheckpoints,
  courseItems, courseLessons, courseStages, introCurriculum, lessonCurriculum } from './course.mjs';
import { allCards, revisedCityIds, skillByCard, skillById } from './practice.mjs';

const day = 24 * 60 * 60 * 1000;
export const reviewIntervals = [1, 3, 7, 14, 30];
const reviewScheduleVersion = 2;
export const legacyDictationKey = 'day1-dictation';
export const checkpointQuestionTimeLimitMs = 15 * 1000;
export const standardPassScore = 31;
const formats = new Map(courseCheckpoints.map(test => [test.id, test.format]));
const expandedCheckpoints = courseCheckpoints.filter(checkpoint => checkpoint.format);

export function checkpointScores(result, checkpoint) {
  if (!checkpoint?.format || !result?.answers) return null;
  const { translations } = checkpoint.format;
  if (result.answers.length === translations) return [result.answers.filter(isUnaided).length];
  if (result.answers.length !== checkpointSize(checkpoint)) return null;
  return [result.answers.slice(0, translations), result.answers.slice(translations)]
    .map(part => part.filter(isUnaided).length);
}

export function canOpenCheckpointDictation(format, attempt) {
  if (!format || !attempt?.answers || attempt.timedOut) return false;
  const { translations, passPerPart } = format;
  if (attempt.answers.length < translations) return false;
  const first = attempt.answers.slice(0, translations);
  return first.every(answer => !dictationSources.has(answer.id)) && first.filter(isUnaided).length >= passPerPart;
}

export function checkpointLimitMs(key) {
  const format = formats.get(key);
  return format ? format.seconds * 1000 : checkpointQuestionTimeLimitMs;
}

// Web Speech usually exposes a voice name and language, but no gender field.
function voiceRole(voice) {
  const gender = voice.gender?.toLowerCase();
  if (gender === 'male' || gender === 'female') return gender;
  if (/\b(elsa|isabella|giulia|alice|federica|paola|lucia|bianca|carla|female)\b/i.test(voice.name)) return 'female';
  if (/\b(cosimo|diego|giuseppe|luca|giorgio|marco|riccardo|adriano|male)\b/i.test(voice.name)) return 'male';
  return '';
}

export function italianVoice(voices, speaker) {
  const italian = voices.filter(v => /^it(?:[-_]|$)/i.test(v.lang));
  if (!speaker) return italian[0];
  const matches = italian.filter(v => voiceRole(v) === speaker);
  return matches.find(v => v.localService) ?? matches[0] ?? italian.find(v => !voiceRole(v)) ?? italian[0];
}

export function createState() {
  return {
    sessions: {}, results: {}, review: {}, reviewScheduleVersion, practicedLessonCards: {},
    completedLessonSteps: {}, lessonChecks: {}, dayWriting: {},
    study: { days: {}, learned: {} }, expandedBlocks: expandedCheckpoints.length,
    attempts: { total: 0, correct: 0 },
  };
}

function normalize(answer, cityWords = []) {
  const normalized = answer.normalize('NFC').toLocaleLowerCase('it')
    .replace(/[‘’`ʼ]/g, "'")
    .replace(/\s*'\s*/g, "'")
    .replace(/\bvent'anni\b/g, 'venti anni')
    .replace(/\btrent'anni\b/g, 'trenta anni')
    .replace(/\bquarant'anni\b/g, 'quaranta anni')
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .trim().replace(/\s+/g, ' ');
  if (!cityWords.length) return normalized;
  return normalized.split(' ').map(word => {
    const entry = cityWords.find(cityWord => cityWord.aliases.includes(word));
    return entry ? entry.it.toLocaleLowerCase('it') : word;
  }).join(' ');
}

function withoutAccents(answer) {
  return answer.normalize('NFD').replace(/\p{M}/gu, '');
}

export function gradeAnswer(answer, choices, cityWords = []) {
  const candidate = normalize(answer, cityWords);
  if (!candidate) return 'empty';
  const accepted = choices.map(normalize);
  if (accepted.includes(candidate)) return 'correct';
  const unaccented = withoutAccents(candidate);
  return accepted.some(choice => withoutAccents(choice) === unaccented) ? 'accent' : 'incorrect';
}

function words(text, cityWords = []) {
  return [...text.matchAll(/[\p{L}\p{N}]+(?:['’‘`ʼ][\p{L}\p{N}]+)*['’‘`ʼ]?/gu)].map(match => ({
    value: normalize(match[0], cityWords), original: match[0], index: match.index, length: match[0].length,
  }));
}

function compareWords(answer, expected) {
  const columns = expected.length + 1;
  const table = Array.from({ length: answer.length + 1 }, (_, i) => {
    const row = Array(columns).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 1; j < columns; j++) table[0][j] = j;
  for (let i = 1; i <= answer.length; i++) {
    for (let j = 1; j < columns; j++) {
      const same = answer[i - 1].value === expected[j - 1].value;
      table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + Number(!same));
    }
  }

  const answerChanges = new Set();
  const expectedChanges = new Set();
  let i = answer.length;
  let j = expected.length;
  const cost = table[i][j];
  while (i || j) {
    if (i && j && answer[i - 1].value === expected[j - 1].value && table[i][j] === table[i - 1][j - 1]) {
      i--;
      j--;
    } else if (i && j && table[i][j] === table[i - 1][j - 1] + 1) {
      answerChanges.add(--i);
      expectedChanges.add(--j);
    } else if (i && table[i][j] === table[i - 1][j] + 1) {
      answerChanges.add(--i);
    } else {
      expectedChanges.add(--j);
    }
  }
  return { cost, answerChanges, expectedChanges };
}

function markedParts(text, tokens, changes) {
  const parts = [];
  let start = 0;
  tokens.forEach((token, i) => {
    if (!changes.has(i)) return;
    const end = token.index + token.length;
    if (token.index > start) parts.push({ text: text.slice(start, token.index), changed: false });
    parts.push({ text: text.slice(token.index, end), changed: true });
    start = end;
  });
  if (start < text.length) parts.push({ text: text.slice(start), changed: false });
  return parts;
}

function diagnostic(answer, expected, diff, grade) {
  const given = answer.map(word => word.value);
  const model = expected.map(word => word.value);
  const wrong = given.filter((_, i) => diff.answerChanges.has(i));
  const missing = model.filter((_, i) => diff.expectedChanges.has(i));
  const input = given.join(' ');

  if (grade === 'accent') {
    if (missing.includes('è') && wrong.includes('e')) return 'È with an accent means “is”. E without an accent means “and”.';
    if (missing.includes('e') && wrong.includes('è')) return 'Use e for “and” here. È with an accent means “is”.';
    const affected = expected.filter((_, i) => diff.expectedChanges.has(i)).map(word => `«${word.value}»`);
    return `Check the accent in ${affected.join(', ')}.`;
  }
  if (missing.includes('vorrei') && wrong.includes('voglio')) return 'Use vorrei for the polite “I’d like”. Voglio is more direct and means “I want”.';
  if (missing.includes('voglio') && wrong.includes('vorrei')) return 'The prompt says “I want”, which is voglio. Vorrei means “I’d like”.';
  if (missing.includes('so') && wrong.includes('posso')) return 'Use so with an infinitive for a skill. Posso describes a possibility or permission.';
  if (missing.includes('posso') && wrong.includes('so')) return 'Use posso with an infinitive for a possibility or permission. So describes a skill.';
  if (missing.includes('possiamo') && wrong.includes('posso')) return 'Posso means “I can”. For “we can”, use possiamo.';
  if (missing.includes('piacciono') && wrong.includes('piace')) return 'Use piacciono with a plural noun. Piace works for one thing or an activity.';
  if (missing.includes('piace') && wrong.includes('piacciono')) return 'Use piace for one thing or an activity. Piacciono is for several things.';
  if (missing.includes('mi') && !given.includes('mi') && /\b(?:piace|piacciono)\b/.test(input)) return 'Put mi before piace or piacciono to say “I like”.';
  if (missing.includes('mi') && /\bchiamo\b/.test(input) && model.includes('chiamo')) return 'Remember the mi before chiamo in mi chiamo.';
  if (missing.includes('non')) {
    if (!given.includes('non')) return 'The sentence is negative. Put non before the verb or before the whole phrase mi piace.';
    if (/\b(?:parlo|vivo|lavoro|studio|voglio|posso|so|piace) non\b/.test(input)) return 'Put non before the verb or before the whole phrase mi piace.';
  }
  if (missing.includes('perché') && wrong.includes('perche')) return 'Use é in perché. This word links a statement to its reason.';
  if (missing.includes('di') && /\bsono (?:a|da|in)\b/.test(input) && model.join(' ').includes('sono di')) return 'Use sono di to say where you’re from. Sono a tells us where you are now.';

  for (const [i, word] of model.entries()) {
    if (!diff.expectedChanges.has(i) || !model[i + 1]) continue;
    const next = model[i + 1];
    const used = given[given.indexOf(next) - 1];
    if ((word === 'a' && used === 'in') || (word === 'in' && used === 'a')) {
      return `Check the preposition. Use “${word} ${expected[i + 1].original}” here.`;
    }
    const forms = ['questo', 'questa', 'questi', 'queste'];
    if (forms.includes(word) && forms.includes(used) && used !== word) {
      return `The word for “this” or “these” must agree with the noun. Use “${word} ${next}” here.`;
    }
  }
  return '';
}

export function explainAnswer(text, card, grade) {
  if (!text) return { expected: card.answers[0], answerParts: [], expectedParts: [{ text: card.answers[0], changed: false }], message: '' };
  const answerWords = words(text, card.cityWords);
  const candidates = card.answers.map(answer => ({ answer, tokens: words(answer) }));
  const normalized = normalize(text, card.cityWords);
  const matching = grade === 'correct'
    ? candidates.filter(candidate => normalize(candidate.answer) === normalized)
    : grade === 'accent'
      ? candidates.filter(candidate => withoutAccents(normalize(candidate.answer)) === withoutAccents(normalized))
      : candidates;
  let best;
  for (const candidate of matching.length ? matching : candidates) {
    const diff = compareWords(answerWords, candidate.tokens);
    if (!best || diff.cost < best.diff.cost) best = { ...candidate, diff };
  }
  const highlight = grade !== 'correct';
  return {
    expected: best.answer,
    answerParts: markedParts(text, answerWords, highlight ? best.diff.answerChanges : new Set()),
    expectedParts: markedParts(best.answer, best.tokens, highlight ? best.diff.expectedChanges : new Set()),
    message: highlight ? diagnostic(answerWords, best.tokens, best.diff, grade) : '',
  };
}

function currentCardId(id) {
  return revisedCityIds.get(id) ?? id;
}

export function isUnaided(attempt) {
  return attempt.grade === 'correct' && !attempt.hint && !attempt.late;
}

export function addSessionAnswer(session, attempt, now = Date.now()) {
  if (session.mode === 'test') {
    // Keep the language grade for feedback, but award no point after the deadline.
    if (checkpointTimeLeft(session, now) <= 0) attempt = { ...attempt, late: true };
    session.questionStartedAt = now;
  }
  session.answers.push(attempt);
  if (session.mode !== 'test' && !isUnaided(attempt)) session.ids.push(currentCardId(attempt.id));
}

export function correctActivityAnswers(set, result) {
  const correct = new Map();
  for (const answer of result?.answers ?? []) {
    if (!isUnaided(answer)) continue;
    const id = currentCardId(answer.id);
    correct.set(id, id === answer.id ? answer : { ...answer, id });
  }
  return set.cards.flatMap(({ id }) => correct.has(id) ? [correct.get(id)] : []);
}

export function translationSetsForLesson(lesson) {
  return [
    { id: `lesson-${lesson.id}`, title: 'Lesson phrases', cards: lesson.cards },
    ...lessonCurriculum[lesson.id].translationSets,
  ];
}

export function extendTranslationSession(state, sets, key, session) {
  if (session.fullTranslation) return;
  const passedSets = session.repeatReinforcement ? sets.slice(0, sets.findIndex(set => set.id === key)) : sets;
  const credit = passedSets.filter(set => set.id !== key)
    .flatMap(set => correctActivityAnswers(set, state.results[set.id]));
  const credited = [...(session.credited ?? []), ...credit];
  const included = new Set([...session.ids, ...credited.map(({ id }) => id)].map(currentCardId));
  const otherIds = sets.flatMap(set => set.cards).map(({ id }) => id).filter(id => !included.has(id));
  session.ids.push(...otherIds);
  if (credit.length) session.credited = credited;
  session.fullTranslation = true;
}

function shuffle(cards, random) {
  for (let index = cards.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return cards;
}

export function dictationOrder(lesson, cards, random = Math.random) {
  return lesson.shuffleDictation ? shuffle([...cards], random) : cards;
}

export function checkpointSize(checkpoint) {
  if (checkpoint.format) return checkpoint.format.translations + checkpoint.format.dictations;
  return checkpoint.lessons.length * checkpointPhrasesPerLesson;
}

// Split the four lessons 13/13/12/12, then reverse the quotas for dictation.
// Each lesson supplies 25 distinct phrases across both halves.
function drawMixedCheckpoint(checkpoint, pools, previousIds, random) {
  const order = shuffle(pools.map((_, index) => index), random);
  const { translations, dictations } = checkpoint.format;
  const previous = new Set(previousIds.map(id => dictationSources.get(id) ?? id));
  const parts = [[], []];
  for (const [rank, index] of order.entries()) {
    const count = (size, position) => Math.floor(size / pools.length) + Number(position < size % pools.length);
    const first = count(translations, rank);
    const second = count(dictations, pools.length - rank - 1);
    const pool = pools[index];
    const selected = pool.slice(0, first + second);
    if (selected.every(card => previous.has(card.id))) {
      const fresh = pool.find(card => !previous.has(card.id));
      if (fresh) selected[selected.length - 1] = fresh;
    }
    const { dictation } = lessonCurriculum[checkpoint.lessons[index].id];
    const bySource = new Map(dictation.cards.map(card => [card.sourceId, card]));
    parts[0].push(...selected.slice(0, first));
    parts[1].push(...selected.slice(first).map(card => bySource.get(card.id)));
  }
  return parts.flatMap(cards => shuffle(cards, random));
}

export function drawCheckpoint(checkpoint, previousIds = [], random = Math.random) {
  const previous = new Set(previousIds);
  const pools = checkpoint.lessons.map(lesson => shuffle(translationSetsForLesson(lesson).flatMap(set => set.cards), random));
  if (checkpoint.format) return drawMixedCheckpoint(checkpoint, pools, previousIds, random);
  const cards = pools.flatMap(pool => pool.slice(0, checkpointPhrasesPerLesson));
  if (cards.every(card => previous.has(card.id))) {
    const index = pools.findIndex(pool => pool.length > checkpointPhrasesPerLesson);
    if (index !== -1) cards[(index + 1) * checkpointPhrasesPerLesson - 1] = pools[index][checkpointPhrasesPerLesson];
  }
  return shuffle(cards, random);
}

export function checkpointTimeLeft(session, now) {
  const elapsed = Math.max(0, now - session.questionStartedAt);
  return checkpointLimitMs(session.key) - elapsed;
}

export function finishCheckpoint(state, session, now) {
  const { answers } = session;
  const total = answers.length;
  const format = formats.get(session.key);
  if (format) {
    const expected = canOpenCheckpointDictation(format, session) ? session.ids.length : format.translations;
    if (total !== expected || session.ids.length !== format.translations + format.dictations ||
        new Set(session.ids.map(id => dictationSources.get(id) ?? id)).size !== session.ids.length ||
        answers.some(({ id }, i) => id !== session.ids[i] || dictationSources.has(id) !== (i >= format.translations))) return false;
  } else if (total !== session.ids.length) return false;

  for (const attempt of answers) recordAttempt(state, attempt, now, { checkpoint: true });
  state.results[session.key] = {
    title: session.title, mode: session.mode, answers, total, correct: answers.filter(isUnaided).length,
    date: now, durationMs: Math.max(0, now - session.startedAt), timedOut: false,
  };
  return true;
}

// Keep "listen" as the saved route for dictation in existing courses.
export function lessonStageIds() {
  return ['learn', 'translate', 'listen'];
}

export function isActivityPassed(state, set) {
  return correctActivityAnswers(set, state.results[set.id]).length === set.cards.length;
}

// A translation session can span both sets. Repairs also carry answers from
// the last result. Count each current card once, even during a retry.
export function activityProgress(state, sets) {
  const cards = sets.flatMap(set => set.cards);
  const answers = sets.flatMap(({ id }) => {
    const session = state.sessions[id];
    return [...(state.results[id]?.answers ?? []), ...(session?.credited ?? []), ...(session?.answers ?? [])];
  });
  return { solved: correctActivityAnswers({ cards }, { answers }).length, total: cards.length };
}

export function isLessonStepReady(state, lesson, step) {
  if (step === 'translate') return translationSetsForLesson(lesson).every(set => isActivityPassed(state, set));
  if (step === 'listen') return isActivityPassed(state, lessonCurriculum[lesson.id].dictation);
  return step === 'learn';
}

export function isLessonStepCompleted(state, lesson, step) {
  if (step === 'learn') return state.completedLessonSteps[lesson.id]?.learn === true;
  return isLessonStepReady(state, lesson, step);
}

export function isLessonCompleted(state, lesson) {
  return lessonStageIds(lesson).every(step => isLessonStepCompleted(state, lesson, step));
}

// An old pass preserves access only. It cannot complete the expanded syllabus.
function preservesLessonAccess(state, lesson) {
  if (!isLessonStepCompleted(state, lesson, 'learn')) return false;
  const { dictation } = lessonCurriculum[lesson.id];
  return [...translationSetsForLesson(lesson), dictation].every(set => {
    if (!state.results[set.id]?.passedBeforeExpansion) return isActivityPassed(state, set);
    const original = set.cards.filter(card => {
      const source = set === dictation ? allCards.get(card.sourceId) : card;
      return source && !source.expanded;
    });
    return original.length > 0 && isActivityPassed(state, { id: set.id, cards: original });
  });
}

function preservesCheckpointAccess(result, checkpoint) {
  if (checkpoint.format && result?.passedBeforeExpansion && result.answers?.length === 36) {
    return !result.timedOut && result.correct >= standardPassScore && result.answers.filter(isUnaided).length >= standardPassScore;
  }
  return isCheckpointPassed(result, checkpoint);
}

export function canOpenLesson(state, lesson) {
  for (const item of courseItems) {
    if (item.lesson === lesson) return true;
    if (item.lesson ? !preservesLessonAccess(state, item.lesson)
      : !preservesCheckpointAccess(state.results[item.checkpoint.id], item.checkpoint)) return false;
  }
  return false;
}

export function canOpenCheckpoint(state, checkpoint) {
  return canOpenLesson(state, checkpoint.lessons[0]) && checkpoint.lessons.every(lesson => preservesLessonAccess(state, lesson));
}

export function isCheckpointPassed(result, checkpoint) {
  const total = checkpointSize(checkpoint);
  if (!result || result.timedOut) return false;
  if (checkpoint.format) {
    const scores = checkpointScores(result, checkpoint);
    return scores?.length === 2 && scores.every(score => score >= checkpoint.format.passPerPart);
  }
  return result.answers?.length === total && result.correct >= standardPassScore;
}

export function isCheckpointCompleted(state, checkpoint) {
  return isCheckpointPassed(state.results[checkpoint.id], checkpoint) && canOpenCheckpoint(state, checkpoint);
}

export function courseStageProgress(completion) {
  const stages = courseStages.map(stage => {
    const done = completion.slice(stage.first - 1, stage.last).filter(Boolean).length;
    return { ...stage, done, complete: done === stage.size };
  });
  const current = stages.find(stage => !stage.complete) ?? stages.at(-1);
  return stages.map(stage => ({ ...stage, current: stage === current }));
}

const courseActivities = courseLessons.flatMap(lesson => {
  const lessonId = lesson.id;
  const { dictation } = lessonCurriculum[lessonId];
  const translationSets = translationSetsForLesson(lesson);
  return [...translationSets.map(set => ({ ...set, lessonId, translationSets })), { ...dictation, lessonId }];
});

const courseActivityById = new Map(courseActivities.map(activity => [activity.id, activity]));
const courseActivityIds = new Set([...courseActivities.map(({ id }) => id), 'day1-combine']);
const reviewLessonsByCard = new Map(courseActivities.filter(({ mode }) => mode !== 'day-dictation')
  .flatMap(({ cards, lessonId }) => cards.map(({ id }) => [id, lessonId])));
for (const { id, sourceId } of archivedCheckpointGroups.flat()) {
  const lessonId = reviewLessonsByCard.get(sourceId);
  if (lessonId) reviewLessonsByCard.set(id, lessonId);
}
export const dictationSources = new Map(courseActivities.filter(({ mode }) => mode === 'day-dictation').flatMap(({ cards }) =>
  cards.map(({ id, sourceId }) => [id, sourceId])));

// Count only the canonical Italian wording. An accepted synonym, a repeat
// or the corresponding dictation card must not inflate the vocabulary.
const properNames = new Set(['Anna', 'Luca', 'Rossi', 'Chiasso', 'Lugano', 'Milano', 'Roma', 'Italia', 'Svizzera', 'Ticino']);
const elisions = { c: 'ci', d: 'di', anch: 'anche', neanch: 'neanche', com: 'come', dov: 'dove',
  vent: 'venti', trent: 'trenta', quarant: 'quaranta', mezz: 'mezza', quand: 'quando', quant: 'quanto' };

function vocabularyForms(text) {
  return (text.normalize('NFC').match(/\p{L}+[’']?/gu) ?? []).flatMap(token => {
    const word = token.replace(/[’']$/, '');
    if (properNames.has(word)) return [];
    const form = word.toLowerCase();
    return [word === token ? form : elisions[form] ?? form];
  });
}

const formsByPhrase = new Map(courseActivities.filter(set => set.mode !== 'day-dictation')
  .flatMap(set => set.cards.map(card => [card.id, vocabularyForms(card.answers[0])])));

function creditPhrase(state, attempt) {
  if (!isUnaided(attempt)) return;
  const id = currentCardId(dictationSources.get(attempt.id) ?? attempt.id);
  if (formsByPhrase.has(id)) state.study.learned[id] = true;
}

export function studyDateKey(timestamp) {
  const date = new Date(timestamp);
  const part = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
}

function studyDay(state, timestamp) {
  return state.study.days[studyDateKey(timestamp)] ??= { ms: 0 };
}

function restoreStudyHistory(state) {
  state.study = { days: {}, learned: {} };
  for (const result of Object.values(state.results)) {
    if (result.answers?.length && Number.isFinite(result.date)) studyDay(state, result.date).answered = true;
  }
  for (const records of [state.results, state.sessions]) {
    for (const [key, record] of Object.entries(records)) {
      if (!courseActivityIds.has(key) && key !== legacyDictationKey) continue;
      for (const attempt of [...(record.credited ?? []), ...(record.answers ?? [])]) creditPhrase(state, attempt);
    }
  }
}

// Split at local midnight, including days affected by daylight saving.
export function addStudyTime(state, start, end) {
  while (start < end) {
    const midnight = new Date(start);
    midnight.setHours(24, 0, 0, 0);
    const stop = Math.min(end, midnight.getTime());
    studyDay(state, start).ms += stop - start;
    start = stop;
  }
}

export function studyOverview(state, now = Date.now()) {
  const { days, learned } = state.study;
  const forms = new Set(Object.keys(learned).flatMap(id => formsByPhrase.get(id) ?? []));
  const total = Object.values(days).reduce((sum, entry) => sum + entry.ms, 0);
  const today = days[studyDateKey(now)]?.ms ?? 0;
  const cursor = new Date(now);
  const studied = () => {
    const entry = days[studyDateKey(cursor)];
    return entry?.answered || entry?.ms >= 60_000;
  };
  // Yesterday's streak stays alive until today ends.
  if (!studied()) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (studied()) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { total, today, streak, forms: forms.size };
}

export function studySeries(state, year, month = null) {
  const monthly = month === null;
  const series = Array(monthly ? 12 : new Date(year, month + 1, 0).getDate()).fill(0);
  for (const [key, entry] of Object.entries(state.study.days)) {
    const [y, m, d] = key.split('-').map(Number);
    if (y === year && (monthly || m === month + 1)) series[monthly ? m - 1 : d - 1] += entry.ms;
  }
  return series;
}

export function isPracticedReviewCard(state, id) {
  return reviewLessonsByCard.has(id) && state.practicedLessonCards?.[id] === true;
}

function rememberReviewCard(state, id) {
  const cardId = dictationSources.get(id) ?? id;
  if (reviewLessonsByCard.has(cardId)) (state.practicedLessonCards ??= {})[cardId] = true;
}

function restoreLessonPractice(state) {
  for (const key of [...archivedCheckpointLabels.keys(), ...courseCheckpoints.map(checkpoint => checkpoint.id)]) {
    for (const { id } of state.results[key]?.answers ?? []) rememberReviewCard(state, id);
  }
  const missed = new Set();
  for (const activities of [state.sessions, state.results]) {
    for (const [key, activity] of Object.entries(activities)) {
      if (!courseActivityIds.has(key)) continue;
      for (const { id, grade, hint } of [...(activity.credited ?? []), ...(activity.answers ?? [])]) {
        rememberReviewCard(state, id);
        if (hint || (grade && grade !== 'correct')) missed.add(dictationSources.get(id) ?? id);
      }
    }
  }
  return missed;
}

const [dayOneActions] = introCurriculum['2'].translationSets;
const dayOneActionIds = dayOneActions.cards.filter(card => !card.expanded).map(card => card.id);

function migrateDayOneReinforcement(state) {
  const key = dayOneActions.id;
  const oldKey = 'day1-combine';
  const actions = state.sessions[key];
  const combinations = state.sessions[oldKey];
  delete state.sessions[oldKey];
  if (actions?.fullTranslation || actions?.credited) return;
  const result = state.results[key];
  const existingIds = actions?.ids ?? result?.answers?.map(answer => answer.id) ?? [];
  if (existingIds.some(id => allCards.get(id)?.expanded)) return;
  const matches = existingIds.length === dayOneActionIds.length &&
    dayOneActionIds.every(id => existingIds.some(previous => currentCardId(previous) === id));
  if (matches || !(actions || combinations || result)) return;

  const active = actions ?? combinations;
  const previous = actions ?? result;
  const combined = actions ? null : combinations ?? state.results[oldKey];
  const recorded = new Map([...(previous?.answers ?? []), ...(combined?.answers ?? [])]
    .map(answer => [currentCardId(answer.id), answer]));
  const firstPending = dayOneActionIds.findIndex(id => !recorded.has(id));
  const answered = firstPending === -1 ? dayOneActionIds : dayOneActionIds.slice(0, firstPending);
  const answers = answered.map(id => recorded.get(id));
  const feedback = active?.feedback?.id === answered.at(-1) ? active?.feedback ?? null : null;
  const info = { title: dayOneActions.title, mode: dayOneActions.mode, answers };
  if (firstPending === -1 && !feedback) {
    state.results[key] = {
      ...info, correct: answers.filter(answer => answer.grade === 'correct' && !answer.hint).length,
      date: combined?.date ?? result?.date ?? Date.now(),
    };
    delete state.sessions[key];
  } else {
    const nextId = dayOneActionIds[firstPending];
    const keepDraft = Boolean(nextId && active?.ids[active.answers?.length ?? 0] === nextId);
    state.sessions[key] = {
      ...info, ids: [...dayOneActionIds], feedback,
      draft: keepDraft ? active.draft ?? '' : '',
      hint: keepDraft && Boolean(active.hint),
      exposed: keepDraft && Boolean(active.exposed),
      ...(active?.repeatReinforcement ? { repeatReinforcement: true } : {}),
    };
  }
}

function migrateDayOneDictation(state) {
  const result = state.results[legacyDictationKey];
  const session = state.sessions[legacyDictationKey];
  if (!result && !session) return;

  const recorded = new Map();
  for (const attempt of [...(result?.answers ?? []), ...(session?.credited ?? []), ...(session?.answers ?? [])]) {
    const previous = recorded.get(attempt.id);
    if (!previous || previous.grade !== 'correct' || previous.hint) recorded.set(attempt.id, attempt);
  }

  const current = session?.feedback?.id ?? session?.ids[session.answers.length];
  for (const { dictation } of Object.values(introCurriculum)) {
    const { id, title, mode, cards } = dictation;
    const answers = cards.flatMap(card => recorded.has(card.id) ? [recorded.get(card.id)] : []);
    if (answers.length && !state.results[id]) {
      const correct = correctActivityAnswers(dictation, { answers }).length;
      state.results[id] = { title, mode, answers, correct, date: result?.date ?? Date.now() };
    }

    if (!current || state.sessions[id] || !cards.some(card => card.id === current)) continue;
    const credited = correctActivityAnswers(dictation, state.results[id]);
    const solved = new Set(credited.map(answer => answer.id));
    const pending = cards.map(card => card.id).filter(cardId => !solved.has(cardId));
    if (!pending.length) continue;
    const resumeCurrent = pending.includes(current);
    const feedback = resumeCurrent ? session.feedback ?? null : null;
    state.sessions[id] = {
      title, mode, credited, answers: feedback ? [feedback] : [], feedback,
      ids: resumeCurrent ? [current, ...pending.filter(cardId => cardId !== current)] : pending,
      draft: resumeCurrent ? session.draft ?? '' : '', hint: resumeCurrent && Boolean(session.hint), exposed: false,
    };
  }

  delete state.results[legacyDictationKey];
  delete state.sessions[legacyDictationKey];
}

// Honour verified completions in older saves without manufacturing answers,
// time or vocabulary for the additional practice. New attempts use all 50.
function migrateExpandedBlock(state, checkpoint) {
  for (const lesson of checkpoint.lessons) {
    const sets = translationSetsForLesson(lesson);
    const { dictation } = lessonCurriculum[lesson.id];
    const original = sets.flatMap(set => set.cards).filter(c => !c.expanded);
    const ids = new Set(original.map(c => c.id));
    const passed = (set, cards) => correctActivityAnswers({ cards }, state.results[set.id]).length === cards.length;
    if (sets.every(set => passed(set, set.cards.filter(c => ids.has(c.id))))) {
      state.results[sets[1].id].passedBeforeExpansion = true;
      if (passed(dictation, dictation.cards.filter(c => ids.has(c.sourceId)))) {
        state.results[dictation.id].passedBeforeExpansion = true;
      }
    }
    for (const set of [...sets, dictation]) {
      const session = state.sessions[set.id];
      if (!session || !(session.fullTranslation || set === dictation)) continue;
      const present = new Set([...session.ids, ...(session.credited ?? []).map(answer => answer.id)]);
      const cards = set === dictation ? dictationOrder(lesson, set.cards) : sets.flatMap(s => s.cards);
      for (const card of cards) {
        if ((card.expanded || allCards.get(card.sourceId)?.expanded) && !present.has(card.id)) session.ids.push(card.id);
      }
    }
  }
  const result = state.results[checkpoint.id];
  if (result?.answers?.length === 36 && !result.timedOut && result.correct >= standardPassScore &&
      result.answers.filter(isUnaided).length >= standardPassScore) result.passedBeforeExpansion = true;
}

export function migrateStudyState(state) {
  // Read original dates before older migrations synthesize missing ones.
  if (!state.study) restoreStudyHistory(state);
  state.completedLessonSteps ??= {};
  state.lessonChecks ??= {};
  state.dayWriting ??= {};
  state.practicedLessonCards ??= {};
  migrateDayOneDictation(state);
  const legacyReview = Object.keys(state.review).some(id => skillById.has(id));
  migrateReview(state);
  migrateFirstReviewDates(state);
  delete state.sessions['day1-ticino'];
  migrateDayOneReinforcement(state);
  // The first 50-phrase release used a boolean for the first block only.
  const migrated = state.expandedBlocks ?? (state.expandedFirstBlock ? 1 : 0);
  for (const checkpoint of expandedCheckpoints.slice(migrated)) migrateExpandedBlock(state, checkpoint);
  state.expandedBlocks = expandedCheckpoints.length;
  delete state.expandedFirstBlock;
  for (const [key, session] of Object.entries(state.sessions)) {
    const activity = courseActivityById.get(key);
    if (activity?.translationSets) extendTranslationSession(state, activity.translationSets, key, session);
    const pendingFrom = session.answers?.length ?? 0;
    const current = session.ids[pendingFrom];
    const pending = session.ids.slice(pendingFrom).flatMap(id => {
      const activeId = currentCardId(id);
      if (key !== 'review') return activeId;
      return state.review[id] && isPracticedReviewCard(state, id) ? [id] : [];
    });
    if (key === 'review' || activity) {
      const latest = new Map();
      for (const attempt of session.answers ?? []) {
        const id = key === 'review' ? attempt.id : currentCardId(attempt.id);
        latest.delete(id);
        latest.set(id, attempt);
      }
      for (const [id, attempt] of latest) {
        const eligible = key !== 'review' || (state.review[id] && isPracticedReviewCard(state, id));
        if (eligible && !isUnaided(attempt) && !pending.includes(id)) pending.push(id);
      }
    }
    session.ids = [...session.ids.slice(0, pendingFrom), ...pending];
    const hideFeedback = key === 'review' && session.feedback &&
      (!isPracticedReviewCard(state, session.feedback.id) || (legacyReview && !state.review[session.feedback.id]));
    if (hideFeedback) session.feedback = null;
    if (current !== pending[0] || hideFeedback) {
      Object.assign(session, { draft: '', hint: false, exposed: false });
    }
    if (key === 'review' && !pending.length && !session.feedback) {
      if (pendingFrom) {
        state.results.review = {
          title: session.title, mode: session.mode, answers: session.answers,
          correct: session.answers.filter(answer => answer.grade === 'correct' && !answer.hint).length,
          date: Date.now(),
        };
      }
      delete state.sessions.review;
    }
  }
  return state;
}

export function migrateReview(state) {
  const missed = restoreLessonPractice(state);
  const review = {};
  for (const [id, entry] of Object.entries(state.review)) {
    if (!entry || !Number.isFinite(entry.due)) continue;
    const stage = Number.isInteger(entry.stage) ? Math.max(0, Math.min(entry.stage, reviewIntervals.length)) : 0;
    const reasons = [id];
    if (skillById.has(id)) {
      const seen = Array.isArray(entry.seen) ? entry.seen : [];
      const seenCards = new Set(seen.map(cardId => dictationSources.get(cardId) ?? cardId));
      const fromHistory = [...missed].filter(cardId => skillByCard.get(cardId)?.id === id &&
        (!seenCards.size || seenCards.has(cardId)));
      // The first seen card opened the old rule entry. Stage zero follows a missed answer.
      reasons.push(seen[0], ...(stage === 0 ? [entry.lastId] : []), ...fromHistory);
    }
    for (const reason of reasons) {
      const cardId = dictationSources.get(reason) ?? reason;
      if (!isPracticedReviewCard(state, cardId)) continue;
      const existing = review[cardId];
      review[cardId] = {
        due: Math.min(existing?.due ?? Infinity, entry.due),
        stage: Math.min(existing?.stage ?? reviewIntervals.length, stage),
      };
    }
  }
  state.review = review;
  return state;
}

function migrateFirstReviewDates(state) {
  if (state.reviewScheduleVersion === reviewScheduleVersion) return;
  state.reviewScheduleVersion = reviewScheduleVersion;
  const previous = state.results.review;
  const lastCompletedAt = previous ? previous.date : -Infinity;
  if (previous && !Number.isFinite(lastCompletedAt)) return;
  const answered = new Set((state.sessions.review?.answers ?? [])
    .filter(({ grade, hint }) => grade === 'correct' && !hint)
    .map(({ id }) => id));
  for (const [id, item] of Object.entries(state.review)) {
    if (item.stage !== 1) continue;
    const advancedAt = item.due - day * reviewIntervals[0];
    if (advancedAt > lastCompletedAt && !answered.has(id)) {
      state.review[id] = { stage: 0, due: advancedAt };
    }
  }
}

export function recordAttempt(state, attempt, now = Date.now(), { reviewing = false, checkpoint = false } = {}) {
  const unaided = isUnaided(attempt);
  studyDay(state, now).answered = true;
  if (!reviewing && !checkpoint) creditPhrase(state, attempt);
  state.attempts.total += 1;
  state.attempts.correct += Number(unaided);
  if (!reviewing) rememberReviewCard(state, attempt.id);
  const cardId = dictationSources.get(attempt.id) ?? attempt.id;
  if (!isPracticedReviewCard(state, cardId)) return;
  const item = state.review[cardId];
  if (!unaided) {
    state.review[cardId] = { stage: 0, due: now };
    return;
  }
  if (!reviewing || !item || item.due > now) return;
  if (item.stage >= reviewIntervals.length) {
    delete state.review[cardId];
    return;
  }
  state.review[cardId] = { stage: item.stage + 1, due: now + day * reviewIntervals[item.stage] };
}

function calendarDay(timestamp) {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / day;
}

export function orderReviewCards(items, now) {
  const today = calendarDay(now);
  return items.map(item => ({
    ...item,
    daysUntil: Math.max(0, calendarDay(item.due) - today),
    ready: item.due <= now,
  }))
    .sort((a, b) => a.daysUntil - b.daysUntil ||
      Number(a.lessonId ?? Infinity) - Number(b.lessonId ?? Infinity) || a.due - b.due);
}

export function reviewCards(state, now = Date.now()) {
  const items = Object.entries(state.review).flatMap(([id, review]) => {
    if (!isPracticedReviewCard(state, id)) return [];
    return [{ id, ...review, card: allCards.get(id), title: skillByCard.get(id)?.title ?? '', lessonId: reviewLessonsByCard.get(id) }];
  });
  return orderReviewCards(items, now);
}
