import { describe, expect, it } from 'vitest';
import { validateBackupPayload } from '../backup.ts';

describe('backup payload validator', () => {
  const validPayload = {
    version: 1,
    exportedAt: 1700000000000,
    projects: [
      {
        id: 'p1',
        name: 'Launchpad',
        description: 'PWA',
        status: 'active',
        deadline: '2026-12-20',
        createdAt: 1000,
        updatedAt: 1000,
      },
    ],
    logs: [
      {
        id: 'l1',
        projectId: 'p1',
        date: '2026-12-10',
        text: 'Wired Dexie',
        createdAt: 2000,
        updatedAt: 2000,
      },
    ],
    ideas: [
      {
        id: 'i1',
        title: 'CLI sync',
        status: 'parked',
        unlockAt: 9000,
        createdAt: 1000,
        updatedAt: 1000,
      },
    ],
    focuses: [
      {
        date: '2026-12-10',
        id: 'f1',
        text: 'Finish tests',
        createdAt: 1000,
        updatedAt: 1000,
      },
    ],
    reviews: [
      {
        id: 'r1',
        weekStart: '2026-12-07',
        content: '## Shipped\n- Tests',
        createdAt: 3000,
        updatedAt: 3000,
      },
    ],
  };

  it('accepts a valid backup payload', () => {
    const res = validateBackupPayload(validPayload);
    expect(res.valid).toBe(true);
  });

  it('rejects backups with >2 active projects', () => {
    const invalid = {
      ...validPayload,
      projects: [
        { ...validPayload.projects[0], id: 'p1' },
        { ...validPayload.projects[0], id: 'p2' },
        { ...validPayload.projects[0], id: 'p3' },
      ],
    };
    const res = validateBackupPayload(invalid);
    expect(res.valid).toBe(false);
  });

  it('rejects invalid version or malformed dates', () => {
    expect(validateBackupPayload({ ...validPayload, version: 2 }).valid).toBe(false);
    expect(
      validateBackupPayload({
        ...validPayload,
        logs: [{ ...validPayload.logs[0], date: '2026-02-30' }],
      }).valid
    ).toBe(false);
  });
});
