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

export const useBacklogRoyale = (
  roomID: string,
  userName: string,
  onIDAssigned?: (id: string) => void,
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
  const leavingRef = useRef<{
    socket: WebSocket;
    resolve: (acknowledged: boolean) => void;
    timer: number;
  } | null>(null);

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

    socket.onopen = () => {
      if (myGen !== genRef.current) return;
      setConnected(true);
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const pendingLeave = leavingRef.current;
      if (
        data.type === MESSAGE_TYPES.LEFT &&
        pendingLeave &&
        pendingLeave.socket === socket
      ) {
        window.clearTimeout(pendingLeave.timer);
        leavingRef.current = null;
        pendingLeave.resolve(true);
        return;
      }
      if (myGen !== genRef.current) return;
      if (data.type === MESSAGE_TYPES.STATE) {
        setState(data);
        setSnapshotGen(myGen);
      } else if (data.type === MESSAGE_TYPES.WELCOME) {
        welcomed = true;
        handshakeFailures.current = 0;
        setConnectionFailure(null);
        setWelcomedGen(myGen);
        onIDAssignedRef.current?.(data.id);
      }
    };

    socket.onclose = () => {
      const pendingLeave = leavingRef.current;
      if (pendingLeave && pendingLeave.socket === socket) {
        window.clearTimeout(pendingLeave.timer);
        leavingRef.current = null;
        // The socket closed without a LEFT acknowledgement (for example a
        // proxy timeout or network drop), so removal was not confirmed.
        pendingLeave.resolve(false);
      }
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
  }, [roomID, userName, connectionKey]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    if (roomID && userName) {
      connect();
    }
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- genRef is a plain generation counter, not a rendered node; the cleanup must read (and persist) the live value, so the rule's suggested copy would be wrong here.
      genRef.current++;
      // A deliberate LEAVE owns closing its socket: wait for the server to
      // process the removal and close the connection instead of racing the
      // acknowledgement with a client-side close.
      if (leavingRef.current?.socket !== ws.current) {
        ws.current?.close();
      }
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

  // Ask the server to remove this participant explicitly. Resolves true once
  // the server sends LEFT after processing the removal, or false when no open
  // socket exists, the socket closes without LEFT, or the acknowledgement
  // times out.
  const leave = useCallback(() => {
    const socket = ws.current;
    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN ||
      leavingRef.current !== null
    ) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      const timer = window.setTimeout(() => {
        const pending = leavingRef.current;
        if (!pending || pending.socket !== socket) return;
        leavingRef.current = null;
        socket.close();
        pending.resolve(false);
      }, LEAVE_ACK_TIMEOUT_MS);
      leavingRef.current = { socket, resolve, timer };
      try {
        socket.send(JSON.stringify({ type: ACTIONS.LEAVE }));
      } catch {
        window.clearTimeout(timer);
        leavingRef.current = null;
        resolve(false);
      }
    });
  }, []);

  return { state, connected, ready, connectionError, sendAction, leave };
};
