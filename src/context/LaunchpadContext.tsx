import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAllData,
  clearGeminiApiKey,
  createIdea,
  createLog,
  createProject,
  createReview,
  deleteIdea,
  deleteLog,
  deleteProject,
  discardIdea,
  exportAllData,
  getFocusByDate,
  getGeminiApiKey,
  importBackupData,
  listIdeas,
  listLogs,
  listProjects,
  listReviews,
  promoteIdea,
  seedSampleData,
  setGeminiApiKey,
  updateProject,
  upsertTodayFocus,
  type CreateIdeaInput,
  type CreateLogInput,
  type CreateProjectInput,
  type PromoteIdeaOptions,
  type UpdateProjectPatch,
} from '../db/index.ts';
import {
  calculateGlobalStreak,
  getMondayWeekStart,
  getNearestActiveDeadline,
  toLocalDateString,
  type NearestDeadlineInfo,
} from '../logic/index.ts';
import type { Idea, LaunchpadBackup, Log, Project, Review, TodayFocus } from '../logic/types.ts';
import { requestWeeklyReview } from '../services/reviewApi.ts';

export type ScreenId = 'today' | 'projects' | 'parking' | 'review' | 'settings';

interface LaunchpadContextValue {
  isReady: boolean;
  nowMs: number;
  todayDate: string;
  currentWeekStart: string;
  projects: Project[];
  activeProjects: Project[];
  logs: Log[];
  todayLogs: Log[];
  ideas: Idea[];
  todayFocus: TodayFocus | null;
  reviews: Review[];
  currentWeekReview: Review | null;
  geminiApiKey: string;
  globalStreak: number;
  nearestDeadline: NearestDeadlineInfo | null;
  refreshAll: () => Promise<void>;
  addProject: (input: CreateProjectInput) => Promise<Project>;
  editProject: (id: string, patch: UpdateProjectPatch) => Promise<Project>;
  removeProject: (id: string) => Promise<void>;
  addLog: (input: CreateLogInput) => Promise<Log>;
  removeLog: (id: string) => Promise<void>;
  addIdea: (input: CreateIdeaInput) => Promise<Idea>;
  discardIdeaById: (id: string) => Promise<void>;
  removeIdeaById: (id: string) => Promise<void>;
  promoteIdeaById: (
    ideaId: string,
    options?: PromoteIdeaOptions
  ) => Promise<{ idea: Idea; project: Project }>;
  saveTodayFocus: (text: string) => Promise<TodayFocus>;
  saveGeminiApiKey: (key: string) => Promise<string>;
  removeGeminiApiKey: () => Promise<void>;
  generateWeeklyReview: () => Promise<Review>;
  exportBackup: () => Promise<LaunchpadBackup>;
  importBackup: (raw: unknown) => Promise<LaunchpadBackup>;
  wipeAllData: () => Promise<void>;
  seedDevData: () => Promise<void>;
}

const LaunchpadContext = createContext<LaunchpadContextValue | null>(null);

