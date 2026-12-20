import assert from "node:assert/strict";
import { compareAnswers, compareSingleAnswer, parseTrueFalseSequence } from "../src/lib/compare-answers.ts";

// 1. Multiple choice
assert.equal(compareSingleAnswer("multiple_choice", "B", "B").match, true);
assert.equal(compareSingleAnswer("multiple_choice", "B", "b. Phương án đúng").match, true);
assert.equal(compareSingleAnswer("multiple_choice", "B", "C").match, false);

// 2. True/False
assert.deepEqual(parseTrueFalseSequence("Đúng, Sai, Đúng, Sai"), [true, false, true, false]);
assert.deepEqual(parseTrueFalseSequence("D|S|D|S"), [true, false, true, false]);
assert.equal(compareSingleAnswer("true_false", "Đúng, Sai, Đúng", "Đ, S, Đ", 3).match, true);
assert.equal(compareSingleAnswer("true_false", "Đúng, Sai, Đúng", "Đúng, Đúng, Đúng", 3).match, false);
assert.equal(compareSingleAnswer("true_false", "Đúng, Sai", "Đúng, Sai", 3).match, false);

// 3. Fill blank
assert.equal(compareSingleAnswer("fill_blank", "22,08", "22.08").match, true);
assert.equal(compareSingleAnswer("fill_blank", "22,08", "22,09").match, true);
assert.equal(compareSingleAnswer("fill_blank", "150", "150 W").match, true);
assert.equal(compareSingleAnswer("fill_blank", "150", "160").match, false);
assert.equal(compareSingleAnswer("fill_blank", "cực quang", "  Cực   Quang ").match, true);

// 4. compareAnswers full batch
const result = compareAnswers(
  [
    { id: 1, type: "multiple_choice", content: "Q1", options: ["A", "B", "C", "D"], correctAnswer: "A", explanation: "" },
    { id: 2, type: "true_false", content: "Q2", options: ["S1", "S2"], correctAnswer: "Đúng, Sai", explanation: "" },
    { id: 3, type: "fill_blank", content: "Q3", options: [], correctAnswer: "12,5", explanation: "" },
    { id: 4, type: "multiple_choice", content: "Q4", options: ["A", "B", "C", "D"], correctAnswer: "C", explanation: "" },
  ],
  [
    { id: 1, solvedAnswer: "A", reasoning: "OK", hasFlaw: false, flawReason: "" },
    { id: 2, solvedAnswer: "Đúng, Đúng", reasoning: "Khác ý 2", hasFlaw: false, flawReason: "" },
    { id: 3, solvedAnswer: "12.5", reasoning: "OK", hasFlaw: false, flawReason: "" },
    { id: 4, solvedAnswer: "C", reasoning: "", hasFlaw: true, flawReason: "Thiếu dữ kiện" },
  ]
);

assert.deepEqual(result.failedQuestionIds, [2, 4]);
assert.ok(result.reasons["2"].includes("mệnh đề số 2"));
assert.ok(result.reasons["4"].includes("Thiếu dữ kiện"));

console.log("ALL compare-answers unit tests PASSED!");
