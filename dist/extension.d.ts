/**
 * pi-skill-dollar - `$` autocomplete shortcut for pi Agent Skills.
 */
import { type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { AutocompleteItem, AutocompleteProvider } from "@earendil-works/pi-tui";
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
export declare function extractDollarToken(beforeCursor: string): DollarToken | null;
export declare function skillDisplayName(commandName: string): string;
export declare function buildSkillCompletion(lines: string[], cursorLine: number, cursorCol: number, item: AutocompleteItem, prefix: string): {
    lines: string[];
    cursorLine: number;
    cursorCol: number;
};
export declare function createDollarSkillProvider(pi: ExtensionAPI, current: AutocompleteProvider): AutocompleteProvider;
export default function skillDollarExtension(pi: ExtensionAPI): void;
