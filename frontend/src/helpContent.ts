import type { ComponentType } from 'react';
import { Ban, Coffee, Eye, HandHelping, RotateCcw, Share2, Sun } from 'lucide-react';

export interface HelpEntry {
  id: string;
  symbol?: string;
  icon?: ComponentType<{ size?: number }>;
  name: string;
  description: string;
}

export const HELP_ENTRIES: HelpEntry[] = [
  {
    id: 'point-cards',
    symbol: '1–21',
    name: 'Point card',
    description:
      'Vote for a story with a point card: 1, 2, 3, 5, 8, 13 or 21. You can change your vote any time before the reveal.',
  },
  {
    id: 'unknown-card',
    symbol: '?',
    name: '"?" card',
    description:
      'Vote when you have no idea or not enough information. A cluster of "?" usually means the story needs splitting.',
  },
  {
    id: 'abstain-card',
    icon: Ban,
    name: 'Abstain (A)',
    description:
      'Formally opt out of the estimate, e.g. because you will work on the story. Still counts toward voting progress.',
  },
  {
    id: 'reveal',
    icon: Eye,
    name: 'Reveal Results',
    description:
      "Show everyone's votes as a distribution. Shown to the dealer, or to any non-AFK player when no dealer is present. Enabled once every player has voted.",
  },
  {
    id: 'next-round',
    icon: RotateCcw,
    name: 'Next Round',
    description:
      'Clear all votes and return everyone to the card grid. Same access rules as Reveal Results.',
  },
  {
    id: 'dealer',
    icon: HandHelping,
    name: 'Become Dealer',
    description:
      "Take the facilitator seat: you see the voting progress and manage the round, but you don't vote. Click again to step down.",
  },
  {
    id: 'afk',
    icon: Coffee,
    name: 'Go AFK',
    description:
      'Step out for a round: your vote is cleared and you are excluded from the progress count and from round management.',
  },
  {
    id: 'send-afk',
    icon: Coffee,
    name: 'Send player AFK',
    description:
      "Dealer only: hover a player's status glyph and click the coffee icon. Only the player can return from AFK.",
  },
  {
    id: 'share',
    icon: Share2,
    name: 'Copy Invite Link',
    description:
      'Copy the room link. Anyone who opens it joins this room — the room name is the invitation.',
  },
  {
    id: 'theme',
    icon: Sun,
    name: 'Theme',
    description:
      'Switch between light, dark, and system (follows your OS color scheme). The choice is remembered.',
  },
  {
    id: 'connection',
    symbol: '●',
    name: 'Connection status',
    description:
      'Live while connected; Reconnecting... shows the automatic 3-second retry after a dropped connection.',
  },
  {
    id: 'legend',
    symbol: '?',
    name: 'Icon legend button',
    description: 'Open this list at any time with the "?" button in the header.',
  },
];
