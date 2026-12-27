import React from 'react';
import { HandHelping, Coffee } from 'lucide-react';
import { getTheme } from '../utils/theme';
import { ROLES } from '../constants';
import type { Role } from '../constants';
import { CardBack } from './CardBack';
import { CardFront } from './CardFront';

interface UserStatusProps {
  role: Role;
  hasVoted: boolean;
  vote?: string;
  reveal: boolean;
  isDealerAction: boolean;
  disabled?: boolean;
  onToggleAFK: () => void;
}

export const UserStatus: React.FC<UserStatusProps> = ({
  role,
  hasVoted,
  vote,
  reveal,
  isDealerAction,
  disabled = false,
  onToggleAFK,
}) => {
  const renderStatus = () => {
    if (role === ROLES.DEALER) {
      return (
        <div className="w-10 aspect-[2/3] flex items-center justify-center text-warn">
          <HandHelping size={24} />
        </div>
      );
    }

    if (role === ROLES.AFK) {
      return (
        <div className="w-10 aspect-[2/3] flex items-center justify-center text-accent-text">
          <Coffee size={24} />
        </div>
      );
    }

    if (hasVoted) {
      if (reveal && vote) {
        const theme = getTheme(vote);
        return (
          <CardFront
            value={vote}
            theme={theme}
            size="mini"
            className="w-10 aspect-[2/3] rounded-md shadow-sm transition-all"
          />
        );
      }

      return (
        <div
          role="img"
          aria-label="Voted"
          title="Voted"
          className="w-10 aspect-[2/3] rounded-md shadow-lg shadow-accent/20 dark:shadow-black/30"
        >
          <CardBack className="w-full h-full" />
        </div>
      );
    }

    return (
      <div className="w-10 aspect-[2/3] border-2 border-dashed border-line rounded-md flex items-center justify-center">
        <div className="w-1.5 h-1.5 rounded-full bg-surface-3" />
      </div>
    );
  };

  return (
    <div className={`relative group/status w-12 h-16 flex items-center justify-center ${role === ROLES.PLAYER && hasVoted && !reveal ? 'animate-bounce-subtle' : ''}`}>
      {isDealerAction && role !== ROLES.AFK && (
        <button
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onToggleAFK();
          }}
          className="absolute inset-x-1 inset-y-1 z-10 bg-surface flex items-center justify-center text-accent-text rounded-lg opacity-0 group-hover/status:opacity-100 transition-opacity border-2 border-accent-soft shadow-md cursor-pointer disabled:cursor-not-allowed"
          title="Toggle AFK"
        >
          <Coffee size={20} />
        </button>
      )}
      {renderStatus()}
    </div>
  );
};
