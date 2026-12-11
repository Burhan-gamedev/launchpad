import type { Idea } from './types.ts';

export const IDEA_LOCK_DAYS = 7;
export const IDEA_LOCK_DURATION_MS = IDEA_LOCK_DAYS * 24 * 60 * 60 * 1000;

export function computeIdeaUnlockAt(createdAt: number): number {
  return createdAt + IDEA_LOCK_DURATION_MS;
}

export function isIdeaUnlocked(
  idea: Pick<Idea, 'unlockAt' | 'status'>,
  nowMs: number = Date.now()
): boolean {
  return idea.status === 'parked' && nowMs >= idea.unlockAt;
}

export function canPromoteIdea(
  idea: Pick<Idea, 'unlockAt' | 'status'>,
  nowMs: number = Date.now()
): { allowed: boolean; reason?: string } {
  if (idea.status !== 'parked') {
    return {
      allowed: false,
      reason: `Idea cannot be promoted because its status is "${idea.status}".`,
    };
  }
  if (nowMs < idea.unlockAt) {
    return {
      allowed: false,
      reason: `Idea is locked (${formatUnlockCountdown(idea.unlockAt, nowMs)}).`,
    };
  }
  return { allowed: true };
}

export function formatUnlockCountdown(unlockAt: number, nowMs: number = Date.now()): string {
  const diffMs = unlockAt - nowMs;
  if (diffMs <= 0) {
    return 'Unlocked';
  }

  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;

  const days = Math.floor(diffMs / dayMs);
  const hours = Math.floor((diffMs % dayMs) / hourMs);
  const minutes = Math.max(1, Math.ceil((diffMs % hourMs) / (60 * 1000)));

  if (days > 0) {
    return `unlocks in ${days}d ${hours}h`;
  }
  if (hours > 0) {
    const mins = Math.floor((diffMs % hourMs) / (60 * 1000));
    return `unlocks in ${hours}h ${mins}m`;
  }
  return `unlocks in ${minutes}m`;
}
