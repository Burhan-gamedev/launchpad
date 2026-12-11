export type ProjectStatus = 'active' | 'paused' | 'completed' | 'abandoned';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  deadline?: string; // YYYY-MM-DD local calendar date
  createdAt: number;
  updatedAt: number;
}

export interface Log {
  id: string;
  projectId: string;
  date: string; // YYYY-MM-DD local calendar date
  text: string; // single line, max 200 chars
  createdAt: number;
  updatedAt: number;
}

export type IdeaStatus = 'parked' | 'promoted' | 'discarded';

export interface Idea {
  id: string;
  title: string;
  notes?: string;
  status: IdeaStatus;
  unlockAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface TodayFocus {
  date: string; // YYYY-MM-DD local calendar date (primary key)
  id: string;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export interface Review {
  id: string;
  weekStart: string; // YYYY-MM-DD local calendar date (Monday)
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSetting {
  key: string; // primary key (e.g. 'geminiApiKey')
  id: string;
  value: string;
  createdAt: number;
  updatedAt: number;
}

export interface LaunchpadBackup {
  version: 1;
  exportedAt: number;
  projects: Project[];
  logs: Log[];
  ideas: Idea[];
  focuses: TodayFocus[];
  reviews: Review[];
}
