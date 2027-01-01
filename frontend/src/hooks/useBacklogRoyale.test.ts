import { renderHook, act } from '@testing-library/react';
import { expect, test, vi, beforeEach, afterEach } from 'vitest';
import {
  LEAVE_ACK_TIMEOUT_MS,
  LEAVE_HANDSHAKE_TIMEOUT_MS,
  useBacklogRoyale,
} from './useBacklogRoyale';
import { MESSAGE_TYPES, ROLES } from '../constants';

// Mock WebSocket — tracks all instances so tests can inspect both the
// old and new sockets after a room switch. close() is synchronous so
// test ordering is deterministic (see review discussion on async vs
// sync onclose).
class MockWebSocket {
  static OPEN = 1;
  static CLOSED = 3;

  onopen: () => void = () => {};
  onmessage: (event: { data: string }) => void = () => {};
  onclose: () => void = () => {};
  send = vi.fn();
  url: string;
  readyState = 1; // OPEN
  closed = false;

  constructor(url: string) {
    this.url = url;
    wsInstances.push(this);
    setTimeout(() => this.onopen(), 0);
  }

  close() {
    this.closed = true;
    this.readyState = 3; // CLOSED
    this.onclose();
  }
}

const wsInstances: MockWebSocket[] = [];

vi.stubGlobal('WebSocket', MockWebSocket);

const lastWsInstance = () => wsInstances[wsInstances.length - 1];

const makeReady = async (socket: MockWebSocket, id = 'id-1') => {
  await act(async () => {
    socket.onmessage({
      data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id }),
    });
    socket.onmessage({
      data: JSON.stringify({
        type: MESSAGE_TYPES.STATE,
        id: 'test-room',
        instance: 'instance-a',
        round: 0,
        users: [],
        reveal: false,
        dealerId: '',
      }),
    });
  });
};

beforeEach(() => {
  wsInstances.length = 0;
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

test('should connect to websocket', async () => {
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const ws = lastWsInstance();
  expect(ws.url).toContain('room=test-room');
  expect(ws.url).toContain('name=Alice');
  expect(ws.url).not.toContain('id=');
  expect(ws.url).not.toContain('prevId=');
});

test('should include prevId in URL when provided', async () => {
  renderHook(() => useBacklogRoyale('test-room', 'Alice', undefined, 'old-server-id'));

  await vi.waitFor(() => {
    expect(lastWsInstance()).not.toBeUndefined();
  });

  expect(lastWsInstance().url).toContain('prevId=old-server-id');
});

test('should omit prevId from URL when empty', async () => {
  renderHook(() => useBacklogRoyale('test-room', 'Alice', undefined, ''));

  await vi.waitFor(() => {
    expect(lastWsInstance()).not.toBeUndefined();
  });

  expect(lastWsInstance().url).not.toContain('prevId');
});

test('should handle WELCOME message', async () => {
  const onIDAssigned = vi.fn();
  renderHook(() => useBacklogRoyale('test-room', 'Alice', onIDAssigned));

  await vi.waitFor(() => {
    expect(lastWsInstance()).not.toBeUndefined();
  });

  const welcomeMessage = {
    type: MESSAGE_TYPES.WELCOME,
    id: 'server-assigned-id'
  };

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify(welcomeMessage) });
  });

  expect(onIDAssigned).toHaveBeenCalledWith('server-assigned-id');
});

test('should only become ready after WELCOME and a STATE snapshot, and reset readiness on close', async () => {
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const mockState = {
    type: MESSAGE_TYPES.STATE,
    id: 'test-room',
    instance: 'instance-a',
    round: 0,
    users: [{ id: '1', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: ''
  };

  // Socket is open, but the server has not assigned an ID yet.
  expect(result.current.ready).toBe(false);

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-1' }) });
  });

  // Welcomed, but no snapshot for this connection yet.
  expect(result.current.ready).toBe(false);

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify(mockState) });
  });

  expect(result.current.ready).toBe(true);

  await act(async () => {
    lastWsInstance().onclose();
  });

  expect(result.current.ready).toBe(false);
});

