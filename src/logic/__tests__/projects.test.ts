import { describe, expect, it } from 'vitest';
import {
  canActivateProject,
  countActiveProjects,
  groupLogsByDate,
  MAX_LOG_LENGTH,
  normalizeLogText,
  validateLogText,
} from '../projects.ts';
import type { Log, Project } from '../types.ts';

function makeProject(id: string, status: Project['status']): Project {
  return {
    id,
    name: id,
    description: '',
    status,
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('active project limit and log validation', () => {
  it('enforces maximum 2 active projects', () => {
    const oneActive = [makeProject('a', 'active'), makeProject('b', 'paused')];
    expect(countActiveProjects(oneActive)).toBe(1);
    expect(canActivateProject(oneActive).allowed).toBe(true);

    const twoActive = [
      makeProject('a', 'active'),
      makeProject('b', 'active'),
      makeProject('c', 'paused'),
    ];
    expect(countActiveProjects(twoActive)).toBe(2);
    expect(canActivateProject(twoActive).allowed).toBe(false);
    expect(canActivateProject(twoActive, 'c').allowed).toBe(false);
    // Keeping an already active project active is allowed
    expect(canActivateProject(twoActive, 'a').allowed).toBe(true);
  });

  it('normalizes and validates single-line logs up to 200 chars', () => {
    expect(normalizeLogText('  Added   tests\nfor   streaks  ')).toBe('Added tests for streaks');
    expect(validateLogText('   \n ').valid).toBe(false);
    expect(validateLogText('a'.repeat(MAX_LOG_LENGTH)).valid).toBe(true);
    expect(validateLogText('a'.repeat(MAX_LOG_LENGTH + 1)).valid).toBe(false);
  });

  it('groups logs newest date first and newest entry first within each date', () => {
    const logs: Log[] = [
      { id: '1', projectId: 'p1', date: '2026-12-08', text: 'old', createdAt: 10, updatedAt: 10 },
      { id: '2', projectId: 'p1', date: '2026-12-10', text: 'morning', createdAt: 20, updatedAt: 20 },
      { id: '3', projectId: 'p1', date: '2026-12-10', text: 'evening', createdAt: 30, updatedAt: 30 },
    ];

    const grouped = groupLogsByDate(logs);
    expect(grouped.map((g) => g.date)).toEqual(['2026-12-10', '2026-12-08']);
    expect(grouped[0].logs.map((l) => l.id)).toEqual(['3', '2']);
  });
});
