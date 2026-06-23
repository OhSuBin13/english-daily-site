import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  findLessonByDate,
  getLevels,
  getTopics,
  latestLesson,
  lessons,
  type Lesson,
} from "./data";

const studiedStorageKey = "english-daily:studied";
const checklistsStorageKey = "english-daily:checklists";

function getLocalDateString(date = new Date()) {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

const todayDate = getLocalDateString();

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function useStudiedDates() {
  const [studiedDates, setStudiedDates] = useState<Record<string, boolean>>(() =>
    readJsonStorage(studiedStorageKey, {}),
  );

  useEffect(() => {
    writeJsonStorage(studiedStorageKey, studiedDates);
  }, [studiedDates]);

  return {
    studiedDates,
    toggleStudied(date: string) {
      setStudiedDates((current) => ({ ...current, [date]: !current[date] }));
    },
  };
}

function useChecklist(date: string) {
  const [checklistsByDate, setChecklistsByDate] = useState<
    Record<string, Record<number, boolean>>
  >(() =>
    readJsonStorage<Record<string, Record<number, boolean>>>(
      checklistsStorageKey,
      {},
    ),
  );

  useEffect(() => {
    writeJsonStorage(checklistsStorageKey, checklistsByDate);
  }, [checklistsByDate]);

  return {
    checkedItems: checklistsByDate[date] ?? {},
    toggleItem(index: number) {
      setChecklistsByDate((current) => {
        const lessonItems = current[date] ?? {};
        return {
          ...current,
          [date]: { ...lessonItems, [index]: !lessonItems[index] },
        };
      });
    },
  };
}

function useSpeakingTimer() {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;

    const timerId = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timerId);
          setRunning(false);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [running]);

  return {
    secondsLeft,
    running,
    start() {
      setSecondsLeft(60);
      setRunning(true);
    },
    reset() {
      setSecondsLeft(60);
      setRunning(false);
    },
  };
}

function useSpeech() {
  const [available] = useState(
    () => "speechSynthesis" in window && "SpeechSynthesisUtterance" in window,
  );

  return {
    available,
    speak(text: string) {
      if (!available) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
    },
  };
}

function textForSearch(lesson: Lesson) {
  return [
    lesson.title,
    lesson.topic,
    lesson.level,
    ...lesson.vocabulary.map((item) => item.term),
    ...lesson.vocabulary.map((item) => item.meaningKo),
    ...lesson.collocations.map((item) => item.chunk),
  ]
    .join(" ")
    .toLowerCase();
}

function KoreanText({
  visible,
  children,
}: {
  visible: boolean;
  children?: string;
}) {
  if (!visible || !children) return null;
  return <p className="korean">{children}</p>;
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="lesson-section" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}

