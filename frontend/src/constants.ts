export const ABSTAIN_VALUE = 'A';

export const CARD_VALUES = ['1', '2', '3', '5', '8', '13', '21', '?', ABSTAIN_VALUE];

export const ROLES = {
  PLAYER: 'player',
  DEALER: 'dealer',
  AFK: 'afk',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ACTIONS = {
  VOTE: 'VOTE',
  REVEAL: 'REVEAL',
  RESET: 'RESET',
  TOGGLE_ROLE: 'TOGGLE_ROLE',
  TOGGLE_AFK: 'TOGGLE_AFK',
  LEAVE: 'LEAVE',
} as const;

export type ActionType = (typeof ACTIONS)[keyof typeof ACTIONS];

export const MESSAGE_TYPES = {
  STATE: 'STATE',
  WELCOME: 'WELCOME',
  LEFT: 'LEFT',
} as const;

// Must match Tailwind's `lg` breakpoint (64rem, see `frontend/src/index.css`)
// used by the header's `hidden lg:flex` / `lg:hidden` classes. Kept as a
// named constant so `MobileNav`'s viewport-change listener cannot drift from
// the CSS breakpoint.
export const DESKTOP_MEDIA_QUERY = '(min-width: 64rem)';