test('should require a fresh snapshot from the new connection after reconnect', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const mockState = {
    type: MESSAGE_TYPES.STATE,
    id: 'test-room',
    instance: 'instance-a',
    round: 0,
    users: [{ id: '1', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: ''
  };

  await act(async () => {
    wsInstances[0].onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-1' }) });
    wsInstances[0].onmessage({ data: JSON.stringify(mockState) });
  });

  expect(result.current.ready).toBe(true);

  await act(async () => {
    wsInstances[0].onclose();
  });

  expect(result.current.ready).toBe(false);
  // The previous snapshot is retained while disconnected for display, but it
  // must not make the reconnected socket ready.
  expect(result.current.state).toEqual(mockState);

  await act(async () => {
    vi.advanceTimersByTime(3000);
  });
  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(2);
  });
  await act(async () => {
    vi.runOnlyPendingTimers();
  });
  expect(result.current.connected).toBe(true);

  await act(async () => {
    wsInstances[1].onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-2' }) });
  });
  expect(result.current.ready).toBe(false);

  await act(async () => {
    wsInstances[1].onmessage({ data: JSON.stringify(mockState) });
  });
  expect(result.current.ready).toBe(true);

  vi.useRealTimers();
});

test('should ignore messages and open events from a stale socket after a room switch', async () => {
  const onIDAssigned = vi.fn();
  const { result, rerender } = renderHook(
    ({ roomId }) => useBacklogRoyale(roomId, 'Alice', onIDAssigned),
    { initialProps: { roomId: 'room-a' } }
  );

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const oldSocket = wsInstances[0];
  rerender({ roomId: 'room-b' });

  // The old socket is closed and the new socket has not opened yet, so
  // `connected` is false before any stale event is fired.
  expect(wsInstances).toHaveLength(2);
  expect(result.current.connected).toBe(false);

  const staleState = {
    type: MESSAGE_TYPES.STATE,
    id: 'room-a',
    instance: 'instance-a',
    round: 0,
    users: [{ id: '1', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: ''
  };

  act(() => {
    oldSocket.onopen();
    oldSocket.onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'stale-id' }) });
    oldSocket.onmessage({ data: JSON.stringify(staleState) });
  });

  expect(result.current.connected).toBe(false);
  expect(onIDAssigned).not.toHaveBeenCalled();
  expect(result.current.state).toBeNull();
  expect(result.current.ready).toBe(false);

  // The new socket's own open event still marks the hook connected.
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });
});

test('should handle STATE updates', async () => {
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const mockState = {
    type: MESSAGE_TYPES.STATE,
    id: 'test-room',
    instance: 'instance-a',
    round: 0,
    users: [{ id: '1', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: ''
  };

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify(mockState) });
  });

  expect(result.current.state).toEqual(mockState);
});

test('should handle role changes in state', async () => {
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const stateAsPlayer = {
    type: MESSAGE_TYPES.STATE,
    id: 'test-room',
    instance: 'instance-a',
    round: 0,
    users: [{ id: 'user-123', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: ''
  };

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify(stateAsPlayer) });
  });

  expect(result.current.state?.users[0].role).toBe(ROLES.PLAYER);

  const stateAsDealer = {
    type: MESSAGE_TYPES.STATE,
    id: 'test-room',
    instance: 'instance-a',
    round: 0,
    users: [{ id: 'user-123', name: 'Alice', hasVoted: false, role: ROLES.DEALER }],
    reveal: false,
    dealerId: 'user-123'
  };

  await act(async () => {
    lastWsInstance().onmessage({ data: JSON.stringify(stateAsDealer) });
  });

  expect(result.current.state?.users[0].role).toBe(ROLES.DEALER);
  expect(result.current.state?.dealerId).toBe('user-123');
});

