import assert from "node:assert/strict";
import test from "node:test";

import { buildSkillCompletion, extractDollarToken, skillDisplayName } from "../dist/extension.js";

test("extractDollarToken detects prompt-start dollar tokens", () => {
  assert.deepEqual(extractDollarToken("$"), {
    query: "",
    typedPrefix: "$",
    completionPrefix: "/",
  });
  assert.deepEqual(extractDollarToken("$check"), {
    query: "check",
    typedPrefix: "$check",
    completionPrefix: "/check",
  });
});

test("extractDollarToken detects word-boundary dollar tokens", () => {
  assert.deepEqual(extractDollarToken("please use $shisa-kb"), {
    query: "shisa-kb",
    typedPrefix: "$shisa-kb",
    completionPrefix: "$shisa-kb",
  });
  assert.deepEqual(extractDollarToken("please use $"), {
    query: "",
    typedPrefix: "$",
    completionPrefix: "$",
  });
});

test("extractDollarToken ignores embedded or escaped dollars", () => {
  assert.equal(extractDollarToken("foo$check"), null);
  assert.equal(extractDollarToken("\\$check"), null);
  assert.equal(extractDollarToken("$Check"), null);
});

test("skillDisplayName removes the skill command prefix", () => {
  assert.equal(skillDisplayName("skill:check"), "check");
  assert.equal(skillDisplayName("skill:shisa-kb"), "shisa-kb");
  assert.equal(skillDisplayName("other"), "other");
});

test("buildSkillCompletion replaces prompt-start dollar token with slash skill command", () => {
  const result = buildSkillCompletion(["$check"], 0, 6, { value: "skill:check", label: "$check" }, "/check");
  assert.deepEqual(result, {
    lines: ["/skill:check "],
    cursorLine: 0,
    cursorCol: 13,
  });
});

test("buildSkillCompletion replaces inline dollar token with slash skill command", () => {
  const result = buildSkillCompletion(
    ["please use $shisa-kb now"],
    0,
    "please use $shisa-kb".length,
    { value: "skill:shisa-kb", label: "$shisa-kb" },
    "$shisa-kb",
  );
  assert.deepEqual(result, {
    lines: ["please use /skill:shisa-kb now"],
    cursorLine: 0,
    cursorCol: "please use /skill:shisa-kb ".length,
  });
});
