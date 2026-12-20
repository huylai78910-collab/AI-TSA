import type {
  Question,
  VerifierComparisonResult,
  VerifierSolvedItem,
} from "@/types/exam";

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFC")
    .replace(/\s+/g, " ");
}

function extractMultipleChoiceLetter(value: string): string {
  const cleaned = value.trim().toUpperCase();
  const direct = cleaned.match(/^([ABCD])(?:[.)\s:]|$)/);
  if (direct) return direct[1];
  const any = cleaned.match(/\b([ABCD])\b/);
  return any ? any[1] : cleaned;
}

export function parseTrueFalseSequence(value: string): boolean[] {
  if (!value) return [];
  const tokens = value
    .split(/[,;|/\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const result: boolean[] = [];
  for (const token of tokens) {
    const cleaned = normalizeText(token).replace(/^[a-z0-9]+[.)]\s*/, "");
    if (
      cleaned === "đúng" ||
      cleaned === "dung" ||
      cleaned === "đ" ||
      cleaned === "d" ||
      cleaned === "true" ||
      cleaned === "t"
    ) {
      result.push(true);
    } else if (
      cleaned === "sai" ||
      cleaned === "s" ||
      cleaned === "false" ||
      cleaned === "f"
    ) {
      result.push(false);
    }
  }
  return result;
}

function extractNumericValue(value: string): number | null {
  const cleaned = value
    .trim()
    .replace(/\u2212/g, "-")
    .replace(/\s+/g, "")
    .replace(/%$/, "");

  const match = cleaned.match(/^(-?\d+(?:[.,]\d+)?)(?:[a-zA-Zµ°Ω]+.*)?$/);
  if (!match) return null;

  const numStr = match[1].replace(",", ".");
  const num = Number.parseFloat(numStr);
  return Number.isFinite(num) ? num : null;
}

export function compareSingleAnswer(
  type: Question["type"],
  authorAnswer: string,
  verifierAnswer: string,
  expectedOptionCount = 0
): { match: boolean; reason?: string } {
  if (!verifierAnswer || !verifierAnswer.trim()) {
    return { match: false, reason: "Giám khảo không trả về đáp án." };
  }

  if (type === "multiple_choice") {
    const a = extractMultipleChoiceLetter(authorAnswer);
    const v = extractMultipleChoiceLetter(verifierAnswer);
    if (a === v && ["A", "B", "C", "D"].includes(a)) {
      return { match: true };
    }
    return {
      match: false,
      reason: `Lệch đáp án trắc nghiệm (tác giả: "${a}", giám khảo tự giải: "${v}").`,
    };
  }

  if (type === "true_false") {
    const aSeq = parseTrueFalseSequence(authorAnswer);
    const vSeq = parseTrueFalseSequence(verifierAnswer);

    if (expectedOptionCount > 0 && aSeq.length !== expectedOptionCount) {
      return {
        match: false,
        reason: `Số đáp án Đúng/Sai của tác giả (${aSeq.length}) không khớp số mệnh đề (${expectedOptionCount}).`,
      };
    }

    if (aSeq.length === 0 || aSeq.length !== vSeq.length) {
      return {
        match: false,
        reason: `Lệch cấu trúc Đúng/Sai (tác giả: "${authorAnswer}", giám khảo: "${verifierAnswer}").`,
      };
    }

    const diffIndexes: number[] = [];
    for (let i = 0; i < aSeq.length; i++) {
      if (aSeq[i] !== vSeq[i]) {
        diffIndexes.push(i + 1);
      }
    }

    if (diffIndexes.length === 0) {
      return { match: true };
    }

    return {
      match: false,
      reason: `Lệch ở mệnh đề số ${diffIndexes.join(", ")} (tác giả: "${authorAnswer}", giám khảo: "${verifierAnswer}").`,
    };
  }

  // fill_blank
  const aNum = extractNumericValue(authorAnswer);
  const vNum = extractNumericValue(verifierAnswer);

  if (aNum !== null && vNum !== null) {
    const absDiff = Math.abs(aNum - vNum);
    const relDiff = absDiff / Math.max(Math.abs(aNum), Math.abs(vNum), 1);
    if (absDiff <= 0.02 || relDiff <= 0.01) {
      return { match: true };
    }
    return {
      match: false,
      reason: `Lệch giá trị số (tác giả: "${authorAnswer}", giám khảo tính: "${verifierAnswer}").`,
    };
  }

  const aText = normalizeText(authorAnswer).replace(/[.,;:!?]+$/g, "");
  const vText = normalizeText(verifierAnswer).replace(/[.,;:!?]+$/g, "");
  if (aText === vText) {
    return { match: true };
  }
  return {
    match: false,
    reason: `Lệch đáp án điền khuyết (tác giả: "${authorAnswer}", giám khảo: "${verifierAnswer}").`,
  };
}

export function compareAnswers(
  questions: Question[],
  solvedQuestions: VerifierSolvedItem[]
): VerifierComparisonResult {
  const solvedMap = new Map<number, VerifierSolvedItem>();
  for (const item of solvedQuestions) {
    solvedMap.set(item.id, item);
  }

  const failedQuestionIds: number[] = [];
  const reasons: Record<string, string> = {};

  for (const q of questions) {
    const solved = solvedMap.get(q.id);
    if (!solved) {
      failedQuestionIds.push(q.id);
      reasons[String(q.id)] = "Giám khảo bỏ sót câu hỏi này khi kiểm định.";
      continue;
    }

    if (solved.hasFlaw) {
      failedQuestionIds.push(q.id);
      reasons[String(q.id)] =
        solved.flawReason?.trim() ||
        `Giám khảo phát hiện lỗi logic/dữ kiện. ${solved.reasoning}`.slice(0, 260);
      continue;
    }

    const cmp = compareSingleAnswer(
      q.type,
      q.correctAnswer,
      solved.solvedAnswer,
      q.type === "true_false" ? q.options.length : 0
    );

    if (!cmp.match) {
      failedQuestionIds.push(q.id);
      const shortReasoning = solved.reasoning
        ? ` | Lập luận giám khảo: ${solved.reasoning}`
        : "";
      reasons[String(q.id)] = `${cmp.reason}${shortReasoning}`;
    }
  }

  return { failedQuestionIds, reasons };
}
