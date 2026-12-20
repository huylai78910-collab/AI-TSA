import fs from "node:fs";
import path from "node:path";
import type { SourceItem, SubjectFilter } from "@/types/exam";

let cachedSources: SourceItem[] | null = null;

/** Lightweight grade mapping (Lớp 10 / 11 / 12) for source prioritization without altering SourceItem type. */
const SOURCE_GRADE_MAP: Record<string, ("10" | "11" | "12")[]> = {
  "phy-projectile-motion": ["10"],
  "phy-regenerative-braking": ["10"],
  "phy-shock-absorber": ["11"],
  "phy-cupping-therapy": ["12"],
  "phy-earth-magnetic-field": ["12"],
  "phy-radioactive-carbon-dating": ["12"],
  "chem-reaction-rate-catalyst": ["10"],
  "chem-colligative-properties": ["11"],
  "chem-alkalinity-ph": ["11", "12"],
  "chem-kjeldahl": ["11", "12"],
  "chem-durian-aroma": ["12"],
  "chem-plastic-recycling": ["12"],
  "chem-galvanic-electrolysis": ["12"],
  "bio-enzyme-kinetics": ["10"],
  "bio-photosynthesis-c3-c4": ["11"],
  "bio-cardiovascular-exercise": ["11"],
  "bio-mycorrhiza": ["12"],
  "bio-molecular-genetics-pcr": ["12"],
};

const STOP_WORDS = new Set([
  "lớp",
  "chương",
  "và",
  "các",
  "của",
  "trong",
  "với",
  "cho",
  "theo",
  "nhóm",
  "một",
  "cơ",
  "bản",
  "phản",
  "ứng",
  "chuyển",
  "hóa",
  "học",
  "vật",
  "lý",
  "sinh",
  "ứng",
  "dụng",
]);

function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFC");
}

function extractTopicSignals(selectedTopics: string[]): {
  subjects: Set<"Vật lý" | "Hóa học" | "Sinh học">;
  grades: Set<"10" | "11" | "12">;
  keywords: string[];
} {
  const subjects = new Set<"Vật lý" | "Hóa học" | "Sinh học">();
  const grades = new Set<"10" | "11" | "12">();
  const keywordSet = new Set<string>();

  for (const rawTopic of selectedTopics) {
    const topic = normalizeText(rawTopic);

    if (topic.includes("vật lý") || topic.includes("vật lí")) {
      subjects.add("Vật lý");
    }
    if (topic.includes("hóa học") || topic.includes("hoá học")) {
      subjects.add("Hóa học");
    }
    if (topic.includes("sinh học")) {
      subjects.add("Sinh học");
    }

    if (topic.includes("lớp 10")) grades.add("10");
    if (topic.includes("lớp 11")) grades.add("11");
    if (topic.includes("lớp 12")) grades.add("12");

    // Extract meaningful multi-char tokens & domain terms
    const cleaned = topic.replace(/lớp\s*(10|11|12)|[:–—,\(\)\/]/g, " ");
    for (const token of cleaned.split(/\s+/)) {
      if (token.length >= 2 && !STOP_WORDS.has(token) && !/^\d+$/.test(token)) {
        keywordSet.add(token);
      }
    }

    // Add high-signal English/Vietnamese aliases for accurate source matching
    if (topic.includes("ester") || topic.includes("lipid")) {
      keywordSet.add("ester");
      keywordSet.add("mùi");
    }
    if (topic.includes("polymer") || topic.includes("tái chế")) {
      keywordSet.add("polymer");
      keywordSet.add("nhựa");
    }
    if (topic.includes("ph") || topic.includes("cân bằng") || topic.includes("dung dịch")) {
      keywordSet.add("ph");
      keywordSet.add("kiềm");
      keywordSet.add("đông đặc");
    }
    if (topic.includes("halogen") || topic.includes("tốc độ") || topic.includes("xúc tác")) {
      keywordSet.add("tốc độ");
      keywordSet.add("xúc tác");
      keywordSet.add("iodide");
    }
    if (topic.includes("pin điện") || topic.includes("điện phân")) {
      keywordSet.add("điện phân");
      keywordSet.add("pin điện");
      keywordSet.add("faraday");
    }
    if (topic.includes("nitrogen") || topic.includes("amino") || topic.includes("protein")) {
      keywordSet.add("nitrogen");
      keywordSet.add("protein");
      keywordSet.add("kjeldahl");
    }
    if (topic.includes("nhiệt học") || topic.includes("khí lý tưởng")) {
      keywordSet.add("khí lý tưởng");
      keywordSet.add("giác hơi");
    }
    if (topic.includes("từ trường") || topic.includes("cảm ứng")) {
      keywordSet.add("từ trường");
      keywordSet.add("lorentz");
    }
    if (topic.includes("hạt nhân") || topic.includes("phóng xạ")) {
      keywordSet.add("phóng xạ");
      keywordSet.add("bán rã");
    }
    if (topic.includes("dao động") || topic.includes("cộng hưởng")) {
      keywordSet.add("dao động");
      keywordSet.add("giảm xóc");
    }
    if (topic.includes("động học") || topic.includes("động lực học") || topic.includes("newton")) {
      keywordSet.add("ném xiên");
      keywordSet.add("gia tốc");
      keywordSet.add("quỹ đạo");
    }
    if (topic.includes("năng lượng") || topic.includes("động lượng")) {
      keywordSet.add("động năng");
      keywordSet.add("động lượng");
      keywordSet.add("phanh");
    }
    if (topic.includes("enzyme") || topic.includes("tế bào")) {
      keywordSet.add("enzyme");
      keywordSet.add("pepsin");
    }
    if (topic.includes("quang hợp")) {
      keywordSet.add("quang hợp");
      keywordSet.add("c4");
    }
    if (topic.includes("tuần hoàn") || topic.includes("huyết áp")) {
      keywordSet.add("tuần hoàn");
      keywordSet.add("cung lượng tim");
    }
    if (topic.includes("di truyền") || topic.includes("đột biến") || topic.includes("dna")) {
      keywordSet.add("dna");
      keywordSet.add("pcr");
      keywordSet.add("đột biến");
    }
    if (topic.includes("sinh thái") || topic.includes("cộng sinh")) {
      keywordSet.add("cộng sinh");
      keywordSet.add("mycorrhiza");
    }
    if (topic.includes("iia") || topic.includes("độ cứng")) {
      keywordSet.add("độ cứng");
      keywordSet.add("caco3");
    }
  }

  return {
    subjects,
    grades,
    keywords: Array.from(keywordSet),
  };
}

