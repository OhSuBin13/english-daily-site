# English Daily Site

A local Vite + React + TypeScript app for daily English speaking and vocabulary
practice. Lessons are static JSON files, so the site does not need a backend or
external API.

## Features

- Shows the lesson for today when available, otherwise the latest lesson.
- Archives lessons by date.
- Filters by topic, vocabulary search, and difficulty.
- Saves studied status and completion checklist progress in `localStorage`.
- Includes warm-up questions, speaking drills, shadowing, monologue practice,
  role-play, vocabulary, chunks, pronunciation notes, mini quiz, and review items.
- Uses the browser Web Speech API for optional English text-to-speech when
  supported.

## Running locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Structure

```text
english-daily-site/
  index.html
  package.json
  src/
    App.tsx
    main.tsx
    styles.css
    data/
      lessons/
        2026-06-23.json
      index.ts
  tests/
    lesson-data.test.mjs
  AGENTS.md
  README.md
```

## Adding a lesson

Create a new file at `src/data/lessons/YYYY-MM-DD.json` using the same structured
fields as the existing lesson. Keep examples practical and include Korean
explanations for common mistakes or usage nuance.
