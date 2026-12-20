"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import type {
  ExamConfig,
  ExamSection,
  LogEntry,
  PassageData,
  ProgressStep,
  Question,
  SSEEvent,
} from "@/types/exam";
import { compareSingleAnswer } from "@/lib/compare-answers";
import { TopBar } from "@/components/TopBar";
import { ExamSheet } from "@/components/ExamSheet";
import { FloatingStatusPanel } from "@/components/FloatingStatusPanel";
import { ExamConfigModal } from "@/components/ExamConfigModal";
import { useAppStore } from "@/context/AppStoreContext";

const DEFAULT_CONFIG: ExamConfig = {
  section: "science",
  scope: "full",
  selectedTopics: [],
  difficulty: "standard",
  mode: "standard",
  subjectFilter: "all",
};

const INITIAL_STEPS: ProgressStep[] = [
  { id: "env", label: "Khởi tạo môi trường", status: "done" },
  { id: "matrix", label: "Đọc yêu cầu và ma trận đề", status: "done" },
  {
    id: "generate",
    label: "Viết đề và tự giải lại kiểm tra",
    detail: "0/10 câu",
    status: "pending",
  },
  {
    id: "format",
    label: "Định dạng đề",
    detail: "công thức, trình bày",
    status: "pending",
  },
  { id: "merge", label: "Ghép đề", status: "pending" },
];

