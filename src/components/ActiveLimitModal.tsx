import React, { useState } from 'react';
import { X } from 'lucide-react';
import { formatShortDate } from '../logic/index.ts';
import type { Project } from '../logic/types.ts';

interface ActiveLimitModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  activeProjects: Project[];
  onResolve: (projectIdToDeactivate: string, nextStatus: 'paused' | 'completed') => Promise<void>;
  onCancel: () => void;
}

export const ActiveLimitModal: React.FC<ActiveLimitModalProps> = ({
  isOpen,
  title,
  description,
  activeProjects,
  onResolve,
  onCancel,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAction = async (projectId: string, nextStatus: 'paused' | 'completed') => {
    setError(null);
    setBusyId(projectId);
    try {
      await onResolve(projectId, nextStatus);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update project status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="active-limit-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#222733] bg-[#13161D] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="active-limit-modal-title" className="text-lg font-semibold text-slate-100">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#191D26]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {activeProjects.map((project) => {
            const isBusy = busyId === project.id;
            return (
              <div
                key={project.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[#222733] bg-[#0B0D11] p-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate">{project.name}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <span>Active</span>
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

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void handleAction(project.id, 'paused')}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#2A303E] bg-[#191D26] text-xs font-medium text-slate-200 hover:bg-[#222733] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {isBusy ? 'Updating...' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void handleAction(project.id, 'completed')}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {isBusy ? 'Updating...' : 'Complete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mt-4 text-xs text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busyId !== null}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#222733] text-xs font-medium text-slate-300 hover:bg-[#191D26] transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
