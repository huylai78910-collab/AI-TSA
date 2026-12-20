import { GoogleGenAI } from "@google/genai";
import type { ExamMode } from "@/types/exam";

export function resolveModelChainForMode(mode: ExamMode): string[] {
  switch (mode) {
    case "deep":
      return ["gemini-4-carbon", "gemini-4-hydrogen", "gemini-3.5-flash-lite"];
    case "advanced":
      return ["gemini-4-hydrogen", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
    case "standard":
    default:
      return ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  }
}

export function resolveModelForMode(mode: ExamMode): string {
  return resolveModelChainForMode(mode)[0];
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "Thiếu GEMINI_API_KEY trong file .env.local. Vui lòng cấu hình API key trước khi gọi AI."
    );
  }
  return new GoogleGenAI({ apiKey });
}

const modelCooldownUntil = new Map<string, number>();

function isModelOnCooldown(modelName: string): boolean {
  const until = modelCooldownUntil.get(modelName);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(modelName);
    return false;
  }
  return true;
}

function recordModelCooldown(modelName: string, errMessage: string): void {
  const lower = errMessage.toLowerCase();
  // Hard quota limit (e.g. free tier limit: 0) or unknown model -> skip for 5 minutes
  if (
    lower.includes("limit: 0") ||
    lower.includes("not found") ||
    lower.includes("404") ||
    lower.includes("permission")
  ) {
    modelCooldownUntil.set(modelName, Date.now() + 5 * 60 * 1000);
    return;
  }
  // Temporary overload / rate limit -> skip for 60 seconds
  if (
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("429")
  ) {
    modelCooldownUntil.set(modelName, Date.now() + 60 * 1000);
  }
}

function filterCandidatesByCooldown(candidates: string[]): string[] {
  const available = candidates.filter((m) => !isModelOnCooldown(m));
  return available.length > 0 ? available : candidates;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    const withoutStart = trimmed.replace(/^```(?:json)?\s*/i, "");
    return withoutStart.replace(/\s*```$/, "").trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function escapeInvalidBackslashes(text: string): string {
  return text.replace(/\\(?!(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))/g, "\\\\");
}

function escapeControlCharsInStrings(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
    }
    out += ch;
  }
  return out;
}

