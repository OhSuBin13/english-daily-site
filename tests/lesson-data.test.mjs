import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const lessonsDir = path.join(process.cwd(), "src", "data", "lessons");
const today = "2026-06-23";

const requiredTopLevelFields = [
  "date",
  "title",
  "level",
  "topic",
  "estimatedMinutes",
  "warmupQuestions",
  "speakingDrills",
  "shadowingScript",
  "monologuePrompt",
  "roleplay",
  "vocabulary",
  "collocations",
  "pronunciation",
  "miniQuiz",
  "reviewPlan",
  "completionChecklist",
];

async function readLessons() {
  const filenames = (await readdir(lessonsDir))
    .filter((filename) => filename.endsWith(".json"))
    .sort();

  return Promise.all(
    filenames.map(async (filename) => {
      const raw = await readFile(path.join(lessonsDir, filename), "utf8");
      return { filename, lesson: JSON.parse(raw) };
    }),
  );
}

describe("lesson JSON data", () => {
  it("includes today's lesson under src/data/lessons/YYYY-MM-DD.json", async () => {
    const lessons = await readLessons();
    const todayLesson = lessons.find(({ filename }) => filename === `${today}.json`);

    assert.ok(todayLesson, `expected ${today}.json to exist`);
    assert.equal(todayLesson.lesson.date, today);
  });

  it("matches the required daily lesson contract", async () => {
    const lessons = await readLessons();

    assert.ok(lessons.length > 0, "expected at least one lesson");

    for (const { filename, lesson } of lessons) {
      for (const field of requiredTopLevelFields) {
        assert.ok(field in lesson, `${filename} missing ${field}`);
      }

      assert.match(lesson.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(`${lesson.date}.json`, filename);
      assert.equal(typeof lesson.title, "string");
      assert.equal(typeof lesson.level, "string");
      assert.equal(typeof lesson.topic, "string");
      assert.equal(typeof lesson.estimatedMinutes, "number");
      assert.ok(Array.isArray(lesson.warmupQuestions));
      assert.ok(Array.isArray(lesson.speakingDrills));
      assert.equal(typeof lesson.shadowingScript, "object");
      assert.equal(typeof lesson.monologuePrompt, "object");
      assert.equal(typeof lesson.roleplay, "object");
      assert.ok(Array.isArray(lesson.vocabulary));
      assert.ok(Array.isArray(lesson.collocations));
      assert.ok(Array.isArray(lesson.pronunciation));
      assert.equal(typeof lesson.miniQuiz, "object");
      assert.ok(Array.isArray(lesson.reviewPlan));
      assert.ok(Array.isArray(lesson.completionChecklist));

      for (const vocab of lesson.vocabulary) {
        assert.equal(typeof vocab.term, "string", `${filename} vocab term`);
        assert.equal(typeof vocab.meaningKo, "string", `${filename} vocab meaningKo`);
        assert.ok(Array.isArray(vocab.examples), `${filename} vocab examples`);
        assert.ok(vocab.examples.length > 0, `${filename} vocab examples not empty`);
      }
    }
  });
});
