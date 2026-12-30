import type { BlessingItem } from '../types/blessing';

export class ApiError extends Error {
  status: number;
  retryAfterSec?: number;

  constructor(message: string, status: number, retryAfterSec?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterSec = retryAfterSec;
  }
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function fetchBlessings(): Promise<BlessingItem[]> {
  const res = await fetch('/api/blessings', {
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      String(data.error || '加载祝福墙失败，请稍后刷新。'),
      res.status
    );
  }
  return Array.isArray(data.items) ? (data.items as BlessingItem[]) : [];
}

export async function createBlessing(payload: {
  content: string;
  author: string;
}): Promise<BlessingItem> {
  const res = await fetch('/api/blessings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(
      String(data.error || '提交失败，请稍后再试。'),
      res.status,
      typeof data.retryAfterSec === 'number' ? data.retryAfterSec : undefined
    );
  }
  return data.item as BlessingItem;
}

export async function likeBlessing(id: string): Promise<BlessingItem> {
  const res = await fetch(`/api/blessings/${encodeURIComponent(id)}/like`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(String(data.error || '点赞失败。'), res.status);
  }
  return data.item as BlessingItem;
}

export async function verifyAdminToken(token: string): Promise<void> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'X-Admin-Token': token,
    },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(String(data.error || '管理口令校验失败。'), res.status);
  }
}

export async function setBlessingPinned(
  id: string,
  pinned: boolean,
  token: string
): Promise<BlessingItem> {
  const res = await fetch(`/api/admin/blessings/${encodeURIComponent(id)}/pin`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Admin-Token': token,
    },
    body: JSON.stringify({ pinned }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(String(data.error || '置顶操作失败。'), res.status);
  }
  return data.item as BlessingItem;
}

export async function deleteBlessing(id: string, token: string): Promise<void> {
  const res = await fetch(`/api/admin/blessings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      'X-Admin-Token': token,
    },
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(String(data.error || '删除失败。'), res.status);
  }
}
