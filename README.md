# Monte Brè · Italian for English speakers

Monte Brè is a desktop web app for learning Italian from scratch through A2 practice. Work through **120 lessons and 30 checkpoints** with English explanations and Italian audio. Learn to introduce yourself, buy a train ticket in Chiasso, arrange a repair or talk through a job interview.

[Quick start](#quick-start) · [How to study](#how-to-study) · [Course outline](#course-outline) · [Development](#development) · [Licensing](#licensing)

![Monte Brè in dark mode showing an Italian introduction, English translations and audio controls](docs/lesson.png)

## Quick start

Install [Node.js 24 or later](https://nodejs.org/). Monte Brè uses only built-in Node.js modules and browser APIs. You can skip `npm install`.

**Windows** — Choose **Code → Download ZIP** on GitHub, extract the archive and double-click **Start Monte Bre.cmd**. Keep the server window open while studying.

**Terminal** — On Windows, macOS or Linux, run these commands with Git installed.

```sh
git clone https://github.com/ProgMachineProg/italian-in-1-month.git
cd italian-in-1-month
npm start
```

Open [http://127.0.0.1:4174](http://127.0.0.1:4174/) in a desktop browser. Press **Ctrl+C** in the terminal to stop the server.

## How to study

**30-day plan.** With four hours of focused study each day, you can finish the entire course in a month. Aim for four lessons and one checkpoint a day, with time for review.

1. **Learn** a pattern from short examples. Play the Italian aloud and repeat it.
2. **Translate** from English into Italian. The first 28 teaching lessons (through lesson 34) have six model sentences and 44 practice phrases each. Later lessons have six model sentences and 12 practice phrases each.
3. **Dictation** uses the same phrases, shuffled in the first seven blocks. Listen, type what you hear and press **F2** to replay. Completing the dictation finishes the lesson.

**Checkpoints** follow every four lessons.

- **Checkpoints 1–7 (lessons 5, 10, 15, 20, 25, 30 and 35)** each draw 25 different phrases from each of the four preceding lessons. Translate 50 phrases. Score **42/50** or better to unlock dictation on 50 others. A lower score ends the attempt and sends missed translations to Review. Dictation also requires **42/50**. Audio starts automatically. Press **F2** to replay. Both parts allow **20 seconds per phrase**.
- **Checkpoints 8–30** mix nine translations from each of the four preceding lessons. You have **15 seconds per phrase** and need **31/36**.

You can finish typing after the timer reaches zero, but the answer earns no points. Leaving or refreshing resets the attempt. When you finish, missed and late phrases go into Review.

Coming back to an older save? Previously unlocked lessons stay accessible. Progress counts translations and dictations separately. Choose **Practice new phrases** to finish the added material. A lesson counts as complete after the explanation and both full sets. A previous 36-phrase checkpoint result stays visible until you take the new checkpoint.

**Review** brings back the exact phrases you missed. In translation and dictation, mistakes and hints also send the phrase to the end of the current queue. Fixing it in the lesson keeps it on today's review list. Each correct answer without help in scheduled review sets the next interval to **1, 3, 7, 14, then 30 days**. Answer correctly at the end of the 30-day interval to finish. A mistake or hint restarts the sequence and brings the phrase back at the end of the round.

**Progress** shows your study time, current streak and Italian word forms learned. Press **D** for days in a month or **M** for months in a year. Use **U** and **O** to move between periods.

- A correct, unaided translation or dictation adds the word forms from the main Italian answer. *Vivo* and *vivi* count separately. Repeated words, names and alternative answers add no extra forms.
- Study time pauses outside lessons and exercises, when the window loses focus, or after one minute without interaction. Earlier versions did not record time.
- Answer a question or study for one minute to count a day towards your streak. Older saves contribute word forms from recorded answers and study days from dated results.

### Keyboard shortcuts

On **Lessons**, press **/** to search by number, title or Italian expression. **Enter** opens the first unlocked match. **Esc** clears the search and returns to the current lesson. **Progress** groups your results by course stage.

Press the key shown on a button to use it. **L**, **R** and **P** open Lessons, Review and Progress. **N** opens the next available lesson or moves forward, **S** starts practice and **B** goes back. The numbered keys open unlocked lesson steps. Press two-letter labels in sequence (for example, **J** then **A**). Letter and number shortcuts are suspended while typing. Use the displayed **Alt** combinations there.

Open **Shortcuts** in the top bar with **Alt + /**, even while typing. You can also press **?** outside text fields.

| Key | Action |
| --- | --- |
| Alt + 1 / 2 / 3 | Open Lessons, Review or Progress |
| Alt + 4 | Switch theme |
| Tab / Shift+Tab | Move between controls |
| ↑ / ↓ | Move between items outside text fields |
| ← / → | Switch between unlocked lesson steps outside text fields |
| Enter | Open a task, submit an answer or continue |
| Ctrl + Enter | Advance when the step is ready |
| F2 | Play the selected audio or repeat a dictation prompt |
| F8 | Cycle the accent on the vowel before the cursor, for example e → è → é → e |
| Alt + H / O | Request a hint or check a spoken answer when available |
| Alt + S | Reveal the dictation text or skip a checkpoint question. This counts as a miss |
| Alt + C | Open the cancel attempt dialog for translation or dictation |
| Esc | Stop playback, close an open panel or go back |

The checkpoint timer keeps running while a dialog is open.

### Audio and saved progress

- Audio uses the browser’s speech synthesis. If playback is silent, check that your system has an Italian voice available and reload the page.
- Progress, draft answers and theme settings live in your browser’s local storage. Use the same browser profile and address each time. Switching between `localhost` and `127.0.0.1`, changing the port or opening the standalone file uses separate storage.
- **Progress → Start over** keeps a local backup. **Restore previous progress** brings it back. Clearing site data removes both the progress and the backup.

## Course outline

The six stages cover beginner Italian through A2 practice. Finishing the course does not certify a CEFR level.

<details>
<summary>View all 30 blocks</summary>

| Lessons | Topics | Checkpoint |
| --- | --- | --- |
| 1–4 | Introducing yourself, daily activities, likes and requests | 5 |
| 6–9 | Greetings, names, occupations and polite conversation | 10 |
| 11–14 | Numbers, age, contact details and family | 15 |
| 16–19 | Objects, articles, plurals and nearby places | 20 |
| 21–24 | Everyday verbs, reading, understanding and possession | 25 |
| 26–29 | Telling the time, dates, daily routines and habits | 30 |
| 31–34 | Destinations, journeys, landmarks and directions | 35 |
| 36–39 | Prices in Swiss francs, groceries, quantities and payment | 40 |
| 41–44 | Skills and possibilities, obligations, asking for help, reasons and results | 45 |
| 46–49 | Café orders, restaurant bookings, invitations and making plans | 50 |
| 51–54 | Talking about yesterday, regular and irregular past participles, past questions | 55 |
| 56–59 | Travel with essere, gender and number agreement, weekend stories | 60 |
| 61–64 | Describing a flat, finding objects, ownership and rental listings | 65 |
| 66–69 | Clothing, colour, size, choosing items and trying them on | 70 |
| 71–74 | Explaining symptoms, asking a pharmacist and booking an appointment | 75 |
| 76–79 | Weather, plans, the simple future and real conditions with se | 80 |
| 81–84 | Tickets, station announcements, missed connections and directions | 85 |
| 86–89 | Phone calls, checking details, relaying information and sending messages | 90 |
| 91–94 | Forms, municipal offices, postal services and formal emails | 95 |
| 96–99 | Jobs, shifts, instructions, asking for help and agreeing on deadlines | 100 |
| 101–104 | Past routines, childhood memories and the difference between background and events | 105 |
| 106–109 | Comparing options, expressing a preference and agreeing or disagreeing | 110 |
| 111–114 | Actions in progress, recent events, duration and short replies | 115 |
| 116–119 | Referring to places, quantities and recipients, and talking about a morning routine | 120 |
| 121–124 | Describing people and places, explaining reasons and telling a story | 125 |
| 126–129 | Reporting faults, arranging repairs, returning purchases and finding lost property | 130 |
| 131–134 | Meeting neighbours, sharing interests, inviting friends and changing plans | 135 |
| 136–139 | Banking vocabulary, invoices, local notices and requests for information | 140 |
| 141–144 | Work experience, skills, a short interview and personal goals | 145 |
| 146–149 | Life in Chiasso, time frames, spontaneous replies and everyday decisions | 150 · A2 final |

</details>

## Development

| Command | Purpose |
| --- | --- |
| `npm start` | Serve the app on the loopback address, using port 4174 by default |
| `npm test` | Run the course, grading, review and progression tests |
| `npm run build` | Generate a standalone `Monte-Bre.html` file that you can open directly |

The server reads the `PORT` environment variable. The Windows launcher always uses 4174. If another Monte Brè window is already serving that address, open the link above.

Course content lives in [course.mjs](course.mjs). [practice.mjs](practice.mjs) indexes the exercises, [study.mjs](study.mjs) handles grading and progression, and [app.mjs](app.mjs) renders the interface. Keep existing lesson and card IDs stable so saved progress still maps to the right exercises.

Run the tests and build before submitting changes. GitHub Actions runs both checks on pushes and pull requests.

## Licensing

Monte Brè uses [separate licenses for software and course materials](LICENSE). In `course.mjs`, the functions and the lesson content have different terms.

| Material | License | What you can do |
| --- | --- | --- |
| Application code and technical documentation | [MIT](LICENSES/MIT.txt) | Use, modify and distribute the software, including commercially. Keep the copyright and permission notice. |
| Lessons, explanations, exercises, translations, dialogues and checkpoints | [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.txt) | Share and adapt the materials for noncommercial purposes. Credit the creator, link to the license, indicate changes and share adaptations under the same or permitted compatible terms. |

You can reuse the software in a paid app with your own lessons. To include Monte Brè’s protected course materials commercially, obtain separate permission from the rights holder.

Suggested credit for an unmodified copy of the course materials

> [Monte Brè · Italian for English speakers](https://github.com/ProgMachineProg/italian-in-1-month) © 2026 ProgMachineProg. Course materials licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
