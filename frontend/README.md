# Backlog Royale - Frontend

A modern, responsive React frontend for real-time Scrum Poker. Built with Vite, TypeScript, and Tailwind CSS 4.

## ✨ Features

- **Real-time Sync**: Uses WebSockets for zero-latency updates.
- **Responsive UI**: Optimized for both mobile and desktop, with an accessible right-side controls drawer on small screens.
- **Fibonacci Scoring**: Standard agile pointing system, with an inline card guide on the voting screen.
- **Dynamic Routing**: Join any room via a simple URL.
- **Version Indicator**: Displays the current app version in an in-flow footer at the bottom of the page.
- **Legal Pages**: Imprint and Privacy Policy via hash routes (`/#/imprint`, `/#/privacy`; no router dependency), linked from the footer next to the version.
- **Dark Theme**: Light, dark, and system (follows OS) modes with a persisted manual override. Toggle via the segmented control in the header (joined view) or the top-right of the join card.
- **Interactive Tutorial**: An optional, replayable practice table that reuses the real game components to teach the round flow, dealer/dealer-free modes, and AFK behaviour without touching the live room state. Open it from the join screen or **How to play** in the header/mobile menu; it never starts automatically. Opening it from a live room leaves that room while the tour is open and rejoins automatically on finish or skip ([ADR 0018](../docs/adr/0018-client-side-practice-table-tutorial.md)).

Deep dives: [architecture](../docs/architecture/frontend.md) · [theming](../docs/adr/0009-semantic-tokens-and-dark-theme.md) · [legal pages](../docs/adr/0013-hash-based-legal-pages.md) · [docs map](../docs/README.md).

## 🚀 Getting Started

### Prerequisites
- Node.js 26 or higher

### Installation
1. Install dependencies:
   ```bash
   npm ci
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

### Running Tests
```bash
npm run test
```

CI additionally gates the built app with [Lighthouse CI](../docs/adr/0015-lighthouse-performance-gate.md) (the engine behind Google PageSpeed Insights) — all four categories at ≥ 0.9. Locally:

```bash
npm run build && npx @lhci/cli autorun
```

Thresholds live in `lighthouserc.json`; reports land in `.lighthouseci/` (gitignored).

## 🛠️ Tech Stack

- **React 19**: Modern component-based UI.
- **Vite**: Ultra-fast build tool and dev server.
- **Vitest**: Blazing fast unit test runner.
- **Tailwind CSS 4**: Utility-first styling.
- **TypeScript**: Type-safe development.
- **Lucide React**: Icon library.
- **Sonner**: Toast notifications.
- **Radix UI Dialog**: Accessible primitive behind the mobile controls drawer ([ADR 0017](../docs/adr/0017-radix-dialog-mobile-drawer.md)) and the full-screen tutorial ([ADR 0018](../docs/adr/0018-client-side-practice-table-tutorial.md)).

## 📁 Project Structure

- `src/components`: UI components (Card, Logo, ThemeToggle, Header/MobileNav drawer, TutorialDialog/TutorialPractice, etc.)
- `src/tutorial`: tutorial step copy/fixtures and the local practice-table reducer
- `src/hooks`: Custom hooks, notably `useBacklogRoyale` for WebSocket logic and `useTheme` for theme switching.
- `src/utils/theme.ts`: Vote-band color mapping (emerald/blue/rose by point value) with light/dark variants.
- `src/index.css`: Tailwind v4 setup, semantic color tokens (`:root`/`.dark` + `@theme inline`), and the `bounce-subtle` animation.
- `src/test`: Testing setup and utilities.
- `src/App.tsx`: Main application container and layout.
- `src/main.tsx`: Entry point.

## 🔧 Environment Variables

The application uses Vite environment variables.

| Variable | Description |
| :--- | :--- |
| `VITE_WS_URL` | Override the default WebSocket URL (e.g., `wss://api.example.com`) |
