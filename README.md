# TSA.Ai — Nền tảng luyện thi Đánh giá tư duy bằng AI

Ứng dụng web **Next.js (App Router, TypeScript, Tailwind CSS v4)** hỗ trợ luyện thi **Đánh giá tư duy (TSA) ĐHBKHN** cho cả 3 phần thi (**Tư duy Toán học**, **Tư duy Đọc hiểu**, **Tư duy Khoa học / Giải quyết vấn đề**) sử dụng **Gemini API (`@google/genai`)** đa tác tử.

## Tính năng chính

- **Tạo đề thi TSA song song (SSE Realtime)**:
  - Chọn cấu trúc cả phần thi, **Chủ đề**, hoặc **Theo chương SGK** trải dài **Lớp 10 – Lớp 12**.
  - Chạy song song 2 luồng State Machine (`Viết đề` → `Giám khảo tự giải độc lập ẩn đáp án` → `Sửa đúng câu sai` → `Đổi tư liệu / viết lại nếu vẫn sai`).
  - Kho **18 tư liệu khoa học thực tế** (Vật lý, Hóa học, Sinh học) trong `data/sources.json`.
  - Tách 3 System Prompt riêng biệt (`WRITER_PROMPT` / `MATH_WRITER_PROMPT` / `READING_WRITER_PROMPT`, `VERIFIER_PROMPT`, `FIXER_PROMPT`) trong `src/lib/prompts.ts`.
  - Giao diện tờ đề thi bản in A4 có header đỏ đậm, mã đề tự động, watermark nghiêng, render công thức toán/hóa bằng **KaTeX (`react-katex`)**, skeleton loading và **Floating Status Panel** hiển thị log thời gian thực kèm timestamp.
- **Chat AI đa phương thức (`/chat`)**:
  - Hỗ trợ tải lên tối đa 4 ảnh (hoặc dán `Ctrl+V`) gửi lên **Gemini Vision**.
  - Chế độ **Chấm bài làm của tôi**, **Mẫu lệnh nhanh**, và gắn **Kỹ năng** (*Casio fx-580VN X*, *Tư duy Khoa học TSA*, *Chiến thuật làm bài TSA*).
  - Bé **Pixel Shiba Inu** tương tác ngay trên giao diện chat.
  - Thanh đếm ngược ngày thi & điểm mục tiêu tùy chỉnh, tự động lưu lịch sử chat vào mục **Gần đây**.
- **Sổ câu sai (`/so-cau-sai`) & Đề ôn tập đẳng cấu**:
  - Tự động lưu các câu làm sai/bỏ trống khi nộp bài, lọc theo phần thi/môn học, đánh dấu *Đã hiểu*.
  - Nút **Tạo đề ôn tập từ các câu sai này** giúp AI sinh đề tương tự (đẳng cấu) để luyện lại.
- **Câu đã lưu (`/cau-da-luu`) & Lịch sử làm bài (`/lich-su`)**:
  - Bookmark câu hỏi từ tờ đề, xem lại lời giải KaTeX, biểu đồ nhiệt tiến độ 16 tuần và điểm số các đề đã làm.

## Công nghệ sử dụng

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `katex` / `react-katex`
- **Backend / AI**: Next.js Route Handlers (SSE `ReadableStream`), `@google/genai` (Interactions API + JSON Schema + fallback tự động)
- **Lưu trữ phía client**: `localStorage` đồng bộ qua `AppStoreContext`

## Cài đặt và chạy local

1. Cài đặt dependencies:
   ```bash
   npm install
   ```
2. Tạo file biến môi trường từ mẫu:
   ```bash
   cp .env.example .env.local
   ```
   Sau đó điền API key của bạn vào `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Khởi chạy server phát triển:
   ```bash
   npm run dev
   ```
   Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

## Build & kiểm thử

```bash
npm run build
node scripts/test-compare.ts
```

## Cấu trúc thư mục

```text
tsa-science-exam-ai/
├── data/
│   └── sources.json                 # Kho 18 tư liệu khoa học (Lý, Hóa, Sinh lớp 10–12)
├── scripts/
│   └── test-compare.ts              # Unit test logic đối chiếu đáp án
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── chat/route.ts        # API Chat AI multimodal & kỹ năng
    │   │   └── generate-exam/route.ts # API SSE sinh đề song song
    │   ├── chat/page.tsx            # Trang Chat AI + Pixel Shiba
    │   ├── tao-de/page.tsx          # Trang quản lý & tạo đề
    │   ├── de/[code]/page.tsx       # Trang làm đề bản in + Floating Panel
    │   ├── so-cau-sai/page.tsx      # Sổ câu sai + tạo đề ôn tập đẳng cấu
    │   ├── cau-da-luu/page.tsx      # Câu đã lưu
    │   └── lich-su/page.tsx         # Lịch sử làm bài & heatmap
    ├── components/                  # Sidebar, AppShell, ExamConfigModal, ExamSheet, MathText, PixelShiba...
    ├── context/AppStoreContext.tsx  # Trạng thái đồng bộ localStorage
    ├── lib/                         # prompts.ts, gemini.ts, state-machine.ts, curriculum.ts, sources.ts, chat-skills.ts
    └── types/exam.ts                # Kiểu dữ liệu TypeScript
```

> Lưu ý bảo mật: Không commit file `.env.local` lên GitHub (đã được loại trừ sẵn trong `.gitignore`).