test('should switch rooms: close old socket and connect to new room', async () => {
  const { result, rerender } = renderHook(
    ({ roomId, name, prevId }) => useBacklogRoyale(roomId, name, undefined, prevId),
    { initialProps: { roomId: 'room-a', name: 'Alice', prevId: '' } }
  );

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  expect(wsInstances).toHaveLength(1);
  const oldSocket = wsInstances[0];
  expect(oldSocket.url).toContain('room=room-a');

  // Switch to room B with a prevId.
  rerender({ roomId: 'room-b', name: 'Alice', prevId: 'old-server-id' });

  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(2);
  });

  const newSocket = wsInstances[1];
  expect(newSocket.url).toContain('room=room-b');
  expect(newSocket.url).toContain('prevId=old-server-id');

  // Old socket should have been closed.
  expect(oldSocket.closed).toBe(true);
  // No third socket should appear (no reconnect to old room).
  expect(wsInstances).toHaveLength(2);
});

test('should not create a new socket when props are unchanged', async () => {
  const { result, rerender } = renderHook(
    ({ roomId, name, prevId }) => useBacklogRoyale(roomId, name, undefined, prevId),
    { initialProps: { roomId: 'room-a', name: 'Alice', prevId: 'old-id' } }
  );

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  expect(wsInstances).toHaveLength(1);

  // Rerender with identical props — no new socket.
  rerender({ roomId: 'room-a', name: 'Alice', prevId: 'old-id' });

  // Give it a tick to ensure no new socket is created.
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(wsInstances).toHaveLength(1);
});

test('should reconnect after an unintentional close', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  expect(wsInstances).toHaveLength(1);

  // Simulate a server-side disconnect (not an intentional close via cleanup).
  const socket = wsInstances[0];
  await act(async () => {
    socket.onclose();
  });

  // After the 3s reconnect timer, a new socket should be created.
  await act(async () => {
    vi.advanceTimersByTime(3000);
  });

  expect(wsInstances).toHaveLength(2);
  expect(wsInstances[1].url).toContain('room=test-room');

  vi.useRealTimers();
});

test('should close the socket, cancel reconnects, and reconnect fresh when paused and resumed', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  expect(wsInstances).toHaveLength(1);
  const firstSocket = wsInstances[0];

  // Tutorial pause: empty room/name closes the current socket.
  rerender({ roomId: '', name: '' });
  expect(firstSocket.closed).toBe(true);
  expect(result.current.connected).toBe(false);
  expect(result.current.ready).toBe(false);

  // The stale close must not schedule a reconnect while paused.
  await act(async () => {
    vi.advanceTimersByTime(5000);
  });
  expect(wsInstances).toHaveLength(1);

  // Resume opens a fresh connection with the room/name restored.
  rerender({ roomId: 'test-room', name: 'Alice' });
  expect(wsInstances).toHaveLength(2);
  const secondSocket = wsInstances[1];
  expect(secondSocket).not.toBe(firstSocket);
  expect(secondSocket.url).toContain('room=test-room');
  expect(secondSocket.url).toContain('name=Alice');

  await act(async () => {
    vi.runOnlyPendingTimers();
  });
  expect(result.current.connected).toBe(true);
  // Readiness must wait for the new connection's own WELCOME and STATE.
  expect(result.current.ready).toBe(false);

  vi.useRealTimers();
});

