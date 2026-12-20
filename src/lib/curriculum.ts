import type {
  ExamDifficulty,
  ExamMode,
  ExamScope,
  ExamSection,
} from "@/types/exam";

export const SECTION_LABELS: Record<ExamSection, string> = {
  math: "Tư duy Toán học",
  reading: "Tư duy Đọc hiểu",
  science: "Tư duy Khoa học / Giải quyết vấn đề",
};

export const SECTION_SHORT_LABELS: Record<ExamSection, string> = {
  math: "Tư duy Toán học",
  reading: "Tư duy Đọc hiểu",
  science: "Tư duy Khoa học",
};

export const SECTION_TIME_MINUTES: Record<ExamSection, number> = {
  math: 20,
  reading: 15,
  science: 15,
};

export const SCOPE_LABELS: Record<ExamScope, string> = {
  full: "Cả phần thi (cấu trúc TSA)",
  topic: "Chủ đề",
  chapter: "Theo chương SGK",
  review_wrong: "Ôn tập câu sai",
};

export const SCOPE_BADGE_LABELS: Record<ExamScope, string> = {
  full: "Cấu trúc TSA",
  topic: "Chuyên đề",
  chapter: "Theo chương SGK",
  review_wrong: "Ôn câu sai",
};

export const DIFFICULTY_LABELS: Record<ExamDifficulty, string> = {
  easy: "Dễ hơn",
  standard: "Chuẩn TSA",
  hard: "Khó hơn",
  extreme: "Siêu khó",
};

export interface ModeDetail {
  id: ExamMode;
  name: string;
  shortDesc: string;
  description: string;
  model: string;
  verificationRounds: number;
  estimatedTime: string;
}

export const MODE_DETAILS: Record<ExamMode, ModeDetail> = {
  standard: {
    id: "standard",
    name: "Tiêu chuẩn",
    shortDesc: "Nhanh, 1 vòng kiểm duyệt",
    description: "Phản hồi nhanh, tự giải kiểm tra độc lập 1 vòng sửa lỗi.",
    model: "gemini-3.5-flash-lite",
    verificationRounds: 1,
    estimatedTime: "~15–25 giây",
  },
  advanced: {
    id: "advanced",
    name: "Nâng cao",
    shortDesc: "Model mạnh, 2 vòng kiểm duyệt",
    description: "Ưu tiên model suy luận cao, kiểm định và sửa lỗi tối đa 2 vòng.",
    model: "gemini-4-hydrogen",
    verificationRounds: 2,
    estimatedTime: "~25–45 giây",
  },
  deep: {
    id: "deep",
    name: "Chuyên sâu",
    shortDesc: "Tư duy sâu, tự giải kiểm tra nghiêm ngặt",
    description: "Kiểm định khắt khe mọi bước tính, bẫy logic và đơn vị chuẩn TSA.",
    model: "gemini-4-carbon",
    verificationRounds: 2,
    estimatedTime: "~40–75 giây",
  },
};

