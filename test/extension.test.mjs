import assert from "node:assert/strict";
import test from "node:test";

import { Editor } from "@earendil-works/pi-tui";
import {
  buildSkillCompletion,
  createDollarSkillProvider,
  extractDollarToken,
  skillDisplayName,
} from "../dist/extension.js";

const skills = [
  { name: "skill:jouzu-core", description: "Core workflow", source: "skill" },
  { name: "skill:source-check", description: "Check sources", source: "skill" },
];

function createProvider() {
  return createDollarSkillProvider(
    { getCommands: () => skills },
    {
      getSuggestions: async () => null,
      applyCompletion: (lines, cursorLine, cursorCol) => ({ lines, cursorLine, cursorCol }),
    },
  );
}

function createEditor() {
  const plain = (text) => text;
  return new Editor(
    { terminal: { rows: 24 }, requestRender() {} },
    {
      borderColor: plain,
      selectList: {
        selectedPrefix: plain,
        selectedText: plain,
        description: plain,
        scrollInfo: plain,
        noMatch: plain,
      },
    },
  );
}

async function flushAutocomplete() {
  await new Promise((resolve) => setTimeout(resolve, 50));
  await Promise.resolve();
  await new Promise((resolve) => setImmediate(resolve));
}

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

test("provider declares the native dollar trigger and filters skill commands", async () => {
  const provider = createProvider();
  assert.deepEqual(provider.triggerCharacters, ["$"]);
  const suggestions = await provider.getSuggestions(["$jou"], 0, 4, {});
  assert.deepEqual(suggestions, {
    items: [{ value: "skill:jouzu-core", label: "$jouzu-core", description: "Core workflow" }],
    prefix: "/jou",
  });
});

test("typing a dollar skill fragment opens the native editor picker", async () => {
  const editor = createEditor();
  editor.setAutocompleteProvider(createProvider());
  for (const char of "$jou") editor.handleInput(char);
  assert.equal(editor.isShowingAutocomplete(), false);
  await flushAutocomplete();
  assert.equal(editor.getText(), "$jou");
  assert.equal(editor.isShowingAutocomplete(), true);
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
