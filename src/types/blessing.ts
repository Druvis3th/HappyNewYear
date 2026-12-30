export type ThemeId = 'starry' | 'crimson' | 'cyber' | 'winter';

export interface BlessingItem {
  id: string;
  content: string;
  /** Short 2-6 char label displayed directly on the 3D sheep coat */
  shortLabel: string;
  author: string;
  createdAt: string;
  pinned?: boolean;
  /** True for pre-seeded ambient wool blessings; false for real user submissions */
  isSeed?: boolean;
  likes: number;
}

export function extractShortLabel(content: string): string {
  const normalized = content.replace(/[\r\n\t]+/g, ' ').trim();
  if (!normalized) return '新年快乐';

  // Split by sentence/clause punctuation only (preserve spaces inside phrases like "愿 2027 顺风顺水")
  const clauses = normalized
    .split(/[，。！？、；：“”"'‘’《》【】（）()\[\].,!?;:~～—\-]+/)
    .map((s) => s.replace(/\s+/g, '').trim())
    .filter((s) => Array.from(s).length >= 2);

  const chosen = clauses[0] ?? normalized.replace(/\s+/g, '');
  const chars = Array.from(chosen);
  if (chars.length === 0) return '新年快乐';
  if (chars.length <= 6) return chosen;
  return chars.slice(0, 6).join('');
}
