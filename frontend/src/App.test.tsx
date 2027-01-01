import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const game = vi.hoisted(() => ({
  joined: false,
  pauseRoom: vi.fn(),
  resumeRoom: vi.fn(),
}));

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
    pauseRoom: game.pauseRoom,
    resumeRoom: game.resumeRoom,
  }),
}));

vi.mock('./hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
}));

beforeEach(() => {
  game.joined = false;
  game.pauseRoom.mockReset();
  game.resumeRoom.mockReset();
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

  it('leaves the room while the tutorial is open and returns on close', async () => {
    game.joined = true;
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'How to play' }));
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();
    expect(game.pauseRoom).toHaveBeenCalledTimes(1);
    expect(game.resumeRoom).not.toHaveBeenCalled();

    // Both tour exit controls promise to return to the room.
    expect(screen.getByRole('button', { name: 'Skip and return to room' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(game.resumeRoom).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'How to play' }))
    );
  });

  it('restores focus to the clicked opener rather than the previously focused control', async () => {
    game.joined = true;
    render(<App />);
    const howToPlay = screen.getByRole('button', { name: 'How to play' });
    const inviteButton = screen.getByRole('button', { name: 'Copy invite link' });
    inviteButton.focus();
    expect(document.activeElement).toBe(inviteButton);

    fireEvent.click(howToPlay);
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(howToPlay));
  });

  it('restores focus to the fallback control when no opener had focus', async () => {
    game.joined = true;
    render(<App />);
    const howToPlay = screen.getByRole('button', { name: 'How to play' });
    expect(document.activeElement).toBe(document.body);

    fireEvent.click(howToPlay);
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(howToPlay));
  });

  it('restores focus to the join-screen tour button rather than a focused input', async () => {
    render(<App />);
    const nameInput = screen.getByPlaceholderText('How should your team see you?');
    nameInput.focus();
    const tourButton = screen.getByRole('button', { name: 'New here? Take the tour' });
    expect(document.activeElement).toBe(nameInput);

    fireEvent.click(tourButton);
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(tourButton));
  });

  it('keeps the tutorial mounted across a legal-route change and resumes on close', async () => {
    game.joined = true;
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'How to play' }));
    expect(await screen.findByRole('dialog', { name: 'How to play' })).toBeDefined();
    expect(game.pauseRoom).toHaveBeenCalledTimes(1);

    window.history.replaceState({}, '', '/?room=team-room#/imprint');
    fireEvent(window, new Event('hashchange'));
    expect(
      await screen.findByRole('heading', { name: 'Imprint', hidden: true })
    ).toBeDefined();
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeDefined();
    expect(game.resumeRoom).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(game.resumeRoom).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Imprint' })).toBeDefined();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Back' }))
    );

    window.history.replaceState({}, '', '/?room=team-room');
    fireEvent(window, new Event('popstate'));
    expect(await screen.findByTestId('room-id')).toBeDefined();
    expect(screen.queryByRole('dialog', { name: 'How to play' })).toBeNull();
  });
});
