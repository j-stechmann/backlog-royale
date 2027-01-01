import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { useBacklogRoyale } from './useBacklogRoyale';
import { useGameState } from './useGameState';
import { MESSAGE_TYPES, ROLES } from '../constants';
import type { RoomState } from './useBacklogRoyale';

vi.mock('./useBacklogRoyale', () => ({
  useBacklogRoyale: vi.fn(),
}));

const mockedUseBacklogRoyale = vi.mocked(useBacklogRoyale);

const makeState = (overrides: Partial<RoomState> = {}): RoomState => ({
  type: MESSAGE_TYPES.STATE,
  id: 'test-room',
  instance: 'instance-a',
  round: 0,
  users: [{ id: '1', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
  reveal: false,
  dealerId: '',
  ...overrides,
});

const leaveMock = vi.fn<() => Promise<boolean>>();

const setServerState = (state: RoomState) => {
  mockedUseBacklogRoyale.mockReturnValue({
    state,
    connected: true,
    ready: true,
    connectionError: null,
    sendAction: vi.fn(),
    leave: leaveMock,
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  leaveMock.mockResolvedValue(true);
});

test('keeps the selected vote until the server round or room changes', () => {
  setServerState(makeState());
  const { result, rerender } = renderHook(() => useGameState());

  act(() => result.current.setSelectedVote('5'));
  expect(result.current.selectedVote).toBe('5');

  // Vote counts and reveal no longer imply a new round.
  setServerState(makeState({ reveal: true, users: [{ id: '1', name: 'Alice', hasVoted: true, role: ROLES.PLAYER }] }));
  rerender();
  setServerState(makeState());
  rerender();
  expect(result.current.selectedVote).toBe('5');

  // A reset while the snapshot otherwise looks identical still advances the round.
  setServerState(makeState({ round: 1 }));
  rerender();
  expect(result.current.selectedVote).toBeNull();

  act(() => result.current.setSelectedVote('8'));
  expect(result.current.selectedVote).toBe('8');

  setServerState(makeState({ id: 'other-room', round: 1 }));
  rerender();
  expect(result.current.selectedVote).toBeNull();
});

test('clears the selection when a room instance is recreated with the same id and round', () => {
  setServerState(makeState());
  const { result, rerender } = renderHook(() => useGameState());

  act(() => result.current.setSelectedVote('5'));
  expect(result.current.selectedVote).toBe('5');

  // A recreated room can have the same ID and start at round 0, but its
  // instance token differs, so it must not reuse the old selection.
  setServerState(makeState({ instance: 'instance-b' }));
  rerender();
  expect(result.current.selectedVote).toBeNull();
});

test('clears the selection when a reconnect assigns a new client ID', () => {
  setServerState(makeState());
  const { result, rerender } = renderHook(() => useGameState());

  act(() => result.current.setSelectedVote('5'));
  expect(result.current.selectedVote).toBe('5');

  // Reconnecting mints a fresh server-side participant and discards the
  // old participant's vote, even though the room instance and round match.
  const onIDAssigned = mockedUseBacklogRoyale.mock.calls.at(-1)?.[2];
  act(() => onIDAssigned?.('reconnected-client-id'));
  rerender();
  expect(result.current.userID).toBe('reconnected-client-id');
  expect(result.current.selectedVote).toBeNull();
});

test('derives the round key from the server snapshot', () => {
  setServerState(makeState({ round: 2 }));
  const { result, rerender } = renderHook(() => useGameState());
  expect(result.current.roundKey).toBe('test-room:instance-a:2');

  setServerState(makeState({ round: 3 }));
  rerender();
  expect(result.current.roundKey).toBe('test-room:instance-a:3');
});

test('pausing explicitly leaves the room and resuming rejoins without prevId after the leave is acknowledged', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  setServerState(makeState());
  const { result } = renderHook(() => useGameState());

  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );

  act(() => result.current.pauseRoom());
  expect(leaveMock).toHaveBeenCalledTimes(1);
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    '',
    '',
    expect.any(Function),
    ''
  );

  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});

test('resume waits for a pending leave acknowledgement before reconnecting', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  setServerState(makeState());
  let acknowledgeLeave!: (acknowledged: boolean) => void;
  leaveMock.mockReturnValue(
    new Promise<boolean>((resolve) => {
      acknowledgeLeave = resolve;
    })
  );
  const { result } = renderHook(() => useGameState());

  act(() => result.current.pauseRoom());
  act(() => result.current.resumeRoom());
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    '',
    '',
    expect.any(Function),
    ''
  );

  await act(async () => {
    acknowledgeLeave(true);
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});

