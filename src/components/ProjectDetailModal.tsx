import React, { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { ActiveProjectLimitError } from '../db/index.ts';
import {
  calculateProjectStreak,
  formatLongDate,
  groupLogsByDate,
  MAX_ACTIVE_PROJECTS,
} from '../logic/index.ts';
import type { Log, Project, ProjectStatus } from '../logic/types.ts';
import { ActiveLimitModal } from './ActiveLimitModal.tsx';

interface ProjectDetailModalProps {
  project: Project;
  allProjects: Project[];
  logs: Log[];
  todayDate: string;
  onUpdate: (
    id: string,
    patch: { name?: string; description?: string; status?: ProjectStatus; deadline?: string | null }
  ) => Promise<Project>;
  onDeleteLog: (logId: string) => Promise<void>;
  onClose: () => void;
}

const STATUS_OPTIONS: Array<{ value: ProjectStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'abandoned', label: 'Abandoned' },
];

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  project,
  allProjects,
  logs,
  todayDate,
  onUpdate,
  onDeleteLog,
  onClose,
}) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [deadline, setDeadline] = useState(project.deadline ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLimitModal, setShowLimitModal] = useState(false);

  const projectLogs = useMemo(
    () => logs.filter((l) => l.projectId === project.id),
    [logs, project.id]
  );

  const groupedLogs = useMemo(() => groupLogsByDate(projectLogs), [projectLogs]);
  const streak = useMemo(
    () => calculateProjectStreak(logs, project.id, todayDate),
    [logs, project.id, todayDate]
  );

  const activeProjects = useMemo(
    () => allProjects.filter((p) => p.status === 'active'),
    [allProjects]
  );

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Project name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onUpdate(project.id, {
        name: name.trim(),
        description: description.trim(),
        deadline: deadline.trim() ? deadline.trim() : null,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (nextStatus: ProjectStatus) => {
    if (nextStatus === project.status) return;
    setError(null);

    if (nextStatus === 'active' && activeProjects.length >= MAX_ACTIVE_PROJECTS) {
      setShowLimitModal(true);
      return;
    }

    setSaving(true);
    try {
      await onUpdate(project.id, { status: nextStatus });
    } catch (err: unknown) {
      if (err instanceof ActiveProjectLimitError) {
        setShowLimitModal(true);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to update status.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResolveLimit = async (
    projectIdToDeactivate: string,
    replacementStatus: 'paused' | 'completed'
  ) => {
    await onUpdate(projectIdToDeactivate, { status: replacementStatus });
    await onUpdate(project.id, { status: 'active' });
    setShowLimitModal(false);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-detail-title"
      >
        <div className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-xl border border-[#222733] bg-[#13161D] overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-[#222733] px-6 py-4">
            <div className="min-w-0">
              <h2
                id="project-detail-title"
                className="text-lg font-semibold text-slate-100 truncate"
              >
                {project.name}
              </h2>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                <span className="capitalize">{project.status}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {streak} {streak === 1 ? 'day' : 'days'} streak
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {projectLogs.length} {projectLogs.length === 1 ? 'log' : 'logs'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project detail"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#191D26]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">
                Status
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const active = project.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={saving}
                      onClick={() => void handleStatusChange(opt.value)}
                      className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                          : 'border-[#222733] bg-[#0B0D11] text-slate-300 hover:bg-[#191D26]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveDetails(e)} className="space-y-4 border-t border-[#222733] pt-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="detail-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                    Project name
                  </label>
                  <input
                    id="detail-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="detail-deadline" className="block text-xs font-medium text-slate-400 mb-1.5">
                    Deadline
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="detail-deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                    {deadline && (
                      <button
                        type="button"
                        onClick={() => setDeadline('')}
                        aria-label="Clear deadline"
                        className="min-h-[42px] px-2.5 rounded-lg border border-[#222733] text-xs text-slate-400 hover:text-slate-100 hover:bg-[#191D26]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="detail-desc" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Description
                </label>
                <textarea
                  id="detail-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope, goal, or definition of done"
                  className="w-full rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-red-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save details'}
                </button>
              </div>
            </form>

            <div className="border-t border-[#222733] pt-5">
              <h3 className="text-sm font-semibold text-slate-200 mb-3">
                Log History
              </h3>

              {groupedLogs.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No logs recorded for this project yet.
                </p>
              ) : (
                <div className="space-y-5">
                  {groupedLogs.map((group) => (
                    <div key={group.date}>
                      <div className="text-xs font-mono font-medium text-slate-400 mb-2">
                        {formatLongDate(group.date)}
                      </div>
                      <ul className="divide-y divide-[#222733] rounded-lg border border-[#222733] bg-[#0B0D11]">
                        {group.logs.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm text-slate-200 break-words">{entry.text}</p>
                              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                                {new Date(entry.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onDeleteLog(entry.id)}
                              aria-label="Delete log"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-500 hover:text-red-400 hover:bg-[#191D26] shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ActiveLimitModal
        isOpen={showLimitModal}
        title="Active project limit reached"
        description={`You already have ${MAX_ACTIVE_PROJECTS} active projects. Pause or complete one before reactivating "${project.name}".`}
        activeProjects={activeProjects}
        onResolve={handleResolveLimit}
        onCancel={() => setShowLimitModal(false)}
      />
    </>
  );
};
