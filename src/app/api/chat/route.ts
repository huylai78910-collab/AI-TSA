import { NextRequest, NextResponse } from "next/server";
import type { ChatSkillId, ExamMode } from "@/types/exam";
import { CHAT_SKILLS, GRADING_MODE_SYSTEM_PROMPT } from "@/lib/chat-skills";
import { callGeminiChat, type ChatImagePayload } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE_CHAT_SYSTEM_PROMPT = `Bạn là **Shiba AI**, gia sư luyện thi Đánh giá tư duy (TSA) Đại học Bách khoa Hà Nội thân thiện, thông minh và cực kỳ chính xác.

Quy tắc trả lời:
1. Giao tiếp hoàn toàn bằng tiếng Việt tự nhiên, khích lệ tinh thần học tập nhưng trình bày khoa học, rõ ràng.
2. Mọi công thức Toán, Vật lý, Hóa học, phương trình phản ứng BẮT BUỘC bọc trong \`$...$\` (inline) hoặc \`$$...$$\` (block) để hiển thị đẹp bằng KaTeX.
3. Dùng gạch đầu dòng, tiêu đề ngắn hoặc bảng Markdown khi phân tích/so sánh.
4. Khi giải bài tập, luôn kiểm tra lại kết quả số và đơn vị trước khi kết luận.`;

interface ChatRequestBody {
  message?: string;
  mode?: ExamMode;
  skillId?: ChatSkillId | null;
  isGradingMode?: boolean;
  images?: ChatImagePayload[];
  history?: { role: "user" | "assistant"; content: string }[];
  examHistorySummary?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const message = (body.message ?? "").trim();
    const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];

    if (!message && images.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 ảnh." },
        { status: 400 }
      );
    }

    const mode: ExamMode = ["standard", "advanced", "deep"].includes(
      body.mode ?? ""
    )
      ? body.mode!
      : "standard";

    const parts: string[] = [BASE_CHAT_SYSTEM_PROMPT];

    if (body.skillId && CHAT_SKILLS[body.skillId]) {
      parts.push(CHAT_SKILLS[body.skillId].systemPrompt);
    }

    if (body.isGradingMode) {
      parts.push(GRADING_MODE_SYSTEM_PROMPT);
    }

    if (body.examHistorySummary?.trim()) {
      parts.push(
        `### DỮ LIỆU LỊCH SỬ LÀM BÀI CỦA HỌC SINH:\n${body.examHistorySummary.trim()}`
      );
    }

    const systemInstruction = parts.join("\n\n");
    const finalMessage =
      message ||
      (body.isGradingMode
        ? "Hãy chấm chi tiết bài làm trong ảnh của tôi từng bước một và chỉ ra lỗi sai."
        : "Hãy đọc kỹ đề bài trong ảnh này và giải chi tiết từng bước cho tôi.");

    const validImages: ChatImagePayload[] = images
      .filter(
        (img) =>
          img &&
          typeof img.dataBase64 === "string" &&
          img.dataBase64.length > 0 &&
          typeof img.mimeType === "string" &&
          img.mimeType.startsWith("image/")
      )
      .slice(0, 4);

    const history = Array.isArray(body.history)
      ? body.history.filter(
          (h) =>
            (h.role === "user" || h.role === "assistant") &&
            typeof h.content === "string"
        )
      : [];

    const result = await callGeminiChat({
      mode,
      systemInstruction,
      history,
      message: finalMessage,
      images: validImages,
    });

    return NextResponse.json({
      reply: result.reply,
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Đã xảy ra lỗi khi gọi Gemini Chat.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
