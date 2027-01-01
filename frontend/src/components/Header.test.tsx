import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { Header } from './Header';
import type { ThemeMode } from '../hooks/useTheme';

const renderHeader = ({
  roomID = 'engineering-sprint-21',
  ready = true,
  connectionError = null as string | null,
  isAFK = false,
  isDealer = false,
  onToggleAFK = vi.fn(),
  onToggleRole = vi.fn(),
  onOpenTutorial = vi.fn(),
  disabled = false,
  theme = 'system' as ThemeMode,
  onSetTheme = vi.fn(),
} = {}) =>
  render(
    <Header
      roomID={roomID}
      ready={ready}
      connectionError={connectionError}
      isAFK={isAFK}
      isDealer={isDealer}
      onToggleAFK={onToggleAFK}
      onToggleRole={onToggleRole}
      onOpenTutorial={onOpenTutorial}
      disabled={disabled}
      theme={theme}
      onSetTheme={onSetTheme}
    />
  );

const desktopControls = () => within(screen.getByTestId('desktop-controls'));

const openMenu = () => {
  fireEvent.click(screen.getByTestId('header-menu-toggle'));
  return screen.getByRole('dialog', { name: 'Menu' });
};

describe('Header', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'navigator',
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
        configurable: true,
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders the brand and room ID', () => {
    renderHeader({ roomID: 'my-room' });
    expect(screen.getByText('Backlog Royale')).toBeDefined();
    expect(screen.getByTestId('room-id').textContent).toBe('my-room');
    // The desktop toolbar only appears at the shared lg breakpoint; below it
    // the drawer trigger replaces it so the wider toolbar cannot overflow.
    expect(screen.getByTestId('desktop-controls').className).toContain('hidden lg:flex');
  });

  describe('desktop controls', () => {
    it('shows the Live pill only when ready and Reconnecting otherwise', () => {
      renderHeader({ ready: true });
      expect(desktopControls().getByRole('status').textContent).toContain('Live');

      cleanup();
      renderHeader({ ready: false });
      expect(desktopControls().getByRole('status').textContent).toContain('Reconnecting...');
    });

    it('shows the connection error in the pill instead of Reconnecting', () => {
      renderHeader({ ready: false, connectionError: 'Could not reach the room.' });
      const pill = desktopControls().getByRole('status');
      expect(pill.textContent).toContain('Could not reach the room.');
      expect(pill.textContent).not.toContain('Reconnecting...');
    });

    it('toggles AFK from the inline control and reports pressed state', () => {
      const onToggleAFK = vi.fn();
      renderHeader({ onToggleAFK });

      const inlineAfk = desktopControls().getByTestId('toggle-afk');
      expect(inlineAfk.getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(inlineAfk);
      expect(onToggleAFK).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('toggles the dealer role from the inline control', () => {
      const onToggleRole = vi.fn();
      renderHeader({ onToggleRole });

      fireEvent.click(desktopControls().getByTestId('toggle-dealer'));
      expect(onToggleRole).toHaveBeenCalledTimes(1);
    });

    it('disables the AFK and dealer toggles when disabled', () => {
      const onToggleAFK = vi.fn();
      const onToggleRole = vi.fn();
      renderHeader({ disabled: true, onToggleAFK, onToggleRole });

      const afk = desktopControls().getByTestId('toggle-afk');
      const dealer = desktopControls().getByTestId('toggle-dealer');
      expect(afk.hasAttribute('disabled')).toBe(true);
      expect(dealer.hasAttribute('disabled')).toBe(true);
      fireEvent.click(afk);
      fireEvent.click(dealer);
      expect(onToggleAFK).not.toHaveBeenCalled();
      expect(onToggleRole).not.toHaveBeenCalled();
    });

    it('copies the invite link from the inline share button', async () => {
      renderHeader();

      const share = desktopControls().getByRole('button', { name: 'Copy invite link' });
      fireEvent.click(share);
      await vi.waitFor(() =>
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
      );
    });

    it('opens the tutorial from the help control', () => {
      const onOpenTutorial = vi.fn();
      renderHeader({ onOpenTutorial });

      fireEvent.click(desktopControls().getByRole('button', { name: 'How to play' }));
      expect(onOpenTutorial).toHaveBeenCalledTimes(1);
    });

    it('changes the theme from the inline control without touching drawer state', () => {
      const onSetTheme = vi.fn();
      renderHeader({ onSetTheme });

      fireEvent.click(desktopControls().getByRole('button', { name: 'Dark theme' }));
      expect(onSetTheme).toHaveBeenCalledWith('dark');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).not.toBe(screen.getByTestId('header-menu-toggle'));
    });
  });

  describe('mobile drawer', () => {
    it('opens and closes via the burger and close button', async () => {
      renderHeader();
      const trigger = screen.getByTestId('header-menu-toggle');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');

      expect(trigger.getAttribute('aria-label')).toBe('Menu');

      const dialog = openMenu();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(trigger.getAttribute('aria-label')).toBe('Menu');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Close menu' }));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('exposes the connection status, theme, and controls in labelled sections', () => {
      renderHeader();
      const dialog = openMenu();

      expect(within(dialog).getByRole('region', { name: 'Game' })).toBeDefined();
      expect(within(dialog).getByRole('region', { name: 'Status' })).toBeDefined();
      expect(within(dialog).getByRole('region', { name: 'Appearance' })).toBeDefined();
      expect(within(dialog).getByRole('region', { name: 'Room' })).toBeDefined();
      expect(within(dialog).getByRole('region', { name: 'Help' })).toBeDefined();
      expect(within(dialog).getByRole('status').textContent).toContain('Live');
      expect(within(dialog).getByLabelText('Color theme')).toBeDefined();
    });

    it('closes on Escape and returns focus to the burger', async () => {
      renderHeader();
      const trigger = screen.getByTestId('header-menu-toggle');
      openMenu();

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('closes on an outside press', async () => {
      renderHeader();
      openMenu();
      // Radix registers its outside-press listener on the next task.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      const overlay = screen.getByTestId('menu-overlay');
      fireEvent.pointerDown(overlay, { button: 0, pointerType: 'mouse' });
      fireEvent.click(overlay);
      await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('stays open on pointer-down inside the drawer', () => {
      renderHeader();
      const dialog = openMenu();

      fireEvent.pointerDown(dialog);
      expect(screen.getByRole('dialog')).toBeDefined();
    });

    it('fires AFK and Dealer toggles from the drawer and closes it', async () => {
      const onToggleAFK = vi.fn();
      const onToggleRole = vi.fn();
      renderHeader({ onToggleAFK, onToggleRole });
      const trigger = screen.getByTestId('header-menu-toggle');

      let dialog = openMenu();
      fireEvent.click(within(dialog).getByTestId('toggle-afk'));
      expect(onToggleAFK).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));

      dialog = openMenu();
      fireEvent.click(within(dialog).getByTestId('toggle-dealer'));
      expect(onToggleRole).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('opens the tutorial from the drawer and closes it', async () => {
      const onOpenTutorial = vi.fn();
      renderHeader({ onOpenTutorial });
      const trigger = screen.getByTestId('header-menu-toggle');

      const dialog = openMenu();
      fireEvent.click(within(dialog).getByRole('button', { name: 'How to play' }));
      expect(onOpenTutorial).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('sets the theme from the drawer and closes it with focus on the burger', async () => {
      const onSetTheme = vi.fn();
      renderHeader({ onSetTheme });
      const trigger = screen.getByTestId('header-menu-toggle');

      const dialog = openMenu();
      fireEvent.click(within(dialog).getByLabelText('Dark theme'));
      expect(onSetTheme).toHaveBeenCalledWith('dark');
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('copies the invite link from the drawer and closes it', async () => {
      renderHeader();
      const trigger = screen.getByTestId('header-menu-toggle');

      const dialog = openMenu();
      fireEvent.click(within(dialog).getByTestId('share-link-menu'));
      await vi.waitFor(() =>
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
      );
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('disables the role toggles when disconnected', () => {
      const onToggleAFK = vi.fn();
      const onToggleRole = vi.fn();
      renderHeader({ disabled: true, onToggleAFK, onToggleRole });

      const dialog = openMenu();
      const afk = within(dialog).getByTestId('toggle-afk');
      const dealer = within(dialog).getByTestId('toggle-dealer');
      expect(afk.hasAttribute('disabled')).toBe(true);
      expect(dealer.hasAttribute('disabled')).toBe(true);
      fireEvent.click(afk);
      fireEvent.click(dealer);
      expect(onToggleAFK).not.toHaveBeenCalled();
      expect(onToggleRole).not.toHaveBeenCalled();
    });

    it('closes if the viewport grows to the desktop breakpoint and focuses the desktop toolbar', async () => {
      let listener: ((event: { matches: boolean }) => void) | undefined;
      const mediaQuery = {
        matches: false,
        addEventListener: (_: string, cb: (event: { matches: boolean }) => void) => {
          listener = cb;
        },
        removeEventListener: vi.fn(),
      };
      vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mediaQuery));
      renderHeader();
      const trigger = screen.getByTestId('header-menu-toggle');
      openMenu();
      expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 64rem)');

      mediaQuery.matches = true;
      act(() => listener?.({ matches: true }));
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(
          desktopControls().getByRole('button', { name: 'Go AFK' })
        );
      });
      expect(document.activeElement).not.toBe(trigger);
    });

    it('restores focus to the burger after a prior viewport-change close', async () => {
      let listener: ((event: { matches: boolean }) => void) | undefined;
      const mediaQuery = {
        matches: false,
        addEventListener: (_: string, cb: (event: { matches: boolean }) => void) => {
          listener = cb;
        },
        removeEventListener: vi.fn(),
      };
      vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mediaQuery));
      renderHeader();
      const trigger = screen.getByTestId('header-menu-toggle');

      openMenu();
      mediaQuery.matches = true;
      act(() => listener?.({ matches: true }));
      expect(screen.queryByRole('dialog')).toBeNull();
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(
          desktopControls().getByRole('button', { name: 'Go AFK' })
        );
      });

      // Reopening at mobile width and closing normally must restore focus to
      // the burger, not reuse the stale viewport-close redirect to the
      // desktop toolbar.
      mediaQuery.matches = false;
      const dialog = openMenu();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Close menu' }));
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('closes the drawer even if an action throws', () => {
      const onToggleAFK = vi.fn(() => {
        throw new Error('boom');
      });
      renderHeader({ onToggleAFK });
      const dialog = openMenu();

      const suppressError = (event: ErrorEvent) => event.preventDefault();
      window.addEventListener('error', suppressError);
      try {
        fireEvent.click(within(dialog).getByTestId('toggle-afk'));
      } finally {
        window.removeEventListener('error', suppressError);
      }
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});
