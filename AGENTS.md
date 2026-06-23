# English Daily Site Agent Instructions

This repository is a personal daily English learning website.

Primary task:
- Add one daily English speaking/vocabulary lesson as structured JSON.
- Keep the website stable.
- Prefer content additions over broad code changes.

User profile:
- Korean native speaker.
- Intermediate English learner.
- Wants practical speaking fluency and vocabulary.
- Likes precise, high-signal material.
- Avoid childish examples and generic textbook filler.

Content principles:
- Prioritize spoken English chunks, collocations, sentence frames, and practical usage.
- Every vocabulary item must include natural example sentences.
- Include common Korean-speaker mistakes.
- Include active speaking tasks, not just reading.
- Use spaced repetition from previous lessons when possible.
- Avoid obscure vocabulary unless the topic demands it.

Engineering principles:
- Do not rewrite the whole app for daily content updates.
- Do not add a backend.
- Do not add external APIs unless explicitly requested.
- Keep data under `src/data/lessons/YYYY-MM-DD.json`.
- Preserve backward compatibility with previous lesson JSON files.
- Run build/typecheck after changes when feasible.

Definition of done:
- Today’s lesson exists.
- The site can display it.
- Previous lessons are not broken.
- Validation was attempted and reported.