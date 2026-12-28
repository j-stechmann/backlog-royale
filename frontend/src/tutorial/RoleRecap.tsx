import React from 'react';
import { Coffee, HandHelping } from 'lucide-react';
import { CardBack } from '../components/CardBack';
import { CardFront } from '../components/CardFront';
import { getTheme } from '../utils/theme';

// A compact role reference that uses the same artwork as the player list
// and voting panel: a hidden card back and revealed card for a player, the
// dealer hand, and the AFK coffee cup.
export const RoleRecap: React.FC = () => (
  <div className="mt-4 space-y-2">
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3">
      <div className="flex h-10 w-14 shrink-0 items-center justify-center gap-1 pt-0.5">
        <div className="h-9 w-6">
          <CardBack className="h-full w-full" />
        </div>
        <div className="h-9 w-6">
          <CardFront
            value="5"
            theme={getTheme('5')}
            size="mini"
            className="h-full w-full"
          />
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-content">Player</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-mid-text">
          Casts a vote and may change it until reveal. Runs the round only when
          no dealer is seated.
        </p>
      </div>
    </div>

    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3">
      <div className="flex h-10 w-14 shrink-0 items-center justify-center text-warn">
        <HandHelping size={22} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-content">Dealer</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-mid-text">
          Does not vote. Reveals results, starts the next round, and can send
          players AFK.
        </p>
      </div>
    </div>

    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3">
      <div className="flex h-10 w-14 shrink-0 items-center justify-center text-accent-text">
        <Coffee size={22} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-content">AFK</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-mid-text">
          Sits out: no vote, not counted in progress, and no round controls.
          Only you can return.
        </p>
      </div>
    </div>
  </div>
);
