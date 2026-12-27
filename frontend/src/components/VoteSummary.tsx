import React from 'react';
import type { Ref } from 'react';
import type { User } from '../hooks/useBacklogRoyale';
import { getTheme } from '../utils/theme';
import { CARD_VALUES, ROLES } from '../constants';
import { CardSurface } from './CardSurface';

interface VoteSummaryProps {
  users: User[];
  headingRef?: Ref<HTMLHeadingElement>;
}

export const VoteSummary: React.FC<VoteSummaryProps> = ({ users, headingRef }) => {
  const votes = users
    .filter(u => u.role === ROLES.PLAYER && u.vote)
    .reduce((acc, u) => {
      const vote = u.vote!;
      acc[vote] = (acc[vote] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const sortedVotes = Object.entries(votes).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return CARD_VALUES.indexOf(a[0]) - CARD_VALUES.indexOf(b[0]);
  });

  if (sortedVotes.length === 0) return null;

  return (
    <div>
      <div className="text-center mb-10">
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-black text-content-soft mb-2 outline-none">Voting Summary</h2>
        <p className="text-muted text-sm font-medium">Distribution of points for this round</p>
      </div>

      <div className="flex flex-wrap justify-center gap-8 sm:gap-12">
        {sortedVotes.map(([value, count]) => {
          const theme = getTheme(value);
          return (
            <div key={value} data-testid="vote-card" className="flex items-center gap-3 sm:gap-4 group transition-transform duration-300 hover:-translate-y-2">
              <div className="flex items-center gap-1 sm:gap-2">
                <span className="text-3xl sm:text-5xl font-black text-content tabular-nums leading-none">
                  {count}
                </span>
                <span className="text-3xl sm:text-5xl font-black text-muted leading-none">×</span>
              </div>
              <div className={`
                w-16 h-24 sm:w-24 sm:h-36 rounded-xl border-2 flex items-center justify-center text-2xl sm:text-4xl font-black relative overflow-hidden
                ${theme.bg} ${theme.border} ${theme.text} shadow-xl ${theme.shadow}
              `}>
                <CardSurface value={value} textClassName={theme.text} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
