import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Flame, Clock, Trash2 } from 'lucide-react';
import { useLaunchpad, type ScreenId } from '../context/LaunchpadContext.tsx';
import {
  formatLongDate,
  formatShortDate,
  isTodayFocusEditable,
  MAX_LOG_LENGTH,
  normalizeLogText,
} from '../logic/index.ts';

interface TodayScreenProps {
  quickLogInputRef: React.RefObject<HTMLInputElement | null>;
  onNavigate: (screen: ScreenId) => void;
}

function formatDeadlineCountdown(daysRemaining: number): string {
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return `${overdue}d overdue`;
  }
  if (daysRemaining === 0) return 'Due today';
  if (daysRemaining === 1) return '1d left';
  return `${daysRemaining}d left`;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  quickLogInputRef,
  onNavigate,
}) => {
  const {
    todayDate,
    activeProjects,
    projects,
    todayLogs,
    todayFocus,
    globalStreak,
    nearestDeadline,
    saveTodayFocus,
    addLog,
    removeLog,
  } = useLaunchpad();

  const [focusDraft, setFocusDraft] = useState(todayFocus?.text ?? '');
  const [focusSavedAt, setFocusSavedAt] = useState<number | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [logText, setLogText] = useState('');
  const [logError, setLogError] = useState<string | null>(null);
  const [submittingLog, setSubmittingLog] = useState(false);

  useEffect(() => {
    setFocusDraft(todayFocus?.text ?? '');
  }, [todayFocus?.text, todayDate]);

  useEffect(() => {
    if (activeProjects.length === 0) {
      setSelectedProjectId('');
      return;
    }
    const stillValid = activeProjects.some((p) => p.id === selectedProjectId);
    if (!stillValid) {
      setSelectedProjectId(activeProjects[0].id);
    }
  }, [activeProjects, selectedProjectId]);

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const focusEditable = isTodayFocusEditable(todayDate);
  const focusDirty = focusDraft.trim() !== (todayFocus?.text ?? '').trim();

  const handleFocusSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!focusEditable || !focusDirty) return;
    await saveTodayFocus(focusDraft);
    setFocusSavedAt(Date.now());
  };

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogError(null);
    if (!selectedProjectId) {
      setLogError('Select or create an active project first.');
      return;
    }
    const normalized = normalizeLogText(logText);
    if (!normalized) {
      setLogError('Enter a one-line progress note.');
      return;
    }
    if (normalized.length > MAX_LOG_LENGTH) {
      setLogError(`Keep log entries within ${MAX_LOG_LENGTH} characters.`);
      return;
    }

    setSubmittingLog(true);
    try {
      await addLog({ projectId: selectedProjectId, text: normalized, date: todayDate });
      setLogText('');
    } catch (err: unknown) {
      setLogError(err instanceof Error ? err.message : 'Failed to save log.');
    } finally {
      setSubmittingLog(false);
    }
  };

  const loggedToday = todayLogs.length > 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#222733] pb-4">
        <div>
          <p className="text-xs font-mono text-slate-400">{formatLongDate(todayDate)}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-100">Today</h1>
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums">
          {todayLogs.length} {todayLogs.length === 1 ? 'entry' : 'entries'} logged today
        </div>
      </header>

      {/* Primary KPI Strip: Global Streak + Nearest Upcoming Deadline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-400">Global Streak</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-amber-400">
                {globalStreak}
              </span>
              <span className="text-sm text-slate-300">
                {globalStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {loggedToday
                ? 'Active today across your projects'
                : globalStreak > 0
                ? 'Log any progress today to keep your streak'
                : 'Log your first entry to start a streak'}
            </p>
          </div>
          <div className="h-11 w-11 rounded-lg border border-amber-500/30 bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
        </section>

        <section
          className={`rounded-xl border p-5 flex items-center justify-between gap-4 transition-colors ${
            nearestDeadline?.isUrgent
              ? 'border-red-500/50 bg-red-950/25'
              : 'border-[#222733] bg-[#13161D]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>Nearest Deadline</span>
              {nearestDeadline?.isUrgent && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-400 font-semibold">
                    {nearestDeadline.daysRemaining < 0 ? 'Overdue' : 'Urgent'}
                  </span>
                </>
              )}
            </div>
            {nearestDeadline ? (
              <>
                <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
                  <span
                    className={`text-3xl font-bold font-mono tabular-nums ${
                      nearestDeadline.isUrgent ? 'text-red-400' : 'text-slate-100'
                    }`}
                  >
                    {formatDeadlineCountdown(nearestDeadline.daysRemaining)}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {formatShortDate(nearestDeadline.deadline)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300 truncate">
                  {nearestDeadline.project.name}
                </p>
              </>
            ) : (
              <>
                <div className="mt-1 text-xl font-semibold text-slate-400">None set</div>
                <p className="mt-1 text-xs text-slate-500">
                  Add a deadline in Projects to track countdowns
                </p>
              </>
            )}
          </div>
          <div
            className={`h-11 w-11 rounded-lg border flex items-center justify-center shrink-0 ${
              nearestDeadline?.isUrgent
                ? 'border-red-500/40 bg-red-500/15 text-red-400'
                : 'border-[#222733] bg-[#0B0D11] text-slate-400'
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>
        </section>
      </div>

      {/* Today's Focus */}
      <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <label htmlFor="today-focus-input" className="text-xs font-medium text-slate-400">
            Today&apos;s Focus
          </label>
          <span className="text-xs text-slate-500">
            {focusSavedAt && !focusDirty ? 'Saved' : 'One target for today'}
          </span>
        </div>
        <form onSubmit={(e) => void handleFocusSubmit(e)} className="flex items-center gap-2">
          <input
            id="today-focus-input"
            type="text"
            value={focusDraft}
            disabled={!focusEditable}
            onChange={(e) => setFocusDraft(e.target.value)}
            onBlur={() => void handleFocusSubmit()}
            placeholder="What am I shipping today?"
            className="flex-1 min-h-[44px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 disabled:opacity-60"
          />
          {focusDirty && focusEditable && (
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>Save</span>
            </button>
          )}
        </form>
      </section>

      {/* Quick Log */}
      <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-100">Quick Log</h2>
          <span className="text-xs font-mono text-slate-500 hidden sm:inline">
            Shortcut: n · Enter to save
          </span>
        </div>

        {activeProjects.length === 0 ? (
          <div className="rounded-lg border border-[#222733] bg-[#0B0D11] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-400">
              No active projects yet. Create up to 2 active projects to start logging progress.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors flex items-center gap-1.5 shrink-0"
            >
              <span>Open Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleLogSubmit(e)} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Select active project">
              {activeProjects.map((project) => {
                const selected = project.id === selectedProjectId;
                return (
                  <button
                    key={project.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedProjectId(project.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                        : 'border-[#222733] bg-[#0B0D11] text-slate-300 hover:bg-[#191D26]'
                    }`}
                  >
                    {project.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  ref={quickLogInputRef}
                  type="text"
                  maxLength={MAX_LOG_LENGTH}
                  value={logText}
                  onChange={(e) => {
                    setLogText(e.target.value);
                    if (logError) setLogError(null);
                  }}
                  placeholder="One-line progress update..."
                  aria-label="Progress log entry"
                  className="w-full min-h-[44px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3.5 py-2 pr-14 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
                {logText.length > 140 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono tabular-nums text-slate-400">
                    {logText.length}/{MAX_LOG_LENGTH}
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={submittingLog || !logText.trim()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                {submittingLog ? 'Saving...' : 'Log'}
              </button>
            </div>

            {logError && (
              <p className="text-xs text-red-400" role="alert">
                {logError}
              </p>
            )}
          </form>
        )}
      </section>

      {/* Today's Logs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">Today&apos;s Logs</h2>
        </div>

        {todayLogs.length === 0 ? (
          <div className="rounded-xl border border-[#222733] bg-[#13161D] p-6 text-center">
            <p className="text-sm text-slate-400">No logs yet for today.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#222733] rounded-xl border border-[#222733] bg-[#13161D]">
            {todayLogs.map((entry) => {
              const proj = projectMap.get(entry.projectId);
              return (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-medium text-amber-400 truncate">
                        {proj?.name ?? 'Unknown project'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {new Date(entry.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-100 break-words">{entry.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeLog(entry.id)}
                    aria-label="Delete log entry"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-[#191D26] shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
