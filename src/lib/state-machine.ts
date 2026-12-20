import type {
  ExamConfig,
  ExamSection,
  FixerOutput,
  LogLevel,
  PassageData,
  Question,
  SourceItem,
  SubjectType,
  VerifierOutput,
  WriterOutput,
  WrongQuestionItem,
} from "@/types/exam";
import { compareAnswers } from "@/lib/compare-answers";
import { callGeminiJson } from "@/lib/gemini";
import { MODE_DETAILS, SECTION_LABELS } from "@/lib/curriculum";
import {
  FIXER_JSON_SCHEMA,
  FIXER_PROMPT,
  VERIFIER_JSON_SCHEMA,
  VERIFIER_PROMPT,
  WRITER_JSON_SCHEMA,
  getWriterPromptForSection,
} from "@/lib/prompts";

const MAX_REWRITES = 1;

export function formatElapsedTimestamp(startedAtMs: number): string {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - startedAtMs) / 1000)
  );
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function difficultyLabel(difficulty: ExamConfig["difficulty"]): string {
  switch (difficulty) {
    case "easy":
      return "Dễ hơn chuẩn TSA (tập trung đọc hiểu số liệu và tính toán cơ bản)";
    case "hard":
      return "Khó hơn chuẩn TSA (tăng câu hỏi suy luận nhiều bước và tính toán định lượng)";
    case "extreme":
      return "Siêu khó (câu hỏi phân loại cao, kết hợp phân tích sai số và mô hình hóa)";
    case "standard":
    default:
      return "Chuẩn TSA ĐHBKHN (cân bằng giữa đọc hiểu thí nghiệm, suy luận và tính toán)";
  }
}

function normalizeQuestionType(rawType: unknown): Question["type"] {
  if (
    rawType === "multiple_choice" ||
    rawType === "true_false" ||
    rawType === "fill_blank"
  ) {
    return rawType;
  }
  return "multiple_choice";
}

function normalizeSingleQuestion(q: Partial<Question>, id: number): Question {
  const type = normalizeQuestionType(q.type);
  const options = Array.isArray(q.options)
    ? q.options.map((o) => String(o ?? "").trim()).filter(Boolean)
    : [];
  return {
    id,
    type,
    content: String(q.content ?? "").trim(),
    options: type === "fill_blank" ? [] : options,
    correctAnswer: String(q.correctAnswer ?? "").trim(),
    explanation: String(q.explanation ?? "").trim(),
  };
}

function normalizeQuestions(rawQuestions: Question[]): Question[] {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions
    .filter((q) => q && typeof q === "object")
    .slice(0, 5)
    .map((q, index) => normalizeSingleQuestion(q, index + 1))
    .filter((q) => q.content.length > 0 && q.correctAnswer.length > 0);
}

function mapDisplayQuestionIds(
  passageIndex: 1 | 2,
  questions: Question[]
): Question[] {
  const offset = passageIndex === 1 ? 0 : 5;
  return questions.map((q, idx) => ({
    ...q,
    id: offset + idx + 1,
  }));
}

function formatQuestionNumbers(
  passageIndex: 1 | 2,
  localIds: number[]
): string {
  const offset = passageIndex === 1 ? 0 : 5;
  return localIds.map((id) => `câu ${offset + id}`).join(", ");
}

