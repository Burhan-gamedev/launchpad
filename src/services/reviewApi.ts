import { GoogleGenAI } from '@google/genai';
import {
  addDaysToLocalDate,
  diffLocalCalendarDays,
  toLocalDateString,
} from '../logic/index.ts';
import type { Idea, Log, Project } from '../logic/types.ts';

const SYSTEM_INSTRUCTION =
  "You are a blunt, no-fluff technical lead reviewing a developer's week. Output markdown with exactly these sections: Shipped, Stalled, Quietly Abandoned (projects with no logs in 4+ days), Idea Discipline (ideas parked vs promoted), One Thing To Fix Next Week. No praise, no emojis, no motivational filler. Base every claim only on the provided data.";

export async function requestWeeklyReview(params: {
  apiKey: string;
  todayDate: string;
  weekStart: string;
  projects: readonly Project[];
  logs: readonly Log[];
  ideas: readonly Idea[];
}): Promise<string> {
  const { apiKey, todayDate, weekStart, projects, logs, ideas } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Add your Gemini API key in Settings before generating a review.');
  }

  const sevenDaysAgo = addDaysToLocalDate(todayDate, -6);
  const projectNameMap = new Map(projects.map((p) => [p.id, p.name]));

  const lastLogDateByProject = new Map<string, string>();
  for (const log of logs) {
    const prev = lastLogDateByProject.get(log.projectId);
    if (!prev || log.date > prev) {
      lastLogDateByProject.set(log.projectId, log.date);
    }
  }

  const projectSummaries = projects.map((p) => {
    const lastDate = lastLogDateByProject.get(p.id);
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      ...(p.deadline ? { deadline: p.deadline } : {}),
      daysSinceLastLog: lastDate ? diffLocalCalendarDays(lastDate, todayDate) : null,
    };
  });

  const logsLast7Days = logs
    .filter((l) => l.date >= sevenDaysAgo && l.date <= todayDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((l) => ({
      date: l.date,
      projectName: projectNameMap.get(l.projectId) ?? 'Unknown Project',
      text: l.text,
    }));

  const ideaSummaries = ideas.map((idea) => ({
    title: idea.title,
    status: idea.status,
    createdDate: toLocalDateString(new Date(idea.createdAt)),
  }));

  const userPrompt = JSON.stringify(
    {
      todayDate,
      weekStart,
      projects: projectSummaries,
      logsLast7Days,
      ideas: ideaSummaries,
    },
    null,
    2
  );

  const ai = new GoogleGenAI({ apiKey: trimmedKey });
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Review this developer week data and produce the report:\n\n${userPrompt}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });

  const content = response.text?.trim();
  if (!content) {
    throw new Error('Gemini returned an empty response. Try again.');
  }

  return content;
}
