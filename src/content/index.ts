export { renderMarkdown, safeUrl } from './markdown.js';
export type { TocEntry, MarkdownResult, MarkdownOptions } from './markdown.js';

export {
  splitSentences,
  wordsOf,
  countSyllables,
  readability,
  isTitleCase,
  lintText,
  lintLength,
  unwrappedNumericFacts,
  BANNED,
  JARGON_ERROR,
  JARGON_LIMITED,
  LEGACY_NAMES
} from './lint.js';
export type { Severity, Finding, LintOptions, LengthRule } from './lint.js';
