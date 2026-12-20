import crypto from "node:crypto";
import { NextRequest } from "next/server";
import type {
  ExamConfig,
  ExamDifficulty,
  ExamMode,
  ExamScope,
  ExamSection,
  LogLevel,
  ProgressStep,
  SSEEvent,
  SubjectFilter,
  WrongQuestionItem,
} from "@/types/exam";
import { resolveModelForMode } from "@/lib/gemini";
import { pickSourcesForExam } from "@/lib/sources";
import { MODE_DETAILS, SECTION_LABELS } from "@/lib/curriculum";
import {
  formatElapsedTimestamp,
  runPassageStateMachine,
} from "@/lib/state-machine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function generateExamCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

function buildInitialSteps(): ProgressStep[] {
  return [
    { id: "env", label: "Khởi tạo môi trường", status: "done" },
    { id: "matrix", label: "Đọc yêu cầu và ma trận đề", status: "done" },
    {
      id: "generate",
      label: "Viết đề và tự giải lại kiểm tra",
      detail: "0/10 câu",
      status: "active",
    },
    {
      id: "format",
      label: "Định dạng đề",
      detail: "công thức, trình bày",
      status: "pending",
    },
    { id: "merge", label: "Ghép đề", status: "pending" },
  ];
}

function parseConfig(body: unknown): ExamConfig {
  const input = (body && typeof body === "object" ? body : {}) as Partial<
    ExamConfig
  >;
  const section: ExamSection = ["math", "reading", "science"].includes(
    input.section ?? ""
  )
    ? input.section!
    : "science";
  const scope: ExamScope = [
    "full",
    "topic",
    "chapter",
    "review_wrong",
  ].includes(input.scope ?? "")
    ? input.scope!
    : "full";
  const difficulty: ExamDifficulty = [
    "easy",
    "standard",
    "hard",
    "extreme",
  ].includes(input.difficulty ?? "")
    ? input.difficulty!
    : "standard";
  const mode: ExamMode = ["standard", "advanced", "deep"].includes(
    input.mode ?? ""
  )
    ? input.mode!
    : "standard";
  const subjectFilter: SubjectFilter = [
    "all",
    "Vật lý",
    "Hóa học",
    "Sinh học",
  ].includes(input.subjectFilter ?? "")
    ? input.subjectFilter!
    : "all";

  const selectedTopics = Array.isArray(input.selectedTopics)
    ? input.selectedTopics.filter((t) => typeof t === "string" && t.trim())
    : [];

  const reviewQuestions = Array.isArray(input.reviewQuestions)
    ? (input.reviewQuestions as WrongQuestionItem[]).slice(0, 12)
    : undefined;

  return {
    section,
    scope,
    selectedTopics,
    difficulty,
    mode,
    subjectFilter,
    examCode:
      typeof input.examCode === "string" && input.examCode.trim()
        ? input.examCode.trim().toUpperCase().slice(0, 8)
        : undefined,
    reviewQuestions,
  };
}

