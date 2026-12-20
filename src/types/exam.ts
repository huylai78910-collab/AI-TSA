export type SubjectType = "Vật lý" | "Hóa học" | "Sinh học" | "Toán học" | "Đọc hiểu";

export type ExamSection = "math" | "reading" | "science";

export type ExamScope = "full" | "topic" | "chapter" | "review_wrong";

export type QuestionType = "multiple_choice" | "true_false" | "fill_blank";

export type ExamDifficulty = "easy" | "standard" | "hard" | "extreme";

export type ExamMode = "standard" | "advanced" | "deep";

export type SubjectFilter = "all" | "Vật lý" | "Hóa học" | "Sinh học";

export interface SourceItem {
  id: string;
  subject: "Vật lý" | "Hóa học" | "Sinh học";
  title: string;
  summary: string;
  content: string;
  keyDataPoints: string[];
}

export interface Question {
  id: number;
  type: QuestionType;
  content: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface PassageData {
  passageIndex: 1 | 2;
  sourceId: string;
  sourceTitle: string;
  subject: SubjectType;
  title: string;
  passage: string;
  questions: Question[];
  verified: boolean;
  attempts: number;
  rewrites: number;
}

export interface WrongQuestionItem {
  id: string;
  examCode: string;
  section: ExamSection;
  subject: string;
  topic: string;
  passageTitle: string;
  passageContent: string;
  question: Question;
  userAnswer: string;
  status: "unreviewed" | "understood";
  createdAt: string;
}

export interface SavedQuestionItem {
  id: string;
  examCode: string;
  section: ExamSection;
  subject: string;
  passageTitle: string;
  passageContent: string;
  question: Question;
  savedAt: string;
}

export interface ExamConfig {
  section?: ExamSection;
  scope?: ExamScope;
  selectedTopics?: string[];
  difficulty: ExamDifficulty;
  mode: ExamMode;
  subjectFilter: SubjectFilter;
  examCode?: string;
  reviewQuestions?: WrongQuestionItem[];
}

export interface ExamData {
  examCode: string;
  createdAt: string;
  config: ExamConfig;
  modelUsed: string;
  durationSeconds: number;
  passages: PassageData[];
}

export interface StoredExam {
  examCode: string;
  section: ExamSection;
  scope: ExamScope;
  selectedTopics: string[];
  difficulty: ExamDifficulty;
  mode: ExamMode;
  modelUsed: string;
  status: "not_started" | "completed";
  score?: number;
  totalQuestions: number;
  createdAt: string;
  completedAt?: string;
  durationSeconds: number;
  passages: PassageData[];
  userAnswers: Record<number, string>;
}

export type ChatSkillId = "casio" | "tsa_science" | "tsa_strategy";

export interface ChatImageAttachment {
  id: string;
  name: string;
  mimeType: string;
  dataBase64: string;
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: { mimeType: string; previewUrl: string; name: string }[];
  skillId?: ChatSkillId;
  isGradingMode?: boolean;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;
  mode: ExamMode;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface UserGoal {
  displayName: string;
  examTitle: string;
  targetDate: string; // YYYY-MM-DD
  targetScore: number;
}

export type StepStatus = "pending" | "active" | "done" | "error";

export interface ProgressStep {
  id: string;
  label: string;
  detail?: string;
  status: StepStatus;
}

export type LogLevel = "info" | "warn" | "success" | "error";

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  level: LogLevel;
  passageIndex?: 1 | 2;
}

export type SSEEvent =
  | {
      type: "init";
      examCode: string;
      modelUsed: string;
      totalQuestions: number;
      config: ExamConfig;
      steps: ProgressStep[];
    }
  | {
      type: "step";
      stepId: string;
      status: StepStatus;
      detail?: string;
    }
  | {
      type: "log";
      timestamp: string;
      message: string;
      level: LogLevel;
      passageIndex?: 1 | 2;
    }
  | {
      type: "passage_ready";
      passageIndex: 1 | 2;
      passage: PassageData;
    }
  | {
      type: "progress";
      completedQuestions: number;
      totalQuestions: number;
    }
  | {
      type: "complete";
      exam: ExamData;
    }
  | {
      type: "error";
      message: string;
    };

export interface WriterOutput {
  title: string;
  passage: string;
  questions: Question[];
}

export interface VerifierSolvedItem {
  id: number;
  solvedAnswer: string;
  reasoning: string;
  hasFlaw: boolean;
  flawReason: string;
}

export interface VerifierOutput {
  solvedQuestions: VerifierSolvedItem[];
}

export interface VerifierComparisonResult {
  failedQuestionIds: number[];
  reasons: Record<string, string>;
}

export interface FixerOutput {
  fixedQuestions: Question[];
}
