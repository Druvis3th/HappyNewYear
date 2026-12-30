import crypto from 'node:crypto';

const DEFAULT_BLOCKED_WORDS = [
  '赌博',
  '博彩',
  '六合彩',
  '色情',
  '代开发票',
  '办证',
  '刷单',
  '外围女',
  '裸聊',
  '迷药',
];

function getBlockedWords() {
  const extra = (process.env.EXTRA_BLOCKED_WORDS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return [...DEFAULT_BLOCKED_WORDS, ...extra];
}

/**
 * Normalize & strip HTML/control characters so stored blessings are strictly plain text.
 */
export function sanitizePlainText(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractShortLabel(content) {
  const normalized = sanitizePlainText(content);
  if (!normalized) return '新年快乐';

  const clauses = normalized
    .split(/[，。！？、；：“”"'‘’《》【】（）()\[\].,!?;:~～—\-]+/)
    .map((s) => s.replace(/\s+/g, '').trim())
    .filter((s) => Array.from(s).length >= 2);

  const chosen = clauses[0] || normalized.replace(/\s+/g, '');
  const chars = Array.from(chosen);
  if (chars.length === 0) return '新年快乐';
  if (chars.length <= 6) return chosen;
  return chars.slice(0, 6).join('');
}

export function validateBlessingInput(rawContent, rawAuthor) {
  const content = sanitizePlainText(rawContent);
  const author = sanitizePlainText(rawAuthor) || '一位路过的朋友';

  const contentLen = Array.from(content).length;
  if (contentLen === 0) {
    return { ok: false, error: '先写下一句给 2027 的祝福吧。' };
  }
  if (contentLen > 60) {
    return { ok: false, error: '祝福内容请控制在 60 字以内。' };
  }

  const authorLen = Array.from(author).length;
  if (authorLen > 16) {
    return { ok: false, error: '署名请控制在 16 字以内。' };
  }

  const lowerCombined = `${content} ${author}`.toLowerCase();
  for (const word of getBlockedWords()) {
    if (word && lowerCombined.includes(word)) {
      return { ok: false, error: '内容包含不适宜公开展示的词汇，请修改后再试。' };
    }
  }

  return {
    ok: true,
    content,
    shortLabel: extractShortLabel(content),
    author,
  };
}

/**
 * Extract real client IP cleanly behind Nginx reverse proxy (with Express `trust proxy`).
 */
export function getClientIp(req) {
  const raw = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(raw).replace(/^::ffff:/, '');
}

/**
 * Sliding-window in-memory IP rate limiter with periodic cleanup.
 */
export class IpRateLimiter {
  constructor() {
    this.buckets = new Map();
    this.lastSweep = Date.now();
  }

  /**
   * Check & record a hit. Returns `{ allowed: true }` or `{ allowed: false, retryAfterSec }`.
   */
  consume(key, rules) {
    const now = Date.now();
    this.sweepIfNeeded(now);

    const maxWindow = Math.max(...rules.map((r) => r.windowMs));
    const timestamps = (this.buckets.get(key) || []).filter((ts) => now - ts < maxWindow);

    for (const rule of rules) {
      const inWindow = timestamps.filter((ts) => now - ts < rule.windowMs);
      if (inWindow.length >= rule.limit) {
        const oldest = inWindow[0];
        const retryAfterSec = Math.max(1, Math.ceil((rule.windowMs - (now - oldest)) / 1000));
        this.buckets.set(key, timestamps);
        return { allowed: false, retryAfterSec, message: rule.message };
      }
    }

    timestamps.push(now);
    this.buckets.set(key, timestamps);
    return { allowed: true };
  }

  sweepIfNeeded(now) {
    if (now - this.lastSweep < 5 * 60 * 1000) return;
    this.lastSweep = now;
    const cutoff = now - 60 * 60 * 1000;
    for (const [k, list] of this.buckets.entries()) {
      const fresh = list.filter((ts) => ts >= cutoff);
      if (fresh.length === 0) this.buckets.delete(k);
      else this.buckets.set(k, fresh);
    }
  }
}

/**
 * Timing-safe comparison for the hidden owner admin passphrase.
 */
export function verifyAdminPassphrase(provided, expected) {
  if (!expected || typeof provided !== 'string' || provided.length === 0) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
