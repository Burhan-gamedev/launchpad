import React, { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { MarkdownView } from '../components/MarkdownView.tsx';
import { useLaunchpad, type ScreenId } from '../context/LaunchpadContext.tsx';
import { useOnlineStatus } from '../context/useOnlineStatus.ts';
import { formatLongDate, formatShortDate } from '../logic/index.ts';

interface WeeklyReviewScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export const WeeklyReviewScreen: React.FC<WeeklyReviewScreenProps> = ({ onNavigate }) => {
  const {
    currentWeekStart,
    currentWeekReview,
    reviews,
    geminiApiKey,
    generateWeeklyReview,
  } = useLaunchpad();
  const isOnline = useOnlineStatus();

  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(
    reviews[0]?.id ?? null
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasApiKey = geminiApiKey.trim().length > 0;

  useEffect(() => {
    if (reviews.length === 0) {
      setSelectedReviewId(null);
      return;
    }
    const exists = reviews.some((r) => r.id === selectedReviewId);
    if (!exists) {
      setSelectedReviewId(reviews[0].id);
    }
  }, [reviews, selectedReviewId]);

  const selectedReview =
    reviews.find((r) => r.id === selectedReviewId) ?? reviews[0] ?? null;

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const created = await generateWeeklyReview();
      setSelectedReviewId(created.id);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate weekly review.'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222733] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Weekly Review</h1>
          <p className="mt-1 text-xs font-mono text-slate-400">
            Week starting {formatLongDate(currentWeekStart)}
          </p>
        </div>

        <button
          type="button"
          disabled={!hasApiKey || Boolean(currentWeekReview) || generating || !isOnline}
          onClick={() => void handleGenerate()}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
        >
          {generating
            ? 'Generating review...'
            : currentWeekReview
            ? 'Generated for this week'
            : !isOnline
            ? 'Offline — connect to generate'
            : 'Generate review'}
        </button>
      </header>

      {!hasApiKey && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-amber-200">Add your Gemini API key in Settings</p>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Open Settings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            disabled={!hasApiKey || generating || !isOnline}
            onClick={() => void handleGenerate()}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-red-500/40 bg-red-500/15 text-xs font-medium text-red-200 hover:bg-red-500/25 transition-colors flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-[#222733] bg-[#13161D] p-8 text-center">
          <h2 className="text-base font-semibold text-slate-200">No reviews generated yet</h2>
          <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
            Generate your weekly technical review once per Monday-start week based on the last 7 days of logs, project statuses, and parked ideas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Past Reviews List */}
          <aside className="lg:col-span-4 space-y-2">
            <h2 className="text-xs font-medium text-slate-400 px-1">Past Reviews</h2>
            <ul className="divide-y divide-[#222733] rounded-xl border border-[#222733] bg-[#13161D] overflow-hidden">
              {reviews.map((review) => {
                const isSelected = selectedReview?.id === review.id;
                const isCurrentWeek = review.weekStart === currentWeekStart;
                return (
                  <li key={review.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedReviewId(review.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        isSelected
                          ? 'bg-amber-500/10 text-slate-100'
                          : 'text-slate-300 hover:bg-[#191D26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium font-mono tabular-nums">
                          Week of {formatShortDate(review.weekStart)}
                        </span>
                        {isCurrentWeek && (
                          <span className="text-[11px] font-medium text-amber-400">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 font-mono">
                        Generated {new Date(review.createdAt).toLocaleDateString()}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Selected Review Content */}
          <article className="lg:col-span-8 rounded-xl border border-[#222733] bg-[#13161D] p-6">
            {selectedReview && (
              <>
                <div className="mb-4 flex items-center justify-between gap-2 text-xs text-slate-400 border-b border-[#222733] pb-3">
                  <span className="font-mono">
                    Week of {formatLongDate(selectedReview.weekStart)}
                  </span>
                  <span className="font-mono text-slate-500">
                    {new Date(selectedReview.createdAt).toLocaleString()}
                  </span>
                </div>
                <MarkdownView content={selectedReview.content} />
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
};