export const TOPICS_BY_SECTION: Record<ExamSection, string[]> = {
  math: [
    // Lớp 10
    "Lớp 10: Mệnh đề & Tập hợp",
    "Lớp 10: Bất phương trình & Hệ bất phương trình",
    "Lớp 10: Hàm số bậc hai & Phương trình bậc hai",
    "Lớp 10: Vectơ & Tọa độ phẳng Oxy",
    "Lớp 10: Tổ hợp, Nhị thức Newton & Xác suất 10",
    // Lớp 11
    "Lớp 11: Lượng giác & Phương trình lượng giác",
    "Lớp 11: Dãy số, Cấp số cộng & Cấp số nhân",
    "Lớp 11: Giới hạn & Hàm số liên tục",
    "Lớp 11: Hàm số mũ & Lôgarit",
    "Lớp 11: Quan hệ vuông góc không gian",
    "Lớp 11: Đạo hàm & Quy tắc tính đạo hàm",
    // Lớp 12
    "Lớp 12: Ứng dụng đạo hàm & Khảo sát hàm số",
    "Lớp 12: Nguyên hàm, Tích phân & Ứng dụng",
    "Lớp 12: Tọa độ Oxyz, Mặt phẳng, Đường thẳng & Mặt cầu",
    "Lớp 12: Thống kê mẫu số liệu ghép nhóm",
    "Lớp 12: Xác suất có điều kiện & Công thức Bayes",
  ],
  reading: [
    // Lớp 10
    "Lớp 10: Văn bản khoa học – công nghệ & phổ biến tri thức",
    "Lớp 10: Môi trường, khí hậu & phát triển bền vững",
    "Lớp 10: Nghị luận văn học & Truyện ngắn hiện đại",
    "Lớp 10: Phân tích biểu đồ & thông tin tổng hợp",
    // Lớp 11
    "Lớp 11: Y sinh, sức khỏe cộng đồng & công nghệ sinh học",
    "Lớp 11: Tâm lý học, giáo dục & tư duy học thuật",
    "Lớp 11: Kinh tế – xã hội & chính sách công",
    "Lớp 11: Phân tích dữ liệu & lập luận phản biện",
    // Lớp 12
    "Lớp 12: Khoa học – công nghệ cao, AI & chuyển đổi số",
    "Lớp 12: Kinh tế – xã hội, pháp luật & toàn cầu hóa",
    "Lớp 12: Y sinh & đạo đức khoa học hiện đại",
    "Lớp 12: Nghị luận văn học & Truyện ngắn hiện đại",
    "Lớp 12: Phân tích dữ liệu & lập luận phản biện chuyên sâu",
  ],
  science: [
    // Vật lý 10
    "Lớp 10: Vật lý – Động học",
    "Lớp 10: Vật lý – Động lực học & Các định luật Newton",
    "Lớp 10: Vật lý – Năng lượng, công & bảo toàn cơ năng",
    "Lớp 10: Vật lý – Động lượng & va chạm",
    // Vật lý 11
    "Lớp 11: Vật lý – Dao động điều hòa, tắt dần & cộng hưởng",
    "Lớp 11: Vật lý – Sóng cơ, giao thoa & sóng điện từ",
    "Lớp 11: Vật lý – Điện trường & tụ điện",
    "Lớp 11: Vật lý – Dòng điện không đổi & mạch điện",
    // Vật lý 12
    "Lớp 12: Vật lý – Nhiệt học & Khí lý tưởng",
    "Lớp 12: Vật lý – Từ trường & Cảm ứng điện từ",
    "Lớp 12: Vật lý – Vật lý hạt nhân & Phóng xạ",
    // Hóa học 10
    "Lớp 10: Hóa học – Cấu tạo nguyên tử & Bảng tuần hoàn",
    "Lớp 10: Hóa học – Liên kết hóa học",
    "Lớp 10: Hóa học – Phản ứng oxi hóa – khử & Enthalpy",
    "Lớp 10: Hóa học – Tốc độ phản ứng & Xúc tác",
    "Lớp 10: Hóa học – Nhóm Halogen (F, Cl, Br, I)",
    // Hóa học 11
    "Lớp 11: Hóa học – Cân bằng hóa học, pH & Dung dịch",
    "Lớp 11: Hóa học – Nitrogen & Sulfur",
    "Lớp 11: Hóa học – Hydrocarbon (Alkane, Alkene, Arene)",
    "Lớp 11: Hóa học – Dẫn xuất halogen, Alcohol & Carbonyl",
    // Hóa học 12
    "Lớp 12: Hóa học – Ester & Lipid",
    "Lớp 12: Hóa học – Carbohydrate",
    "Lớp 12: Hóa học – Amine, Amino acid & Protein",
    "Lớp 12: Hóa học – Polymer & Vật liệu tái chế",
    "Lớp 12: Hóa học – Pin điện & Điện phân",
    "Lớp 12: Hóa học – Kim loại nhóm IIA & Độ cứng nước",
    // Sinh học 10
    "Lớp 10: Sinh học – Tế bào & cấu trúc màng sinh chất",
    "Lớp 10: Sinh học – Enzyme & cơ chế xúc tác",
    "Lớp 10: Sinh học – Chuyển hóa năng lượng & Hô hấp tế bào",
    "Lớp 10: Sinh học – Vi sinh vật & sinh trưởng",
    // Sinh học 11
    "Lớp 11: Sinh học – Trao đổi chất & dinh dưỡng khoáng",
    "Lớp 11: Sinh học – Quang hợp (C3, C4, CAM)",
    "Lớp 11: Sinh học – Hô hấp & trao đổi khí",
    "Lớp 11: Sinh học – Tuần hoàn máu & huyết áp",
    "Lớp 11: Sinh học – Miễn dịch & vaccine",
    // Sinh học 12
    "Lớp 12: Sinh học – Di truyền phân tử (DNA, phiên mã, dịch mã)",
    "Lớp 12: Sinh học – Đột biến gen & đột biến NST",
    "Lớp 12: Sinh học – Quy luật di truyền & di truyền quần thể",
    "Lớp 12: Sinh học – Tiến hóa & chọn lọc tự nhiên",
    "Lớp 12: Sinh học – Sinh thái & cộng sinh",
  ],
};

