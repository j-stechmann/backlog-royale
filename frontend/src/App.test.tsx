import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const game = vi.hoisted(() => ({ joined: false }));

vi.mock('./hooks/useGameState', () => ({
  useGameState: () => ({
    roomID: game.joined ? 'team-room' : '',
    name: game.joined ? 'Tester' : '',
    userID: '',
    isJoined: game.joined,
    selectedVote: null,
    setSelectedVote: vi.fn(),
    roundKey: '',
    state: null,
    ready: game.joined,
    connectionError: null,
    sendAction: vi.fn(),
    joinRoom: vi.fn(),
  }),
}));

vi.mock('./hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
}));

beforeEach(() => {
  game.joined = false;
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('tutorial entry points', () => {
  it('never opens automatically on the join screen', () => {
    render(<App />);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Start Voting' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'New here? Take the tour' })).toBeDefined();
  });

  it('opens from the optional join-screen link and closes again', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'New here? Take the tour' }));
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Start Voting' })).toBeDefined();
  });

  it('never opens automatically over an auto-joined direct-link room', () => {
    game.joined = true;
    render(<App />);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('room-id').textContent).toBe('team-room');
  });

  it('does not cover a legal page', () => {
    window.history.replaceState({}, '', '/#/imprint');
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Imprint' })).toBeDefined();
    expect(screen.queryByRole('dialog', { name: 'How to play' })).toBeNull();
  });
});
