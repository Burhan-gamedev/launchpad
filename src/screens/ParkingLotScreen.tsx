import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Trash2 } from 'lucide-react';
import { ActiveLimitModal } from '../components/ActiveLimitModal.tsx';
import { useLaunchpad } from '../context/LaunchpadContext.tsx';
import { ActiveProjectLimitError } from '../db/index.ts';
import {
  formatShortDate,
  formatUnlockCountdown,
  isIdeaUnlocked,
  MAX_ACTIVE_PROJECTS,
  toLocalDateString,
} from '../logic/index.ts';
import type { Idea } from '../logic/types.ts';

interface ParkingLotScreenProps {
  ideaTitleInputRef: React.RefObject<HTMLInputElement | null>;
}

export const ParkingLotScreen: React.FC<ParkingLotScreenProps> = ({ ideaTitleInputRef }) => {
  const {
    ideas,
    activeProjects,
    nowMs,
    addIdea,
    discardIdeaById,
    removeIdeaById,
    promoteIdeaById,
  } = useLaunchpad();

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [graveyardOpen, setGraveyardOpen] = useState(false);
  const [pendingPromoteIdea, setPendingPromoteIdea] = useState<Idea | null>(null);

  const parkedIdeas = useMemo(
    () => ideas.filter((i) => i.status === 'parked'),
    [ideas]
  );
  const discardedIdeas = useMemo(
    () => ideas.filter((i) => i.status === 'discarded'),
    [ideas]
  );

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Idea title is required.');
      return;
    }

    setSaving(true);
    try {
      await addIdea({ title: title.trim(), notes: notes.trim() || undefined });
      setTitle('');
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to park idea.');
    } finally {
      setSaving(false);
    }
  };

  const handlePromoteClick = async (idea: Idea) => {
    setError(null);
    if (!isIdeaUnlocked(idea, nowMs)) return;

    if (activeProjects.length >= MAX_ACTIVE_PROJECTS) {
      setPendingPromoteIdea(idea);
      return;
    }

    try {
      await promoteIdeaById(idea.id);
    } catch (err: unknown) {
      if (err instanceof ActiveProjectLimitError) {
        setPendingPromoteIdea(idea);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to promote idea.');
      }
    }
  };

  const handleResolvePromote = async (
    projectIdToDeactivate: string,
    replacementStatus: 'paused' | 'completed'
  ) => {
    if (!pendingPromoteIdea) return;
    await promoteIdeaById(pendingPromoteIdea.id, {
      pauseOrCompleteProjectId: projectIdToDeactivate,
      replacementStatus,
    });
    setPendingPromoteIdea(null);
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#222733] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Parking Lot</h1>
          <p className="mt-1 text-xs text-slate-400">
            New ideas lock for 7 days so shiny distractions cool off before interrupting active work.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          {parkedIdeas.length} parked
        </span>
      </header>

      {/* Quick Add Idea */}
      <form
        onSubmit={(e) => void handleAddIdea(e)}
        className="rounded-xl border border-[#222733] bg-[#13161D] p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Park New Idea</h2>
          <span className="text-xs font-mono text-slate-500 hidden sm:inline">Shortcut: i</span>
        </div>

        <input
          ref={ideaTitleInputRef}
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Idea title (required)"
          aria-label="Idea title"
          className="w-full min-h-[44px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
        />

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes, scope, or why it can wait"
            aria-label="Idea notes"
            className="flex-1 min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            {saving ? 'Parking...' : 'Park for 7 days'}
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </form>

      {/* Parked Ideas */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-200">Parked Ideas</h2>
        {parkedIdeas.length === 0 ? (
          <div className="rounded-xl border border-[#222733] bg-[#13161D] p-6 text-center">
            <p className="text-sm text-slate-400">
              Parking lot is empty. Park distracting ideas here instead of starting them mid-sprint.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#222733] rounded-xl border border-[#222733] bg-[#13161D]">
            {parkedIdeas.map((idea) => {
              const unlocked = isIdeaUnlocked(idea, nowMs);
              const countdown = formatUnlockCountdown(idea.unlockAt, nowMs);
              const parkedDate = toLocalDateString(new Date(idea.createdAt));

              return (
                <li
                  key={idea.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      {unlocked ? (
                        <span className="font-medium text-amber-400">Unlocked</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-400">
                          <Lock className="w-3 h-3" />
                          <span>{countdown}</span>
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="font-mono text-slate-500">
                        Parked {formatShortDate(parkedDate)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-100 break-words">
                      {idea.title}
                    </h3>
                    {idea.notes && (
                      <p className="mt-1 text-sm text-slate-400 break-words">{idea.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => void handlePromoteClick(idea)}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
                      >
                        Promote
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void discardIdeaById(idea.id)}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#222733] bg-[#0B0D11] text-xs font-medium text-slate-300 hover:bg-[#191D26] hover:text-red-300 transition-colors whitespace-nowrap"
                    >
                      Discard
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Discarded Graveyard */}
      {discardedIdeas.length > 0 && (
        <section className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => setGraveyardOpen((prev) => !prev)}
            aria-expanded={graveyardOpen}
            className="min-h-[40px] flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            {graveyardOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            <span>Graveyard ({discardedIdeas.length})</span>
          </button>

          {graveyardOpen && (
            <ul className="divide-y divide-[#222733] rounded-xl border border-[#222733] bg-[#13161D]">
              {discardedIdeas.map((idea) => (
                <li
                  key={idea.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm text-slate-300 truncate">{idea.title}</div>
                    {idea.notes && (
                      <div className="text-xs text-slate-500 truncate">{idea.notes}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeIdeaById(idea.id)}
                    aria-label="Permanently delete discarded idea"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-[#191D26] shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ActiveLimitModal
        isOpen={pendingPromoteIdea !== null}
        title="Active project limit reached"
        description={`You already have ${MAX_ACTIVE_PROJECTS} active projects. Pause or complete one before promoting "${pendingPromoteIdea?.title ?? ''}".`}
        activeProjects={activeProjects}
        onResolve={handleResolvePromote}
        onCancel={() => setPendingPromoteIdea(null)}
      />
    </div>
  );
};
