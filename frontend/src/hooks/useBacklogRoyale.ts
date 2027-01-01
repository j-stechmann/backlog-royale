import { useState, useEffect, useRef, useCallback } from 'react';
import { ACTIONS, MESSAGE_TYPES } from '../constants';
import type { Role } from '../constants';

export interface User {
  id: string;
  name: string;
  hasVoted: boolean;
  vote?: string;
  role: Role;
}

export interface RoomState {
  type: string;
  id: string;
  instance: string;
  round: number;
  users: User[];
  reveal: boolean;
  dealerId: string;
}

export const LEAVE_ACK_TIMEOUT_MS = 2000;
// Bound how long a paused socket may wait for WELCOME + STATE before LEAVE
// can be sent. The acknowledgement timeout is armed separately once the frame
// is actually sent so a slow handshake does not consume the ack budget.
export const LEAVE_HANDSHAKE_TIMEOUT_MS = 10000;

interface PendingLeave {
  socket: WebSocket;
  resolve: (acknowledged: boolean) => void;
  promise: Promise<boolean>;
  timer: number | null;
  sent: boolean;
}

export const useBacklogRoyale = (
  roomID: string,
  userName: string,
  onIDAssigned?: (id: string, fromSupersededSocket?: boolean) => void,
  prevId?: string
) => {
  const [state, setState] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(false);
  // Generation of the current connection attempt. Each socket gets a fresh
  // generation from genRef, so readiness cannot be satisfied by an earlier
  // connection in the same room even if the room/name are unchanged.
  const [connectionGen, setConnectionGen] = useState<number | null>(null);
  // Generation whose WELCOME has been processed. A socket is open before the
  // server has assigned an ID; actions must wait for WELCOME so they are not
  // sent against a stale participant identity.
  const [welcomedGen, setWelcomedGen] = useState<number | null>(null);
  // Generation that delivered the current snapshot. `state` is not cleared on
  // disconnect/reconnect, so a stale snapshot from a previous connection must
  // not count as ready for the new one.
  const [snapshotGen, setSnapshotGen] = useState<number | null>(null);
  // Surfaced after three consecutive closes without a WELCOME (failed
  // handshakes — e.g. the server rejected the upgrade with HTTP 400).
  // Keyed by the room/name it failed for, so it automatically stops
  // applying when the user joins a different room. The retry loop keeps
  // running (a failure streak is indistinguishable from a transient
  // outage); WELCOME clears the failure so the pill flips back to Live.
  const [connectionFailure, setConnectionFailure] = useState<{ key: string; message: string } | null>(null);
  // JSON-encoding avoids delimiter collisions: roomID is free-form user
  // input and may contain "|".
  const connectionKey = JSON.stringify([roomID, userName]);
  const connectionError = connectionFailure?.key === connectionKey ? connectionFailure.message : null;
  const ws = useRef<WebSocket | null>(null);
  const connectRef = useRef<() => void>(() => {});
  const reconnectTimeoutRef = useRef<number | null>(null);
  const onIDAssignedRef = useRef(onIDAssigned);
  const genRef = useRef(0);
  const prevIdRef = useRef(prevId || '');
  const handshakeFailures = useRef(0);
  const connectKeyRef = useRef('');
  // Pending leaves are tracked per socket so a stale leave for an old
  // superseded socket cannot block leaving on a fresh connection or make
  // cleanup close the wrong socket.
  const pendingLeavesRef = useRef(new Map<WebSocket, PendingLeave>());
  // The socket whose connection has delivered both WELCOME and its first
  // STATE snapshot. A LEAVE sent before then can race room registration in
  // the server's select loop and be dropped, so leave() waits until ready.
  const readySocketRef = useRef<WebSocket | null>(null);

  const armLeaveTimeout = useCallback((pending: PendingLeave, timeoutMs: number) => {
    if (pending.timer !== null) window.clearTimeout(pending.timer);
    pending.timer = window.setTimeout(() => {
      if (pendingLeavesRef.current.get(pending.socket) !== pending) return;
      pendingLeavesRef.current.delete(pending.socket);
      pending.timer = null;
      pending.socket.close();
      pending.resolve(false);
    }, timeoutMs);
  }, []);

  const clearLeaveTimeout = useCallback((pending: PendingLeave) => {
    if (pending.timer !== null) {
      window.clearTimeout(pending.timer);
      pending.timer = null;
    }
  }, []);

  const sendLeaveFrame = useCallback((pending: PendingLeave) => {
    if (pending.sent) return;
    pending.sent = true;
    try {
      pending.socket.send(JSON.stringify({ type: ACTIONS.LEAVE }));
      armLeaveTimeout(pending, LEAVE_ACK_TIMEOUT_MS);
    } catch {
      clearLeaveTimeout(pending);
      if (pendingLeavesRef.current.get(pending.socket) === pending) {
        pendingLeavesRef.current.delete(pending.socket);
      }
      pending.socket.close();
      pending.resolve(false);
    }
  }, [armLeaveTimeout, clearLeaveTimeout]);

  useEffect(() => {
    onIDAssignedRef.current = onIDAssigned;
  }, [onIDAssigned]);

  useEffect(() => {
    prevIdRef.current = prevId || '';
  }, [prevId]);

  const connect = useCallback(() => {
    if (ws.current) return;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    const myGen = ++genRef.current;
    setConnectionGen(myGen);
    setWelcomedGen(null);
    setSnapshotGen(null);

    // A new connection target resets the handshake-failure bookkeeping.
    if (connectKeyRef.current !== connectionKey) {
      connectKeyRef.current = connectionKey;
      handshakeFailures.current = 0;
      setConnectionFailure(null);
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const defaultHost = window.location.hostname === 'localhost' ? 'localhost:8080' : window.location.host;
    const host = import.meta.env.VITE_WS_URL || `${protocol}//${defaultHost}`;
    const prevIdParam = prevIdRef.current ? `&prevId=${encodeURIComponent(prevIdRef.current)}` : '';
    const socket = new WebSocket(`${host}/ws?room=${encodeURIComponent(roomID)}&name=${encodeURIComponent(userName)}${prevIdParam}`);

    // A connection that closes without ever receiving WELCOME counts as
    // a failed handshake (e.g. the server rejected the upgrade with an
    // HTTP 400 — the browser only reports a generic 1006 close, so a bad
    // room link is indistinguishable from a transient outage). After
    // three consecutive failures the pill surfaces an error, but the
    // 3-second retry loop keeps running so a server that comes back is
    // still reachable; WELCOME clears the error.
    let welcomed = false;
    let gotSnapshot = false;

    socket.onopen = () => {
      if (myGen !== genRef.current) return;
      setConnected(true);
    };

    socket.onmessage = (event) => {
      const pendingLeave = pendingLeavesRef.current.get(socket);
      const isLeaveSocket = pendingLeave !== undefined;
      // Ignore stale-socket payloads before parsing unless this socket owns a
      // pending leave whose handshake/LEFT acknowledgement still matters.
      if (myGen !== genRef.current && !isLeaveSocket) return;
      const data = JSON.parse(event.data);
      if (data.type === MESSAGE_TYPES.LEFT && pendingLeave) {
        clearLeaveTimeout(pendingLeave);
        pendingLeavesRef.current.delete(socket);
        pendingLeave.resolve(true);
        return;
      }
      // Track handshake progress even on a superseded (paused) socket so a
      // pending leave can wait until the server has registered it before
      // sending LEAVE without updating UI state for the old connection.
      if (data.type === MESSAGE_TYPES.WELCOME) {
        welcomed = true;
      } else if (data.type === MESSAGE_TYPES.STATE) {
        gotSnapshot = true;
      }
      if (myGen !== genRef.current) {
        if (isLeaveSocket && pendingLeave) {
          if (data.type === MESSAGE_TYPES.WELCOME) {
            // Remember the ID assigned to the paused socket without running
            // the UI-facing assignment side effects: if LEAVE is not
            // acknowledged, resumeRoom falls back to evicting this ID.
            onIDAssignedRef.current?.(data.id, true);
          }
          if (welcomed && gotSnapshot) {
            sendLeaveFrame(pendingLeave);
          }
        }
        return;
      }
      if (data.type === MESSAGE_TYPES.STATE) {
        setState(data);
        setSnapshotGen(myGen);
      } else if (data.type === MESSAGE_TYPES.WELCOME) {
        handshakeFailures.current = 0;
        setConnectionFailure(null);
        setWelcomedGen(myGen);
        onIDAssignedRef.current?.(data.id);
      }
      if (welcomed && gotSnapshot) {
        readySocketRef.current = socket;
        if (isLeaveSocket && pendingLeave) {
          sendLeaveFrame(pendingLeave);
        }
      }
    };

    socket.onclose = () => {
      const pendingLeave = pendingLeavesRef.current.get(socket);
      if (pendingLeave) {
        clearLeaveTimeout(pendingLeave);
        pendingLeavesRef.current.delete(socket);
        // The socket closed without a LEFT acknowledgement (for example a
        // proxy timeout or network drop), so removal was not confirmed.
        pendingLeave.resolve(false);
      }
      if (readySocketRef.current === socket) readySocketRef.current = null;
      if (myGen !== genRef.current) return;
      setConnected(false);
      setConnectionGen(null);
      setWelcomedGen(null);
      setSnapshotGen(null);
      ws.current = null;
      if (!welcomed) {
        handshakeFailures.current++;
        if (handshakeFailures.current >= 3) {
          setConnectionFailure({
            key: connectionKey,
            message: 'Could not reach the room — the link may be invalid or outdated.'
          });
        }
      }
      reconnectTimeoutRef.current = window.setTimeout(() => connectRef.current(), 3000);
    };

    ws.current = socket;
  }, [roomID, userName, connectionKey, sendLeaveFrame, clearLeaveTimeout]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    const pendingLeaves = pendingLeavesRef.current;
    if (roomID && userName) {
      connect();
    }
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- genRef is a plain generation counter, not a rendered node; the cleanup must read (and persist) the live value, so the rule's suggested copy would be wrong here.
      genRef.current++;
      // A deliberate LEAVE owns closing its socket: wait for the server to
      // process the removal and close the connection instead of racing the
      // acknowledgement with a client-side close. Pending leaves for other
      // (already superseded) sockets must not prevent closing the current one.
      if (!ws.current || !pendingLeaves.has(ws.current)) {
        ws.current?.close();
      }
      if (readySocketRef.current === ws.current) readySocketRef.current = null;
      ws.current = null;
      setConnected(false);
      setConnectionGen(null);
      setWelcomedGen(null);
      setSnapshotGen(null);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [roomID, userName, connect]);

  // On unmount there is nothing left to acknowledge: clear every pending
  // leave timer and close its socket instead of leaving a deliberate leave
  // (and its bounded handshake/ack timeout) running after the hook is gone.
  useEffect(() => {
    const pendingLeaves = pendingLeavesRef.current;
    return () => {
      for (const pending of Array.from(pendingLeaves.values())) {
        clearLeaveTimeout(pending);
        pendingLeaves.delete(pending.socket);
        pending.socket.close();
        pending.resolve(false);
      }
    };
  }, [clearLeaveTimeout]);

  // Ready means the socket is open, this connection has been welcomed (so the
  // server-assigned ID matches the live participant), and its first snapshot
  // has arrived (so `state` is not left over from a previous connection).
  // Comparing generations rejects a stale WELCOME or snapshot from any
  // previous connection, including a reconnect to the same room/name.
  const ready =
    connected &&
    connectionGen !== null &&
    welcomedGen === connectionGen &&
    snapshotGen === connectionGen;

  const sendAction = (type: string, payload: Record<string, unknown> = {}) => {
    // Acting before the current connection is ready would send an action based
    // on a stale participant identity or a retained snapshot from the previous
    // connection/room.
    if (!ready || ws.current?.readyState !== WebSocket.OPEN) return;
    ws.current.send(JSON.stringify({ type, ...payload }));
  };

  // Ask the server to remove this participant explicitly. If the socket is
  // open but has not completed WELCOME + first STATE yet, wait for that before
  // sending LEAVE so the request cannot beat room registration and be dropped.
  // Resolves true once the server sends LEFT after processing the removal, or
  // false when no open socket exists, the socket closes without LEFT, or the
  // acknowledgement times out.
  const leave = useCallback(() => {
    const socket = ws.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return Promise.resolve(false);
    }
    const existing = pendingLeavesRef.current.get(socket);
    if (existing) return existing.promise;

    let resolveLeave!: (acknowledged: boolean) => void;
    const promise = new Promise<boolean>((resolve) => {
      resolveLeave = resolve;
    });
    const pending: PendingLeave = {
      socket,
      resolve: resolveLeave,
      promise,
      timer: null,
      sent: false,
    };
    pendingLeavesRef.current.set(socket, pending);
    if (readySocketRef.current === socket) {
      sendLeaveFrame(pending);
    } else {
      // Wait for the handshake before sending LEAVE, but keep the pause
      // bounded if the server never completes it.
      armLeaveTimeout(pending, LEAVE_HANDSHAKE_TIMEOUT_MS);
    }
    return promise;
  }, [armLeaveTimeout, sendLeaveFrame]);

  return { state, connected, ready, connectionError, sendAction, leave };
};
