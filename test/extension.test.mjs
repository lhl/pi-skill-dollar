import assert from "node:assert/strict";
import test from "node:test";

import { Editor } from "@earendil-works/pi-tui";
import skillDollarExtension, { buildSkillCompletion, extractDollarToken, skillDisplayName } from "../dist/extension.js";

const shisaSkill = {
  name: "skill:shisa-kb",
  description: "Shisa Outline knowledge base workflow",
  source: "skill",
  sourceInfo: {
    path: "/skills/shisa-kb/SKILL.md",
    source: "local",
    scope: "user",
    origin: "top-level",
  },
};

async function registerDollarProvider(commands = [shisaSkill]) {
  const handlers = new Map();
  let providerFactory;
  const pi = {
    getCommands: () => commands,
    on(event, handler) {
      handlers.set(event, handler);
    },
  };

  skillDollarExtension(pi);
  const sessionStart = handlers.get("session_start");
  assert.equal(typeof sessionStart, "function");
  await sessionStart(
    { reason: "startup" },
    {
      ui: {
        addAutocompleteProvider(factory) {
          providerFactory = factory;
        },
      },
    },
  );
  assert.equal(typeof providerFactory, "function");

  let delegatedSuggestionCalls = 0;
  let delegatedApplyCalls = 0;
  const delegatedSuggestions = {
    items: [{ value: "README.md", label: "README.md" }],
    prefix: "",
  };
  const current = {
    async getSuggestions() {
      delegatedSuggestionCalls += 1;
      return delegatedSuggestions;
    },
    applyCompletion(lines, cursorLine, cursorCol) {
      delegatedApplyCalls += 1;
      return { lines, cursorLine, cursorCol };
    },
    shouldTriggerFileCompletion() {
      return true;
    },
  };

  return {
    provider: providerFactory(current),
    inputHandler: handlers.get("input"),
    delegatedSuggestions,
    getDelegatedApplyCalls: () => delegatedApplyCalls,
    getDelegatedSuggestionCalls: () => delegatedSuggestionCalls,
  };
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

test("provider declares the native dollar autocomplete trigger", async () => {
  const { provider } = await registerDollarProvider();
  assert.deepEqual(provider.triggerCharacters, ["$"]);
});

test("typing a dollar skill fragment opens and filters the editor picker", async () => {
  const { provider } = await registerDollarProvider();
  const editor = createEditor();
  editor.setAutocompleteProvider(provider);

  for (const character of "$shi") editor.handleInput(character);
  assert.equal(editor.isShowingAutocomplete(), false);
  await flushAutocomplete();

  assert.equal(editor.getText(), "$shi");
  assert.equal(editor.isShowingAutocomplete(), true);
});

test("provider returns installed skills for a dollar token", async () => {
  const { provider, getDelegatedSuggestionCalls } = await registerDollarProvider();
  const result = await provider.getSuggestions(["$shisa"], 0, 6, { signal: new AbortController().signal });

  assert.deepEqual(result, {
    items: [
      {
        value: "skill:shisa-kb",
        label: "$shisa-kb",
        description: "Shisa Outline knowledge base workflow",
      },
    ],
    prefix: "/shisa",
  });
  assert.equal(getDelegatedSuggestionCalls(), 0);
});

test("provider closes dollar autocomplete after Space instead of opening files", async () => {
  const { provider, getDelegatedSuggestionCalls } = await registerDollarProvider();
  const text = "$shisa-kb ";
  const result = await provider.getSuggestions([text], 0, text.length, { signal: new AbortController().signal });

  assert.equal(result, null);
  assert.equal(getDelegatedSuggestionCalls(), 0);
});

test("provider delegates unrelated suggestions and completions", async () => {
  const { provider, delegatedSuggestions, getDelegatedApplyCalls, getDelegatedSuggestionCalls } =
    await registerDollarProvider();
  const suggestions = await provider.getSuggestions(["ordinary"], 0, 8, {
    signal: new AbortController().signal,
  });
  assert.equal(suggestions, delegatedSuggestions);
  assert.equal(getDelegatedSuggestionCalls(), 1);

  const completion = provider.applyCompletion(["/model"], 0, 6, { value: "model", label: "model" }, "/model");
  assert.deepEqual(completion, { lines: ["/model"], cursorLine: 0, cursorCol: 6 });
  assert.equal(getDelegatedApplyCalls(), 1);
});

test("submit fallback expands dollar shorthand with arguments", async () => {
  const { inputHandler } = await registerDollarProvider();
  assert.equal(typeof inputHandler, "function");
  assert.deepEqual(
    await inputHandler({ source: "interactive", text: "$shisa-kb inspect the KB" }),
    { action: "transform", text: "/skill:shisa-kb inspect the KB" },
  );
  assert.deepEqual(await inputHandler({ source: "interactive", text: "\\$shisa-kb" }), {
    action: "transform",
    text: "$shisa-kb",
  });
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
