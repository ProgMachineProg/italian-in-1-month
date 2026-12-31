import assert from 'node:assert/strict';
import test from 'node:test';
import { archivedCheckpointGroups, checkpointsForLessons, courseCards, courseCheckpoints, courseItems, courseItemsForLessons, introCurriculum,
  courseLessons, introPractice, lessonCurriculum, lessons, plannedCourseSize, speechTurns } from './course.mjs';
import { allCards, revisedCityIds, skillByCard } from './practice.mjs';
import {
  addSessionAnswer, canOpenCheckpoint, canOpenLesson, checkpointQuestionTimeLimitMs, checkpointTimeLeft, correctActivityAnswers, courseStageProgress, createState,
  drawCheckpoint, explainAnswer, extendTranslationSession, finishCheckpoint, gradeAnswer, isCheckpointCompleted, italianVoice, legacyDictationKey,
  isLessonCompleted, isLessonStepCompleted, lessonStageIds, migrateReview, migrateStudyState,
  orderReviewCards, recordAttempt, reviewCards, translationSetsForLesson,
  addStudyTime, studyDateKey, studyOverview, studySeries,
} from './study.mjs';

const [firstCheckpoint] = courseCheckpoints;

const publishedSize = 150;
test('blocks unlock in sequence and each stage starts after its preceding checkpoint', () => {
  assert.equal(plannedCourseSize, publishedSize);
  const [stage] = courseStageProgress([...Array(24).fill(true), false]);
  assert.equal(stage.size, 25);
  assert.ok(stage.current && !stage.complete);
  assert.equal(stage.done, 24);
  const [first, second] = courseStageProgress(Array(25).fill(true));
  assert.ok(first.complete && !first.current);
  assert.ok(second.current && !second.complete);
  assert.deepEqual([second.first, second.last, second.done, second.size], [26, 50, 0, 25]);
  const extended = courseStageProgress(Array(45).fill(true))[1];
  assert.ok(extended.current && !extended.complete);
  assert.equal(extended.done, 20);
  const [basics, everyday, third] = courseStageProgress(Array(50).fill(true));
  assert.ok(basics.complete && everyday.complete && !everyday.current);
  assert.ok(third.current && !third.complete);
  assert.deepEqual([third.first, third.last, third.done, third.size], [51, 75, 0, 25]);
  const stages = courseStageProgress(Array(75).fill(true));
  assert.ok(stages.slice(0, 3).every(stage => stage.complete && !stage.current));
  const fourth = stages[3];
  assert.ok(fourth.current && !fourth.complete);
  assert.deepEqual([fourth.first, fourth.last, fourth.done, fourth.size], [76, 100, 0, 25]);
  const next = courseStageProgress(Array(100).fill(true));
  assert.ok(next.slice(0, 4).every(stage => stage.complete && !stage.current));
  const fifth = next[4];
  assert.ok(fifth.current && !fifth.complete);
  assert.deepEqual([fifth.first, fifth.last, fifth.done, fifth.size], [101, 125, 0, 25]);
  const last = courseStageProgress(Array(125).fill(true));
  assert.ok(last.slice(0, 5).every(stage => stage.complete && !stage.current));
  const sixth = last[5];
  assert.ok(sixth.current && !sixth.complete);
  assert.deepEqual([sixth.first, sixth.last, sixth.done, sixth.size], [126, publishedSize, 0, publishedSize - 125]);
  assert.ok(courseStageProgress(Array(publishedSize).fill(true)).every(item => item.complete));
  const state = createState();
  for (const {lesson, checkpoint} of courseItems) {
    if (lesson) {
      assert.equal(canOpenLesson(state, lesson), true);
      assert.ok(courseLessons.slice(courseLessons.indexOf(lesson)+1).every(item => !canOpenLesson(state, item)));
      completeLessons(state, [lesson]);
    } else {
      assert.ok(canOpenCheckpoint(state, checkpoint));
      assert.ok(!isCheckpointCompleted(state, checkpoint));
      const answers = drawCheckpoint(checkpoint).map(({id}) => ({id, grade: 'correct'}));
      state.results[checkpoint.id] = {correct: answers.length, answers};
      assert.ok(isCheckpointCompleted(state, checkpoint));
    }
  }
});

