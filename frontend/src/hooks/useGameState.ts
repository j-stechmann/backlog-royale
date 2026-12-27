import { useState, useEffect, useRef, useCallback } from 'react';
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
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [roundKey, setRoundKey] = useState(0);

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


  const prevVotedCount = useRef(0);
  const prevReveal = useRef(false);

  useEffect(() => {
    if (state) {
      const votedCount = state.users.filter(u => u.hasVoted).length;
      const resetHappened = (votedCount === 0 && prevVotedCount.current > 0) || 
                           (prevReveal.current && !state.reveal);
      
      if (resetHappened) {
        setSelectedVote(null);
        setRoundKey((key) => key + 1);
      }
      
      prevVotedCount.current = votedCount;
      prevReveal.current = state.reveal;
    }
  }, [state]);

  const advanceRound = useCallback(() => setRoundKey((key) => key + 1), []);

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
    roundKey,
    advanceRound,
    state,
    connected,
    connectionError,
    sendAction,
    joinRoom
  };
};