export const CHAPTERS_BY_SECTION: Record<ExamSection, string[]> = {
  math: [
    // Toán 10
    "Lớp 10: Chương 1 – Mệnh đề và Tập hợp",
    "Lớp 10: Chương 2 – Bất phương trình và Hệ BPT bậc nhất hai ẩn",
    "Lớp 10: Chương 3 – Hệ thức lượng trong tam giác",
    "Lớp 10: Chương 4 – Vectơ",
    "Lớp 10: Chương 5 – Mẫu số liệu không ghép nhóm",
    "Lớp 10: Chương 6 – Hàm số bậc hai, đồ thị và ứng dụng",
    "Lớp 10: Chương 7 – Phương pháp tọa độ trong mặt phẳng Oxy",
    "Lớp 10: Chương 8 – Đại số tổ hợp và Xác suất",
    // Toán 11
    "Lớp 11: Chương 1 – Hàm số lượng giác và Phương trình lượng giác",
    "Lớp 11: Chương 2 – Dãy số, Cấp số cộng và Cấp số nhân",
    "Lớp 11: Chương 3 – Giới hạn và Hàm số liên tục",
    "Lớp 11: Chương 4 – Quan hệ song song trong không gian",
    "Lớp 11: Chương 5 – Hàm số mũ và Hàm số lôgarit",
    "Lớp 11: Chương 6 – Quan hệ vuông góc trong không gian",
    "Lớp 11: Chương 7 – Đạo hàm và Quy tắc tính đạo hàm",
    // Toán 12
    "Lớp 12: Chương 1 – Ứng dụng đạo hàm và Khảo sát hàm số",
    "Lớp 12: Chương 2 – Vectơ và hệ trục tọa độ Oxyz",
    "Lớp 12: Chương 3 – Các số đặc trưng đo mức độ phân tán mẫu ghép nhóm",
    "Lớp 12: Chương 4 – Nguyên hàm và Tích phân",
    "Lớp 12: Chương 5 – Phương trình mặt phẳng, đường thẳng, mặt cầu",
    "Lớp 12: Chương 6 – Xác suất có điều kiện",
  ],
  reading: [
    // Lớp 10
    "Lớp 10: Văn bản thông tin khoa học & thuyết minh",
    "Lớp 10: Truyện ngắn hiện đại & văn bản tự sự",
    "Lớp 10: Văn bản nghị luận xã hội cơ bản",
    // Lớp 11
    "Lớp 11: Văn bản nghị luận xã hội & phản biện",
    "Lớp 11: Văn bản thông tin đa phương thức (bảng biểu, số liệu)",
    "Lớp 11: Nghị luận văn học & tùy bút, ký sự",
    // Lớp 12
    "Lớp 12: Báo chí & phân tích chính sách, pháp luật",
    "Lớp 12: Văn bản học thuật khoa học – công nghệ chuyên sâu",
    "Lớp 12: Phân tích dữ liệu & lập luận phản biện chuẩn TSA",
    "Lớp 12: Văn học hiện đại & nghị luận văn học",
  ],
  science: [
    // Vật lý 10
    "Lớp 10: Vật lý – Động học và Động lực học",
    "Lớp 10: Vật lý – Năng lượng, công, công suất và Động lượng",
    // Vật lý 11
    "Lớp 11: Vật lý – Dao động và Sóng",
    "Lớp 11: Vật lý – Điện trường và Dòng điện không đổi",
    // Vật lý 12
    "Lớp 12: Vật lý – Nhiệt học và Khí lý tưởng",
    "Lớp 12: Vật lý – Từ trường và Cảm ứng điện từ",
    "Lớp 12: Vật lý – Vật lý hạt nhân",
    // Hóa học 10
    "Lớp 10: Hóa học – Cấu tạo nguyên tử và Liên kết hóa học",
    "Lớp 10: Hóa học – Phản ứng oxi hóa – khử và Năng lượng hóa học",
    "Lớp 10: Hóa học – Tốc độ phản ứng và Nhóm Halogen",
    // Hóa học 11
    "Lớp 11: Hóa học – Cân bằng hóa học, pH và Dung dịch",
    "Lớp 11: Hóa học – Nitrogen và Sulfur",
    "Lớp 11: Hóa học – Hydrocarbon và Dẫn xuất hữu cơ",
    // Hóa học 12
    "Lớp 12: Hóa học – Ester, Lipid và Carbohydrate",
    "Lớp 12: Hóa học – Amine, Amino acid, Protein và Polymer",
    "Lớp 12: Hóa học – Pin điện, Điện phân và Kim loại nhóm IIA",
    // Sinh học 10
    "Lớp 10: Sinh học – Tế bào, Enzyme và Chuyển hóa năng lượng",
    "Lớp 10: Sinh học – Sinh học vi sinh vật và ứng dụng",
    // Sinh học 11
    "Lớp 11: Sinh học – Trao đổi chất, Quang hợp và Hô hấp ở thực vật",
    "Lớp 11: Sinh học – Tuần hoàn máu và Miễn dịch",
    // Sinh học 12
    "Lớp 12: Sinh học – Di truyền phân tử, Đột biến và Quy luật di truyền",
    "Lớp 12: Sinh học – Tiến hóa và Sinh thái học",
  ],
};
