import { useState, useCallback } from 'react';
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
  const [selection, setSelection] = useState<{ roundKey: string; vote: string } | null>(null);

  // Holds the previous server-assigned ID to evict, set only when
  // switching rooms. Sending the shared localStorage ID on every
  // connection would cause a second browser tab to evict the first
  // tab's live connection. Cleared once the new connection is welcomed.
  const [prevIdToEvict, setPrevIdToEvict] = useState('');

  const handleIDAssigned = useCallback((id: string) => {
    setUserID(id);
    localStorage.setItem('backlog_royale_id', id);
    setPrevIdToEvict('');
  }, []);

  const { state, connected, connectionError, sendAction } = useBacklogRoyale(
    isJoined ? roomID : '', 
    isJoined ? name : '', 
    handleIDAssigned,
    isJoined ? prevIdToEvict : ''
  );


  const roundKey = state ? `${state.id}:${state.instance}:${state.round}` : null;
  const selectedVote =
    selection && selection.roundKey === roundKey ? selection.vote : null;

  const setSelectedVote = useCallback((vote: string | null) => {
    setSelection(vote === null || roundKey === null ? null : { roundKey, vote });
  }, [roundKey]);

  const joinRoom = (newRoomID: string, newName: string) => {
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
    connectionError,
    sendAction,
    joinRoom
  };
};