for (let blockCount = 5; blockCount < publishedSize / 5; blockCount++) {
  test(`a saved course of ${blockCount} blocks unlocks only the next lesson and keeps the review queue`, () => {
    const completed = courseCheckpoints.slice(0, blockCount);
    const previousLessons = completed.flatMap(cp => cp.lessons);
    const state = completeLessons(createState(), previousLessons);
    for (const cp of completed) {
      const answers = drawCheckpoint(cp).map(({ id }) => ({ id, grade: 'correct' }));
      state.results[cp.id] = { correct: answers.length, answers };
    }
    const errorId = previousLessons.at(-1).cards[1].id;
    recordAttempt(state, { id: errorId, grade: 'incorrect' }, 100);
    const restored = migrateStudyState(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(restored.review[errorId], { stage: 0, due: 100 });
    assert.ok(completed.every(cp => isCheckpointCompleted(restored, cp)));
    const block = courseCheckpoints[blockCount];
    assert.deepEqual(block.lessons.map(lesson => canOpenLesson(restored, lesson)), [true, false, false, false]);
    assert.equal(canOpenCheckpoint(restored, block), false);
    delete restored.results[completed.at(-1).id];
    assert.equal(canOpenLesson(restored, block.lessons[0]), false);
  });
}

test('time, dates and routines distinguish meaning and allow natural alternatives', () => {
  const cards = courseCheckpoints[5].lessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  const check = (en, it) => gradeAnswer(it, cards.find(card => card.en === en).answers);
  assert.equal(check('The train leaves at one.', "Il treno parte all'una"), 'correct');
  assert.equal(check('It’s half past six.', 'Sono le sei e mezzo'), 'correct');
  assert.equal(check('It’s a quarter to nine.', 'Sono le nove e un quarto'), 'incorrect');
  assert.equal(check('Today is the first of December.', 'Oggi è il primo dicembre'), 'correct');
  assert.equal(check('I wake up at seven.', 'Mi alzo alle sette'), 'incorrect');
  assert.equal(check('I never have coffee.', 'Non prendo sempre un caffè'), 'incorrect');
});

test('journeys distinguish origins, destinations, landmarks and turns', () => {
  const cards = courseCheckpoints[6].lessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  const check = (en, it) => gradeAnswer(it, cards.find(card => card.en === en).answers);
  assert.equal(check('I’m going to Anna’s place.', 'Vado da Anna.'), 'correct');
  assert.equal(check('I’m going to Anna’s place.', 'Vengo da Anna.'), 'incorrect');
  assert.equal(check('I’m leaving Chiasso for Milan.', 'Parto da Milano per Chiasso.'), 'incorrect');
  assert.equal(check('The museum is between the café and the pharmacy.', 'Il museo è fra il bar e la farmacia.'), 'correct');
  assert.equal(check('Turn right.', 'Gira a sinistra.'), 'incorrect');
  assert.equal(check('Take the second street on the left.', 'Prendi la prima strada a sinistra.'), 'incorrect');
  assert.equal(check('Take the second street on the left.', 'Prendi la seconda a sinistra.'), 'correct');
});

test('shopping answers distinguish prices, measures and payment methods', () => {
  const cards = courseCheckpoints[7].lessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  const check = (en, it) => gradeAnswer(it, cards.find(card => card.en === en).answers);
  assert.equal(check('How much are the apples?', 'Quanto costa le mele?'), 'incorrect');
  assert.equal(check('The milk costs two francs fifty.', 'Il latte costa due e cinquanta'), 'correct');
  assert.equal(check('The milk costs two francs fifty.', 'Il latte costa due franchi e quindici'), 'incorrect');
  assert.equal(check('I’d like some apples.', 'Vorrei dei mele'), 'incorrect');
  assert.equal(check('I’d like a little water.', "Vorrei un po’ d'acqua"), 'correct');
  assert.equal(check('I’d like a kilo and a half of apples.', 'Vorrei mezzo chilo di mele'), 'incorrect');
  assert.equal(check('Half a litre of water.', 'Mezzo litro di acqua'), 'correct');
  assert.equal(check('I’m paying by card.', 'Pago in contanti'), 'incorrect');
  assert.equal(check('The receipt, please.', 'Lo scontrino per favore'), 'correct');
});

test('modal verbs distinguish skills, obligations, register and cause from effect', () => {
  const cards = courseCheckpoints[8].lessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  const check = (en, it) => gradeAnswer(it, cards.find(card => card.en === en).answers);
  assert.equal(check('I know how to drive.', 'So guidare'), 'correct');
  assert.equal(check('I know how to drive.', 'Posso guidare'), 'incorrect');
  assert.equal(check('I have to work today.', 'Oggi posso lavorare'), 'incorrect');
  assert.equal(check('What time do we have to leave?', 'A che ora dobbiamo partire?'), 'correct');
  assert.equal(check('Can you help me? (formal)', 'Mi può aiutare?'), 'correct');
  assert.equal(check('Can you help me? (formal)', 'Può aiutarmi?'), 'correct');
  assert.equal(check('Can you help me? (formal)', 'Puoi aiutarmi?'), 'incorrect');
  assert.equal(check('Can I help you? (friend)', 'Ti posso aiutare?'), 'correct');
  assert.equal(check('I have to work, so I can’t come.', 'Devo lavorare perché non posso venire'), 'incorrect');
  assert.equal(check('I can’t come because I have to work.', 'Non posso venire perché devo lavorare'), 'correct');
});

test('café orders and meeting arrangements distinguish the details', () => {
  const cards = courseCheckpoints[9].lessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  const check = (en, it) => gradeAnswer(it, cards.find(card => card.en === en).answers);
  assert.equal(check('A glass of water, please.', "Un bicchiere d'acqua, per favore."), 'correct');
  assert.equal(check('A pizza without cheese.', 'Una pizza con il formaggio.'), 'incorrect');
  assert.equal(check('The bill, please.', 'Lo scontrino, per favore.'), 'incorrect');
  assert.equal(check('Do you want to come with us?', 'Vuoi venire con me?'), 'incorrect');
  assert.equal(check('Do you feel like having a coffee?', 'Ti va di prendere un caffè?'), 'correct');
  assert.equal(check('Shall we make it half past six?', 'Facciamo alle sei e mezzo?'), 'correct');
  assert.equal(check('Agreed, see you at seven.', "D'accordo, ci vediamo alle sette."), 'correct');
});

for (const stage of [3, 4, 5, 6]) test(`stage ${stage} reuses the same 360 distinct phrases in dictation and translation`, () => {
  const prompts = new Set();
  for (const { lesson } of courseItems.slice((stage - 1) * 25, stage * 25)) {
    if (!lesson) continue;
    const [base, extra] = translationSetsForLesson(lesson);
    assert.deepEqual([base.cards.length, extra.cards.length], [6, 12]);
    const cards = [...base.cards, ...extra.cards];
    const { dictation } = lessonCurriculum[lesson.id];
    assert.deepEqual(dictation.cards.map(c => [c.sourceId, c.answers]),
      cards.map(c => [c.id, [c.answers[0]]]));
    for (const card of cards) {
      prompts.add(card.answers[0].toLowerCase().replace(/[.,?!]/g, ''));
      for (const option of card.answers) assert.doesNotMatch(option, /^io (non )?mi (fa|fanno|serve|servono)\b/i);
    }
  }
  assert.equal(prompts.size, 360);
});

test('past tense voice selection follows the speaker and honours explicit dialogue roles', () => {
  for (const text of ['Sono andata a Roma.', 'Siamo state a Chiasso.', 'Sono uscite insieme.', 'Oggi mi sento molto stanca.']) {
    assert.equal(speechTurns(text)[0].speaker, 'female', text);
  }
  assert.equal(speechTurns('Sono tornato a casa.')[0].speaker, 'male');
  assert.equal(speechTurns('Sono andata a Roma.', 'male')[0].speaker, 'male');
  assert.deepEqual(speechTurns('Sei arrivata?\nSono arrivata alle tre.', 'male').map(x => x.speaker), ['male', 'female']);
});

test('stage five uses the speaker’s gender in memories, recent events and morning routines', () => {
  for (const line of ['Quando ero piccola, leggevo.', 'Da bambina leggevo molto.', 'Sono appena arrivata.', 'Non ci sono mai stata.', 'Mi sono svegliata presto.', 'Mi sono alzata alle otto.', 'Mi sono preparata.']) {
    assert.equal(speechTurns(line)[0].speaker, 'female', line);
  }
  for (const line of ['Quando ero piccolo, giocavo.', 'Da bambino giocavo a calcio.', 'Sono appena arrivato.', 'Ci sono già stato.', 'Mi sono alzato tardi.']) {
    assert.equal(speechTurns(line)[0].speaker, 'male', line);
  }
  assert.equal(speechTurns('Mi sono preparata.', 'male')[0].speaker, 'male');
});

test('stage five tests the distinction taught in each block', () => {
  for (const [number, expected, incorrect] of [
    [104, 'Pioveva quando sono uscita.', 'Pioveva quando sono uscito.'],
    [107, 'Il servizio è migliore.', 'Il servizio è meglio.'],
    [112, 'Ho appena finito.', 'Ho già finito.'],
    [113, 'Lavoro qui da maggio.', 'Lavoro qui per maggio.'],
    [117, 'Ne prendo due.', 'Ci prendo due.'],
    [118, 'Le telefono domani.', 'La telefono domani.'],
    [119, 'Mi sono alzata tardi.', 'Mi ho alzata tardi.'],
    [122, 'È la città che ho visitato.', 'È la città dove ho visitato.'],
    [123, 'Studio per lavorare in Italia.', 'Studio perché lavorare in Italia.'],
  ]) {
    const cards = translationSetsForLesson(courseItems[number - 1].lesson).flatMap(set => set.cards);
    const card = cards.find(item => item.answers[0] === expected);
    assert.ok(card, expected);
    assert.equal(gradeAnswer(expected, card.answers, card.cityWords), 'correct', expected);
    assert.equal(gradeAnswer(incorrect, card.answers, card.cityWords), 'incorrect', incorrect);
  }
});

test('stage four uses first-person gender for schedules, birth and occupations', () => {
  for (const text of ['Sono libera domenica.', 'Sono nata a Roma.', 'Faccio la cameriera.', 'Lavoro come cuoca.', 'Faccio la commessa.', 'Pronto, sono la signora Rossi.']) {
    assert.equal(speechTurns(text)[0].speaker, 'female', text);
  }
  for (const text of ['Sono libero sabato.', 'Sono nato a Milano.', 'Lavoro come cuoco.', 'Faccio il commesso.', 'Faccio il cameriere.']) {
    assert.equal(speechTurns(text)[0].speaker, 'male', text);
  }
  assert.equal(speechTurns('Faccio la cuoca.', 'male')[0].speaker, 'male');
});

test('stage four distinguishes time expressions, recipients, routes, office terms and commands', () => {
  const cases = [
    [77, 'I’m working tomorrow morning. (present tense)', 'Lavoro domani mattina', 'Mattina lavoro domani'],
    [78, 'It’ll be hot tomorrow. (simple future)', 'Farà caldo domani', 'Farò caldo domani'],
    [81, 'From Chiasso to Lugano.', 'Da Chiasso a Lugano', 'Da Lugano a Chiasso'],
    [88, 'I tell her everything.', 'Le dico tutto', 'Gli dico tutto'],
    [91, 'Place of birth.', 'Luogo di nascita', 'Data di nascita'],
    [98, 'Don’t take the form. (informal)', 'Non prendere il modulo', 'Non prendi il modulo'],
  ];
  for (const [id, en, good, bad] of cases) {
    const lesson = courseItems[id - 1].lesson;
    const card = translationSetsForLesson(lesson).flatMap(set => set.cards).find(item => item.en === en);
    assert.equal(gradeAnswer(good, card.answers, card.cityWords), 'correct', en);
    assert.equal(gradeAnswer(bad, card.answers, card.cityWords), 'incorrect', en);
  }
});

test('stage three checks meaning, agreement and common alternatives in each block', () => {
  const check = (id, en, it, expected = 'correct') => {
    const lesson = courseLessons.find(item => item.id === String(id));
    const card = translationSetsForLesson(lesson).flatMap(s => s.cards).find(c => c.en === en);
    assert.ok(card, en);
    assert.equal(gradeAnswer(it, card.answers, card.cityWords), expected, en);
  };
  check(51, 'I worked yesterday.', 'Ho lavorato ieri');
  check(53, 'I did the grocery shopping.', 'Ho fato la spesa', 'incorrect');
  check(56, 'I went to Rome. (female speaker)', 'Sono andato a Roma', 'incorrect');
  check(58, 'We’ve been to Chiasso. (women)', 'Siamo state a Chiasso');
  check(62, 'The book is on the table.', 'Il libro è sotto il tavolo', 'incorrect');
  check(64, 'Are expenses included?', 'Le spese sono escluse?', 'incorrect');
  check(68, 'I’ll take them. (trousers)', 'Le prendo', 'incorrect');
  check(69, 'Can I try it on? (T-shirt)', 'La posso provare?');
  check(69, 'Can I try it on? (T-shirt)', 'Posso provarla?');
  check(72, 'My feet hurt.', 'Mi fa male i piedi', 'incorrect');
  check(73, 'I need two plasters.', 'Mi servono due cerotti');
  check(74, 'I’ve had a fever since yesterday.', 'Da ieri ho la febbre');
});

test('English prompts are unique and paired with Italian answers', () => {
  const cards = courseLessons.flatMap(lesson => translationSetsForLesson(lesson).flatMap(set => set.cards));
  assert.equal(cards.length, (publishedSize / 5) * 4 * 18);
  for (const lesson of courseLessons) {
    const prompts = translationSetsForLesson(lesson).flatMap(set => set.cards.map(card => card.en));
    assert.equal(new Set(prompts).size, 18, lesson.title);
  }
  assert.ok(cards.every(card => card.en && card.answers.length));
  assert.doesNotMatch(JSON.stringify([courseLessons, lessonCurriculum, [...allCards]]), /\p{Script=Cyrillic}/u);
  assert.equal(cards[0].en, 'My name is Luca.');
  assert.equal(cards[0].answers[0], 'Mi chiamo Luca');
});

test('match Italian voices by speaker even if browser order changes', () => {
  const cosimo = { name: 'Microsoft Cosimo - Italian (Italy)', lang: 'it-IT' };
  const elsa = { name: 'Microsoft Elsa Desktop', lang: 'it_IT' };
  const other = { name: 'Microsoft Elsa', lang: 'en-US' };
  for (const voices of [[other, cosimo, elsa], [other, elsa, cosimo]]) {
    assert.equal(italianVoice(voices, 'female'), elsa);
    assert.equal(italianVoice(voices, 'male'), cosimo);
  }
  assert.equal(italianVoice([other, cosimo], 'female'), cosimo);
  assert.equal(italianVoice([other], 'female'), undefined);
  assert.equal(italianVoice([cosimo, elsa]), cosimo);
});

test('keep a speaker across sentences and switch at the next introduction', () => {
  const anna = 'Mi chiamo Anna. Sono di Roma e parlo russo.';
  const luca = 'Mi chiamo Luca. Sono di Milano e parlo inglese.';
  const expected = [{ text: anna, speaker: 'female' }, { text: luca, speaker: 'male' }];
  assert.deepEqual(speechTurns(anna + ' ' + luca), expected);
  assert.deepEqual(speechTurns(luca + ' ' + anna), expected.toReversed());
  assert.deepEqual(speechTurns('Parlo con Luca.', 'female'), [{ text: 'Parlo con Luca.', speaker: 'female' }]);
});

test('assign all listening parts, dialogue roles, dictations and alternate answers', () => {
  for (const lesson of courseLessons) {
    const { listening, speaking } = lessonCurriculum[lesson.id];
    for (const item of listening) {
      const turns = speechTurns(item.text, item.speaker);
      assert.equal(turns.map(turn => turn.text).join(' '), item.text.replaceAll('\n', ' '));
      assert.ok(turns.every(turn => ['male', 'female'].includes(turn.speaker)));
      if (item.text.includes('\n')) {
        assert.equal(turns.length, item.text.split('\n').length);
        for (let i = 1; i < turns.length; i++) assert.notEqual(turns[i].speaker, turns[i - 1].speaker);
      } else assert.equal(turns.length, Math.max(1, item.text.match(/Mi chiamo/g)?.length ?? 0));
    }
    for (const item of speaking.filter(item => item.cue)) {
      assert.equal(speechTurns(item.cue, item.cueSpeaker)[0].speaker, 'male');
      assert.equal(speechTurns(item.example, item.speaker)[0].speaker, 'female');
    }
  }
  for (const card of allCards.values()) {
    for (const answer of card.answers) {
      if (/\b(Anna|Giulia)\b/.test(answer)) assert.equal(speechTurns(answer)[0].speaker, 'female');
      if (/\b(Luca|Paolo)\b/.test(answer)) assert.equal(speechTurns(answer)[0].speaker, 'male');
    }
  }
});

test('all lesson, practice and dictation cards are valid', () => {
  assert.equal(courseLessons.length, (publishedSize / 5) * 4);
  assert.equal(courseCards.size, lessons.length * 6 + archivedCheckpointGroups.flat().length);
  const lessonPracticeCards = Object.values(lessonCurriculum)
    .flatMap(({ translationSets, dictation }) => [...translationSets, dictation])
    .flatMap(set => set.cards);
  const practiceIds = new Set(lessonPracticeCards.map(card => card.id));
  assert.equal(practiceIds.size, lessons.length * 30);
  assert.equal(allCards.size, courseCards.size + practiceIds.size);
  for (const card of allCards.values()) {
    assert.ok(skillByCard.get(card.id));
    assert.ok(card.answers.every(answer => gradeAnswer(answer, card.answers) === 'correct'));
    assert.doesNotMatch([card.en, ...card.answers, card.hint, card.note].join(' '), /Firenze|Pisa|Torino|Bologna|Verona|Napoli|Genova|Palermo/i);
  }
});

test('city aliases are accepted and place grammar is still checked', () => {
  const card = allCards.get(revisedCityIds.get('2-1'));
  assert.deepEqual(card.cityWords.map(entry => entry.it), ['Milano']);
  assert.equal(gradeAnswer('Lavoro a Milano', card.answers, card.cityWords), 'correct');
  assert.equal(gradeAnswer('Lavoro a Milan', card.answers, card.cityWords), 'correct');
  assert.equal(gradeAnswer('Lavoro in Milan', card.answers, card.cityWords), 'incorrect');
  const detail = explainAnswer('Lavoro in Milan', card, 'incorrect');
  assert.match(detail.message, /a Milano/);
  assert.deepEqual(detail.answerParts.filter(part => part.changed).map(part => part.text), ['in']);
  const two = courseLessons[0].cards[4];
  assert.equal(gradeAnswer('Mi chiamo Anna, sono di Rome', two.answers, two.cityWords), 'correct');
  assert.equal(gradeAnswer('Mi chiamo Anna, sono di Milan', two.answers, two.cityWords), 'incorrect');
  const chiasso = allCards.get('day1-actions-2-chiasso');
  assert.equal(gradeAnswer('Vivo a Chiasso', chiasso.answers, chiasso.cityWords), 'correct');
  assert.equal(gradeAnswer('Vivo in Chiasso', chiasso.answers, chiasso.cityWords), 'incorrect');
});

test('Via Roma accepts both verbs and address orders in translation, review and checkpoint only', () => {
  const id = 'lesson12-reinforce-7';
  const state = createState();
  recordAttempt(state, { id, grade: 'incorrect' }, 100);
  const review = reviewCards(state, 100)[0].card;
  const checkpoint = drawCheckpoint(courseCheckpoints[2], [], () => 0.4).find(c => c.id === id);
  for (const card of [allCards.get(id), review, checkpoint]) {
    assert.equal(card.id, id);
    for (const start of ['vivo', 'abito', 'io vivo', 'io abito']) {
      for (const address of ['in via roma a chiasso', 'a chiasso, in via roma']) {
        assert.equal(gradeAnswer(start + ' ' + address, card.answers, card.cityWords), 'correct');
      }
    }
    for (const wrong of ['Vivo in via Roma in Chiasso', 'Vivo a Chiasso', 'Vive in via Roma a Chiasso',
      'Non vivo in via Roma a Chiasso', 'Vivo in via Roma a Milano', 'Vivo a Roma in via Chiasso']) {
      assert.equal(gradeAnswer(wrong, card.answers, card.cityWords), 'incorrect', wrong);
    }
  }
  const dictation = lessonCurriculum['12'].dictation.cards.find(c => c.sourceId === id);
  assert.deepEqual(dictation.answers, ['Abito a Chiasso, in via Roma.']);
  assert.equal(gradeAnswer('Vivo in via Roma a Chiasso.', dictation.answers), 'incorrect');
});

test('all residence translations preserve the same person and tense across both verbs', () => {
  const verbs = new Map([
    ['vivo', 'abito'], ['vivi', 'abiti'], ['vive', 'abita'], ['viviamo', 'abitiamo'],
    ['vivete', 'abitate'], ['vivono', 'abitano'], ['vivevo', 'abitavo'], ['vivevi', 'abitavi'],
  ].flatMap(([a, b]) => [[a, b], [b, a]]));
  for (const lesson of courseLessons) {
    for (const card of translationSetsForLesson(lesson).flatMap(set => set.cards)) {
      if (!/\b(?:live|lives|lived|living)\b/i.test(card.en)) continue;
      for (const text of card.answers) {
        const swapped = text.toLowerCase().replace(/\b[a-z]+\b/g, word => verbs.get(word) ?? word);
        assert.equal(gradeAnswer(swapped, card.answers), 'correct', card.id + ' ' + swapped);
      }
    }
  }
});

test('equal prompts accept the same translations across lessons without blending different meanings', () => {
  const previous = new Map();
  for (const lesson of courseLessons) {
    for (const card of translationSetsForLesson(lesson).flatMap(set => set.cards)) {
      const other = previous.get(card.en);
      if (other) {
        for (const answer of [...card.answers, ...other.answers]) {
          assert.equal(gradeAnswer(answer, other.answers), 'correct', other.id + ' ' + answer);
          assert.equal(gradeAnswer(answer, card.answers), 'correct', card.id + ' ' + answer);
        }
      }
      previous.set(card.en, card);
    }
  }
  for (const [id, valid, invalid] of [
    ['07-3', 'Dove vivi tu?', 'Tu dove vivi tu?'],
    ['09-3', 'Dove abita Lei?', 'Dove abiti?'],
    ['day1-actions-4', 'Io non abito qua', 'Io abito qua'],
    ['day1-combine-2-chiasso', 'Io vengo da Roma e abito a Chiasso', 'Io vengo da Chiasso e abito a Roma'],
    ['day1-intro-7', 'Io parlo l’italiano e l’inglese', 'Parlo italiano ed l’inglese'],
    ['1-3', 'Parlo il russo', 'Parlo il il russo'],
    ['32-2', 'Vengo da Milano', 'Sono di Milano'],
    ['lesson122-reinforce-11', 'È una zona dove si vive bene', 'È una zona dove si abita bene'],
    ['133-4', 'Dove ci incontriamo?', 'Dove vi incontrate?'],
    ['lesson146-reinforce-7', 'Da sei mesi vivo qua', 'Da sei mesi vive qua'],
  ]) {
    const { answers } = allCards.get(id);
    assert.equal(gradeAnswer(valid, answers), 'correct', valid);
    assert.equal(gradeAnswer(invalid, answers), 'incorrect', invalid);
  }
});

test('plural you is a cue, not a request to translate an extra number or quantifier', () => {
  const friends = allCards.get('lesson13-reinforce-11');
  assert.equal(friends.en, 'Are you friends? (plural)');
  assert.equal(friends.answers[0], 'Siete amici?');
  for (const answer of ['Siete amici?', 'Voi siete amici?', 'Siete amiche?', 'Voi siete amiche?']) {
    assert.equal(gradeAnswer(answer, friends.answers), 'correct');
  }
  assert.equal(gradeAnswer('Siamo amici?', friends.answers), 'incorrect');
  for (const lesson of courseLessons) {
    const pairs = [
      ...lesson.examples,
      ...translationSetsForLesson(lesson).flatMap(set => set.cards.map(c => [c.answers[0], c.en])),
    ];
    for (const [it, en] of pairs) {
      assert.doesNotMatch(en, /\((?:informal|formal|plural)\) \(/, en);
      if (/\byou two\b/i.test(en)) assert.match(it, /\bdue\b/i, en);
      if (/\byou all\b/i.test(en)) assert.match(it, /\btutt[ie]\b/i, en);
      if (/\byou\b/i.test(en) && /\b(?:voi|siete|avete|andate|venite|parlate|lavorate|abitate|vedete|leggete|prendete|capite|dormite|finite|partite|arrivate|vi)\b/i.test(it)) {
        assert.match(en, /\(plural\b/, en);
      }
    }
  }
});

test('introductory exercises use vocabulary from their lessons', () => {
  const firstLessons = lessons.slice(0, 2);
  const words = text => text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const lessonVocabulary = new Set(firstLessons.flatMap(lesson => [
    ...lesson.examples.flatMap(([italian]) => words(italian)),
    ...lesson.cards.flatMap(card => card.answers.flatMap(words)),
  ]));
  for (const text of [
    ...introPractice.listening.map(item => item.text),
    ...introPractice.speaking.map(item => item.example),
    ...introPractice.reading.map(item => item.text),
    ...introPractice.writing.map(item => item.example),
    ...[...introPractice.translationSets, ...Object.values(introCurriculum).map(lesson => lesson.dictation)]
      .flatMap(set => set.cards.flatMap(card => card.answers)),
    ...archivedCheckpointGroups.flat().flatMap(card => card.answers),
  ]) {
    assert.deepEqual(words(text).filter(word => !lessonVocabulary.has(word)), [], text);
  }
});

test('every published exercise builds on the examples already shown', () => {
  const words = text => text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const vocabulary = new Set();
  for (const lesson of courseLessons) {
    const { listening, speaking, reading, writing, dictation } = lessonCurriculum[lesson.id];
    const translations = translationSetsForLesson(lesson).flatMap(set => set.cards);
    assert.deepEqual([translations, dictation.cards, listening, speaking, reading, writing].map(items => items.length),
      [18, 18, 6, 6, 4, 3]);
    assert.ok(speaking.some(task => task.cue));
    for (const [, word] of lesson.reference?.entries ?? []) vocabulary.add(word);
    for (const [italian] of lesson.examples) {
      for (const word of words(italian)) vocabulary.add(word);
    }
    for (const text of [
      ...translations.map(card => card.answers[0]),
      ...listening.map(task => task.text),
      ...speaking.flatMap(task => [task.cue ?? '', task.example]),
      ...reading.map(task => task.text),
      ...writing.map(task => task.example),
    ]) {
      assert.deepEqual(words(text).filter(word => !vocabulary.has(word)), [], text);
    }
  }
  assert.doesNotMatch(JSON.stringify(introCurriculum['1']), /\b(lavoro|studio|online|italia|svizzera)\b/iu);
});

test('checkpoints take a lesson number in the course sequence', () => {
  const entries = items => items.map(({ lesson, checkpoint, number }) => [(lesson ?? checkpoint).id, number]);
  const expected = [['1', 1], ['2', 2], ['3', 3], ['4', 4], ['checkpoint-1', 5],
    ['06', 6], ['07', 7], ['08', 8], ['09', 9], ['checkpoint-2', 10],
    ['11', 11], ['12', 12], ['13', 13], ['14', 14], ['checkpoint-3', 15],
    ['16', 16], ['17', 17], ['18', 18], ['19', 19], ['checkpoint-4', 20],
    ['21', 21], ['22', 22], ['23', 23], ['24', 24], ['checkpoint-5', 25],
    ['26', 26], ['27', 27], ['28', 28], ['29', 29], ['checkpoint-6', 30],
    ['31', 31], ['32', 32], ['33', 33], ['34', 34], ['checkpoint-7', 35],
    ['36', 36], ['37', 37], ['38', 38], ['39', 39], ['checkpoint-8', 40],
    ['41', 41], ['42', 42], ['43', 43], ['44', 44], ['checkpoint-9', 45],
    ['46', 46], ['47', 47], ['48', 48], ['49', 49], ['checkpoint-10', 50]];
  for (let number = 51; number <= publishedSize; number++) {
    expected.push([number % 5 ? String(number) : `checkpoint-${number / 5}`, number]);
  }
  assert.deepEqual(entries(courseItems), expected);
  assert.deepEqual(entries(courseItemsForLessons(courseLessons.slice(0, 4))), expected.slice(0, 5));
});

test('lesson 150 uses only lessons 146–149 and reviews the actual missed phrase', () => {
  const final = courseCheckpoints.at(-1);
  assert.equal(final.number, 30);
  assert.deepEqual(final.lessons.map(lesson => lesson.id), ['146', '147', '148', '149']);
  const origin = new Map(final.lessons.flatMap(lesson => translationSetsForLesson(lesson)
    .flatMap(set => set.cards.map(card => [card.id, lesson.id]))));
  const first = drawCheckpoint(final, [], () => 0);
  const second = drawCheckpoint(final, first.map(c => c.id), () => 0);
  assert.ok(second.some(card => !first.includes(card)));
  for (const cards of [first, second, drawCheckpoint(final)]) {
    const sources = cards.map(card => origin.get(card.id));
    assert.equal(new Set(cards.map(card => card.id)).size, 36);
    for (const lesson of final.lessons) assert.equal(sources.filter(id => id === lesson.id).length, 9);
  }
  const state = createState();
  const ids = first.map(c => c.id);
  const answers = ids.map((id, index) => ({ id, grade: index === 0 ? 'incorrect' : 'correct' }));
  assert.ok(finishCheckpoint(state, { key: final.id, ids, answers, startedAt: 0, mode: 'test' }, 100));
  assert.equal(state.results[final.id].correct, 35);
  assert.deepEqual(Object.keys(state.review), [ids[0]]);
});

test('all checkpoints shuffle nine distinct prompts from each of four lessons', () => {
  const checkpoints = checkpointsForLessons(courseLessons);
  assert.deepEqual(checkpoints.map(checkpoint => checkpoint.lessons.map(lesson => lesson.id)),
    [['1', '2', '3', '4'], ['06', '07', '08', '09'], ['11', '12', '13', '14'], ['16', '17', '18', '19'],
      ['21', '22', '23', '24'], ['26', '27', '28', '29'], ['31', '32', '33', '34'], ['36', '37', '38', '39'],
      ['41', '42', '43', '44'], ['46', '47', '48', '49'],
      ...Array.from({ length: (publishedSize - 50) / 5 }, (_, n) => [51, 52, 53, 54].map(id => String(id + 5 * n)))]);
  assert.deepEqual(courseCheckpoints, checkpoints);

  for (const checkpoint of checkpoints) {
    const lessonByCard = new Map(checkpoint.lessons.flatMap(lesson =>
      translationSetsForLesson(lesson).flatMap(set => set.cards.map(card => [card.id, lesson.id]))));
    const first = drawCheckpoint(checkpoint, [], () => 0);
    const second = drawCheckpoint(checkpoint, first.map(card => card.id), () => 0);
    for (const cards of [first, second]) {
      assert.equal(cards.length, 36);
      assert.equal(new Set(cards.map(card => card.id)).size, 36);
      const lessonIds = cards.map(card => lessonByCard.get(card.id));
      assert.notDeepEqual(lessonIds, [...lessonIds].sort());
      for (const lesson of checkpoint.lessons) assert.equal(lessonIds.filter(id => id === lesson.id).length, 9);
    }
    assert.equal(first.filter(card => second.includes(card)).length, 35);
  }
});

test('an expired checkpoint clock keeps running until submission and resets per phrase', () => {
  const state = createState();
  const startedAt = new Date(2026, 11, 15, 10).getTime();
  const ids = drawCheckpoint(firstCheckpoint, [], () => 0).map(card => card.id);
  const answers = [{ id: ids[0], grade: 'correct' }, { id: ids[1], grade: 'incorrect' }];
  const questionStartedAt = startedAt + 19000;
  const session = { key: firstCheckpoint.id, title: 'Checkpoint 1', mode: 'test', ids, answers, startedAt, questionStartedAt };
  const deadline = questionStartedAt + checkpointQuestionTimeLimitMs;

  assert.equal(checkpointTimeLeft({ ...session, questionStartedAt: startedAt }, startedAt + 10000), 5000);
  assert.equal(checkpointTimeLeft(session, questionStartedAt), 15000);
  assert.equal(checkpointTimeLeft(session, deadline - 1), 1);
  assert.equal(checkpointTimeLeft(session, deadline), 0);
  assert.equal(finishCheckpoint(state, session, deadline - 1), false);
  assert.equal(state.results[firstCheckpoint.id], undefined);
  const lateAt = deadline + 62000;
  assert.equal(checkpointTimeLeft(session, lateAt), -62000);
  assert.equal(finishCheckpoint(state, session, lateAt), false);
  assert.equal(state.results[firstCheckpoint.id], undefined);
  const text = allCards.get(ids[2]).answers[0];
  addSessionAnswer(session, { id: ids[2], grade: 'correct', text }, lateAt);
  assert.deepEqual(answers[2], { id: ids[2], grade: 'correct', text, late: true });
  assert.equal(checkpointTimeLeft(session, lateAt), 15000);
  assert.equal(session.ids.length, 36);
  addSessionAnswer(session, { id: ids[3], grade: 'correct' }, lateAt + 14999);
  assert.ok(!answers[3].late);
  addSessionAnswer(session, { id: ids[4], grade: 'skipped' }, lateAt + 14999 + 15000);
  assert.ok(answers[4].late);
});

test('late translations count as misses, including the last one, with the same pass threshold', () => {
  for (const lateCount of [5, 6]) {
    const state = completedFirstBlock();
    const ids = drawCheckpoint(firstCheckpoint).map(card => card.id);
    const session = { key: firstCheckpoint.id, mode: 'test', ids, answers: [], startedAt: 100, questionStartedAt: 100 };
    let now = session.startedAt;
    for (const [index, id] of ids.entries()) {
      now += index < ids.length - lateCount ? 14999 : 15000 + index;
      addSessionAnswer(session, { id, grade: 'correct', text: allCards.get(id).answers[0] }, now);
    }
    assert.equal(finishCheckpoint(state, session, now), true);
    const result = state.results[firstCheckpoint.id];
    assert.equal(result.correct, 36 - lateCount);
    assert.equal(result.durationMs, now - session.startedAt);
    assert.equal(result.timedOut, false);
    assert.deepEqual(state.attempts, { total: 36, correct: 36 - lateCount });
    const restored = migrateStudyState(structuredClone(state));
    assert.equal(isCheckpointCompleted(restored, firstCheckpoint), lateCount === 5);
    assert.deepEqual(reviewCards(restored, now).map(item => item.id).sort(), ids.slice(-lateCount).sort());
  }
});

test('extra practice repeats the exact lesson phrase', () => {
  for (const set of [...introPractice.translationSets, ...Object.values(introCurriculum).map(lesson => lesson.dictation)]) {
    for (const card of set.cards) {
      const state = createState();
      recordAttempt(state, { id: card.id, grade: 'incorrect' }, 100);
      const [entry] = reviewCards(state, 100);
      assert.equal(entry.card.id, set.mode === 'day-dictation' ? card.sourceId : card.id);
      assert.equal(entry.id, entry.card.id);
    }
  }
});

test('both introductory lessons include local examples within their regular exercises', () => {
  const curriculum = Object.values(introCurriculum);
  for (const field of ['listening', 'speaking', 'reading']) {
    const assigned = curriculum.flatMap(lesson => lesson[field]);
    const original = introPractice[field];
    assert.equal(assigned.length, original.length);
    assert.deepEqual(new Set(assigned), new Set(original));
  }
  const translationCounts = curriculum.map((lesson, index) =>
    lessons[index].cards.length + lesson.translationSets.flatMap(set => set.cards).length);
  assert.deepEqual(translationCounts, [18, 18]);
  assert.deepEqual(new Set(curriculum.flatMap(lesson => lesson.translationSets)),
    new Set(introPractice.translationSets));
  const [actions] = introCurriculum['2'].translationSets;
  assert.equal(introCurriculum['2'].translationSets.length, 1);
  assert.ok(actions.cards.slice(0, -4).every(card => !/\be\b/u.test(card.answers[0])));
  assert.ok(actions.cards.slice(-4).every(card => /\be\b/u.test(card.answers[0])));
  for (const [index, lesson] of curriculum.entries()) {
    assert.ok(lessons[index].examples.some(([italian]) => italian.includes('Chiasso')));
    assert.ok(lesson.translationSets.some(set => set.cards.some(card => card.answers[0].includes('Chiasso'))));
    assert.ok(lesson.listening.some(item => item.text.includes('Chiasso')));
  }
  for (const { key, prompt } of curriculum.flatMap(lesson => lesson.writing)) {
    assert.equal(prompt, introPractice.writing[key].prompt);
  }
  assert.equal(new Set(curriculum.flatMap(lesson => lesson.writing.map(task => task.key))).size,
    introPractice.writing.length);
});

test('each lesson dictation uses all of its own translation phrases', () => {
  for (const lesson of lessons) {
    const translationCards = translationSetsForLesson(lesson).flatMap(set => set.cards);
    const { dictation } = lessonCurriculum[lesson.id];
    assert.equal(dictation.cards.length, translationCards.length);
    assert.deepEqual(dictation.cards.map(card => card.sourceId), translationCards.map(card => card.id));
    assert.deepEqual(dictation.cards.map(card => card.answers), translationCards.map(card => [card.answers[0]]));
  }
});

test('lesson two introduces non using a phrase from lesson one before negative practice', () => {
  const [intro, actions] = lessons;
  const introSets = translationSetsForLesson(intro);
  assert.doesNotMatch(JSON.stringify({ intro, introSets, practice: introCurriculum[intro.id] }), /\bnon\b/iu);

  const [[affirmative], [negative]] = actions.examples;
  const normalize = phrase => phrase.toLowerCase().replace(/\.$/u, '');
  const introAnswers = introSets.flatMap(set => set.cards.flatMap(card => card.answers.map(normalize)));
  assert.ok(introAnswers.includes(normalize(affirmative)));
  assert.equal(normalize(negative), `non ${normalize(affirmative)}`);
  assert.match(actions.explain, /non directly before the verb/u);
  assert.ok(translationSetsForLesson(actions).every(set => set.cards.some(card => /^non\b/iu.test(card.answers[0]))));
  assert.ok(introCurriculum[actions.id].listening.some(item => /\bnon\b/iu.test(item.text)));
});

test('later lessons have twelve reinforcement cards and listening that use taught words', () => {
  const words = text => text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const vocabulary = new Set();
  for (const lesson of lessons) {
    for (const [, word] of lesson.reference?.entries ?? []) vocabulary.add(word);
    for (const text of [...lesson.examples.map(([italian]) => italian), ...lesson.cards.flatMap(card => card.answers)]) {
      for (const word of words(text)) vocabulary.add(word);
    }
    if (introCurriculum[lesson.id]) continue;
    const { translationSets, listening } = lessonCurriculum[lesson.id];
    const cards = translationSets.flatMap(set => set.cards);
    assert.equal(cards.length, 12, lesson.title);
    assert.ok(listening.length > 0, lesson.title);
    for (const card of cards) {
      assert.ok(lesson.cards.some(original => original.id === card.sourceId));
      assert.equal(skillByCard.get(card.id), skillByCard.get(card.sourceId));
    }
    for (const text of [...cards.map(card => card.answers[0]), ...listening.map(item => item.text)]) {
      assert.deepEqual(words(text).filter(word => !vocabulary.has(word)), [], text);
    }
  }
});

test('keep old lesson progress and disregard the old day flag for checkpoint access', () => {
  const old = createState();
  delete old.completedLessonSteps;
  delete old.lessonChecks;
  old.results['lesson-1'] = { correct: 6 };
  migrateStudyState(old);
  assert.deepEqual(old.completedLessonSteps, {});
  old.completedDays = { '1': true };
  old.completedLessonSteps['1'] = { learn: true, listen: true };
  old.lessonChecks['1-listen-0'] = true;
  const reloaded = migrateStudyState(JSON.parse(JSON.stringify(old)));
  assert.equal(canOpenCheckpoint(reloaded, firstCheckpoint), false);
  assert.deepEqual(reloaded.completedLessonSteps, { '1': { learn: true, listen: true } });
  assert.deepEqual(reloaded.lessonChecks, { '1-listen-0': true });
  assert.deepEqual(reloaded.results['lesson-1'], { correct: 6 });
});

function completedFirstBlock() {
  return completeLessons(createState(), firstCheckpoint.lessons);
}

function completeLessons(ready, group) {
  for (const lesson of group) {
    const { dictation } = lessonCurriculum[lesson.id];
    const activities = [...translationSetsForLesson(lesson), dictation];
    for (const { id, cards } of activities) {
      ready.results[id] = { correct: cards.length, answers: cards.map(card => ({ id: card.id, grade: 'correct' })) };
    }
    ready.completedLessonSteps[lesson.id] = { learn: true };
  }

  return ready;
}

test('require 31 out of 36 on time and retain the exact missed phrases', () => {
  const ids = drawCheckpoint(firstCheckpoint).map(card => card.id);
  for (const score of [30, 31, 36]) {
    const state = completedFirstBlock();
    const answers = ids.map((id, index) => ({ id, grade: index < score ? 'correct' : 'incorrect' }));
    const session = { key: firstCheckpoint.id, title: 'Checkpoint 1', mode: 'test', ids, answers, startedAt: 100, questionStartedAt: 500 };
    assert.equal(finishCheckpoint(state, session, 1000), true);
    const restored = migrateStudyState(structuredClone(state));
    assert.equal(isCheckpointCompleted(restored, firstCheckpoint), score >= 31);
    assert.deepEqual(new Set(reviewCards(restored, 1000).map(item => item.id)), new Set(ids.slice(score)));
    restored.results[firstCheckpoint.id].timedOut = true;
    assert.equal(isCheckpointCompleted(restored, firstCheckpoint), false);
  }
});

test('every lesson finishes with the dictation, without self-assessment', () => {
  assert.deepEqual(lessonStageIds(), ['learn', 'translate', 'listen']);
  for (const lesson of courseLessons) {
    const state = completeLessons(createState(), [lesson]);
    const { dictation } = lessonCurriculum[lesson.id];
    assert.equal(isLessonCompleted(state, lesson), true, lesson.title);
    assert.equal(isLessonStepCompleted(state, lesson, 'speak'), false);
    assert.equal(isLessonStepCompleted(state, lesson, 'write'), false);
    state.completedLessonSteps[lesson.id].listen = true;
    state.results[dictation.id].answers.pop();
    assert.equal(isLessonCompleted(state, lesson), false, lesson.title);
  }
});

test('old checkboxes and writing drafts are preserved but no longer gate a lesson', () => {
  const old = completedFirstBlock();
  old.completedLessonSteps['3'].speak = true;
  old.lessonChecks['3-listen-0'] = true;
  old.dayWriting['4-orders'] = 'Un caffè.';
  old.previousPractice = { '3-listen': ['3-listen-0', '3-listen-1'] };
  const migrated = migrateStudyState(structuredClone(old));
  assert.equal(canOpenCheckpoint(migrated, firstCheckpoint), true);
  assert.deepEqual(migrated.dayWriting, old.dayWriting);
  assert.deepEqual(migrated.lessonChecks, old.lessonChecks);
  assert.deepEqual(migrateStudyState(structuredClone(migrated)), migrated);
  delete migrated.results[lessonCurriculum['1'].dictation.id];
  assert.equal(canOpenLesson(migrated, firstCheckpoint.lessons[1]), false);
  assert.equal(canOpenCheckpoint(migrated, firstCheckpoint), false);
});

test('open the checkpoint only after all required tasks in the first four lessons', () => {
  const ready = completedFirstBlock();
  assert.equal(canOpenCheckpoint(ready, firstCheckpoint), true);
  assert.equal(canOpenCheckpoint(migrateStudyState(structuredClone(ready)), firstCheckpoint), true);
  assert.equal(isCheckpointCompleted(ready, firstCheckpoint), false);
  ready.results[firstCheckpoint.id] = { timedOut: true };
  assert.equal(isCheckpointCompleted(ready, firstCheckpoint), false);
  const answers = drawCheckpoint(firstCheckpoint).map(({ id }) => ({ id, grade: 'correct' }));
  ready.results[firstCheckpoint.id] = { answers, correct: answers.length, timedOut: false };
  assert.equal(isCheckpointCompleted(ready, firstCheckpoint), true);

  for (const invalidate of [
    state => { delete state.completedLessonSteps['1']; },
    state => { state.results['day1-intro'].answers[0].grade = 'incorrect'; },
    state => { state.results['lesson-1-dictation'].answers[0].hint = true; },
    state => { delete state.results[lessonCurriculum['4'].dictation.id]; },
  ]) {
    const state = structuredClone(ready);
    invalidate(state);
    assert.equal(canOpenCheckpoint(state, firstCheckpoint), false);
    assert.equal(canOpenCheckpoint(migrateStudyState(state), firstCheckpoint), false);
    assert.equal(isCheckpointCompleted(state, firstCheckpoint), false);
  }
});

test('split old dictation progress by lesson and resume the unfinished phrase', () => {
  const state = createState();
  const [first, second] = Object.values(introCurriculum).map(lesson => lesson.dictation);
  const ids = [...first.cards.slice(0, 6), ...second.cards.slice(0, 6)].map(card => card.id);
  const answered = ids.slice(0, 7).map(id => ({ id, grade: 'correct' }));
  const feedback = { id: ids[7], grade: 'incorrect', text: 'Studio' };
  state.sessions[legacyDictationKey] = { ids, answers: [...answered, feedback], feedback, draft: feedback.text };
  state.review[feedback.id] = { stage: 0, due: 100 };

  const migrated = migrateStudyState(state);
  assert.equal(migrated.sessions[legacyDictationKey], undefined);
  assert.equal(migrated.results[first.id].correct, 6);
  assert.equal(migrated.results[second.id].correct, 1);
  assert.equal(migrated.sessions[first.id], undefined);
  const resumed = migrated.sessions[second.id];
  assert.deepEqual(resumed.credited, [answered[6]]);
  assert.deepEqual(resumed.ids, [...second.cards.slice(1).map(card => card.id), feedback.id]);
  assert.deepEqual(resumed.feedback, feedback);
  assert.deepEqual(resumed.answers, [feedback]);
  assert.equal(resumed.draft, feedback.text);
  assert.deepEqual(migrated.review[second.cards[1].sourceId], { stage: 0, due: 100 });
  assert.deepEqual(migrateStudyState(structuredClone(migrated)), migrated);

  const completed = createState();
  completed.results[legacyDictationKey] = { answers: ids.map(id => ({ id, grade: 'correct' })), date: 100 };
  migrateStudyState(completed);
  assert.equal(completed.results[legacyDictationKey], undefined);
  for (const set of [first, second]) {
    assert.equal(completed.results[set.id].correct, 6);
    assert.deepEqual(completed.results[set.id].answers.map(answer => answer.id), set.cards.slice(0, 6).map(card => card.id));
  }
});

test('credit only unaided correct answers and retain a saved correction session', () => {
  const [set] = introCurriculum['2'].translationSets;
  const answers = set.cards.map(({ id }) => ({ id, grade: 'correct' }));
  answers[0].hint = true;
  answers[1].id = 'day1-actions-2';
  answers[2].grade = 'accent';
  answers[3].grade = 'skipped';
  const credited = correctActivityAnswers(set, { answers });
  assert.deepEqual(credited.map(({ id }) => id), [set.cards[1].id, ...set.cards.slice(4).map(({ id }) => id)]);
  const state = createState();
  const session = { ids: [answers[0].id, answers[2].id, answers[3].id], answers: [], credited, draft: 'Lavoro' };
  state.sessions[set.id] = session;
  state.results[set.id] = { answers };
  const baseAnswers = lessons[1].cards.map(({ id }) => ({ id, grade: 'correct' }));
  state.results['lesson-2'] = { answers: baseAnswers };
  assert.deepEqual(migrateStudyState(structuredClone(state)).sessions[set.id], {
    ...session, credited: [...credited, ...baseAnswers], fullTranslation: true,
  });
});

test('resume ordinary exercises after retiring the separate Ticino set', () => {
  const old = createState();
  const previous = { id: 'day1-actions-1', grade: 'correct', text: 'Lavoro a Roma' };
  old.sessions['day1-actions'] = {
    ids: [previous.id, 'day1-actions-2'], answers: [previous], draft: 'Vivo a Milano',
  };
  old.sessions['day1-ticino'] = { ids: ['ticino-7'], answers: [] };
  old.sessions.review = { ids: ['ticino-7', 'ticino-1'], answers: [], draft: 'Dov’è' };
  old.results['lesson-2'] = { answers: [{ id: '2-1-city', grade: 'correct' }] };
  old.review['ticino-residence'] = { due: 100, stage: 1, lastId: 'ticino-1' };
  old.review['ticino-errands'] = { due: 100, stage: 1, lastId: 'ticino-7' };
  const state = migrateStudyState(old);
  assert.equal(state.sessions['day1-ticino'], undefined);
  assert.deepEqual(state.sessions['day1-actions'].ids.slice(0, 2), [previous.id, 'day1-actions-2-chiasso']);
  assert.deepEqual(state.sessions['day1-actions'].answers, [previous]);
  assert.equal(state.sessions['day1-actions'].draft, '');
  assert.equal(state.sessions.review, undefined);
  assert.deepEqual(state.review, {});
});

test('merge old lesson two results and resume at the next retained combination', () => {
  const old = createState();
  const answer = id => ({ id, grade: 'correct' });
  const actionIds = Array.from({ length: 12 }, (_, index) => `day1-actions-${index + 1}`);
  actionIds[1] = 'day1-actions-2-chiasso';
  const combineIds = Array.from({ length: 12 }, (_, index) => `day1-combine-${index + 1}`);
  combineIds[0] = 'day1-combine-1-chiasso';
  combineIds[1] = 'day1-combine-2-chiasso';
  old.results['lesson-2'] = { answers: lessons[1].cards.map(({ id }) => answer(id)) };
  old.results['day1-actions'] = { answers: actionIds.map(answer), correct: 12, date: 100 };
  old.sessions['day1-combine'] = { ids: combineIds, answers: combineIds.slice(0, 2).map(answer), draft: 'Mi chiamo' };
  const halfway = migrateStudyState(structuredClone(old));
  const resumed = halfway.sessions['day1-actions'];
  assert.equal(resumed.ids.length, 12);
  assert.equal(resumed.answers.length, 10);
  assert.equal(resumed.ids[10], 'day1-combine-4');
  assert.deepEqual(resumed.credited, old.results['lesson-2'].answers);
  assert.equal(resumed.draft, '');
  assert.equal(halfway.sessions['day1-combine'], undefined);
  assert.deepEqual(migrateStudyState(halfway).sessions['day1-actions'], resumed);

  delete old.sessions['day1-combine'];
  old.results['day1-combine'] = { answers: combineIds.map(answer), correct: 12, date: 200 };
  const completed = migrateStudyState(old);
  assert.equal(completed.sessions['day1-actions'], undefined);
  assert.equal(completed.results['day1-actions'].correct, 12);
  assert.equal(completed.results['day1-actions'].answers.at(-1).id, 'day1-combine-7');
});

test('end an old review when its remaining prompt has no exact lesson match', () => {
  for (const [prior, active] of revisedCityIds) {
    assert.ok(!allCards.has(prior));
    assert.ok(allCards.has(active));
    assert.equal(skillByCard.get(prior), skillByCard.get(active));
  }
  const old = createState();
  const previous = { id: 'review-origin-1', grade: 'correct', text: 'Sono di Genova' };
  old.sessions.review = { ids: [previous.id, 'review-origin-2'], answers: [previous], draft: 'Sono di Firenze', hint: true };
  old.review['review-origin-2'] = { due: 100, stage: 0 };
  old.results['lesson-1'] = { answers: [{ id: '1-2', grade: 'correct' }] };
  old.attempts = { total: 1, correct: 1 };
  const state = migrateStudyState(old);
  assert.equal(state.sessions.review, undefined);
  assert.deepEqual(state.results.review.answers, [previous]);
  assert.deepEqual(state.attempts, { total: 1, correct: 1 });
  assert.deepEqual(reviewCards(state, 100), []);
});

test('only previously answered course phrases are eligible for review', () => {
  const state = createState();
  recordAttempt(state, { id: 'test-9', grade: 'incorrect' }, 100);
  recordAttempt(state, { id: '5-1', grade: 'incorrect' }, 100);
  recordAttempt(state, { id: '1-5', grade: 'incorrect' }, 100, { reviewing: true });
  assert.deepEqual(reviewCards(state, 100), []);

  recordAttempt(state, { id: 'day1-intro-5-chiasso', grade: 'incorrect' }, 110);
  const [item] = reviewCards(state, 110);
  assert.equal(item.card.id, 'day1-intro-5-chiasso');
  assert.equal(item.lessonId, '1');
  assert.equal(reviewCards(state, 110).length, 1);
  assert.equal(state.review.ability, undefined);
});

test('queue the exact missed checkpoint phrase for today and keep its normal review schedule', () => {
  const state = createState();
  const now = new Date(2026, 11, 15, 10).getTime();
  const [missed, solved] = lessons[3].cards;
  const answers = [{ id: missed.id, grade: 'incorrect' }, { id: solved.id, grade: 'correct' }];
  answers.forEach(attempt => recordAttempt(state, attempt, now));
  state.results[firstCheckpoint.id] = { answers, date: now };

  const restored = migrateStudyState(structuredClone(state));
  const items = reviewCards(restored, now);
  assert.equal(items.length, 1);
  assert.equal(items[0].card, missed);
  assert.equal(items[0].lessonId, '4');
  assert.equal(items[0].daysUntil, 0);
  assert.equal(items[0].ready, true);

  recordAttempt(restored, { id: missed.id, grade: 'correct' }, now + 10);
  assert.equal(reviewCards(restored, now + 10)[0].daysUntil, 0);
  recordAttempt(restored, { id: missed.id, grade: 'correct' }, now + 20, { reviewing: true });
  assert.equal(reviewCards(restored, now + 20)[0].daysUntil, 1);
  recordAttempt(restored, { id: missed.id, grade: 'skipped' }, now + 30);
  assert.equal(reviewCards(restored, now + 30)[0].ready, true);
});

test('remove unpracticed prompts and their feedback from saved review sessions', () => {
  const state = createState();
  const oldAnswer = { id: '5-1', grade: 'incorrect' };
  state.results['lesson-1'] = { answers: [{ id: '1-1', grade: 'incorrect' }] };
  state.results['lesson-5'] = { answers: [oldAnswer] };
  state.sessions.review = {
    ids: ['5-1', '5-4', '1-5', '1-1'], answers: [oldAnswer], feedback: oldAnswer, draft: 'So nuotare',
  };
  state.review.name = { due: 100, stage: 0, lastId: '1-1' };
  state.review.ability = { due: 100, stage: 0, lastId: '5-1' };
  const resumed = migrateStudyState(state).sessions.review;
  assert.deepEqual(resumed.ids, ['5-1', '1-1']);
  assert.deepEqual(resumed.answers, [oldAnswer]);
  assert.equal(resumed.feedback, null);
  assert.equal(resumed.draft, '');
  assert.deepEqual(reviewCards(state, 100).map(item => item.card.id), ['1-1']);
});

test('put a missed review phrase at the end of an open attempt without duplicating it on reload', () => {
  const state = createState();
  const id = '1-1';
  const next = '1-2';
  const wrong = { id, grade: 'incorrect' };
  recordAttempt(state, wrong, 100);
  recordAttempt(state, { id: next, grade: 'incorrect' }, 110);
  state.sessions.review = { mode: 'review', ids: [id, next], answers: [wrong], feedback: wrong };

  const migrated = migrateStudyState(state);
  assert.deepEqual(migrated.sessions.review.ids, [id, next, id]);
  assert.deepEqual(migrated.sessions.review.feedback, wrong);
  assert.deepEqual(migrateStudyState(structuredClone(migrated)).sessions.review.ids, [id, next, id]);

  const corrected = { id, grade: 'correct' };
  recordAttempt(migrated, { id: next, grade: 'correct' }, 120, { reviewing: true });
  recordAttempt(migrated, corrected, 130, { reviewing: true });
  migrated.sessions.review.answers.push({ id: next, grade: 'correct' }, corrected);
  migrated.sessions.review.feedback = corrected;
  assert.deepEqual(migrateStudyState(migrated).sessions.review.ids, [id, next, id]);
});

test('retry every unassisted miss after the full translation or dictation queue, including after reload', () => {
  const lesson = lessons[0];
  const sets = translationSetsForLesson(lesson);
  for (const set of [sets[0], introCurriculum[lesson.id].dictation]) {
    const state = createState();
    const session = { mode: set.mode ?? 'lesson', ids: set.cards.map(({ id }) => id), answers: [] };
    if (set === sets[0]) extendTranslationSession(state, sets, set.id, session);
    const firstPass = [...session.ids];
    assert.equal(firstPass.length, 18);
    const [wrong, helped, skipped] = firstPass;
    addSessionAnswer(session, { id: wrong, grade: 'incorrect' });
    addSessionAnswer(session, { id: helped, grade: 'correct', hint: true });
    addSessionAnswer(session, { id: skipped, grade: 'skipped' });
    state.sessions[set.id] = session;
    const resumed = migrateStudyState(structuredClone(state)).sessions[set.id];
    assert.deepEqual(resumed.ids, [...firstPass, wrong, helped, skipped]);

    for (const id of firstPass.slice(3)) addSessionAnswer(resumed, { id, grade: 'correct' });
    addSessionAnswer(resumed, { id: wrong, grade: 'accent' });
    assert.deepEqual(resumed.ids.slice(resumed.answers.length), [helped, skipped, wrong]);
    for (const id of [helped, skipped, wrong]) addSessionAnswer(resumed, { id, grade: 'correct' });
    assert.equal(resumed.answers.length, resumed.ids.length);
    const completedSets = set === sets[0] ? sets : [set];
    assert.deepEqual(completedSets.flatMap(item => correctActivityAnswers(item, resumed).map(({ id }) => id)), firstPass);
  }
});

test('sort reviews by local due date, lesson and due time', () => {
  const at = (date, hour) => new Date(2026, 11, date, hour).getTime();
  const entries = {
    contrast: { due: at(14, 18), lessonId: '2', stage: 0 },
    place: { due: at(15, 8), lessonId: '1', stage: 0 },
    name: { due: at(15, 7), lessonId: '1', stage: 0 },
    negative: { due: at(15, 9), lessonId: '1', stage: 0 },
    permission: { due: at(15, 6), lessonId: null, stage: 0 },
    origin: { due: at(16, 8), lessonId: '1', stage: 1 },
    likes: { due: at(16, 7), lessonId: '3', stage: 1 },
    present: { due: at(18, 8), lessonId: '1', stage: 2 },
  };
  const sorted = orderReviewCards(Object.entries(entries).map(([id, item]) => ({ id, ...item })), at(15, 8));
  assert.deepEqual(sorted.map(({ id }) => id),
    ['name', 'place', 'negative', 'contrast', 'permission', 'origin', 'likes', 'present']);
  assert.deepEqual(sorted.map(({ daysUntil }) => daysUntil), [0, 0, 0, 0, 0, 1, 1, 3]);
  assert.deepEqual(sorted.filter(item => item.ready).map(({ id }) => id), ['name', 'place', 'contrast', 'permission']);
});

test('keep the originating lesson for exact translation and dictation phrases', () => {
  const state = createState();
  const now = new Date(2026, 11, 15, 10).getTime();
  state.review['day1-intro-5'] = { due: now, stage: 0 };
  migrateReview(state);
  assert.deepEqual(state.review, {});

  recordAttempt(state, { id: 'day1-actions-2-chiasso', grade: 'incorrect' }, now);
  recordAttempt(state, { id: 'day1-dictation-2', grade: 'incorrect' }, now);
  recordAttempt(state, { id: 'day1-actions-2-chiasso', grade: 'correct' }, now + 40, { reviewing: true });
  const restored = migrateStudyState(structuredClone(state));
  const items = reviewCards(restored, now + 40);
  assert.deepEqual(items.map(({ id, lessonId, daysUntil }) => [id, lessonId, daysUntil]),
    [['1-2', '1', 0], ['day1-actions-2-chiasso', '2', 1]]);
});

test('repeat the same mistaken phrase through its schedule, even when similar phrases were studied', () => {
  const state = createState();
  const now = 1700000000000;
  const day = 86400000;
  state.results['lesson-2'] = { answers: [{ id: '2-4' }, { id: '2-6' }] };
  migrateStudyState(state);
  recordAttempt(state, { id: '2-4', grade: 'incorrect' }, now);
  for (const days of [0, 1, 4, 11, 25, 55]) {
    const due = now + days * day;
    const [review] = reviewCards(state, due);
    assert.equal(review.due, due);
    assert.ok(review.ready);
    assert.equal(review.card.id, '2-4');
    recordAttempt(state, { id: review.card.id, grade: 'correct' }, due, { reviewing: true });
    if (due === now) {
      const [next] = reviewCards(state, now + 1);
      assert.equal(next.due, now + day);
      recordAttempt(state, { id: next.card.id, grade: 'correct' }, now + 1, { reviewing: true });
      assert.equal(reviewCards(state, now + 1)[0].due, now + day);
    }
  }
  assert.deepEqual(reviewCards(state), []);
});

test('preserve a scheduled seven-day review and restart after a later miss', () => {
  const state = createState();
  const due = 1700000000000;
  const day = 86400000;
  recordAttempt(state, { id: '1-1', grade: 'incorrect' }, due - 7 * day);
  state.review['1-1'] = { stage: 3, due };
  delete state.study;
  migrateStudyState(state);
  assert.deepEqual(state.review['1-1'], { stage: 3, due });
  const answer = { id: '1-1', grade: 'correct' };
  recordAttempt(state, answer, due + day, { reviewing: true });
  migrateStudyState(state);
  assert.deepEqual(state.review['1-1'], { stage: 4, due: due + 15 * day });
  recordAttempt(state, { ...answer, hint: true }, due + 15 * day, { reviewing: true });
  assert.deepEqual(state.review['1-1'], { stage: 0, due: due + 15 * day });
});

test('count distinct main word forms across unaided lesson translations and dictation', () => {
  const state = createState();
  const correct = { grade: 'correct', id: '1-1', input: 'Io mi chiamo Luca.' };
  recordAttempt(state, correct);
  recordAttempt(state, { ...correct, id: lessonCurriculum['1'].dictation.cards[0].id });
  recordAttempt(state, { ...correct, id: '1-2', hint: true });
  recordAttempt(state, { ...correct, id: '1-2', late: true });
  recordAttempt(state, { id: '1-2', grade: 'incorrect' });
  recordAttempt(state, { ...correct, id: '1-2' }, Date.now(), { reviewing: true });
  recordAttempt(state, { ...correct, id: '1-2' }, Date.now(), { checkpoint: true });
  assert.equal(studyOverview(state).forms, 2); // mi, chiamo
  recordAttempt(state, { ...correct, id: lessonCurriculum['1'].dictation.cards[1].id });
  assert.equal(studyOverview(state).forms, 4); // sono, di
  recordAttempt(state, { ...correct, id: '1-3' });
  recordAttempt(state, { ...correct, id: '1-4' });
  assert.equal(studyOverview(state).forms, 8); // parlo, russo, e, italiano
});

test('restore dated results and lesson words once without inventing earlier study time', () => {
  const state = createState();
  delete state.study;
  const today = new Date(2026, 2, 30, 12).getTime();
  const correct = { id: '1-1', grade: 'correct' };
  state.results['lesson-1'] = { date: new Date(2026, 2, 28, 12).getTime(), answers: [correct] };
  state.results.review = { date: new Date(2026, 2, 29, 12).getTime(), answers: [{ ...correct, id: '1-2' }] };
  migrateStudyState(state);
  assert.deepEqual(studyOverview(state, today), { forms: 2, total: 0, today: 0, streak: 2 });
  delete state.results['lesson-1'];
  recordAttempt(state, { id: '1-3', grade: 'incorrect' }, today);
  assert.equal(studyOverview(migrateStudyState(state), today).streak, 3);
  assert.equal(studyOverview(state, today).forms, 2);
  assert.equal(studyOverview(state, new Date(2026, 3, 1)).streak, 0);
});

test('split activity at local midnight and aggregate daily and monthly totals', () => {
  const state = createState();
  const midnight = new Date(2024, 0, 1).getTime();
  assert.equal(studyDateKey(midnight - 1), '2023-12-31');
  addStudyTime(state, midnight - 60_000, midnight + 59_000);
  assert.deepEqual(studyOverview(state, midnight + 59_000), { total: 119_000, today: 59_000, streak: 1, forms: 0 });
  addStudyTime(state, midnight + 59_000, midnight + 60_000);
  assert.equal(studyOverview(state, midnight + 60_000).streak, 2);
  const march = new Date(2024, 2, 1).getTime();
  addStudyTime(state, march - 10_000, march + 20_000);
  assert.equal(studySeries(state, 2024, 1).length, 29);
  assert.equal(studySeries(state, 2024, 1)[28], 10_000);
  assert.equal(studySeries(state, 2023)[11], 60_000);
  assert.deepEqual(studySeries(state, 2024).slice(0, 3), [60_000, 10_000, 20_000]);
});

test('track two wrong phrases on the same rule independently', () => {
  const state = createState();
  const now = 1700000000000;
  const day = 86400000;
  recordAttempt(state, { id: '2-4', grade: 'incorrect' }, now);
  recordAttempt(state, { id: '2-6', grade: 'correct', hint: true }, now + 10);
  recordAttempt(state, { id: '2-4', grade: 'correct' }, now + 20, { reviewing: true });
  recordAttempt(state, { id: 'test-4', grade: 'incorrect' }, now + 30);
  assert.deepEqual(reviewCards(state, now + 30).map(({ id, due }) => [id, due]),
    [['2-6', now + 10], ['2-4', now + 20 + day]]);
  recordAttempt(state, { id: '2-6', grade: 'incorrect' }, now + 40, { reviewing: true });
  assert.deepEqual(state.review['2-4'], { stage: 1, due: now + 20 + day });
  assert.deepEqual(state.review['2-6'], { stage: 0, due: now + 40 });
});

test('fixing an answer inside a lesson leaves the first review due today', () => {
  const state = createState();
  const now = new Date(2026, 11, 16, 10).getTime();
  const day = 24 * 60 * 60 * 1000;
  const id = '1-1';

  recordAttempt(state, { id, grade: 'incorrect' }, now);
  recordAttempt(state, { id, grade: 'correct' }, now + 10);
  recordAttempt(state, { id: 'day1-dictation-1', grade: 'correct' }, now + 20);
  assert.deepEqual(state.review[id], { stage: 0, due: now });
  assert.equal(reviewCards(state, now + 20)[0].ready, true);

  recordAttempt(state, { id, grade: 'correct' }, now + 30, { reviewing: true });
  assert.deepEqual(state.review[id], { stage: 1, due: now + 30 + day });
  assert.equal(reviewCards(state, now + 30)[0].daysUntil, 1);
  recordAttempt(state, { id, grade: 'correct' }, now + day + 40);
  assert.deepEqual(state.review[id], { stage: 1, due: now + 30 + day });
});

test('restore today for a legacy lesson correction while preserving confirmed reviews', () => {
  const old = createState();
  delete old.reviewScheduleVersion;
  const now = new Date(2026, 11, 16, 10).getTime();
  const day = 24 * 60 * 60 * 1000;
  old.practicedLessonCards = { '1-1': true, '1-2': true, '2-4': true };
  old.review = {
    '1-1': { stage: 1, due: now + day },
    '1-2': { stage: 1, due: now - 100 + day },
    '2-4': { stage: 1, due: now + day },
  };
  old.results.review = { date: now - 50, answers: [{ id: '1-2', grade: 'correct' }] };
  old.sessions.review = {
    ids: ['2-4', '1-1'], answers: [{ id: '2-4', grade: 'correct' }],
  };

  const restored = migrateStudyState(old);
  assert.deepEqual(restored.review['1-1'], { stage: 0, due: now });
  assert.deepEqual(restored.review['1-2'], { stage: 1, due: now - 100 + day });
  assert.deepEqual(restored.review['2-4'], { stage: 1, due: now + day });

  recordAttempt(restored, { id: '1-1', grade: 'correct' }, now + 60, { reviewing: true });
  const reloaded = migrateStudyState(structuredClone(restored));
  assert.deepEqual(reloaded.review['1-1'], { stage: 1, due: now + 60 + day });
});

test('keep legacy per-phrase schedules separate', () => {
  const old = createState();
  old.review['2-4'] = { due: 200, stage: 2 };
  old.review['2-6'] = { due: 100, stage: 0 };
  old.attempts = { total: 11, correct: 9 };
  old.results['lesson-2'] = { answers: [{ id: '2-4', grade: 'correct' }, { id: '2-6', grade: 'incorrect' }] };
  old.sessions['lesson-2'] = { ids: ['2-4'] };
  const state = migrateStudyState(old);
  const [item] = reviewCards(state, 100);
  assert.equal(reviewCards(state).length, 2);
  assert.equal(item.stage, 0);
  assert.equal(item.id, '2-6');
  assert.ok(item.ready);
  assert.equal(item.card.id, '2-6');
  assert.deepEqual(state.attempts, { total: 11, correct: 9 });
  const allIds = translationSetsForLesson(lessons[1]).flatMap(set => set.cards.map(({ id }) => id));
  assert.deepEqual(state.sessions['lesson-2'].ids, ['2-4', ...allIds.filter(id => id !== '2-4')]);
  const migrated = structuredClone(state.review);
  assert.deepEqual(migrateReview(state).review, migrated);
});

test('recover verifiable older mistakes without using a rotated successful phrase', () => {
  const old = createState();
  old.review.negative = { due: 100, stage: 2, lastId: '2-6', seen: ['2-4', 'day1-actions-4', '2-6'] };
  old.results['lesson-2'] = { answers: [{ id: '2-4', grade: 'correct' }, { id: '2-6', grade: 'correct' }] };
  old.results['day1-actions'] = { answers: [{ id: 'day1-actions-4', grade: 'incorrect' }] };
  const state = migrateStudyState(old);
  const items = reviewCards(state, 100);
  assert.deepEqual(items.map(({ id, stage }) => [id, stage]), [['2-4', 2], ['day1-actions-4', 2]]);
  assert.equal(state.review['2-6'], undefined);
  const migrated = structuredClone(state.review);
  assert.deepEqual(migrateReview(state).review, migrated);
});

test('compare the closest answer and highlight the specific errors', () => {
  const coffee = allCards.get('4-2');
  assert.equal(gradeAnswer('Un caffè, per favore!', coffee.answers), 'correct');
  const polite = explainAnswer('Voglio un caffè', coffee, 'incorrect');
  assert.match(polite.message, /polite/);
  const accent = explainAnswer('Vorrei un caffe', coffee, 'accent');
  assert.match(accent.message, /caffè/);
  assert.deepEqual(accent.expectedParts.filter(part => part.changed).map(part => part.text), ['caffè']);
  assert.match(explainAnswer('Mi piace questi libri', allCards.get('3-3'), 'incorrect').message, /plural/);
  assert.match(explainAnswer('Parlo inglese', allCards.get('2-4'), 'incorrect').message, /non/);
});
