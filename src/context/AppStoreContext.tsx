"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  ChatSession,
  ChatSkillId,
  ExamConfig,
  ExamData,
  ExamSection,
  Question,
  SavedQuestionItem,
  StoredExam,
  UserGoal,
  WrongQuestionItem,
} from "@/types/exam";
import { compareSingleAnswer } from "@/lib/compare-answers";

const STORAGE_KEY = "tsa_platform_store_v1";

const DEFAULT_GOAL: UserGoal = {
  displayName: "Bạn",
  examTitle: "Đợt 1 TSA 2027",
  targetDate: "2027-01-16",
  targetScore: 75,
};

interface PersistedState {
  exams: StoredExam[];
  wrongQuestions: WrongQuestionItem[];
  savedQuestions: SavedQuestionItem[];
  chatSessions: ChatSession[];
  userGoal: UserGoal;
}

const EMPTY_STATE: PersistedState = {
  exams: [],
  wrongQuestions: [],
  savedQuestions: [],
  chatSessions: [],
  userGoal: DEFAULT_GOAL,
};

export interface PendingGeneration {
  examCode: string;
  config: ExamConfig;
}

export interface PendingChatDraft {
  text: string;
  skillId?: ChatSkillId;
}

interface AppStoreContextValue extends PersistedState {
  hydrated: boolean;
  pendingGeneration: PendingGeneration | null;
  pendingChatDraft: PendingChatDraft | null;
  setPendingGeneration: (pending: PendingGeneration | null) => void;
  setPendingChatDraft: (draft: PendingChatDraft | null) => void;
  upsertExamFromGeneration: (exam: ExamData) => void;
  deleteExam: (examCode: string) => void;
  recordExamSubmission: (params: {
    examCode: string;
    userAnswers: Record<number, string>;
    score: number;
  }) => { addedWrongCount: number };
  markWrongQuestionStatus: (
    id: string,
    status: "unreviewed" | "understood"
  ) => void;
  deleteWrongQuestion: (id: string) => void;
  toggleSaveQuestion: (item: {
    examCode: string;
    section: ExamSection;
    subject: string;
    passageTitle: string;
    passageContent: string;
    question: Question;
  }) => boolean;
  isQuestionSaved: (examCode: string, questionId: number) => boolean;
  createOrUpdateChatSession: (session: ChatSession) => void;
  deleteChatSession: (sessionId: string) => void;
  updateUserGoal: (goal: UserGoal) => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function sanitizeChatSessionsForStorage(sessions: ChatSession[]): ChatSession[] {
  // Keep lightweight image previews out of localStorage if too large to prevent QuotaExceededError
  return sessions.slice(0, 40).map((session) => ({
    ...session,
    messages: session.messages.map((msg) => ({
      ...msg,
      images: msg.images?.map((img) => ({
        ...img,
        previewUrl:
          img.previewUrl.length > 150000 ? "" : img.previewUrl,
      })),
    })),
  }));
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [pendingGeneration, setPendingGeneration] =
    useState<PendingGeneration | null>(null);
  const [pendingChatDraft, setPendingChatDraft] =
    useState<PendingChatDraft | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState({
          exams: Array.isArray(parsed.exams) ? parsed.exams : [],
          wrongQuestions: Array.isArray(parsed.wrongQuestions)
            ? parsed.wrongQuestions
            : [],
          savedQuestions: Array.isArray(parsed.savedQuestions)
            ? parsed.savedQuestions
            : [],
          chatSessions: Array.isArray(parsed.chatSessions)
            ? parsed.chatSessions
            : [],
          userGoal: parsed.userGoal
            ? { ...DEFAULT_GOAL, ...parsed.userGoal }
            : DEFAULT_GOAL,
        });
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const toSave: PersistedState = {
        ...state,
        chatSessions: sanitizeChatSessionsForStorage(state.chatSessions),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // If quota exceeded, strip chat image previews completely
      try {
        const compact: PersistedState = {
          ...state,
          chatSessions: state.chatSessions.slice(0, 20).map((s) => ({
            ...s,
            messages: s.messages.map((m) => ({ ...m, images: undefined })),
          })),
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      } catch {
        // Ignore
      }
    }
  }, [hydrated, state]);

  const upsertExamFromGeneration = useCallback((exam: ExamData) => {
    const totalQuestions = exam.passages.reduce(
      (sum, p) => sum + p.questions.length,
      0
    );
    const stored: StoredExam = {
      examCode: exam.examCode,
      section: exam.config.section ?? "science",
      scope: exam.config.scope ?? "full",
      selectedTopics: exam.config.selectedTopics ?? [],
      difficulty: exam.config.difficulty,
      mode: exam.config.mode,
      modelUsed: exam.modelUsed,
      status: "not_started",
      totalQuestions,
      createdAt: exam.createdAt,
      durationSeconds: exam.durationSeconds,
      passages: exam.passages,
      userAnswers: {},
    };

    setState((prev) => {
      const existingIdx = prev.exams.findIndex(
        (e) => e.examCode === exam.examCode
      );
      if (existingIdx !== -1) {
        const next = [...prev.exams];
        next[existingIdx] = stored;
        return { ...prev, exams: next };
      }
      return { ...prev, exams: [stored, ...prev.exams] };
    });
  }, []);

