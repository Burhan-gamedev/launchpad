import React from 'react';
import type { DayActivityDot } from '../logic/index.ts';

interface ActivityDotGridProps {
  days: DayActivityDot[];
}

export const ActivityDotGrid: React.FC<ActivityDotGridProps> = ({ days }) => {
  return (
    <div
      className="flex items-center gap-1.5"
      aria-label="Last 7 days activity"
    >
      {days.map((day) => (
        <span
          key={day.date}
          title={`${day.date}: ${day.count} ${day.count === 1 ? 'log' : 'logs'}`}
          className={`h-3 w-3 rounded-[3px] transition-colors ${
            day.hasLog
              ? 'bg-amber-500 border border-amber-400/50'
              : 'bg-[#191D26] border border-[#2A303E]'
          }`}
          aria-label={`${day.date}: ${day.hasLog ? 'logged' : 'no logs'}`}
        />
      ))}
    </div>
  );
};