function buildWriterPrompt({
  passageIndex,
  section,
  source,
  config,
  reviewCluster,
}: {
  passageIndex: 1 | 2;
  section: ExamSection;
  source?: SourceItem;
  config: ExamConfig;
  reviewCluster?: WrongQuestionItem[];
}): string {
  const topicsText =
    config.selectedTopics && config.selectedTopics.length > 0
      ? config.selectedTopics.join(", ")
      : "Tổng hợp cấu trúc TSA chuẩn";

  const strictNote =
    config.mode === "deep"
      ? "\nChế độ CHUYÊN SÂU: Kiểm tra cực kì nghiêm ngặt các phép biến đổi, đơn vị, điều kiện xác định và đảm bảo tuyệt đối không có đáp án nhiễu trùng với đáp án đúng."
      : "";

  if (config.scope === "review_wrong" && reviewCluster && reviewCluster.length > 0) {
    const samples = reviewCluster
      .slice(0, 5)
      .map(
        (w, i) =>
          `${i + 1}. [${w.subject}] ${w.question.content}\n   - Dạng: ${w.question.type}\n   - Đáp án gốc: ${w.question.correctAnswer}`
      )
      .join("\n");

    return `NHIỆM VỤ ĐẶC BIỆT: TẠO ĐỀ ÔN TẬP ĐẲNG CẤU TỪ CÁC CÂU LÀM SAI (${SECTION_LABELS[section]} — Nhóm ${passageIndex}).
Dựa trên các câu hỏi người học đã làm sai dưới đây, hãy viết 1 ngữ liệu ngắn gọn/tổng hợp bối cảnh (công thức KaTeX chuẩn) và tạo đúng 5 câu hỏi MỚI **tương tự (đẳng cấu)**: đổi số liệu, bối cảnh, chất hóa học/hiện tượng vật lý/dữ kiện nhưng giữ nguyên đúng dạng tư duy & kiến thức cốt lõi của các câu sai mẫu:

${samples}

Mức độ: ${difficultyLabel(config.difficulty)}.${strictNote}
Bắt buộc trả đúng JSON 5 câu hỏi (id từ 1 đến 5) kết hợp multiple_choice, true_false, fill_blank.`;
  }

  if (section === "math") {
    return `PHẦN THI: TƯ DUY TOÁN HỌC (TSA ĐHBKHN) — Phần ${passageIndex} (5 câu hỏi).
Chủ đề/chương trọng tâm: ${topicsText}.
Mức độ: ${difficultyLabel(config.difficulty)}.${strictNote}

Hãy biên soạn:
- \`title\`: Tên ngắn gọn cho cụm câu hỏi Toán học (ví dụ: "${
      passageIndex === 1
        ? "PHẦN I: HÀM SỐ, LÔGARIT & XÁC SUẤT"
        : "PHẦN II: HÌNH HỌC OXYZ, TÍCH PHÂN & ỨNG DỤNG"
    }").
- \`passage\`: Tóm tắt ngắn gọn ngữ cảnh/chú ý chung cho cụm 5 câu (hoặc 1 bài toán thực tế mở đầu có bảng số liệu Markdown nếu phù hợp).
- \`questions\`: Đúng 5 câu hỏi Toán học chuẩn TSA (id từ 1 đến 5), kết hợp: 2-3 câu \`multiple_choice\`, 1-2 câu \`true_false\` (mỗi câu 3-4 mệnh đề độc lập), và 1 câu \`fill_blank\` (ghi rõ quy tắc làm tròn nếu số thập phân).`;
  }

  if (section === "reading") {
    const readingGenre =
      passageIndex === 1
        ? "bài đọc khoa học – công nghệ hoặc y sinh"
        : "bài đọc nghị luận xã hội, kinh tế – môi trường hoặc tự sự giàu tính suy luận";
    return `PHẦN THI: TƯ DUY ĐỌC HIỂU (TSA ĐHBKHN) — Ngữ liệu ${passageIndex}.
Thể loại ưu tiên: ${readingGenre}.
Chủ đề/dạng văn bản chọn: ${topicsText}.
Mức độ: ${difficultyLabel(config.difficulty)}.${strictNote}

Hãy biên soạn:
- \`title\`: Tiêu đề bài đọc in hoa hấp dẫn, chân thực.
- \`passage\`: Văn bản đọc hiểu hoàn chỉnh dài khoảng 350–500 từ, chia đoạn rõ ràng ([1], [2], [3], [4]...), giàu thông tin để kiểm tra đọc hiểu chi tiết, suy luận và liên hệ.
- \`questions\`: Đúng 5 câu hỏi chuẩn TSA (id từ 1 đến 5), kết hợp: 2-3 câu \`multiple_choice\`, 1-2 câu \`true_false\`, và 1 câu \`fill_blank\` (điền từ/cụm từ chính xác có trong bài đọc hoặc con số cụ thể từ bài đọc).`;
  }

  // Default: Science section backed by data/sources.json
  if (!source) {
    return `PHẦN THI: TƯ DUY KHOA HỌC / GIẢI QUYẾT VẤN ĐỀ (TSA ĐHBKHN) — Ngữ liệu ${passageIndex}.
Chủ đề/phạm vi ưu tiên: ${topicsText}.
Yêu cầu mức độ: ${difficultyLabel(config.difficulty)}.${strictNote}
Hãy biên soạn 1 ngữ liệu khoa học thực tế chuẩn TSA (có bảng số liệu Markdown và công thức KaTeX chuẩn) và đúng 5 câu hỏi (id từ 1 đến 5) kết hợp cả 3 dạng: multiple_choice, true_false, fill_blank.`;
  }

  return `Tư liệu khoa học gốc:
- Môn học: ${source.subject}
- Tiêu đề: ${source.title}
- Nội dung chi tiết:
${source.content}
- Các dữ kiện trọng tâm: ${source.keyDataPoints.join("; ")}

Phạm vi/chủ đề ưu tiên: ${topicsText}.
Yêu cầu mức độ: ${difficultyLabel(config.difficulty)}.${strictNote}
Hãy biên soạn 1 ngữ liệu khoa học chuẩn TSA (có thể giữ/cải biên bảng số liệu Markdown) và đúng 5 câu hỏi (id từ 1 đến 5) kết hợp cả 3 dạng: multiple_choice, true_false, fill_blank.`;
}

