"use client";

import React from "react";
import { BlockMath, InlineMath } from "react-katex";

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  type: "text" | "inline-math" | "block-math";
  value: string;
}

function splitMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  if (!input) return segments;

  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: input.slice(lastIndex, match.index),
      });
    }
    const token = match[0];
    if (token.startsWith("$$") && token.endsWith("$$")) {
      segments.push({
        type: "block-math",
        value: token.slice(2, -2).trim(),
      });
    } else if (token.startsWith("$") && token.endsWith("$")) {
      segments.push({
        type: "inline-math",
        value: token.slice(1, -1).trim(),
      });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: "text",
      value: input.slice(lastIndex),
    });
  }

  return segments;
}

function renderBoldAndItalic(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <React.Fragment key={`${keyPrefix}-t-${idx++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(
      <React.Fragment key={`${keyPrefix}-end`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return parts;
}

export function MathText({ text, className = "" }: MathTextProps) {
  const segments = splitMathSegments(text);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === "block-math") {
          return (
            <span key={`bm-${i}`} className="block my-2 overflow-x-auto">
              <BlockMath
                math={seg.value}
                renderError={(err) => (
                  <code className="text-xs text-red-700 bg-red-50 px-1 py-0.5 rounded">
                    {seg.value} ({err.name})
                  </code>
                )}
              />
            </span>
          );
        }
        if (seg.type === "inline-math") {
          return (
            <InlineMath
              key={`im-${i}`}
              math={seg.value}
              renderError={() => (
                <code className="text-xs text-red-700 bg-red-50 px-1 py-0.5 rounded">
                  {seg.value}
                </code>
              )}
            />
          );
        }
        return (
          <React.Fragment key={`tx-${i}`}>
            {renderBoldAndItalic(seg.value, `tx-${i}`)}
          </React.Fragment>
        );
      })}
    </span>
  );
}

type Block =
  | { type: "paragraph"; text: string }
  | { type: "math"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

function parseMarkdownTable(lines: string[]): {
  headers: string[];
  rows: string[][];
} | null {
  if (lines.length < 2) return null;
  const parseRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const headers = parseRow(lines[0]);
  const separator = lines[1].trim();
  const isSep = /^\|?[\s:-]+\|/.test(separator) && separator.includes("-");
  const bodyStart = isSep ? 2 : 1;
  const rows = lines.slice(bodyStart).map(parseRow);
  return { headers, rows };
}

function parseContentBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Standalone display math block $$...$$
    if (line.startsWith("$$")) {
      const mathLines = [lines[i]];
      if (!(line.endsWith("$$") && line.length > 4)) {
        i++;
        while (i < lines.length) {
          mathLines.push(lines[i]);
          if (lines[i].trim().endsWith("$$")) break;
          i++;
        }
      }
      blocks.push({ type: "math", text: mathLines.join("\n").trim() });
      i++;
      continue;
    }

    // Markdown pipe table
    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length) {
        const tl = lines[i].trim();
        if (tl.startsWith("|") && tl.endsWith("|")) {
          tableLines.push(tl);
          i++;
        } else {
          break;
        }
      }
      const parsed = parseMarkdownTable(tableLines);
      if (parsed) {
        blocks.push({ type: "table", ...parsed });
        continue;
      }
    }

    // Bullet list
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [];
    while (i < lines.length) {
      const pl = lines[i].trim();
      if (
        !pl ||
        pl.startsWith("$$") ||
        (pl.startsWith("|") && pl.endsWith("|")) ||
        /^[-*+]\s+/.test(pl)
      ) {
        break;
      }
      paraLines.push(pl);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return blocks;
}

export function RichScientificContent({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const blocks = parseContentBlocks(content);

  return (
    <div className={`space-y-3 text-[15px] leading-relaxed text-neutral-900 ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === "math") {
          const inner = block.text.replace(/^\$\$/, "").replace(/\$\$$/, "").trim();
          return (
            <div key={idx} className="my-2 overflow-x-auto text-center">
              <BlockMath
                math={inner}
                renderError={() => (
                  <code className="text-xs text-red-700 bg-red-50 px-1.5 py-0.5 rounded">
                    {inner}
                  </code>
                )}
              />
            </div>
          );
        }

        if (block.type === "table") {
          return (
            <div key={idx} className="my-4 overflow-x-auto print-break-inside-avoid">
              <table className="w-full border-collapse border border-neutral-400 text-[13.5px]">
                <thead>
                  <tr className="bg-[#f8f0f0]">
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="border border-neutral-400 px-2.5 py-2 font-semibold text-neutral-900 text-center"
                      >
                        <MathText text={h} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx % 2 === 1 ? "bg-neutral-50/70" : "bg-white"}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`border border-neutral-400 px-2.5 py-1.5 ${
                            cIdx === 0 ? "text-left font-medium" : "text-center"
                          }`}
                        >
                          <MathText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={idx} className="list-disc pl-6 space-y-1.5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <MathText text={item} />
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="text-justify">
            <MathText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