function scoreSource(
  source: SourceItem,
  signals: ReturnType<typeof extractTopicSignals>
): number {
  let score = 0;

  if (signals.subjects.size > 0 && signals.subjects.has(source.subject)) {
    score += 14;
  }

  const sourceGrades = SOURCE_GRADE_MAP[source.id] ?? [];
  if (
    signals.grades.size > 0 &&
    sourceGrades.some((g) => signals.grades.has(g))
  ) {
    score += 4;
  }

  const haystack = normalizeText(
    `${source.title} ${source.summary} ${source.keyDataPoints.join(" ")} ${source.content.slice(0, 600)}`
  );

  let keywordScore = 0;
  for (const kw of signals.keywords) {
    if (haystack.includes(kw)) {
      keywordScore += 2;
    }
  }
  score += Math.min(8, keywordScore);

  return score;
}

export function loadAllSources(): SourceItem[] {
  if (cachedSources) return cachedSources;
  const filePath = path.join(process.cwd(), "data", "sources.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as SourceItem[];
  cachedSources = parsed;
  return parsed;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickSourcesForExam(
  subjectFilter: SubjectFilter = "all",
  selectedTopics?: string[]
): {
  initial: [SourceItem, SourceItem];
  takeFallback: () => SourceItem | null;
} {
  const all = loadAllSources();
  const filtered =
    subjectFilter === "all"
      ? all
      : all.filter((s) => s.subject === subjectFilter);

  const hasTopics = Array.isArray(selectedTopics) && selectedTopics.length > 0;
  const signals = hasTopics ? extractTopicSignals(selectedTopics) : null;

  let orderedPool: SourceItem[];

  if (signals) {
    const rankPool = (pool: SourceItem[]) =>
      shuffle(pool)
        .map((item) => ({ item, score: scoreSource(item, signals) }))
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.item);

    const primary = filtered.length >= 2 ? rankPool(filtered) : rankPool(all);
    const primaryIds = new Set(primary.map((s) => s.id));
    const secondary = rankPool(all.filter((s) => !primaryIds.has(s.id)));
    orderedPool = [...primary, ...secondary];
  } else {
    orderedPool =
      filtered.length >= 2
        ? [
            ...shuffle(filtered),
            ...shuffle(all.filter((s) => !filtered.includes(s))),
          ]
        : shuffle(all);
  }

  // Pick 2 different subjects when filter is 'all' for richer exam variety,
  // unless the user's selectedTopics explicitly target only a single subject.
  const first = orderedPool[0];
  let secondIndex = 1;
  const singleTargetedSubject =
    signals !== null && signals.subjects.size === 1;

  if (subjectFilter === "all" && !singleTargetedSubject) {
    const diffSubjectIdx = orderedPool.findIndex((s, idx) => {
      if (idx === 0 || s.subject === first.subject) return false;
      if (!signals) return true;
      // When topics are specified, prefer a different subject only if it also matches
      return scoreSource(s, signals) > 0;
    });
    if (diffSubjectIdx !== -1) {
      secondIndex = diffSubjectIdx;
    } else if (!signals) {
      const fallbackDiffIdx = orderedPool.findIndex(
        (s, idx) => idx > 0 && s.subject !== first.subject
      );
      if (fallbackDiffIdx !== -1) {
        secondIndex = fallbackDiffIdx;
      }
    }
  }
  const second = orderedPool[secondIndex];

  const usedIds = new Set<string>([first.id, second.id]);
  const remaining = orderedPool.filter((s) => !usedIds.has(s.id));

  const takeFallback = (): SourceItem | null => {
    const next = remaining.shift();
    if (!next) return null;
    usedIds.add(next.id);
    return next;
  };

  return {
    initial: [first, second],
    takeFallback,
  };
}