function generateClientCode(): string {
  const chars = "0123456789ABCDEF";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const PENDING_GEN_STORAGE_PREFIX = "tsa_pending_gen_";

function savePendingConfigToSession(examCode: string, config: ExamConfig) {
  try {
    window.sessionStorage.setItem(
      `${PENDING_GEN_STORAGE_PREFIX}${examCode}`,
      JSON.stringify(config)
    );
  } catch {
    // ignore storage errors
  }
}

function loadPendingConfigFromSession(examCode: string): ExamConfig | null {
  try {
    const raw = window.sessionStorage.getItem(
      `${PENDING_GEN_STORAGE_PREFIX}${examCode}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamConfig;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function clearPendingConfigFromSession(examCode: string) {
  try {
    window.sessionStorage.removeItem(
      `${PENDING_GEN_STORAGE_PREFIX}${examCode}`
    );
  } catch {
    // ignore storage errors
  }
}

function ExamDetailInner() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const code = (params?.code ?? "").toUpperCase();
  const shouldGenerate = searchParams.get("generate") === "1";
  const viewResultMode = searchParams.get("mode") === "result";
  const retryMode = searchParams.get("retry") === "1";
  const autoPrint = searchParams.get("print") === "1";

  const {
    hydrated,
    exams,
    pendingGeneration,
    setPendingGeneration,
    upsertExamFromGeneration,
    recordExamSubmission,
    toggleSaveQuestion,
    isQuestionSaved,
  } = useAppStore();

  const existingExam = useMemo(
    () => exams.find((e) => e.examCode === code) ?? null,
    [code, exams]
  );

  const [config, setConfig] = useState<ExamConfig>(DEFAULT_CONFIG);
  const [section, setSection] = useState<ExamSection>("science");
  const [modalOpen, setModalOpen] = useState(false);
  const [modelUsed, setModelUsed] = useState("gemini-3.5-flash-lite");
  const [passages, setPassages] = useState<Record<1 | 2, PassageData | null>>({
    1: null,
    2: null,
  });
  const [steps, setSteps] = useState<ProgressStep[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [completedQuestions, setCompletedQuestions] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [showAnswers, setShowAnswers] = useState(false);
  const [isGraded, setIsGraded] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const logSeqRef = useRef(0);
  const startedForCodeRef = useRef<string | null>(null);
  const loadedForCodeRef = useRef<string | null>(null);
  const activeGenConfigRef = useRef<ExamConfig>(DEFAULT_CONFIG);
  const pendingGenRef = useRef(pendingGeneration);
  pendingGenRef.current = pendingGeneration;
  const printedRef = useRef(false);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (autoStartTimerRef.current) {
        clearTimeout(autoStartTimerRef.current);
        autoStartTimerRef.current = null;
      }
      stopTimer();
      abortRef.current?.abort();
    };
  }, [stopTimer]);

  const handleSSEEvent = useCallback(
    (event: SSEEvent) => {
      switch (event.type) {
        case "init": {
          setModelUsed(event.modelUsed);
          setTotalQuestions(event.totalQuestions);
          setSteps(event.steps);
          setSection(event.config.section ?? "science");
          if (pendingGenRef.current?.examCode === event.examCode) {
            setPendingGeneration(null);
          }
          break;
        }
        case "step": {
          setSteps((prev) =>
            prev.map((s) =>
              s.id === event.stepId
                ? {
                    ...s,
                    status: event.status,
                    detail: event.detail ?? s.detail,
                  }
                : s
            )
          );
          break;
        }
        case "log": {
          logSeqRef.current += 1;
          setLogs((prev) => [
            ...prev,
            {
              id: `log-${logSeqRef.current}`,
              timestamp: event.timestamp,
              message: event.message,
              level: event.level,
              passageIndex: event.passageIndex,
            },
          ]);
          break;
        }
        case "passage_ready": {
          setPassages((prev) => ({
            ...prev,
            [event.passageIndex]: event.passage,
          }));
          break;
        }
        case "progress": {
          setCompletedQuestions(event.completedQuestions);
          setTotalQuestions(event.totalQuestions);
          break;
        }
        case "complete": {
          const totalCount = event.exam.passages.reduce(
            (sum, p) => sum + p.questions.length,
            0
          );
          setElapsedSeconds(event.exam.durationSeconds);
          setCompletedQuestions(totalCount);
          setIsGenerating(false);
          stopTimer();
          clearPendingConfigFromSession(event.exam.examCode);
          if (pendingGenRef.current?.examCode === event.exam.examCode) {
            setPendingGeneration(null);
          }
          loadedForCodeRef.current = event.exam.examCode;
          upsertExamFromGeneration(event.exam);
          break;
        }
        case "error": {
          setErrorBanner(event.message);
          setIsGenerating(false);
          stopTimer();
          setSteps((prev) =>
            prev.map((s) =>
              s.status === "active" ? { ...s, status: "error" } : s
            )
          );
          break;
        }
      }
    },
    [setPendingGeneration, stopTimer, upsertExamFromGeneration]
  );

  const runGenerationStream = useCallback(
    async (genConfig: ExamConfig) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const resolvedConfig: ExamConfig = { ...genConfig, examCode: code };
      activeGenConfigRef.current = resolvedConfig;
      savePendingConfigToSession(code, resolvedConfig);

      stopTimer();
      setErrorBanner(null);
      setSubmitNotice(null);
      setIsGenerating(true);
      setPassages({ 1: null, 2: null });
      setLogs([]);
      setSteps(INITIAL_STEPS);
      setCompletedQuestions(0);
      setElapsedSeconds(0);
      setUserAnswers({});
      setShowAnswers(false);
      setIsGraded(false);
      setSection(resolvedConfig.section ?? "science");

      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
      }, 1000);

      let receivedTerminalEvent = false;

      const processFrame = (frame: string) => {
        for (const line of frame.split(/\r?\n/)) {
          if (!line.startsWith("data:")) continue;
          const jsonLine = line.slice(5).trim();
          if (!jsonLine) continue;
          try {
            const event = JSON.parse(jsonLine) as SSEEvent;
            if (event.type === "complete" || event.type === "error") {
              receivedTerminalEvent = true;
            }
            handleSSEEvent(event);
          } catch {
            // ignore malformed fragment
          }
        }
      };

      try {
        const response = await fetch("/api/generate-exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(resolvedConfig),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(
            (await response.text()) || `HTTP ${response.status}`
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? "";
          for (const frame of frames) {
            processFrame(frame);
          }
        }

        if (buffer.trim()) {
          processFrame(buffer);
        }

        if (!receivedTerminalEvent && !controller.signal.aborted) {
          setErrorBanner(
            "Luồng tạo đề kết thúc đột ngột trước khi hoàn tất. Vui lòng thử lại."
          );
          setIsGenerating(false);
          stopTimer();
          setSteps((prev) =>
            prev.map((s) =>
              s.status === "active" ? { ...s, status: "error" } : s
            )
          );
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setErrorBanner(
          err instanceof Error
            ? err.message
            : "Mất kết nối tới luồng SSE tạo đề."
        );
        setIsGenerating(false);
        stopTimer();
        setSteps((prev) =>
          prev.map((s) =>
            s.status === "active" ? { ...s, status: "error" } : s
          )
        );
      }
    },
    [code, handleSSEEvent, stopTimer]
  );

  // Trigger initial load OR SSE generation (StrictMode-safe via deferred micro-timer)
  useEffect(() => {
    if (!hydrated || !code) return;

    if (shouldGenerate && !existingExam) {
      if (startedForCodeRef.current === code) return;

      if (autoStartTimerRef.current) {
        clearTimeout(autoStartTimerRef.current);
      }

      // Defer stream start by 1 tick so React 19 StrictMode's simulated unmount
      // cancels this timer cleanly without aborting a live SSE request or losing config.
      autoStartTimerRef.current = setTimeout(() => {
        autoStartTimerRef.current = null;
        if (!mountedRef.current || startedForCodeRef.current === code) return;

        startedForCodeRef.current = code;
        const fromContext =
          pendingGenRef.current && pendingGenRef.current.examCode === code
            ? pendingGenRef.current.config
            : null;
        const fromSession = loadPendingConfigFromSession(code);
        const genConfig: ExamConfig = fromContext ??
          fromSession ?? { ...DEFAULT_CONFIG, examCode: code };

        setConfig(genConfig);
        savePendingConfigToSession(code, genConfig);
        runGenerationStream(genConfig);
      }, 0);

      return () => {
        if (autoStartTimerRef.current) {
          clearTimeout(autoStartTimerRef.current);
          autoStartTimerRef.current = null;
        }
      };
    }

    if (existingExam && loadedForCodeRef.current !== code) {
      loadedForCodeRef.current = code;
      clearPendingConfigFromSession(code);
      setSection(existingExam.section);
      setModelUsed(existingExam.modelUsed);
      setTotalQuestions(existingExam.totalQuestions);
      setPassages({
        1: existingExam.passages[0] ?? null,
        2: existingExam.passages[1] ?? null,
      });
      setConfig({
        section: existingExam.section,
        scope: existingExam.scope,
        selectedTopics: existingExam.selectedTopics,
        difficulty: existingExam.difficulty,
        mode: existingExam.mode,
        subjectFilter: "all",
        examCode: existingExam.examCode,
      });
      if (retryMode) {
        setUserAnswers({});
        setIsGraded(false);
        setShowAnswers(false);
      } else {
        setUserAnswers(existingExam.userAnswers ?? {});
        setIsGraded(viewResultMode || existingExam.status === "completed");
        setShowAnswers(viewResultMode);
      }
      if (autoPrint && !printedRef.current) {
        printedRef.current = true;
        setTimeout(() => window.print(), 450);
      }
    }
  }, [
    autoPrint,
    code,
    existingExam,
    hydrated,
    retryMode,
    runGenerationStream,
    shouldGenerate,
    viewResultMode,
  ]);

  const handleChangeAnswer = useCallback((questionId: number, value: string) => {
    setUserAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const allQuestions = useMemo(
    () => [
      ...(passages[1]?.questions ?? []),
      ...(passages[2]?.questions ?? []),
    ],
    [passages]
  );

  const hasFullExam = allQuestions.length >= 10;

  const score = useMemo(() => {
    if (!isGraded || allQuestions.length === 0) return null;
    let correct = 0;
    for (const q of allQuestions) {
      const userVal = userAnswers[q.id] ?? "";
      if (!userVal) continue;
      const cmp = compareSingleAnswer(
        q.type,
        q.correctAnswer,
        userVal,
        q.type === "true_false" ? q.options.length : 0
      );
      if (cmp.match) correct += 1;
    }
    return { correct, total: allQuestions.length };
  }, [allQuestions, isGraded, userAnswers]);

  const handleGrade = () => {
    let correct = 0;
    for (const q of allQuestions) {
      const userVal = userAnswers[q.id] ?? "";
      if (!userVal) continue;
      const cmp = compareSingleAnswer(
        q.type,
        q.correctAnswer,
        userVal,
        q.type === "true_false" ? q.options.length : 0
      );
      if (cmp.match) correct += 1;
    }
    setIsGraded(true);
    const { addedWrongCount } = recordExamSubmission({
      examCode: code,
      userAnswers,
      score: correct,
    });
    const wrongTotal = allQuestions.length - correct;
    setSubmitNotice(
      wrongTotal > 0
        ? `Đã chấm điểm: ${correct}/${allQuestions.length}. Tự động lưu ${wrongTotal} câu chưa đúng vào Sổ câu sai (${addedWrongCount} câu mới).`
        : `Xuất sắc! Bạn đạt tuyệt đối ${correct}/${allQuestions.length} câu!`
    );
  };

  const handleCreateNewExam = () => {
    const newCode = generateClientCode();
    const nextConfig: ExamConfig = { ...config, examCode: newCode };
    savePendingConfigToSession(newCode, nextConfig);
    setPendingGeneration({
      examCode: newCode,
      config: nextConfig,
    });
    setModalOpen(false);
    router.push(`/de/${newCode}?generate=1`);
  };

  const handleToggleSave = (passage: PassageData, question: Question) => {
    toggleSaveQuestion({
      examCode: code,
      section,
      subject: passage.subject,
      passageTitle: passage.title,
      passageContent: passage.passage,
      question,
    });
  };

  return (
    <div className="min-h-screen bg-[#121212] text-neutral-100">
      <TopBar
        examCode={code}
        section={section}
        isGenerating={isGenerating}
        hasFullExam={hasFullExam}
        showAnswers={showAnswers}
        isGraded={isGraded}
        score={score}
        onToggleAnswers={() => setShowAnswers((v) => !v)}
        onGrade={handleGrade}
        onPrint={() => window.print()}
        onOpenConfig={() => setModalOpen(true)}
      />

      {submitNotice && (
        <div className="no-print max-w-[850px] mx-auto mt-4 px-3 sm:px-0">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-[13px] text-emerald-100">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {submitNotice}
            </span>
            <Link
              href="/so-cau-sai"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1 text-[12px] font-semibold text-white transition"
            >
              Mở Sổ câu sai →
            </Link>
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="no-print max-w-[850px] mx-auto mt-4 px-3 sm:px-0">
          <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-[13px] text-red-200">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 break-words">{errorBanner}</div>
            <button
              type="button"
              onClick={() => runGenerationStream(activeGenConfigRef.current || config)}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1 text-[12px] font-semibold text-white shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Thử lại
            </button>
          </div>
        </div>
      )}

      {!isGenerating && !existingExam && hydrated && !shouldGenerate ? (
        <div className="max-w-[600px] mx-auto mt-20 px-4 text-center">
          <h2 className="text-[20px] font-bold text-white mb-2">
            Không tìm thấy đề thi {code}
          </h2>
          <p className="text-[13.5px] text-neutral-400 mb-5">
            Đề thi này chưa có trong bộ nhớ trình duyệt hoặc đã bị xóa.
          </p>
          <Link
            href="/tao-de"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] px-4 py-2.5 text-[13.5px] font-semibold text-white"
          >
            Quay về trang Tạo đề
          </Link>
        </div>
      ) : (
        <main>
          <ExamSheet
            examCode={code}
            section={section}
            passages={passages}
            isGenerating={isGenerating}
            userAnswers={userAnswers}
            onChangeAnswer={handleChangeAnswer}
            showAnswers={showAnswers}
            isGraded={isGraded}
            isQuestionSaved={(qId) => isQuestionSaved(code, qId)}
            onToggleSaveQuestion={handleToggleSave}
          />
        </main>
      )}

      <FloatingStatusPanel
        steps={steps}
        logs={logs}
        elapsedSeconds={elapsedSeconds}
        completedQuestions={completedQuestions}
        totalQuestions={totalQuestions}
        isGenerating={isGenerating}
        modelUsed={modelUsed}
      />

      <ExamConfigModal
        open={modalOpen}
        config={config}
        isGenerating={isGenerating}
        onChangeConfig={setConfig}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateNewExam}
      />
    </div>
  );
}

export default function ExamDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#121212] text-neutral-400 flex items-center justify-center">
          Đang tải đề thi...
        </div>
      }
    >
      <ExamDetailInner />
    </Suspense>
  );
}
