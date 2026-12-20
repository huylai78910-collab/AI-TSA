import type { ChatSkillId } from "@/types/exam";

export interface ChatCommandTemplate {
  id: string;
  label: string;
  description: string;
  prompt: string;
  includeExamHistory?: boolean;
}

export const CHAT_COMMAND_TEMPLATES: ChatCommandTemplate[] = [
  {
    id: "practice",
    label: "Tạo đề luyện",
    description: "Sinh nhanh câu hỏi ngắn luyện theo chủ đề",
    prompt:
      "Hãy tạo cho tôi 3 câu hỏi luyện tập chuẩn TSA (gồm 1 trắc nghiệm 4 đáp án, 1 đúng/sai, 1 điền số) về chủ đề: [nhập chủ đề]. Ẩn đáp án xuống cuối để tôi tự làm trước.",
  },
  {
    id: "step_by_step",
    label: "Giải bài từng bước",
    description: "Phân tích dữ kiện, chọn công thức và kiểm tra lại",
    prompt:
      "Hãy giải chi tiết từng bước bài toán/câu hỏi sau theo tư duy TSA (1. Tóm tắt dữ kiện, 2. Hướng giải ngắn nhất, 3. Trình bày & kiểm chứng đáp án, 4. Mẹo tránh bẫy): ",
  },
  {
    id: "analyze_history",
    label: "Phân tích các bài đã làm",
    description: "Đọc kết quả lịch sử làm bài và đề xuất lộ trình ôn",
    prompt:
      "Dựa trên lịch sử các bài thi TSA tôi đã làm và những câu tôi hay sai, hãy phân tích điểm mạnh, lỗ hổng kiến thức cần ưu tiên kéo điểm nhanh nhất và đề xuất kế hoạch ôn tập 7 ngày tới.",
    includeExamHistory: true,
  },
];

export interface ChatSkill {
  id: ChatSkillId;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  systemPrompt: string;
}

export const CHAT_SKILLS: Record<ChatSkillId, ChatSkill> = {
  casio: {
    id: "casio",
    label: "Bấm máy Casio fx-580VN X",
    shortLabel: "Casio fx-580VN X",
    description: "Hướng dẫn tổ hợp phím nhanh, CALC, TABLE, SOLVE, ma trận, vectơ",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    systemPrompt: `### KỸ NĂNG ĐANG BẬT: Bấm máy Casio fx-580VN X
Bạn PHẢI ưu tiên hướng dẫn giải nhanh bằng máy tính Casio fx-580VN X bên cạnh cách giải tự luận ngắn gọn:
- Ghi rõ từng bước vào chế độ (ví dụ: \`MENU 9 2 2\`, \`MENU 8\` Table, \`MENU 5\` Vector, \`OPTN\`, \`SHIFT CALC\` Solve, \`∫\`, \`d/dx\`).
- Viết rõ biểu thức cần nhập vào máy và cách đọc kết quả / kiểm tra nhanh phương án A, B, C, D.
- Luôn cảnh báo bẫy góc RAD/DEG, sai số làm tròn, hoặc điều kiện xác định khi dùng SOLVE.`,
  },
  tsa_science: {
    id: "tsa_science",
    label: "Tư duy Khoa học TSA",
    shortLabel: "Tư duy Khoa học",
    description: "Đọc bảng số liệu, đồ thị, biến độc lập/phụ thuộc/kiểm soát chuẩn ĐHBKHN",
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/40",
    systemPrompt: `### KỸ NĂNG ĐANG BẬT: Tư duy Khoa học TSA
Bạn là huấn luyện viên phần **Tư duy Khoa học / Giải quyết vấn đề** (Vật lý, Hóa học, Sinh học):
- Luôn tách rõ: (1) Dữ kiện từ văn bản/bảng/đồ thị, (2) Biến độc lập – phụ thuộc – kiểm soát (nếu là câu thí nghiệm), (3) Định luật khoa học nền tảng, (4) Suy luận hoặc phép tính chính xác có kèm đơn vị.
- Chỉ ra nhanh các bẫy thường gặp trong đề TSA như: đổi đơn vị (mL ↔ L, km/h ↔ m/s, °C ↔ K), suy diễn quá mức ngoài bảng số liệu, nhầm lẫn giữa nguyên nhân và tương quan.`,
  },
  tsa_strategy: {
    id: "tsa_strategy",
    label: "Chiến thuật làm bài TSA",
    shortLabel: "Chiến thuật TSA",
    description: "Phân bổ thời gian, loại trừ nhanh, tối ưu điểm 70–85+",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/40",
    systemPrompt: `### KỸ NĂNG ĐANG BẬT: Chiến thuật làm bài TSA
Bạn là cố vấn chiến thuật phòng thi Đánh giá tư duy (TSA ĐHBKHN):
- Luôn nhấn mạnh chiến lược quản lý thời gian (Toán 60 phút/40 câu, Đọc hiểu 30 phút/20 câu, Khoa học 60 phút/40 câu).
- Gợi ý cách loại trừ đáp án nhiễu, nhận diện câu dễ lấy điểm trước vs câu đánh dấu quay lại sau, cách làm bài Đúng/Sai nhiều ý và mẹo điền khuyết chuẩn định dạng.`,
  },
};

export const GRADING_MODE_SYSTEM_PROMPT = `### CHẾ ĐỘ ĐẶC BIỆT: CHẤM BÀI LÀM CỦA TÔI
Người dùng đang gửi ảnh bài làm/lời giải tự tay hoặc bản nháp của họ. Hãy thực hiện chấm bài thật chi tiết, tận tâm như giáo viên chuyên luyện TSA:
1. **Đọc lại đề bài & bài làm** của học sinh (chỉ rõ dòng/bước nào bạn đọc được).
2. **Soi từng bước giải**: Đánh dấu ✅ ở bước đúng, ❌ ở bước sai (chỉ rõ lỗi sai cụ thể: sai dấu, sai công thức, nhầm đơn vị, thiếu điều kiện, nhầm logic...).
3. **Chấm điểm ước lượng** (ví dụ: \`7/10\` hoặc \`Đạt / Cần sửa\`).
4. **Trình bày lại lời giải chuẩn** ngắn gọn bằng KaTeX \`$...$\` / \`$$...$$\` và **1 lời khuyên** để tránh lặp lại lỗi này.`;
