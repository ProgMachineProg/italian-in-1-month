import { archivedCheckpointGroups, courseCards, courseLessons, lessonCurriculum } from './course.mjs';

export const revisedCityIds = new Map([
  ['1-6', '1-6-city'], ['2-1', '2-1-city'],
  ['day1-intro-5', 'day1-intro-5-chiasso'], ['day1-actions-2', 'day1-actions-2-chiasso'],
]);

const groups = [
  ['name', 'Introductions', ['1-1', '1-5']],
  ['origin', 'Where you’re from', ['1-2', '1-6-city']],
  ['languages', 'Languages you speak', ['1-3', '1-4']],
  ['present', 'First-person verbs', ['2-2', '2-5']],
  ['place', 'Prepositions for cities and countries', ['2-1-city', '2-3']],
  ['negative', 'Negatives with non', ['2-4', '2-6', '3-4', '4-5']],
  ['likes', 'Mi piace for one thing or an activity', ['3-1', '3-2', '3-5', '3-6']],
  ['plural-likes', 'Mi piacciono for several things', ['3-3']],
  ['want', 'Saying what you want with voglio', ['4-1', '4-3']],
  ['would', 'Polite requests with vorrei', ['4-2', '4-4', '4-6']],
  ...courseLessons.slice(4).map(lesson => [`topic-${lesson.id}`, lesson.title, lesson.cards.map(card => card.id)]),
];

export const skillById = new Map(groups.map(([id, title]) => [id, { id, title }]));
export const skillByCard = new Map(groups.flatMap(([id, , ids]) => ids.map(card => [card, skillById.get(id)])));
const lessonPracticeCards = Object.values(lessonCurriculum)
  .flatMap(({ translationSets, dictation }) => [...translationSets, dictation])
  .flatMap(set => set.cards);
for (const card of [...lessonPracticeCards, ...archivedCheckpointGroups.flat()]) {
  skillByCard.set(card.id, skillByCard.get(card.sourceId));
}
for (const [oldId, newId] of revisedCityIds) skillByCard.set(oldId, skillByCard.get(newId));
export const allCards = new Map([...courseCards, ...lessonPracticeCards.map(card => [card.id, card])]);
