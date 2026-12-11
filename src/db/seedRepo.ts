import {
  addDaysToLocalDate,
  getMondayWeekStart,
  IDEA_LOCK_DURATION_MS,
  toLocalDateString,
} from '../logic/index.ts';
import type { Idea, Log, Project, Review, TodayFocus } from '../logic/types.ts';
import { db, generateId } from './database.ts';

export async function seedSampleData(): Promise<void> {
  const now = Date.now();
  const today = toLocalDateString(new Date(now));
  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;

  const p1Id = generateId();
  const p2Id = generateId();
  const p3Id = generateId();
  const p4Id = generateId();

  const projects: Project[] = [
    {
      id: p1Id,
      name: 'Telemetry Edge Collector',
      description: 'Rust daemon batching sensor payloads over SQLite WAL to S3.',
      status: 'active',
      deadline: addDaysToLocalDate(today, 2),
      createdAt: now - 25 * dayMs,
      updatedAt: now - hourMs,
    },
    {
      id: p2Id,
      name: 'Invoice CLI',
      description: 'Single-binary PDF invoice generator driven by YAML client profiles.',
      status: 'active',
      deadline: addDaysToLocalDate(today, 11),
      createdAt: now - 18 * dayMs,
      updatedAt: now - 2 * dayMs,
    },
    {
      id: p3Id,
      name: 'Markdown Slide Deck',
      description: 'Terminal presenter with live code evaluation blocks.',
      status: 'paused',
      createdAt: now - 40 * dayMs,
      updatedAt: now - 12 * dayMs,
    },
    {
      id: p4Id,
      name: 'DNS Health Probe',
      description: 'Lightweight cron monitor for propagation checks.',
      status: 'completed',
      createdAt: now - 60 * dayMs,
      updatedAt: now - 22 * dayMs,
    },
  ];

  const p1Entries = [
    'Benchmarked SQLite WAL batch commits at 12k events/sec',
    'Added exponential backoff on S3 multipart upload retries',
    'Fixed clock skew bug in ring buffer eviction',
    'Wrote systemd unit file and memory limit assertions',
    'Profiled heap allocation under simulated network partition',
    'Implemented graceful SIGTERM flush with 5s drain timeout',
    'Added CRC32 checksum verification before segment rotation',
    'Switched config parser to strict schema validation',
    'Reduced binary size from 14MB to 6.2MB with LTO',
    'Tested cold-start recovery after corrupted tail frame',
    'Added Prometheus metrics endpoint on localhost:9102',
    'Completed integration test suite with MinIO container',
    'Refactored ring buffer cursor into lock-free atomic index',
    'Verified zero packet drop during 30-minute soak test',
  ];

  const p2Entries = [
    'Implemented tax line-item rounding per currency precision',
    'Built YAML frontmatter parser for client billing addresses',
    'Designed clean monospace invoice template layout',
    'Added sequential invoice numbering with lockfile guard',
    'Fixed multi-page table header repetition in PDF output',
    'Added --dry-run flag to preview totals in terminal',
  ];

  const logs: Log[] = [];
  // 21-day history with realistic patterns:
  // p1 logged consistently over last 5 days + earlier days; p2 had a gap for last 5 days (good for Quietly Abandoned test!)
  for (let offset = 20; offset >= 0; offset--) {
    const dateStr = addDaysToLocalDate(today, -offset);
    const baseTime = now - offset * dayMs;

    // p1: logged on most days, including yesterday and 4 days before it (streak = 5 if today logged? Let's leave today unlogged or logged once? Let's log yesterday + last 6 days, plus 1 entry today? Logging yesterday + 5 days before = 6-day active streak, or logging today too = 7-day streak!)
    if (offset <= 6 || (offset >= 8 && offset <= 13) || offset === 16 || offset === 19) {
      const idx = offset % p1Entries.length;
      logs.push({
        id: generateId(),
        projectId: p1Id,
        date: dateStr,
        text: p1Entries[idx],
        createdAt: baseTime - 3 * hourMs,
        updatedAt: baseTime - 3 * hourMs,
      });
    }

    // p2: logged 6 to 20 days ago, stalled for the past 5 days
    if (offset === 6 || offset === 9 || offset === 12 || offset === 15 || offset === 18 || offset === 20) {
      const idx = offset % p2Entries.length;
      logs.push({
        id: generateId(),
        projectId: p2Id,
        date: dateStr,
        text: p2Entries[idx],
        createdAt: baseTime - 5 * hourMs,
        updatedAt: baseTime - 5 * hourMs,
      });
    }
  }

  const lockedCreated = now - (2 * dayMs + 18 * hourMs);
  const unlockedCreated = now - 9 * dayMs;
  const discardedCreated = now - 14 * dayMs;

  const ideas: Idea[] = [
    {
      id: generateId(),
      title: 'Local LLM git commit summarizer',
      notes: 'Runs on pre-commit hook using quantized 3B model.',
      status: 'parked',
      createdAt: lockedCreated,
      unlockAt: lockedCreated + IDEA_LOCK_DURATION_MS,
      updatedAt: lockedCreated,
    },
    {
      id: generateId(),
      title: 'WebAudio focus noise synthesizer',
      notes: 'Zero-asset brown/pink noise generator with Pomodoro bell.',
      status: 'parked',
      createdAt: now - (5 * dayMs + 4 * hourMs),
      unlockAt: now - (5 * dayMs + 4 * hourMs) + IDEA_LOCK_DURATION_MS,
      updatedAt: now - (5 * dayMs + 4 * hourMs),
    },
    {
      id: generateId(),
      title: 'SQLite schema diff visualizer',
      notes: 'Compare two sqlite files and output migration SQL.',
      status: 'parked',
      createdAt: unlockedCreated,
      unlockAt: unlockedCreated + IDEA_LOCK_DURATION_MS,
      updatedAt: unlockedCreated,
    },
    {
      id: generateId(),
      title: 'Custom RSS reader with keyword alerts',
      notes: 'Too similar to existing aggregator scripts.',
      status: 'discarded',
      createdAt: discardedCreated,
      unlockAt: discardedCreated + IDEA_LOCK_DURATION_MS,
      updatedAt: now - 6 * dayMs,
    },
  ];

  const focuses: TodayFocus[] = [
    {
      date: today,
      id: generateId(),
      text: 'Finish S3 retry backoff tests and cut v0.4 release candidate',
      createdAt: now - 2 * hourMs,
      updatedAt: now - 2 * hourMs,
    },
    {
      date: addDaysToLocalDate(today, -1),
      id: generateId(),
      text: 'Verify graceful SIGTERM drain under simulated network drop',
      createdAt: now - dayMs,
      updatedAt: now - dayMs,
    },
  ];

  const lastWeekStart = addDaysToLocalDate(getMondayWeekStart(today), -7);
  const reviews: Review[] = [
    {
      id: generateId(),
      weekStart: lastWeekStart,
      content: [
        '## Shipped',
        '- Telemetry Edge Collector: Completed integration test suite, added Prometheus metrics, and verified zero packet drop in a 30-minute soak test.',
        '- Invoice CLI: Fixed multi-page table header repetition and added --dry-run preview output.',
        '',
        '## Stalled',
        '- Invoice CLI logged only two entries across the week with zero progress on automated test coverage.',
        '',
        '## Quietly Abandoned',
        '- Markdown Slide Deck remains paused with zero activity.',
        '',
        '## Idea Discipline',
        '- 3 ideas parked in the backlog, 0 promoted prematurely.',
        '',
        '## One Thing To Fix Next Week',
        '- Close out the remaining Invoice CLI edge cases or pause it explicitly before the Telemetry Edge Collector deadline hits.',
      ].join('\n'),
      createdAt: now - 6 * dayMs,
      updatedAt: now - 6 * dayMs,
    },
  ];

  await db.transaction(
    'rw',
    [db.projects, db.logs, db.ideas, db.focuses, db.reviews],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.logs.clear(),
        db.ideas.clear(),
        db.focuses.clear(),
        db.reviews.clear(),
      ]);
      await db.projects.bulkAdd(projects);
      await db.logs.bulkAdd(logs);
      await db.ideas.bulkAdd(ideas);
      await db.focuses.bulkAdd(focuses);
      await db.reviews.bulkAdd(reviews);
    }
  );
}
