import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { ActiveLimitModal } from '../components/ActiveLimitModal.tsx';
import { ActivityDotGrid } from '../components/ActivityDotGrid.tsx';
import { ProjectDetailModal } from '../components/ProjectDetailModal.tsx';
import { useLaunchpad } from '../context/LaunchpadContext.tsx';
import { ActiveProjectLimitError } from '../db/index.ts';
import {
  calculateProjectStreak,
  diffLocalCalendarDays,
  formatShortDate,
  getLast7DaysActivity,
  MAX_ACTIVE_PROJECTS,
} from '../logic/index.ts';
import type { Project } from '../logic/types.ts';

export const ProjectsScreen: React.FC = () => {
  const {
    projects,
    activeProjects,
    logs,
    todayDate,
    addProject,
    editProject,
    removeLog,
  } = useLaunchpad();

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [pendingActiveCreate, setPendingActiveCreate] = useState<{
    name: string;
    description: string;
    deadline?: string;
  } | null>(null);

  const inactiveProjects = useMemo(
    () => projects.filter((p) => p.status !== 'active'),
    [projects]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const handleOpenNewForm = () => {
    setFormError(null);
    setShowNewForm((prev) => !prev);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setFormError('Project name is required.');
      return;
    }

    const payload = {
      name: trimmedName,
      description: newDesc.trim(),
      ...(newDeadline.trim() ? { deadline: newDeadline.trim() } : {}),
    };

    if (activeProjects.length >= MAX_ACTIVE_PROJECTS) {
      setPendingActiveCreate(payload);
      return;
    }

    setCreating(true);
    try {
      await addProject({ ...payload, status: 'active' });
      setNewName('');
      setNewDesc('');
      setNewDeadline('');
      setShowNewForm(false);
    } catch (err: unknown) {
      if (err instanceof ActiveProjectLimitError) {
        setPendingActiveCreate(payload);
      } else {
        setFormError(err instanceof Error ? err.message : 'Failed to create project.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleResolveLimitForCreate = async (
    projectIdToDeactivate: string,
    replacementStatus: 'paused' | 'completed'
  ) => {
    if (!pendingActiveCreate) return;
    await editProject(projectIdToDeactivate, { status: replacementStatus });
    await addProject({ ...pendingActiveCreate, status: 'active' });
    setPendingActiveCreate(null);
    setNewName('');
    setNewDesc('');
    setNewDeadline('');
    setShowNewForm(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-4 border-b border-[#222733] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Projects</h1>
          <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
            {activeProjects.length} of {MAX_ACTIVE_PROJECTS} active slots used
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenNewForm}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </header>

      {showNewForm && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="rounded-xl border border-[#222733] bg-[#13161D] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Create Active Project</h2>
            {activeProjects.length >= MAX_ACTIVE_PROJECTS && (
              <span className="text-xs text-amber-400">
                Requires pausing or completing an active project
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="new-proj-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                Name
              </label>
              <input
                id="new-proj-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Payments Webhook Worker"
                className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label htmlFor="new-proj-deadline" className="block text-xs font-medium text-slate-400 mb-1.5">
                Deadline (optional)
              </label>
              <input
                id="new-proj-deadline"
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-proj-desc" className="block text-xs font-medium text-slate-400 mb-1.5">
              Description (optional)
            </label>
            <input
              id="new-proj-desc"
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Concise definition of done"
              className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          {formError && (
            <p className="text-xs text-red-400" role="alert">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#222733] text-xs font-medium text-slate-300 hover:bg-[#191D26] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors"
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      )}

      {/* Active Projects */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-200">Active</h2>
        {activeProjects.length === 0 ? (
          <div className="rounded-xl border border-[#222733] bg-[#13161D] p-6 text-center">
            <p className="text-sm text-slate-400">
              No active projects. Create one above or promote an unlocked idea from Parking Lot.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeProjects.map((project) => {
              const streak = calculateProjectStreak(logs, project.id, todayDate);
              const dots = getLast7DaysActivity(logs, project.id, todayDate);
              const daysLeft = project.deadline
                ? diffLocalCalendarDays(todayDate, project.deadline)
                : null;
              const isUrgent = daysLeft !== null && daysLeft <= 3;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedProjectId(project.id)}
                  className="text-left rounded-xl border border-[#222733] bg-[#13161D] hover:border-slate-600 p-5 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-100">
                        {project.name}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-amber-400 shrink-0">
                        {streak}d streak
                      </span>
                    </div>
                    {project.description && (
                      <p className="mt-1.5 text-sm text-slate-400 line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#222733] pt-3.5">
                    <ActivityDotGrid days={dots} />
                    <div className="text-xs font-mono tabular-nums">
                      {daysLeft !== null && project.deadline ? (
                        <span className={isUrgent ? 'text-red-400 font-semibold' : 'text-slate-400'}>
                          {daysLeft < 0
                            ? `${Math.abs(daysLeft)}d overdue`
                            : daysLeft === 0
                            ? 'Due today'
                            : `${daysLeft}d left`}{' '}
                          · {formatShortDate(project.deadline)}
                        </span>
                      ) : (
                        <span className="text-slate-500">No deadline</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Paused / Completed / Abandoned */}
      {inactiveProjects.length > 0 && (
        <section className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            aria-expanded={archiveOpen}
            className="min-h-[40px] flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            {archiveOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            <span>Paused, Completed &amp; Abandoned ({inactiveProjects.length})</span>
          </button>

          {archiveOpen && (
            <div className="divide-y divide-[#222733] rounded-xl border border-[#222733] bg-[#13161D]">
              {inactiveProjects.map((project: Project) => {
                const dots = getLast7DaysActivity(logs, project.id, todayDate);
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setSelectedProjectId(project.id)}
                    className="w-full text-left px-4 py-3.5 hover:bg-[#191D26] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-200 truncate">
                        {project.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                        <span className="capitalize">{project.status}</span>
                        {project.deadline && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Due {formatShortDate(project.deadline)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <ActivityDotGrid days={dots} />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          allProjects={projects}
          logs={logs}
          todayDate={todayDate}
          onUpdate={editProject}
          onDeleteLog={removeLog}
          onClose={() => setSelectedProjectId(null)}
        />
      )}

      <ActiveLimitModal
        isOpen={pendingActiveCreate !== null}
        title="Active project limit reached"
        description={`Only ${MAX_ACTIVE_PROJECTS} active projects are allowed. Pause or complete an active project to create "${pendingActiveCreate?.name ?? ''}".`}
        activeProjects={activeProjects}
        onResolve={handleResolveLimitForCreate}
        onCancel={() => setPendingActiveCreate(null)}
      />
    </div>
  );
};