function getDefaultSubjectForSection(
  section: ExamSection,
  source?: SourceItem,
  reviewCluster?: WrongQuestionItem[]
): SubjectType {
  if (section === "math") return "Toán học";
  if (section === "reading") return "Đọc hiểu";
  if (source) return source.subject;
  if (reviewCluster && reviewCluster[0]?.subject) {
    const s = reviewCluster[0].subject;
    if (
      s === "Vật lý" ||
      s === "Hóa học" ||
      s === "Sinh học" ||
      s === "Toán học" ||
      s === "Đọc hiểu"
    ) {
      return s;
    }
  }
  return "Vật lý";
}

export interface RunPassageStateMachineParams {
  passageIndex: 1 | 2;
  initialSource?: SourceItem;
  takeFallbackSource: () => SourceItem | null;
  reviewCluster?: WrongQuestionItem[];
  config: ExamConfig;
  model: string;
  startedAtMs: number;
  emitLog: (message: string, level: LogLevel, passageIndex: 1 | 2) => void;
}

export async function runPassageStateMachine({
  passageIndex,
  initialSource,
  takeFallbackSource,
  reviewCluster,
  config,
  model,
  startedAtMs,
  emitLog,
}: RunPassageStateMachineParams): Promise<PassageData> {
  const section: ExamSection = config.section ?? "science";
  const maxFixAttempts = MODE_DETAILS[config.mode]?.verificationRounds ?? 1;
  let currentSource = initialSource;
  let rewriteCount = 0;
  let totalAttempts = 0;

  while (true) {
    totalAttempts += 1;

    if (config.scope === "review_wrong") {
      emitLog(
        `Ngữ liệu ${passageIndex}: Phân tích ${reviewCluster?.length ?? 0} câu sai để sinh đề đẳng cấu`,
        "info",
        passageIndex
      );
    } else if (section === "science" && currentSource) {
      emitLog(
        `Ngữ liệu ${passageIndex}: Đọc tư liệu "${currentSource.title}" (${currentSource.subject})`,
        "info",
        passageIndex
      );
    } else {
      emitLog(
        `Ngữ liệu ${passageIndex}: Chuẩn bị ma trận ${SECTION_LABELS[section]}`,
        "info",
        passageIndex
      );
    }

    emitLog(
      `Ngữ liệu ${passageIndex}: Viết ngữ liệu và 5 câu hỏi`,
      "info",
      passageIndex
    );

    const writerInput = buildWriterPrompt({
      passageIndex,
      section,
      source: currentSource,
      config,
      reviewCluster,
    });

    const writerRes = await callGeminiJson<WriterOutput>({
      model,
      mode: config.mode,
      systemInstruction: getWriterPromptForSection(section),
      prompt: writerInput,
      schema: WRITER_JSON_SCHEMA,
    });

    const fallbackTitle =
      currentSource?.title?.toUpperCase() ||
      (config.scope === "review_wrong"
        ? `ÔN TẬP ĐẲNG CẤU - PHẦN ${passageIndex}`
        : `${SECTION_LABELS[section].toUpperCase()} - PHẦN ${passageIndex}`);

    const title = String(writerRes.title ?? "").trim() || fallbackTitle;
    const passage =
      String(writerRes.passage ?? "").trim() || currentSource?.content || "";
    let questions = normalizeQuestions(writerRes.questions || []);

    if (questions.length < 5 || !passage) {
      if (rewriteCount < MAX_REWRITES) {
        rewriteCount += 1;
        emitLog(
          `Ngữ liệu ${passageIndex}: Bản nháp chưa đủ dữ kiện (${questions.length}/5 câu), đang viết lại`,
          "warn",
          passageIndex
        );
        continue;
      }
      throw new Error(
        `Ngữ liệu ${passageIndex}: Tác giả chỉ sinh ${questions.length}/5 câu hỏi hợp lệ.`
      );
    }

    let verifiedAll = false;

    for (let fixAttempt = 0; fixAttempt <= maxFixAttempts; fixAttempt++) {
      emitLog(
        `Ngữ liệu ${passageIndex}: ${
          fixAttempt === 0 ? "Viết xong" : "Sửa xong"
        }, tự giải lại để kiểm tra đáp án`,
        "info",
        passageIndex
      );

      // Strip correctAnswer and explanation completely for blind independent verification
      const blindQuestions = questions.map((q) => ({
        id: q.id,
        type: q.type,
        content: q.content,
        options: q.options,
      }));

      const verifierInput = `NGỮ LIỆU (${SECTION_LABELS[section]}):
Tiêu đề: ${title}
${passage}

DANH SÁCH 5 CÂU HỎI (ĐÃ ẨN ĐÁP ÁN):
${JSON.stringify(blindQuestions, null, 2)}

Hãy tự giải độc lập từng câu hỏi theo đúng id từ 1 đến 5 và kiểm tra xem có lỗi đề nào không.`;

      const verifierRes = await callGeminiJson<VerifierOutput>({
        model,
        mode: config.mode,
        systemInstruction: VERIFIER_PROMPT,
        prompt: verifierInput,
        schema: VERIFIER_JSON_SCHEMA,
      });

      const comparison = compareAnswers(
        questions,
        verifierRes.solvedQuestions || []
      );

      if (comparison.failedQuestionIds.length === 0) {
        verifiedAll = true;
        emitLog(
          `Ngữ liệu ${passageIndex}: Kiểm tra đạt chuẩn 5/5 câu ✓`,
          "success",
          passageIndex
        );
        break;
      }

      const failedLabels = formatQuestionNumbers(
        passageIndex,
        comparison.failedQuestionIds
      );

      if (fixAttempt < maxFixAttempts) {
        emitLog(
          `Ngữ liệu ${passageIndex}: Phát hiện lỗi ở ${failedLabels}, đang sửa (lần ${
            fixAttempt + 1
          }/${maxFixAttempts})`,
          "warn",
          passageIndex
        );

        const failedQuestions = questions.filter((q) =>
          comparison.failedQuestionIds.includes(q.id)
        );

        const fixerInput = `NGỮ LIỆU GỐC (${SECTION_LABELS[section]}):
Tiêu đề: ${title}
${passage}

DANH SÁCH failedQuestionIds: ${JSON.stringify(comparison.failedQuestionIds)}

CÁC CÂU BỊ LỖI CẦN SỬA (kèm lý do sai từ Giám khảo độc lập):
${JSON.stringify(
  failedQuestions.map((q) => ({
    ...q,
    failureReason: comparison.reasons[String(q.id)],
  })),
  null,
  2
)}

Chỉ sửa lại đúng các câu hỏi trên và giữ nguyên id, type của từng câu. Không thay đổi nội dung các câu đã đạt chuẩn.`;

        const fixerRes = await callGeminiJson<FixerOutput>({
          model,
          mode: config.mode,
          systemInstruction: FIXER_PROMPT,
          prompt: fixerInput,
          schema: FIXER_JSON_SCHEMA,
        });

        const fixedMap = new Map<number, Question>();
        for (const fq of Array.isArray(fixerRes.fixedQuestions)
          ? fixerRes.fixedQuestions
          : []) {
          if (!fq || typeof fq !== "object") continue;
          const fixedId = Number(fq.id);
          if (!comparison.failedQuestionIds.includes(fixedId)) continue;
          const normalized = normalizeSingleQuestion(fq, fixedId);
          if (!normalized.content || !normalized.correctAnswer) continue;
          fixedMap.set(fixedId, normalized);
        }

        questions = questions.map((q) => fixedMap.get(q.id) ?? q);
      } else {
        emitLog(
          `Ngữ liệu ${passageIndex}: Vẫn còn lỗi ở ${failedLabels} sau ${maxFixAttempts} lần sửa`,
          "warn",
          passageIndex
        );
      }
    }

    const subject = getDefaultSubjectForSection(
      section,
      currentSource,
      reviewCluster
    );
    const sourceId =
      currentSource?.id ||
      (config.scope === "review_wrong"
        ? `review-${passageIndex}`
        : `${section}-${passageIndex}`);
    const sourceTitle =
      currentSource?.title ||
      (config.scope === "review_wrong"
        ? "Đề ôn tập đẳng cấu từ Sổ câu sai"
        : SECTION_LABELS[section]);

    if (verifiedAll) {
      return {
        passageIndex,
        sourceId,
        sourceTitle,
        subject,
        title,
        passage,
        questions: mapDisplayQuestionIds(passageIndex, questions),
        verified: true,
        attempts: totalAttempts,
        rewrites: rewriteCount,
      };
    }

    if (rewriteCount < MAX_REWRITES) {
      rewriteCount += 1;
      if (section === "science" && config.scope !== "review_wrong") {
        const fallback = takeFallbackSource();
        if (fallback) {
          currentSource = fallback;
          emitLog(
            `Ngữ liệu ${passageIndex}: Đổi sang tư liệu "${currentSource.title}" và viết lại từ đầu`,
            "warn",
            passageIndex
          );
          continue;
        }
      }
      emitLog(
        `Ngữ liệu ${passageIndex}: Viết lại từ đầu`,
        "warn",
        passageIndex
      );
      continue;
    }

    emitLog(
      `Ngữ liệu ${passageIndex}: Hoàn tất bản tốt nhất sau ${rewriteCount} lần viết lại (${formatElapsedTimestamp(
        startedAtMs
      )})`,
      "warn",
      passageIndex
    );

    return {
      passageIndex,
      sourceId,
      sourceTitle,
      subject,
      title,
      passage,
      questions: mapDisplayQuestionIds(passageIndex, questions),
      verified: false,
      attempts: totalAttempts,
      rewrites: rewriteCount,
    };
  }
}