export async function POST(req: NextRequest) {
  let rawBody: unknown = {};
  try {
    rawBody = await req.json();
  } catch {
    rawBody = {};
  }

  const config = parseConfig(rawBody);
  const examCode = config.examCode || generateExamCode();
  const modelUsed = resolveModelForMode(config.mode);
  const section = config.section ?? "science";
  const startedAtMs = Date.now();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let heartbeat: ReturnType<typeof setInterval> | null = null;

      const cleanup = () => {
        closed = true;
        if (heartbeat) {
          clearInterval(heartbeat);
          heartbeat = null;
        }
      };

      const onRequestAbort = () => {
        cleanup();
      };

      if (req.signal.aborted) {
        cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
        return;
      }
      req.signal.addEventListener("abort", onRequestAbort, { once: true });

      const send = (event: SSEEvent) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
        } catch {
          cleanup();
        }
      };

      const emitLog = (
        message: string,
        level: LogLevel = "info",
        passageIndex?: 1 | 2
      ) => {
        send({
          type: "log",
          timestamp: formatElapsedTimestamp(startedAtMs),
          message,
          level,
          passageIndex,
        });
      };

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          cleanup();
        }
      }, 15000);

      try {
        const steps = buildInitialSteps();
        send({
          type: "init",
          examCode,
          modelUsed,
          totalQuestions: 10,
          config: { ...config, examCode },
          steps,
        });

        emitLog(
          `Khởi động: ${SECTION_LABELS[section]} • Chế độ ${MODE_DETAILS[config.mode].name} (${MODE_DETAILS[config.mode].verificationRounds} vòng kiểm duyệt)`,
          "info"
        );
        emitLog("Bắt đầu viết 2 ngữ liệu, 2 phần chạy song song", "info");

        const { initial, takeFallback } = pickSourcesForExam(
          config.subjectFilter,
          config.selectedTopics
        );

        let cluster1: WrongQuestionItem[] | undefined;
        let cluster2: WrongQuestionItem[] | undefined;
        if (
          config.scope === "review_wrong" &&
          config.reviewQuestions &&
          config.reviewQuestions.length > 0
        ) {
          const allWrong = config.reviewQuestions;
          const mid = Math.ceil(allWrong.length / 2);
          cluster1 = allWrong.slice(0, mid);
          cluster2 =
            allWrong.slice(mid).length > 0
              ? allWrong.slice(mid)
              : allWrong.slice(0, mid);
        }

        let completedQuestions = 0;

        const runOne = async (
          passageIndex: 1 | 2,
          source: (typeof initial)[0] | undefined,
          reviewCluster: WrongQuestionItem[] | undefined
        ) => {
          const passage = await runPassageStateMachine({
            passageIndex,
            initialSource: source,
            takeFallbackSource: takeFallback,
            reviewCluster,
            config,
            model: modelUsed,
            startedAtMs,
            emitLog,
          });

          completedQuestions += passage.questions.length;

          send({
            type: "passage_ready",
            passageIndex,
            passage,
          });
          send({
            type: "progress",
            completedQuestions,
            totalQuestions: 10,
          });
          send({
            type: "step",
            stepId: "generate",
            status: completedQuestions >= 10 ? "done" : "active",
            detail: `${completedQuestions}/10 câu`,
          });

          return passage;
        };

        const [passage1, passage2] = await Promise.all([
          runOne(1, section === "science" ? initial[0] : undefined, cluster1),
          runOne(2, section === "science" ? initial[1] : undefined, cluster2),
        ]);

        send({
          type: "step",
          stepId: "generate",
          status: "done",
          detail: "10/10 câu",
        });

        send({
          type: "step",
          stepId: "format",
          status: "active",
          detail: "công thức, trình bày",
        });
        emitLog("Đang chuẩn hóa công thức KaTeX và bảng biểu...", "info");
        await new Promise((resolve) => setTimeout(resolve, 200));
        send({
          type: "step",
          stepId: "format",
          status: "done",
          detail: "công thức, trình bày",
        });

        send({
          type: "step",
          stepId: "merge",
          status: "active",
        });
        emitLog("Đang ghép 2 ngữ liệu thành tờ đề hoàn chỉnh...", "info");
        await new Promise((resolve) => setTimeout(resolve, 180));
        send({
          type: "step",
          stepId: "merge",
          status: "done",
        });

        const durationSeconds = Math.max(
          1,
          Math.floor((Date.now() - startedAtMs) / 1000)
        );
        emitLog(
          `Hoàn tất đề thi ${examCode} (10/10 câu) trong ${formatElapsedTimestamp(
            startedAtMs
          )}`,
          "success"
        );

        send({
          type: "complete",
          exam: {
            examCode,
            createdAt: new Date().toISOString(),
            config: { ...config, examCode },
            modelUsed,
            durationSeconds,
            passages: [passage1, passage2],
          },
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Đã xảy ra lỗi không xác định khi tạo đề.";
        emitLog(`Lỗi hệ thống: ${message}`, "error");
        send({
          type: "error",
          message,
        });
      } finally {
        req.signal.removeEventListener("abort", onRequestAbort);
        if (!closed) {
          cleanup();
          try {
            controller.close();
          } catch {
            // already closed
          }
        } else {
          cleanup();
        }
      }
    },
    cancel() {
      // Stream cancelled by client disconnect; abort listener/cleanup handles heartbeat
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
