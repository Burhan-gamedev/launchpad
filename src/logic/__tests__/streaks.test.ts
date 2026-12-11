import { describe, expect, it } from 'vitest';
import {
  calculateGlobalStreak,
  calculateProjectStreak,
  calculateStreak,
  getLast7DaysActivity,
  getNearestActiveDeadline,
} from '../streaks.ts';
import type { Log, Project } from '../types.ts';

function makeLog(projectId: string, date: string, id = `${projectId}-${date}`): Log {
  return {
    id,
    projectId,
    date,
    text: 'Shipped update',
    createdAt: 1000,
    updatedAt: 1000,
  };
}

function makeProject(overrides: Partial<Project> & { id: string }): Project {
  return {
    name: 'Project',
    description: '',
    status: 'active',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

describe('streak and deadline calculations', () => {
  const today = '2026-12-10';

  it('returns 0 when there are no logs', () => {
    expect(calculateStreak([], today)).toBe(0);
  });

  it('counts streak ending today including duplicate logs on same day', () => {
    expect(
      calculateStreak(
        ['2026-12-10', '2026-12-10', '2026-12-09', '2026-12-08'],
        today
      )
    ).toBe(3);
  });

  it('preserves streak when last log was yesterday (today not logged yet)', () => {
    expect(calculateStreak(['2026-12-09', '2026-12-08', '2026-12-07'], today)).toBe(3);
  });

  it('resets streak to 0 when last log was before yesterday', () => {
    expect(calculateStreak(['2026-12-08', '2026-12-07', '2026-12-06'], today)).toBe(0);
  });

  it('stops counting at a gap day', () => {
    expect(
      calculateStreak(['2026-12-10', '2026-12-09', '2026-12-07', '2026-12-06'], today)
    ).toBe(2);
  });

  it('handles timezone midnight edge: 23:59 yesterday vs 00:01 today', () => {
    // User logged on 2026-12-09 at 23:59; now it is 2026-12-10 00:01 -> still active streak of 1
    expect(calculateStreak(['2026-12-09'], '2026-12-10')).toBe(1);
    // By 2026-12-11 00:01 without any log on 2026-12-10 -> streak drops to 0
    expect(calculateStreak(['2026-12-09'], '2026-12-11')).toBe(0);
  });

  it('calculates per-project and global streaks independently', () => {
    const logs: Log[] = [
      makeLog('p1', '2026-12-10', '1'),
      makeLog('p2', '2026-12-09', '2'),
      makeLog('p1', '2026-12-08', '3'),
      makeLog('p2', '2026-12-08', '4'),
    ];

    // p1 missed 12-09 so streak is 1; p2 logged yesterday + 12-08 so streak is 2
    expect(calculateProjectStreak(logs, 'p1', today)).toBe(1);
    expect(calculateProjectStreak(logs, 'p2', today)).toBe(2);
    // Combined across any project: 12-10, 12-09, 12-08 -> 3
    expect(calculateGlobalStreak(logs, today)).toBe(3);
  });

  it('computes last 7 days activity dot grid ending today', () => {
    const logs: Log[] = [
      makeLog('p1', '2026-12-04', '1'),
      makeLog('p1', '2026-12-10', '2'),
      makeLog('p1', '2026-12-10', '3'),
      makeLog('p2', '2026-12-09', '4'),
    ];

    const grid = getLast7DaysActivity(logs, 'p1', today);
    expect(grid).toHaveLength(7);
    expect(grid[0]).toEqual({ date: '2026-12-04', hasLog: true, count: 1 });
    expect(grid[5]).toEqual({ date: '2026-12-09', hasLog: false, count: 0 });
    expect(grid[6]).toEqual({ date: '2026-12-10', hasLog: true, count: 2 });
  });

  it('finds nearest active deadline and flags urgency when <= 3 days', () => {
    const projects: Project[] = [
      makeProject({ id: 'p1', status: 'paused', deadline: '2026-12-11' }),
      makeProject({ id: 'p2', status: 'active', deadline: '2026-12-20' }),
      makeProject({ id: 'p3', status: 'active', deadline: '2026-12-13' }),
    ];

    const nearest = getNearestActiveDeadline(projects, today);
    expect(nearest?.project.id).toBe('p3');
    expect(nearest?.daysRemaining).toBe(3);
    expect(nearest?.isUrgent).toBe(true);

    const nonUrgent = getNearestActiveDeadline(
      [makeProject({ id: 'p4', status: 'active', deadline: '2026-12-14' })],
      today
    );
    expect(nonUrgent?.daysRemaining).toBe(4);
    expect(nonUrgent?.isUrgent).toBe(false);
  });
});