  const deleteExam = useCallback((examCode: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.examCode !== examCode),
    }));
  }, []);

  const recordExamSubmission = useCallback(
    ({
      examCode,
      userAnswers,
      score,
    }: {
      examCode: string;
      userAnswers: Record<number, string>;
      score: number;
    }) => {
      let addedWrongCount = 0;

      setState((prev) => {
        const exam = prev.exams.find((e) => e.examCode === examCode);
        if (!exam) return prev;

        const nowIso = new Date().toISOString();
        const updatedExams = prev.exams.map((e) =>
          e.examCode === examCode
            ? {
                ...e,
                status: "completed" as const,
                score,
                completedAt: nowIso,
                userAnswers,
              }
            : e
        );

        const nextWrong = [...prev.wrongQuestions];
        const existingWrongIds = new Set(nextWrong.map((w) => w.id));

        for (const p of exam.passages) {
          for (const q of p.questions) {
            const ans = userAnswers[q.id] ?? "";
            const isCorrect =
              Boolean(ans.trim()) &&
              compareSingleAnswer(
                q.type,
                q.correctAnswer,
                ans,
                q.type === "true_false" ? q.options.length : 0
              ).match;

            if (!isCorrect) {
              const wrongId = `${examCode}-Q${q.id}`;
              if (!existingWrongIds.has(wrongId)) {
                addedWrongCount += 1;
                existingWrongIds.add(wrongId);
                nextWrong.unshift({
                  id: wrongId,
                  examCode,
                  section: exam.section,
                  subject: p.subject,
                  topic: exam.selectedTopics[0] || p.title,
                  passageTitle: p.title,
                  passageContent: p.passage,
                  question: q,
                  userAnswer: ans,
                  status: "unreviewed",
                  createdAt: nowIso,
                });
              } else {
                const idx = nextWrong.findIndex((w) => w.id === wrongId);
                if (idx !== -1) {
                  nextWrong[idx] = {
                    ...nextWrong[idx],
                    userAnswer: ans,
                    status: "unreviewed",
                    createdAt: nowIso,
                  };
                }
              }
            }
          }
        }

        return {
          ...prev,
          exams: updatedExams,
          wrongQuestions: nextWrong,
        };
      });

      return { addedWrongCount };
    },
    []
  );

  const markWrongQuestionStatus = useCallback(
    (id: string, status: "unreviewed" | "understood") => {
      setState((prev) => ({
        ...prev,
        wrongQuestions: prev.wrongQuestions.map((w) =>
          w.id === id ? { ...w, status } : w
        ),
      }));
    },
    []
  );

  const deleteWrongQuestion = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      wrongQuestions: prev.wrongQuestions.filter((w) => w.id !== id),
    }));
  }, []);

  const toggleSaveQuestion = useCallback(
    (item: {
      examCode: string;
      section: ExamSection;
      subject: string;
      passageTitle: string;
      passageContent: string;
      question: Question;
    }) => {
      const saveId = `${item.examCode}-Q${item.question.id}`;
      let savedNow = false;
      setState((prev) => {
        const exists = prev.savedQuestions.some((s) => s.id === saveId);
        if (exists) {
          savedNow = false;
          return {
            ...prev,
            savedQuestions: prev.savedQuestions.filter((s) => s.id !== saveId),
          };
        }
        savedNow = true;
        const entry: SavedQuestionItem = {
          id: saveId,
          ...item,
          savedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          savedQuestions: [entry, ...prev.savedQuestions],
        };
      });
      return savedNow;
    },
    []
  );

  const isQuestionSaved = useCallback(
    (examCode: string, questionId: number) => {
      const saveId = `${examCode}-Q${questionId}`;
      return state.savedQuestions.some((s) => s.id === saveId);
    },
    [state.savedQuestions]
  );

  const createOrUpdateChatSession = useCallback((session: ChatSession) => {
    setState((prev) => {
      const others = prev.chatSessions.filter((s) => s.id !== session.id);
      return {
        ...prev,
        chatSessions: [session, ...others].slice(0, 40),
      };
    });
  }, []);

  const deleteChatSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      chatSessions: prev.chatSessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  const updateUserGoal = useCallback((goal: UserGoal) => {
    setState((prev) => ({ ...prev, userGoal: goal }));
  }, []);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      ...state,
      hydrated,
      pendingGeneration,
      pendingChatDraft,
      setPendingGeneration,
      setPendingChatDraft,
      upsertExamFromGeneration,
      deleteExam,
      recordExamSubmission,
      markWrongQuestionStatus,
      deleteWrongQuestion,
      toggleSaveQuestion,
      isQuestionSaved,
      createOrUpdateChatSession,
      deleteChatSession,
      updateUserGoal,
    }),
    [
      state,
      hydrated,
      pendingGeneration,
      pendingChatDraft,
      upsertExamFromGeneration,
      deleteExam,
      recordExamSubmission,
      markWrongQuestionStatus,
      deleteWrongQuestion,
      toggleSaveQuestion,
      isQuestionSaved,
      createOrUpdateChatSession,
      deleteChatSession,
      updateUserGoal,
    ]
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