export const LaunchpadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [projects, setProjects] = useState<Project[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [todayFocus, setTodayFocus] = useState<TodayFocus | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>('');

  const todayDate = useMemo(() => toLocalDateString(new Date(nowMs)), [nowMs]);
  const currentWeekStart = useMemo(() => getMondayWeekStart(todayDate), [todayDate]);

  const refreshAll = useCallback(async () => {
    const currentDay = toLocalDateString(new Date());
    const [nextProjects, nextLogs, nextIdeas, nextFocus, nextReviews, nextKey] = await Promise.all([
      listProjects(),
      listLogs(),
      listIdeas(),
      getFocusByDate(currentDay),
      listReviews(),
      getGeminiApiKey(),
    ]);

    setProjects(nextProjects);
    setLogs(nextLogs);
    setIdeas(nextIdeas);
    setTodayFocus(nextFocus ?? null);
    setReviews(nextReviews);
    setGeminiApiKeyState(nextKey);
    setIsReady(true);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Keep live countdowns and midnight rollover accurate
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Re-fetch today's focus when local calendar date rolls over
  useEffect(() => {
    if (!isReady) return;
    void getFocusByDate(todayDate).then((f) => setTodayFocus(f ?? null));
  }, [todayDate, isReady]);

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  );

  const todayLogs = useMemo(
    () => logs.filter((l) => l.date === todayDate),
    [logs, todayDate]
  );

  const currentWeekReview = useMemo(
    () => reviews.find((r) => r.weekStart === currentWeekStart) ?? null,
    [reviews, currentWeekStart]
  );

  const globalStreak = useMemo(
    () => calculateGlobalStreak(logs, todayDate),
    [logs, todayDate]
  );

  const nearestDeadline = useMemo(
    () => getNearestActiveDeadline(projects, todayDate),
    [projects, todayDate]
  );

  const addProject = useCallback(
    async (input: CreateProjectInput) => {
      const created = await createProject(input);
      await refreshAll();
      return created;
    },
    [refreshAll]
  );

  const editProject = useCallback(
    async (id: string, patch: UpdateProjectPatch) => {
      const updated = await updateProject(id, patch);
      await refreshAll();
      return updated;
    },
    [refreshAll]
  );

  const removeProject = useCallback(
    async (id: string) => {
      await deleteProject(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const addLog = useCallback(
    async (input: CreateLogInput) => {
      const created = await createLog({
        ...input,
        date: input.date ?? toLocalDateString(new Date()),
      });
      await refreshAll();
      return created;
    },
    [refreshAll]
  );

  const removeLog = useCallback(
    async (id: string) => {
      await deleteLog(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const addIdea = useCallback(
    async (input: CreateIdeaInput) => {
      const created = await createIdea(input);
      await refreshAll();
      return created;
    },
    [refreshAll]
  );

  const discardIdeaById = useCallback(
    async (id: string) => {
      await discardIdea(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const removeIdeaById = useCallback(
    async (id: string) => {
      await deleteIdea(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const promoteIdeaById = useCallback(
    async (ideaId: string, options?: PromoteIdeaOptions) => {
      const result = await promoteIdea(ideaId, options);
      await refreshAll();
      return result;
    },
    [refreshAll]
  );

  const saveTodayFocus = useCallback(
    async (text: string) => {
      const currentDay = toLocalDateString(new Date());
      const saved = await upsertTodayFocus(currentDay, text);
      setTodayFocus(saved);
      return saved;
    },
    []
  );

  const saveGeminiApiKey = useCallback(async (key: string) => {
    const saved = await setGeminiApiKey(key);
    setGeminiApiKeyState(saved);
    return saved;
  }, []);

  const removeGeminiApiKey = useCallback(async () => {
    await clearGeminiApiKey();
    setGeminiApiKeyState('');
  }, []);

  const generateWeeklyReview = useCallback(async () => {
    const currentDay = toLocalDateString(new Date());
    const weekStart = getMondayWeekStart(currentDay);
    const content = await requestWeeklyReview({
      apiKey: geminiApiKey,
      todayDate: currentDay,
      weekStart,
      projects,
      logs,
      ideas,
    });
    const saved = await createReview(weekStart, content);
    await refreshAll();
    return saved;
  }, [geminiApiKey, projects, logs, ideas, refreshAll]);

  const exportBackup = useCallback(async () => {
    return exportAllData();
  }, []);

  const importBackup = useCallback(
    async (raw: unknown) => {
      const imported = await importBackupData(raw);
      await refreshAll();
      return imported;
    },
    [refreshAll]
  );

  const wipeAllData = useCallback(async () => {
    await clearAllData();
    await refreshAll();
  }, [refreshAll]);

  const seedDevData = useCallback(async () => {
    await seedSampleData();
    await refreshAll();
  }, [refreshAll]);

  const value: LaunchpadContextValue = {
    isReady,
    nowMs,
    todayDate,
    currentWeekStart,
    projects,
    activeProjects,
    logs,
    todayLogs,
    ideas,
    todayFocus,
    reviews,
    currentWeekReview,
    geminiApiKey,
    globalStreak,
    nearestDeadline,
    refreshAll,
    addProject,
    editProject,
    removeProject,
    addLog,
    removeLog,
    addIdea,
    discardIdeaById,
    removeIdeaById,
    promoteIdeaById,
    saveTodayFocus,
    saveGeminiApiKey,
    removeGeminiApiKey,
    generateWeeklyReview,
    exportBackup,
    importBackup,
    wipeAllData,
    seedDevData,
  };

  return <LaunchpadContext.Provider value={value}>{children}</LaunchpadContext.Provider>;
};

export function useLaunchpad(): LaunchpadContextValue {
  const ctx = useContext(LaunchpadContext);
  if (!ctx) {
    throw new Error('useLaunchpad must be used inside LaunchpadProvider');
  }
  return ctx;
}