test('leave sends LEAVE and resolves true on the LEFT acknowledgement without reconnecting', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  await makeReady(socket);
  let acknowledged: boolean | undefined;
  const pendingLeave = result.current.leave().then((value) => {
    acknowledged = value;
  });
  expect(socket.send).toHaveBeenCalledWith(JSON.stringify({ type: 'LEAVE' }));

  // Pausing stops the connection without racing the server acknowledgement
  // with a client-side close.
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  // The server removes the participant, sends LEFT, and then closes the socket.
  await act(async () => {
    socket.onmessage({
      data: JSON.stringify({ type: MESSAGE_TYPES.LEFT }),
    });
    await pendingLeave;
  });
  expect(acknowledged).toBe(true);

  await act(async () => {
    socket.close();
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('leave resolves false when the socket closes without a LEFT acknowledgement', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  await makeReady(socket);
  const pendingLeave = result.current.leave();
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  // An abnormal/proxy close is not proof that LEAVE was processed.
  await act(async () => {
    socket.close();
  });
  expect(await pendingLeave).toBe(false);

  await act(async () => {
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('leave resolves false and closes the socket when the server does not acknowledge', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  await makeReady(socket);
  const pendingLeave = result.current.leave();
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  await act(async () => {
    vi.advanceTimersByTime(LEAVE_ACK_TIMEOUT_MS);
  });
  expect(await pendingLeave).toBe(false);
  expect(socket.closed).toBe(true);

  await act(async () => {
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('leave waits for WELCOME and STATE before sending LEAVE on an unready socket', async () => {
  vi.useFakeTimers();
  const onIDAssigned = vi.fn();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name, onIDAssigned),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  expect(result.current.ready).toBe(false);
  let acknowledged: boolean | undefined;
  const pendingLeave = result.current.leave().then((value) => {
    acknowledged = value;
  });
  // The socket is open but room registration is not confirmed yet.
  expect(socket.send).not.toHaveBeenCalled();

  // Pausing still lets the pending leave own the socket instead of closing it
  // client-side before the handshake can complete.
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  // Even after the pause cleanup supersedes the socket, its WELCOME + STATE
  // complete the handshake and release the queued LEAVE. The WELCOME ID is
  // recorded as a fallback eviction target without running UI assignment.
  await makeReady(socket);
  expect(onIDAssigned).toHaveBeenCalledTimes(1);
  expect(onIDAssigned.mock.calls[0][0]).toBe('id-1');
  expect(onIDAssigned.mock.calls[0][1]).toBe(true);
  expect(socket.send).toHaveBeenCalledWith(JSON.stringify({ type: 'LEAVE' }));

  await act(async () => {
    socket.onmessage({
      data: JSON.stringify({ type: MESSAGE_TYPES.LEFT }),
    });
    await pendingLeave;
  });
  expect(acknowledged).toBe(true);

  await act(async () => {
    socket.close();
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('a slow handshake does not consume the LEAVE acknowledgement timeout', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  let acknowledged: boolean | undefined;
  const pendingLeave = result.current.leave();
  pendingLeave.then((value) => {
    acknowledged = value;
  });
  expect(socket.send).not.toHaveBeenCalled();

  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  // The ack window must not elapse before LEAVE has even been sent.
  await act(async () => {
    vi.advanceTimersByTime(LEAVE_ACK_TIMEOUT_MS);
  });
  expect(socket.closed).toBe(false);
  expect(socket.send).not.toHaveBeenCalled();

  await makeReady(socket, 'id-1');
  expect(socket.send).toHaveBeenCalledWith(JSON.stringify({ type: 'LEAVE' }));

  // Once sent, the ack timeout is armed and still bounds an unacknowledged leave.
  await act(async () => {
    vi.advanceTimersByTime(LEAVE_ACK_TIMEOUT_MS);
  });
  expect(await pendingLeave).toBe(false);
  expect(acknowledged).toBe(false);
  expect(socket.closed).toBe(true);

  await act(async () => {
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('leave closes an unready socket when the handshake never completes', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  const pendingLeave = result.current.leave();
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);

  await act(async () => {
    vi.advanceTimersByTime(LEAVE_HANDSHAKE_TIMEOUT_MS);
  });
  expect(await pendingLeave).toBe(false);
  expect(socket.closed).toBe(true);
  expect(socket.send).not.toHaveBeenCalled();

  await act(async () => {
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('unmounting clears a pending leave timeout and closes the leaving socket', async () => {
  vi.useFakeTimers();
  const { result, rerender, unmount } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  // The socket is still mid-handshake, so leave() arms the handshake timeout.
  let acknowledged: boolean | undefined;
  const pendingLeave = result.current.leave().then((value) => {
    acknowledged = value;
  });
  rerender({ roomId: '', name: '' });
  expect(socket.closed).toBe(false);
  expect(vi.getTimerCount()).toBeGreaterThan(0);

  await act(async () => {
    unmount();
    await pendingLeave;
  });
  expect(acknowledged).toBe(false);
  expect(socket.closed).toBe(true);
  expect(vi.getTimerCount()).toBe(0);

  vi.useRealTimers();
});

test('a pending leave on a superseded socket does not block leaving a new connection', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const first = wsInstances[0];
  await makeReady(first);
  const firstLeave = result.current.leave();
  expect(first.send).toHaveBeenCalledWith(JSON.stringify({ type: 'LEAVE' }));
  rerender({ roomId: '', name: '' });
  expect(first.closed).toBe(false);

  // Resume opens a fresh connection while the first leave is still unresolved.
  rerender({ roomId: 'test-room', name: 'Alice' });
  await act(async () => {
    vi.advanceTimersByTime(0);
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });
  expect(wsInstances).toHaveLength(2);
  const second = wsInstances[1];
  await makeReady(second, 'id-2');

  const secondLeave = result.current.leave();
  expect(second.send).toHaveBeenCalledWith(JSON.stringify({ type: 'LEAVE' }));
  rerender({ roomId: '', name: '' });
  // The current socket owns its own pending leave and must not be closed by
  // cleanup just because the older socket also still has a pending leave.
  expect(second.closed).toBe(false);

  let secondAck: boolean | undefined;
  secondLeave.then((value) => {
    secondAck = value;
  });
  await act(async () => {
    first.onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.LEFT }) });
    second.onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.LEFT }) });
  });
  expect(await firstLeave).toBe(true);
  expect(secondAck).toBe(true);

  await act(async () => {
    first.close();
    second.close();
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(2);

  vi.useRealTimers();
});

test('leave resolves false and closes the socket when sending LEAVE throws', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const socket = wsInstances[0];
  await makeReady(socket);
  socket.send = vi.fn(() => {
    throw new Error('send failed');
  });

  expect(await result.current.leave()).toBe(false);
  expect(socket.closed).toBe(true);

  rerender({ roomId: '', name: '' });
  await act(async () => {
    vi.advanceTimersByTime(10000);
  });
  expect(wsInstances).toHaveLength(1);

  vi.useRealTimers();
});

test('leave resolves false without sending when no socket is open', async () => {
  const { result } = renderHook(() => useBacklogRoyale('', ''));
  expect(await result.current.leave()).toBe(false);
});

test('should cancel a pending reconnect timer when the room is paused', async () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ roomId, name }) => useBacklogRoyale(roomId, name),
    { initialProps: { roomId: 'test-room', name: 'Alice' } }
  );

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  await act(async () => {
    wsInstances[0].onclose();
  });
  // The 3s reconnect timer is now pending; pausing must cancel it.
  rerender({ roomId: '', name: '' });
  await act(async () => {
    vi.advanceTimersByTime(5000);
  });
  expect(wsInstances).toHaveLength(1);
  expect(result.current.connected).toBe(false);

  vi.useRealTimers();
});

test('should surface the connection error after three consecutive failed handshakes but keep retrying', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  // Three sockets, each closed before any WELCOME arrived (e.g. the
  // server rejected the upgrade with HTTP 400).
  for (let i = 0; i < 3; i++) {
    await vi.waitFor(() => {
      expect(wsInstances).toHaveLength(i + 1);
    });
    await act(async () => {
      wsInstances[i].onclose();
    });
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
  }

  expect(result.current.connectionError).toBe(
    'Could not reach the room — the link may be invalid or outdated.'
  );
  expect(result.current.connected).toBe(false);

  // The retry loop keeps running: a failed-handshake streak is
  // indistinguishable from a transient outage, so a fourth socket
  // appears and a later WELCOME recovers the connection.
  await act(async () => {
    vi.advanceTimersByTime(3000);
  });
  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(4);
  });
  await act(async () => {
    wsInstances[3].onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-recovered' }) });
  });

  expect(result.current.connectionError).toBeNull();
  expect(result.current.connected).toBe(true);

  vi.useRealTimers();
});

test('should reset the handshake-failure counter after a WELCOME', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useBacklogRoyale('test-room', 'Alice'));

  await act(async () => {
    vi.runAllTimers();
  });

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  // Two failed handshakes...
  for (let i = 0; i < 2; i++) {
    await vi.waitFor(() => {
      expect(wsInstances).toHaveLength(i + 1);
    });
    await act(async () => {
      wsInstances[i].onclose();
    });
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
  }

  // ...then a successful connection: WELCOME arrives before close.
  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(3);
  });
  await act(async () => {
    wsInstances[2].onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-1' }) });
    wsInstances[2].onclose();
  });
  await act(async () => {
    vi.advanceTimersByTime(3000);
  });

  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(4);
  });
  await act(async () => {
    wsInstances[3].onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'id-2' }) });
  });

  // A subsequent failure reconnects again instead of erroring.
  await act(async () => {
    wsInstances[3].onclose();
  });
  await act(async () => {
    vi.advanceTimersByTime(3000);
  });
  expect(wsInstances).toHaveLength(5);
  expect(result.current.connectionError).toBeNull();

  vi.useRealTimers();
});

