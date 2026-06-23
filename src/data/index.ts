export type LocalizedExample = {
  english: string;
  korean: string;
};

export type WarmupQuestion = {
  question: string;
  koreanHint: string;
  sampleAnswer: string;
  commonMistake?: string;
};

export type SpeakingDrill = {
  pattern: string;
  koreanMeaning: string;
  examples: LocalizedExample[];
  practiceSteps: string[];
};

export type ShortAnswerDrill = {
  question: string;
  targetAnswer: string;
  koreanHint?: string;
  focus?: string;
};

export type ExpansionDrill = {
  shortAnswer: string;
  expandedAnswer: string;
  targetFrames: string[];
  coachingNotes?: string;
};

export type ShadowingScript = {
  focus: string;
  lines: Array<{
    speaker?: string;
    text: string;
    korean?: string;
    note?: string;
  }>;
};

export type MonologuePrompt = {
  prompt: string;
  structure: string[];
  usefulFrames: string[];
  successCriteria: string[];
};

export type Roleplay = {
  situation: string;
  roles: string[];
  dialogue: Array<{
    speaker: string;
    line: string;
    korean?: string;
  }>;
  substitutionTasks: string[];
};

export type NaturalPhrase = {
  awkward: string;
  natural: string;
  why: string;
};

export type VocabularyItem = {
  term: string;
  expression?: string;
  partOfSpeech?: string;
  meaningKo: string;
  koreanMeaning?: string;
  plainEnglishMeaning?: string;
  pronunciationHint?: string;
  nuance?: string;
  examples: LocalizedExample[];
  commonCollocations?: string[];
  commonMistake?: string;
};

export type Collocation = {
  chunk: string;
  meaningKo: string;
  examples: LocalizedExample[];
  speakingPrompt: string;
};

export type PronunciationNote = {
  target: string;
  note: string;
  practice: string[];
};

export type MiniQuiz = {
  questions: Array<{
    type: "fill-in" | "choice" | "rewrite" | "speaking";
    question: string;
    answer: string;
    explanationKo: string;
  }>;
};

export type ReviewItem = {
  sourceDate: string;
  items: string[];
  task: string;
};

export type Lesson = {
  date: string;
  title: string;
  level: string;
  topic: string;
  estimatedMinutes: number;
  warmupQuestions: WarmupQuestion[];
  speakingDrills: SpeakingDrill[];
  shortAnswerDrills?: ShortAnswerDrill[];
  expansionDrills?: ExpansionDrill[];
  shadowingScript: ShadowingScript;
  monologuePrompt: MonologuePrompt;
  roleplay: Roleplay;
  sayItMoreNaturally?: NaturalPhrase[];
  vocabulary: VocabularyItem[];
  collocations: Collocation[];
  pronunciation: PronunciationNote[];
  miniQuiz: MiniQuiz;
  reviewPlan: ReviewItem[];
  reviewQuestions?: string[];
  completionChecklist: string[];
};

type LegacyLesson = {
  date: string;
  title: string;
  phrase: string;
  example: string;
  translation: string;
};

const lessonModules = import.meta.glob<Lesson | LegacyLesson>("./lessons/*.json", {
  eager: true,
  import: "default",
});

function isStructuredLesson(lesson: Lesson | LegacyLesson): lesson is Lesson {
  return "warmupQuestions" in lesson && "vocabulary" in lesson;
}

function normalizeLegacyLesson(lesson: LegacyLesson): Lesson {
  return {
    date: lesson.date,
    title: lesson.title,
    level: "Intermediate",
    topic: "Daily expression",
    estimatedMinutes: 10,
    warmupQuestions: [
      {
        question: `When could you use "${lesson.phrase}" today?`,
        koreanHint: lesson.translation,
        sampleAnswer: lesson.example,
      },
    ],
    speakingDrills: [
      {
        pattern: lesson.phrase,
        koreanMeaning: lesson.translation,
        examples: [{ english: lesson.example, korean: lesson.translation }],
        practiceSteps: ["Say it slowly.", "Say it at natural speed.", "Make one personal sentence."],
      },
    ],
    shadowingScript: {
      focus: lesson.phrase,
      lines: [{ text: lesson.example, korean: lesson.translation }],
    },
    monologuePrompt: {
      prompt: `Use "${lesson.phrase}" in a short personal answer.`,
      structure: ["Situation", "Your opinion", "Next action"],
      usefulFrames: [lesson.phrase],
      successCriteria: ["Speak for at least 30 seconds.", "Use the phrase once."],
    },
    roleplay: {
      situation: "Short everyday conversation",
      roles: ["You", "Partner"],
      dialogue: [
        { speaker: "Partner", line: "What do you think?", korean: "어떻게 생각해요?" },
        { speaker: "You", line: lesson.example, korean: lesson.translation },
      ],
      substitutionTasks: ["Change the situation and repeat the line."],
    },
    vocabulary: [
      {
        term: lesson.phrase,
        meaningKo: lesson.translation,
        examples: [{ english: lesson.example, korean: lesson.translation }],
      },
    ],
    collocations: [
      {
        chunk: lesson.phrase,
        meaningKo: lesson.translation,
        examples: [{ english: lesson.example, korean: lesson.translation }],
        speakingPrompt: "Use this chunk in one practical sentence.",
      },
    ],
    pronunciation: [
      {
        target: lesson.phrase,
        note: "Keep the rhythm smooth and avoid pausing between every word.",
        practice: [lesson.phrase, lesson.example],
      },
    ],
    miniQuiz: {
      questions: [
        {
          type: "speaking",
          question: `Make one sentence with "${lesson.phrase}".`,
          answer: lesson.example,
          explanationKo: "정답은 하나가 아니라 자연스럽게 말하는지가 중요합니다.",
        },
      ],
    },
    reviewPlan: [
      {
        sourceDate: lesson.date,
        items: [lesson.phrase],
        task: "Repeat the phrase once today and once tomorrow.",
      },
    ],
    completionChecklist: ["Read the example aloud.", "Make one original sentence."],
  };
}

function normalizeLesson(lesson: Lesson | LegacyLesson): Lesson {
  return isStructuredLesson(lesson) ? lesson : normalizeLegacyLesson(lesson);
}

export const lessons = Object.values(lessonModules)
  .map(normalizeLesson)
  .sort((a, b) => b.date.localeCompare(a.date));

export const latestLesson = lessons[0];

export function findLessonByDate(date: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.date === date);
}

export function getTopics(): string[] {
  return Array.from(new Set(lessons.map((lesson) => lesson.topic))).sort();
}

export function getLevels(): string[] {
  return Array.from(new Set(lessons.map((lesson) => lesson.level))).sort();
}