test('reopening while the first leave is pending keeps waiting for that same leave', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  setServerState(makeState());
  let acknowledgeLeave!: (acknowledged: boolean) => void;
  leaveMock.mockReturnValue(
    new Promise<boolean>((resolve) => {
      acknowledgeLeave = resolve;
    })
  );
  const { result } = renderHook(() => useGameState());

  act(() => result.current.pauseRoom());
  act(() => result.current.resumeRoom());
  // Reopening while the leave is still pending must not replace it with an
  // immediately resolved leave from the already-paused room.
  act(() => result.current.pauseRoom());
  expect(leaveMock).toHaveBeenCalledTimes(1);
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    '',
    '',
    expect.any(Function),
    ''
  );

  act(() => result.current.resumeRoom());
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    '',
    '',
    expect.any(Function),
    ''
  );

  await act(async () => {
    acknowledgeLeave(true);
  });
  expect(leaveMock).toHaveBeenCalledTimes(1);
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});

test('a resume from an earlier cycle cannot unpause a reopened tour', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  setServerState(makeState());
  let acknowledgeLeave!: (acknowledged: boolean) => void;
  leaveMock.mockReturnValue(
    new Promise<boolean>((resolve) => {
      acknowledgeLeave = resolve;
    })
  );
  const { result } = renderHook(() => useGameState());

  act(() => result.current.pauseRoom());
  act(() => result.current.resumeRoom());
  // Reopen before the leave settles; the earlier resume must be invalidated.
  act(() => result.current.pauseRoom());
  await act(async () => {
    acknowledgeLeave(true);
  });
  expect(leaveMock).toHaveBeenCalledTimes(1);
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    '',
    '',
    expect.any(Function),
    ''
  );

  // Closing the reopened tour still uses the original (now acknowledged)
  // leave and only then reconnects.
  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});

test('pausing after a form join but before WELCOME clears the join-time shared ID', async () => {
  window.history.replaceState({}, '', '/');
  localStorage.setItem('backlog_royale_name', 'Alice');
  localStorage.setItem('backlog_royale_id', 'shared-localstorage-id');
  setServerState(makeState());
  const { result } = renderHook(() => useGameState());

  // Form join sets prevIdToEvict to the shared localStorage ID.
  act(() => result.current.joinRoom('test-room', 'Alice'));
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    'shared-localstorage-id'
  );

  // Opening the tutorial before WELCOME must not forward that shared ID on resume.
  act(() => result.current.pauseRoom());
  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});

test('a WELCOME on a superseded leave socket is only remembered as the fallback prevId', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  localStorage.setItem('backlog_royale_id', 'shared-localstorage-id');
  setServerState(makeState());
  const { result } = renderHook(() => useGameState());
  const onIDAssigned = mockedUseBacklogRoyale.mock.calls.at(-1)?.[2];

  leaveMock.mockResolvedValueOnce(false);
  act(() => result.current.pauseRoom());
  act(() => onIDAssigned?.('paused-socket-id', true));

  // The paused socket's ID must not leak into this tab's visible identity or
  // shared storage; it is only retained for the unacknowledged-leave fallback.
  expect(result.current.userID).toBe('shared-localstorage-id');
  expect(localStorage.getItem('backlog_royale_id')).toBe('shared-localstorage-id');

  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    'paused-socket-id'
  );
});

test('resuming falls back to the last server ID only when explicit leave is not acknowledged', async () => {
  window.history.replaceState({}, '', '/?room=test-room');
  localStorage.setItem('backlog_royale_name', 'Alice');
  localStorage.setItem('backlog_royale_id', 'shared-localstorage-id');
  setServerState(makeState());
  const { result } = renderHook(() => useGameState());

  // Before this connection receives WELCOME, pausing must not forward the
  // shared localStorage ID: it may belong to another live tab.
  act(() => result.current.pauseRoom());
  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );

  const onIDAssigned = mockedUseBacklogRoyale.mock.calls.at(-1)?.[2];
  act(() => onIDAssigned?.('server-id-1'));

  // An acknowledged LEAVE already removed the participant, so resume must not
  // send prevId.
  leaveMock.mockResolvedValueOnce(true);
  act(() => result.current.pauseRoom());
  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );

  // An unacknowledged LEAVE (socket not open or timed out) falls back to
  // evicting the last server-assigned ID.
  const resumedOnIDAssigned = mockedUseBacklogRoyale.mock.calls.at(-1)?.[2];
  act(() => resumedOnIDAssigned?.('server-id-2'));
  leaveMock.mockResolvedValueOnce(false);
  act(() => result.current.pauseRoom());
  await act(async () => {
    result.current.resumeRoom();
  });
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    'server-id-2'
  );

  // The replacement connection's WELCOME clears the eviction target.
  const finalOnIDAssigned = mockedUseBacklogRoyale.mock.calls.at(-1)?.[2];
  act(() => finalOnIDAssigned?.('server-id-3'));
  expect(mockedUseBacklogRoyale).toHaveBeenLastCalledWith(
    'test-room',
    'Alice',
    expect.any(Function),
    ''
  );
});