test('sendAction should target the new socket after a room switch', async () => {
  const { result, rerender } = renderHook(
    ({ roomId, name, prevId }) => useBacklogRoyale(roomId, name, undefined, prevId),
    { initialProps: { roomId: 'room-a', name: 'Alice', prevId: '' } }
  );

  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  const oldSocket = wsInstances[0];

  rerender({ roomId: 'room-b', name: 'Alice', prevId: 'old-id' });

  // Wait for the new socket to be created.
  await vi.waitFor(() => {
    expect(wsInstances).toHaveLength(2);
  });

  const newSocket = wsInstances[1];

  // Wait for the mock socket's scheduled onopen to fire and settle.
  await vi.waitFor(() => {
    expect(result.current.connected).toBe(true);
  });

  // Actions are ignored until the new connection is welcomed and has a
  // snapshot of its own.
  expect(result.current.ready).toBe(false);
  act(() => {
    result.current.sendAction('VOTE', { vote: '5' });
  });
  expect(newSocket.send).not.toHaveBeenCalled();

  const state = {
    type: MESSAGE_TYPES.STATE,
    id: 'room-b',
    instance: 'instance-b',
    round: 0,
    users: [{ id: 'new-id', name: 'Alice', hasVoted: false, role: ROLES.PLAYER }],
    reveal: false,
    dealerId: '',
  };
  await act(async () => {
    newSocket.onmessage({ data: JSON.stringify({ type: MESSAGE_TYPES.WELCOME, id: 'new-id' }) });
    newSocket.onmessage({ data: JSON.stringify(state) });
  });
  expect(result.current.ready).toBe(true);

  oldSocket.send.mockClear();
  newSocket.send.mockClear();

  act(() => {
    result.current.sendAction('VOTE', { vote: '5' });
  });

  expect(oldSocket.send).not.toHaveBeenCalled();
  expect(newSocket.send).toHaveBeenCalledTimes(1);
  expect(newSocket.send).toHaveBeenCalledWith(JSON.stringify({ type: 'VOTE', vote: '5' }));
});
