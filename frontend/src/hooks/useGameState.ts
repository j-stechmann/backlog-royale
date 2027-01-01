import { useState, useCallback, useRef } from 'react';
import { useBacklogRoyale } from './useBacklogRoyale';

export const useGameState = () => {
  const [roomID, setRoomID] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || '';
  });
  const [name, setName] = useState(() => {
    return localStorage.getItem('backlog_royale_name') || '';
  });
  const [userID, setUserID] = useState(() => {
    return localStorage.getItem('backlog_royale_id') || '';
  });
  const [isJoined, setIsJoined] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    const savedName = localStorage.getItem('backlog_royale_name');
    return !!(room && savedName);
  });
  const [selection, setSelection] = useState<{
    roundKey: string;
    userID: string;
    vote: string;
  } | null>(null);
  // The tutorial temporarily takes a joined user out of their room. While
  // paused, the room connection is closed (so the server removes the
  // participant) and no reconnect is attempted until resuming.
  const [roomPaused, setRoomPaused] = useState(false);
  // ID assigned by the current room connection's WELCOME. Unlike the initial
  // localStorage ID, this always belongs to this tab, so it can be evicted on
  // resume without disturbing another tab sharing the same browser storage.
  const lastWelcomedIDRef = useRef('');

  // Holds the previous server-assigned ID to evict, set only when
  // switching rooms or resuming from the tutorial. Sending the shared
  // localStorage ID on every connection would cause a second browser tab to
  // evict the first tab's live connection. Cleared once the new connection is
  // welcomed.
  const [prevIdToEvict, setPrevIdToEvict] = useState('');

  const handleIDAssigned = useCallback((id: string, fromSupersededSocket?: boolean) => {
    lastWelcomedIDRef.current = id;
    if (fromSupersededSocket) return;
    setUserID(id);
    localStorage.setItem('backlog_royale_id', id);
    setPrevIdToEvict('');
    // Every connection gets a fresh server-side participant, so a vote
    // selected under the previous ID no longer exists on the server.
    setSelection(null);
  }, []);

  const roomActive = isJoined && !roomPaused;
  const { state, connected, ready, connectionError, sendAction, leave } = useBacklogRoyale(
    roomActive ? roomID : '',
    roomActive ? name : '',
    handleIDAssigned,
    roomActive ? prevIdToEvict : ''
  );


  const roundKey = state ? `${state.id}:${state.instance}:${state.round}` : null;
  const selectedVote =
    selection &&
    selection.roundKey === roundKey &&
    selection.userID === userID
      ? selection.vote
      : null;

  const setSelectedVote = useCallback((vote: string | null) => {
    setSelection(
      vote === null || roundKey === null ? null : { roundKey, userID, vote }
    );
  }, [roundKey, userID]);

  // The tutorial pause asks the server to remove this participant with an
  // explicit LEAVE, and resume waits for that acknowledgement before opening a
  // fresh connection. A failed/unacknowledged leave falls back to evicting the
  // last server-assigned ID (never the shared localStorage ID).
  const leavePromiseRef = useRef<Promise<boolean> | null>(null);
  // Mirrors roomPaused synchronously so pauseRoom can tell a reopen while
  // already paused from the first pause, even before React commits.
  const roomPausedRef = useRef(false);
  // Incremented on every pause/resume so a stale leave promise from an
  // earlier pause/resume cycle cannot satisfy a later resume.
  const resumeTokenRef = useRef(0);

  const pauseRoom = useCallback(() => {
    // Clear any pending join-time shared ID so it cannot leak into the resume.
    resumeTokenRef.current++;
    setPrevIdToEvict('');
    // Reopening the tour while the first leave is still pending must keep
    // waiting on that same leave. The paused room has no current socket, so
    // calling leave() again would resolve false immediately and let the next
    // resume reconnect before the participant was removed.
    if (!roomPausedRef.current) {
      roomPausedRef.current = true;
      leavePromiseRef.current = leave();
    }
    setRoomPaused(true);
  }, [leave]);

  const resumeRoom = useCallback(() => {
    const pendingLeave = leavePromiseRef.current;
    if (!pendingLeave) {
      roomPausedRef.current = false;
      setRoomPaused(false);
      return;
    }
    const token = ++resumeTokenRef.current;
    pendingLeave.then((acknowledged) => {
      if (resumeTokenRef.current !== token) return;
      roomPausedRef.current = false;
      if (leavePromiseRef.current === pendingLeave) leavePromiseRef.current = null;
      setPrevIdToEvict(acknowledged ? '' : lastWelcomedIDRef.current);
      setRoomPaused(false);
    });
  }, []);

  const joinRoom = (newRoomID: string, newName: string) => {
    roomPausedRef.current = false;
    leavePromiseRef.current = null;
    resumeTokenRef.current++;
    setRoomPaused(false);
    lastWelcomedIDRef.current = '';
    setPrevIdToEvict(userID);
    setRoomID(newRoomID);
    setName(newName);
    localStorage.setItem('backlog_royale_name', newName);
    // Serialize without the fragment: a leftover #/imprint hash would
    // survive the pushState and re-show the legal page over the game.
    const url = new URL(window.location.href);
    url.searchParams.set('room', newRoomID);
    url.hash = '';
    window.history.pushState({}, '', url.pathname + url.search);
    setIsJoined(true);
  };

  return {
    roomID,
    name,
    userID,
    isJoined,
    selectedVote,
    setSelectedVote,
    roundKey: roundKey ?? '',
    state,
    connected,
    ready,
    connectionError,
    sendAction,
    joinRoom,
    pauseRoom,
    resumeRoom
  };
};