function parseJsonSafely<T>(raw: string): T {
  const jsonText = extractJsonString(raw);
  try {
    return JSON.parse(jsonText) as T;
  } catch (firstErr) {
    const repaired = escapeInvalidBackslashes(jsonText);
    try {
      return JSON.parse(repaired) as T;
    } catch {
      try {
        return JSON.parse(escapeControlCharsInStrings(repaired)) as T;
      } catch {
        throw new Error(
          `Không thể phân tích JSON từ Gemini API: ${
            firstErr instanceof Error ? firstErr.message : String(firstErr)
          }`
        );
      }
    }
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} quá thời gian (${Math.round(ms / 1000)}s)`)),
          ms
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface CallGeminiJsonParams {
  model: string;
  mode?: ExamMode;
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}

export async function callGeminiJson<T>({
  model,
  mode,
  systemInstruction,
  prompt,
  schema,
}: CallGeminiJsonParams): Promise<T> {
  const ai = getGeminiClient();
  const rawCandidates = Array.from(
    new Set([
      model,
      ...(mode
        ? resolveModelChainForMode(mode)
        : ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]),
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ])
  );
  const candidates = filterCandidatesByCooldown(rawCandidates);

  let lastError = "Unknown error";

  for (const candidateModel of candidates) {
    const timeoutMs = candidateModel.includes("flash-lite") ? 60000 : 25000;

    try {
      const interaction = await withTimeout(
        ai.interactions.create(
          {
            model: candidateModel,
            system_instruction: systemInstruction,
            input: prompt,
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema,
            },
          },
          { maxRetries: 0 }
        ),
        timeoutMs,
        candidateModel
      );

      const text = interaction.output_text;
      if (!text) {
        throw new Error(`${candidateModel} trả về nội dung rỗng.`);
      }
      return parseJsonSafely<T>(text);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      recordModelCooldown(candidateModel, lastError);
      console.warn(
        `[Gemini] interactions.create failed (${candidateModel}): ${lastError}. Trying next candidate...`
      );
    }
  }

  const fallbackModels = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  for (const fallbackModel of fallbackModels) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: fallbackModel,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseJsonSchema: schema,
          },
        }),
        60000,
        `${fallbackModel} (generateContent)`
      );
      if (!response.text) {
        throw new Error("generateContent trả về nội dung rỗng.");
      }
      return parseJsonSafely<T>(response.text);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      recordModelCooldown(fallbackModel, lastError);
      console.warn(
        `[Gemini] generateContent fallback failed (${fallbackModel}): ${lastError}`
      );
    }
  }

  throw new Error(
    `Gemini API thất bại trên tất cả model (${candidates.join(", ")}). Lỗi gần nhất: ${lastError}`
  );
}

export interface ChatImagePayload {
  mimeType: string;
  dataBase64: string;
}

export interface CallGeminiChatParams {
  mode: ExamMode;
  systemInstruction: string;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
  images?: ChatImagePayload[];
}

export async function callGeminiChat({
  mode,
  systemInstruction,
  history,
  message,
  images = [],
}: CallGeminiChatParams): Promise<{ reply: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const candidates = filterCandidatesByCooldown(
    Array.from(
      new Set([
        ...resolveModelChainForMode(mode),
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
      ])
    )
  );

  const historyText =
    history.length > 0
      ? history
          .slice(-8)
          .map(
            (h) =>
              `${h.role === "user" ? "Học sinh" : "Trợ lý Shiba AI"}: ${h.content}`
          )
          .join("\n\n")
      : "";

  const composedPrompt = historyText
    ? `Lịch sử hội thoại gần đây:\n${historyText}\n\nTin nhắn mới của học sinh:\n${message}`
    : message;

  const limitedImages = images.slice(0, 4);

  const interactionInput =
    limitedImages.length > 0
      ? [
          { type: "text" as const, text: composedPrompt },
          ...limitedImages.map((img) => ({
            type: "image" as const,
            data: img.dataBase64,
            mime_type: img.mimeType as
              | "image/png"
              | "image/jpeg"
              | "image/webp"
              | "image/gif",
          })),
        ]
      : composedPrompt;

  let lastError = "Unknown error";

  for (const candidateModel of candidates) {
    const timeoutMs = candidateModel.includes("flash-lite") ? 45000 : 18000;
    try {
      const interaction = await withTimeout(
        ai.interactions.create(
          {
            model: candidateModel,
            system_instruction: systemInstruction,
            input: interactionInput,
            store: false,
          },
          { maxRetries: 0 }
        ),
        timeoutMs,
        candidateModel
      );
      if (!interaction.output_text) {
        throw new Error(`${candidateModel} trả về phản hồi rỗng.`);
      }
      return { reply: interaction.output_text, modelUsed: candidateModel };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      recordModelCooldown(candidateModel, lastError);
      console.warn(
        `[Gemini Chat] interactions.create failed (${candidateModel}): ${lastError}. Trying next...`
      );
    }
  }

  // Fallback to generateContent (supports inlineData multimodal cleanly)
  const fallbackModel = "gemini-3.5-flash-lite";
  try {
    const parts = [
      { text: composedPrompt },
      ...limitedImages.map((img) => ({
        inlineData: {
          mimeType: img.mimeType,
          data: img.dataBase64,
        },
      })),
    ];
    const response = await withTimeout(
      ai.models.generateContent({
        model: fallbackModel,
        contents: [{ role: "user", parts }],
        config: { systemInstruction },
      }),
      45000,
      `${fallbackModel} (generateContent)`
    );
    if (!response.text) {
      throw new Error("generateContent trả về phản hồi rỗng.");
    }
    return { reply: response.text, modelUsed: fallbackModel };
  } catch (err) {
    const finalMsg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Không thể kết nối Gemini Chat (${candidates.join(", ")}). Lỗi: ${finalMsg || lastError}`
    );
  }
}