export default function App() {
  const { studiedDates, toggleStudied } = useStudiedDates();
  const timer = useSpeakingTimer();
  const speech = useSpeech();
  const topics = useMemo(() => getTopics(), []);
  const levels = useMemo(() => getLevels(), []);
  const initialLesson = findLessonByDate(todayDate) ?? latestLesson;

  const [selectedDate, setSelectedDate] = useState(initialLesson.date);
  const [showKorean, setShowKorean] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");

  const selectedLesson = findLessonByDate(selectedDate) ?? latestLesson;
  const checklist = useChecklist(selectedLesson.date);

  const filteredLessons = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return lessons.filter((lesson) => {
      const matchesTopic = topicFilter === "all" || lesson.topic === topicFilter;
      const matchesLevel = levelFilter === "all" || lesson.level === levelFilter;
      const matchesSearch =
        normalizedQuery.length === 0 || textForSearch(lesson).includes(normalizedQuery);

      return matchesTopic && matchesLevel && matchesSearch;
    });
  }, [levelFilter, searchQuery, topicFilter]);

  const completionCount = selectedLesson.completionChecklist.filter(
    (_, index) => checklist.checkedItems[index],
  ).length;
  const isStudied = Boolean(studiedDates[selectedLesson.date]);
  const scriptText = selectedLesson.shadowingScript.lines
    .map((line) => line.text)
    .join(" ");

  return (
    <div className="app-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">Daily speaking and vocabulary</p>
          <h1>English Daily</h1>
          <p className="site-subtitle">
            Practical English drills for intermediate Korean speakers.
          </p>
        </div>
        <div className="today-panel" aria-label="Today's lesson summary">
          <span>{selectedLesson.date === todayDate ? "Today" : "Latest"}</span>
          <strong>{selectedLesson.estimatedMinutes} min</strong>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar" aria-label="Lesson archive and filters">
          <div className="filter-group">
            <label htmlFor="lesson-search">Search topic or vocabulary</label>
            <input
              id="lesson-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="push back, work, concern..."
            />
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <label htmlFor="topic-filter">Topic</label>
              <select
                id="topic-filter"
                value={topicFilter}
                onChange={(event) => setTopicFilter(event.target.value)}
              >
                <option value="all">All topics</option>
                {topics.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="level-filter">Difficulty</label>
              <select
                id="level-filter"
                value={levelFilter}
                onChange={(event) => setLevelFilter(event.target.value)}
              >
                <option value="all">All levels</option>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav aria-label="Lesson archive" className="archive">
            <h2>Archive</h2>
            {filteredLessons.length === 0 ? (
              <p className="empty">No lessons match these filters.</p>
            ) : (
              <ol>
                {filteredLessons.map((lesson) => (
                  <li key={lesson.date}>
                    <button
                      type="button"
                      className={lesson.date === selectedLesson.date ? "active" : ""}
                      onClick={() => setSelectedDate(lesson.date)}
                      aria-current={lesson.date === selectedLesson.date ? "page" : undefined}
                    >
                      <span>{lesson.date}</span>
                      <strong>{lesson.title}</strong>
                      <small>
                        {lesson.topic} · {lesson.level}
                      </small>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </nav>
        </aside>

        <main className="lesson">
          <article>
            <div className="lesson-hero">
              <div>
                <p className="eyebrow">{selectedLesson.topic}</p>
                <h2>{selectedLesson.title}</h2>
                <p>
                  {selectedLesson.level} · {selectedLesson.estimatedMinutes} minutes
                </p>
              </div>
              <div className="hero-actions" aria-label="Lesson actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => toggleStudied(selectedLesson.date)}
                >
                  {isStudied ? "Studied" : "Mark as studied"}
                </button>
                <button type="button" onClick={() => setShowKorean((current) => !current)}>
                  {showKorean ? "Hide Korean explanation" : "Show Korean explanation"}
                </button>
              </div>
            </div>

            <div className="status-strip" aria-label="Practice status">
              <span>{completionCount} checklist items done</span>
              <span>{isStudied ? "Marked as studied" : "Not marked studied"}</span>
              <span>
                {speech.available ? "Text-to-speech available" : "Text-to-speech unavailable"}
              </span>
            </div>

            <Section id="warmup" title="Warm-up Question">
              <div className="stack">
                {selectedLesson.warmupQuestions.map((item) => (
                  <div className="practice-item" key={item.question}>
                    <p className="prompt">{item.question}</p>
                    <KoreanText visible={showKorean}>{item.koreanHint}</KoreanText>
                    <p className="example">Sample: {item.sampleAnswer}</p>
                    <KoreanText visible={showKorean}>{item.commonMistake}</KoreanText>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="drill" title="Speaking Drill">
              <div className="stack">
                {selectedLesson.speakingDrills.map((drill) => (
                  <div className="practice-item" key={drill.pattern}>
                    <div className="item-heading">
                      <h3>{drill.pattern}</h3>
                      <button
                        type="button"
                        onClick={() => speech.speak(drill.pattern)}
                        disabled={!speech.available}
                      >
                        Listen
                      </button>
                    </div>
                    <KoreanText visible={showKorean}>{drill.koreanMeaning}</KoreanText>
                    <ul className="examples">
                      {drill.examples.map((example) => (
                        <li key={example.english}>
                          <span>{example.english}</span>
                          <KoreanText visible={showKorean}>{example.korean}</KoreanText>
                        </li>
                      ))}
                    </ul>
                    <ol className="steps">
                      {drill.practiceSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="shadowing" title="Shadowing Script">
              <div className="section-tools">
                <p>{selectedLesson.shadowingScript.focus}</p>
                <button
                  type="button"
                  onClick={() => speech.speak(scriptText)}
                  disabled={!speech.available}
                >
                  Listen to script
                </button>
              </div>
              <div className="dialogue">
                {selectedLesson.shadowingScript.lines.map((line) => (
                  <div className="dialogue-line" key={`${line.speaker}-${line.text}`}>
                    {line.speaker && <span className="speaker">{line.speaker}</span>}
                    <div>
                      <p>{line.text}</p>
                      <KoreanText visible={showKorean}>{line.korean}</KoreanText>
                      <KoreanText visible={showKorean}>{line.note}</KoreanText>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="monologue" title="1-minute Monologue Prompt">
              <div className="timer-panel">
                <div>
                  <p className="prompt">{selectedLesson.monologuePrompt.prompt}</p>
                  <span aria-live="polite">{timer.secondsLeft}s</span>
                </div>
                <div className="timer-actions">
                  <button type="button" className="primary-button" onClick={timer.start}>
                    Start 60-second speaking timer
                  </button>
                  <button type="button" onClick={timer.reset}>
                    Reset
                  </button>
                </div>
              </div>
              <div className="two-column">
                <div>
                  <h3>Structure</h3>
                  <ol className="steps">
                    {selectedLesson.monologuePrompt.structure.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h3>Useful frames</h3>
                  <ul className="pill-list">
                    {selectedLesson.monologuePrompt.usefulFrames.map((frame) => (
                      <li key={frame}>{frame}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <ul className="success-list">
                {selectedLesson.monologuePrompt.successCriteria.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Section>

            <Section id="roleplay" title="Role-play Dialogue">
              <p className="prompt">{selectedLesson.roleplay.situation}</p>
              <ul className="pill-list">
                {selectedLesson.roleplay.roles.map((role) => (
                  <li key={role}>{role}</li>
                ))}
              </ul>
              <div className="dialogue">
                {selectedLesson.roleplay.dialogue.map((line) => (
                  <div className="dialogue-line" key={`${line.speaker}-${line.line}`}>
                    <span className="speaker">{line.speaker}</span>
                    <div>
                      <p>{line.line}</p>
                      <KoreanText visible={showKorean}>{line.korean}</KoreanText>
                    </div>
                  </div>
                ))}
              </div>
              <ul className="steps">
                {selectedLesson.roleplay.substitutionTasks.map((task) => (
                  <li key={task}>{task}</li>
                ))}
              </ul>
            </Section>

            <Section id="vocabulary" title="Vocabulary List">
              <div className="vocab-grid">
                {selectedLesson.vocabulary.map((word) => (
                  <div className="vocab-card" key={word.term}>
                    <div className="item-heading">
                      <h3>{word.term}</h3>
                      <button
                        type="button"
                        onClick={() => speech.speak(word.term)}
                        disabled={!speech.available}
                      >
                        Listen
                      </button>
                    </div>
                    {word.partOfSpeech && <p className="meta">{word.partOfSpeech}</p>}
                    <KoreanText visible={showKorean}>{word.meaningKo}</KoreanText>
                    {word.nuance && <p>{word.nuance}</p>}
                    <ul className="examples">
                      {word.examples.map((example) => (
                        <li key={example.english}>
                          <span>{example.english}</span>
                          <KoreanText visible={showKorean}>{example.korean}</KoreanText>
                        </li>
                      ))}
                    </ul>
                    <KoreanText visible={showKorean}>{word.commonMistake}</KoreanText>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="chunks" title="Collocations and Chunks">
              <div className="stack">
                {selectedLesson.collocations.map((chunk) => (
                  <div className="practice-item" key={chunk.chunk}>
                    <h3>{chunk.chunk}</h3>
                    <KoreanText visible={showKorean}>{chunk.meaningKo}</KoreanText>
                    <ul className="examples">
                      {chunk.examples.map((example) => (
                        <li key={example.english}>
                          <span>{example.english}</span>
                          <KoreanText visible={showKorean}>{example.korean}</KoreanText>
                        </li>
                      ))}
                    </ul>
                    <p className="prompt">{chunk.speakingPrompt}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="pronunciation" title="Pronunciation Notes">
              <div className="stack">
                {selectedLesson.pronunciation.map((note) => (
                  <div className="practice-item" key={note.target}>
                    <div className="item-heading">
                      <h3>{note.target}</h3>
                      <button
                        type="button"
                        onClick={() => speech.speak(note.practice.join(". "))}
                        disabled={!speech.available}
                      >
                        Listen
                      </button>
                    </div>
                    <p>{note.note}</p>
                    <ul className="pill-list">
                      {note.practice.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="quiz" title="Mini Quiz">
              <ol className="quiz-list">
                {selectedLesson.miniQuiz.questions.map((question) => (
                  <li key={question.question}>
                    <p className="prompt">{question.question}</p>
                    <details>
                      <summary>Show answer</summary>
                      <p>{question.answer}</p>
                      <KoreanText visible={showKorean}>{question.explanationKo}</KoreanText>
                    </details>
                  </li>
                ))}
              </ol>
            </Section>

            <Section id="review" title="Review Items">
              <div className="stack">
                {selectedLesson.reviewPlan.map((review) => (
                  <div className="practice-item" key={`${review.sourceDate}-${review.task}`}>
                    <p className="meta">From {review.sourceDate}</p>
                    <ul className="pill-list">
                      {review.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <p>{review.task}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="checklist" title="Completion Checklist">
              <div className="checklist">
                {selectedLesson.completionChecklist.map((item, index) => (
                  <label key={item}>
                    <input
                      type="checkbox"
                      checked={Boolean(checklist.checkedItems[index])}
                      onChange={() => checklist.toggleItem(index)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </Section>
          </article>
        </main>
      </div>
    </div>
  );
}
