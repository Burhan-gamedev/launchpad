import { describe, expect, it } from 'vitest';
import {
  canPromoteIdea,
  computeIdeaUnlockAt,
  formatUnlockCountdown,
  IDEA_LOCK_DURATION_MS,
  isIdeaUnlocked,
} from '../locks.ts';

describe('7-day idea lock logic', () => {
  const createdAt = 1_700_000_000_000;
  const unlockAt = computeIdeaUnlockAt(createdAt);

  it('sets unlockAt to exactly 7 days after createdAt', () => {
    expect(unlockAt - createdAt).toBe(IDEA_LOCK_DURATION_MS);
  });

  it('keeps parked idea locked before unlockAt and unlocks at unlockAt', () => {
    const parked = { status: 'parked' as const, unlockAt };
    expect(isIdeaUnlocked(parked, unlockAt - 1)).toBe(false);
    expect(isIdeaUnlocked(parked, unlockAt)).toBe(true);
    expect(isIdeaUnlocked(parked, unlockAt + 1000)).toBe(true);

    expect(canPromoteIdea(parked, unlockAt - 1).allowed).toBe(false);
    expect(canPromoteIdea(parked, unlockAt).allowed).toBe(true);
  });

  it('disallows promoting already promoted or discarded ideas', () => {
    expect(isIdeaUnlocked({ status: 'promoted', unlockAt }, unlockAt + 10_000)).toBe(false);
    expect(canPromoteIdea({ status: 'discarded', unlockAt }, unlockAt + 10_000).allowed).toBe(false);
  });

  it('formats live countdown cleanly for days, hours, minutes, and unlocked', () => {
    const hour = 60 * 60 * 1000;
    const day = 24 * hour;
    expect(formatUnlockCountdown(unlockAt, unlockAt - (4 * day + 6 * hour + 120_000))).toBe(
      'unlocks in 4d 6h'
    );
    expect(formatUnlockCountdown(unlockAt, unlockAt - (5 * hour + 22 * 60_000))).toBe(
      'unlocks in 5h 22m'
    );
    expect(formatUnlockCountdown(unlockAt, unlockAt - 18 * 60_000)).toBe('unlocks in 18m');
    expect(formatUnlockCountdown(unlockAt, unlockAt - 10_000)).toBe('unlocks in 1m');
    expect(formatUnlockCountdown(unlockAt, unlockAt)).toBe('Unlocked');
  });
});
