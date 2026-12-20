import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";

export const metadata: Metadata = {
  title: "TSA.Ai — Nền tảng luyện thi Đánh giá tư duy bằng AI",
  description:
    "Nền tảng luyện thi Đánh giá tư duy (TSA) ĐHBKHN với AI đa tác tử: Chat AI Gemini Vision, Pixel Shiba tương tác, Tạo đề Toán/Đọc hiểu/Khoa học, Sổ câu sai đẳng cấu và Lịch sử làm bài.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#121212] text-neutral-100 overflow-x-hidden">
        <AppStoreProvider>{children}</AppStoreProvider>
      </body>
    </html>
  );
}
