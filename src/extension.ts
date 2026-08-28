/**
 * pi-skill-dollar - `$` autocomplete shortcut for pi Agent Skills.
 */
import { type ExtensionAPI, type SlashCommandInfo } from "@earendil-works/pi-coding-agent";
import { fuzzyFilter } from "@earendil-works/pi-tui";
import type { AutocompleteItem, AutocompleteProvider, AutocompleteSuggestions } from "@earendil-works/pi-tui";

const DIRECT_DOLLAR_SKILL_RE = /^\$([a-z0-9][a-z0-9-]{0,63})(?:\s+(.*))?\s*$/;
const TERMINATED_DOLLAR_TOKEN_RE = /(^|[ \t])\$[a-z0-9-]*[ \t]$/;

export type DollarToken = {
  query: string;
  typedPrefix: string;
  completionPrefix: string;
};

/**
 * Extract a `$skill-fragment` token immediately before the cursor.
 *
 * Valid triggers are at prompt start or after horizontal whitespace. Escaped
 * dollars (`\$`) and embedded dollars (`foo$bar`) are intentionally ignored.
 */
export function extractDollarToken(beforeCursor: string): DollarToken | null {
  const match = beforeCursor.match(/(^|[ \t])\$([a-z0-9-]*)$/);
  if (!match) return null;

  const query = match[2] ?? "";
  const typedPrefix = `$${query}`;
  const tokenStart = beforeCursor.length - typedPrefix.length;
  const beforeToken = beforeCursor.slice(0, tokenStart);

  // At prompt start, use a slash-shaped prefix of the same length so the stock
  // editor treats selection as slash-command completion: Enter both selects and
  // submits. In the middle of text, keep a dollar-shaped prefix so selection
  // only inserts the command text.
  const completionPrefix = beforeToken.length === 0 ? `/${query}` : typedPrefix;

  return { query, typedPrefix, completionPrefix };
}

export function skillDisplayName(commandName: string): string {
  return commandName.replace(/^skill:/, "");
}

function skillQueryText(command: SlashCommandInfo): string {
  const name = skillDisplayName(command.name);
  return `${name} ${command.name} ${command.description ?? ""}`;
}

function skillToItem(command: SlashCommandInfo): AutocompleteItem {
  const name = skillDisplayName(command.name);
  return {
    value: command.name,
    label: `$${name}`,
    ...(command.description ? { description: command.description } : {}),
  };
}

export function buildSkillCompletion(
  lines: string[],
  cursorLine: number,
  cursorCol: number,
  item: AutocompleteItem,
  prefix: string,
): { lines: string[]; cursorLine: number; cursorCol: number } {
  const currentLine = lines[cursorLine] ?? "";
  const beforePrefix = currentLine.slice(0, cursorCol - prefix.length);
  const afterCursor = currentLine.slice(cursorCol);
  const command = item.value.startsWith("/") ? item.value : `/${item.value}`;
  const replacement = `${command} `;
  const adjustedAfterCursor = afterCursor.startsWith(" ") ? afterCursor.slice(1) : afterCursor;
  const newLines = [...lines];
  newLines[cursorLine] = `${beforePrefix}${replacement}${adjustedAfterCursor}`;
  return {
    lines: newLines,
    cursorLine,
    cursorCol: beforePrefix.length + replacement.length,
  };
}

function createDollarSkillProvider(pi: ExtensionAPI, current: AutocompleteProvider): AutocompleteProvider {
  return {
    triggerCharacters: ["$"],

    async getSuggestions(lines, cursorLine, cursorCol, options): Promise<AutocompleteSuggestions | null> {
      const line = lines[cursorLine] ?? "";
      const beforeCursor = line.slice(0, cursorCol);
      const token = extractDollarToken(beforeCursor);
      if (!token) {
        // Space ends `$...` autocomplete. Returning null here closes the skill
        // picker instead of delegating an empty prefix to pi's file picker.
        if (TERMINATED_DOLLAR_TOKEN_RE.test(beforeCursor)) return null;
        return current.getSuggestions(lines, cursorLine, cursorCol, options);
      }

      const skills = pi.getCommands().filter((c): c is SlashCommandInfo => c.source === "skill");
      if (skills.length === 0) return null;

      const filtered = token.query ? fuzzyFilter(skills, token.query, skillQueryText) : skills;
      const items = filtered.map(skillToItem);
      if (items.length === 0) return null;

      return {
        items,
        prefix: token.completionPrefix,
      };
    },

    applyCompletion(lines, cursorLine, cursorCol, item, prefix) {
      if (item.value.startsWith("skill:") && (prefix.startsWith("$") || prefix.startsWith("/"))) {
        return buildSkillCompletion(lines, cursorLine, cursorCol, item, prefix);
      }

      return current.applyCompletion(lines, cursorLine, cursorCol, item, prefix);
    },

    shouldTriggerFileCompletion(lines, cursorLine, cursorCol) {
      const line = lines[cursorLine] ?? "";
      const beforeCursor = line.slice(0, cursorCol);
      if (extractDollarToken(beforeCursor)) return true;
      return current.shouldTriggerFileCompletion?.(lines, cursorLine, cursorCol) ?? true;
    },
  };
}

export default function skillDollarExtension(pi: ExtensionAPI): void {
  pi.on("session_start", async (_event, ctx) => {
    ctx.ui.addAutocompleteProvider((current) => createDollarSkillProvider(pi, current));
  });

  // Submit-time fallback. Autocomplete is the primary behavior, but this keeps
  // `$shisa-kb args` useful if a user submits without selecting.
  pi.on("input", async (event) => {
    if (event.source === "extension" || !event.text.trim()) {
      return { action: "continue" };
    }

    const text = event.text;

    if (text.startsWith("\\$")) {
      return { action: "transform", text: text.slice(1) };
    }

    const match = text.match(DIRECT_DOLLAR_SKILL_RE);
    if (match) {
      const skillName = match[1];
      const args = match[2] ? ` ${match[2].trim()}` : "";
      return { action: "transform", text: `/skill:${skillName}${args}` };
    }

    return { action: "continue" };
  });
}
