import type { JournalCopy, JournalFragment } from "./sampleContent";

export interface JournalEntryDay {
  id: string;
  mood: number;
  title: JournalCopy;
}

// The upstream sample entries were the original author's own writing and photographs.
// They are not part of this desktop. One untitled day gives the journal somewhere to open.
export const JOURNAL_ENTRY_DAYS: readonly JournalEntryDay[] = [
  {
    id: "2026-12-12",
    mood: 3,
    title: { "zh-TW": "開始", "zh-CN": "开始", en: "start" },
  },
];

export const JOURNAL_ENTRY_FRAGMENTS: readonly JournalFragment[] = [];
