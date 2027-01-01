# 0020. Explicit LEAVE action for deliberate departures

**Status:** Proposed
**Date:** 2026-12-31
**Supersedes:** [0008 — Room eviction via per-room channel](0008-eviction-via-room-channel.md) (only the “`prevId` only on an actual room switch” clause; the room eviction mechanism remains in force)

## Context

Opening the tutorial from a live room needs to take the participant out of that room and bring them back when the tour closes. Relying only on the client closing its socket makes removal asynchronous: `readPump` enqueues `unregister` and closes the connection immediately, so a quick resume (or a dropped network) can reconnect while the old participant is still registered, producing a duplicate row or a ghost dealer seat.

Reusing `prevId` for this works, but overloads a room-switch ghost-eviction mechanism with a deliberate leave. It requires the frontend to remember the last welcomed server ID across a pause and resume, and blurs the rule that `prevId` is only for switching rooms.

## Decision

Add an explicit `LEAVE` client-to-server action for deliberate departures:

- The room event loop handles `LEAVE` like the other actions in `handleAction`: it removes the calling client from `clients`, deletes its vote, clears `dealerID` if it held the seat, and disassociates its ID from the hub index. It sends a `LEFT` acknowledgement to the leaving client, closes its send channel (letting `writePump` flush `LEFT` and close the socket), and broadcasts the updated `STATE` to the remaining clients. The room still tears down if it becomes empty.
- The frontend `useBacklogRoyale.leave()` sends `LEAVE` on a ready socket (waiting for `WELCOME` and the first `STATE` snapshot if the socket is open but still mid-handshake, so the action cannot race room registration and be dropped) and resolves `true` only when the server sends `LEFT` after processing the removal. A socket close without `LEFT` (for example a proxy timeout or network drop) resolves `false`, because a close alone does not prove the room processed `LEAVE`. While waiting, the effect cleanup does not race the server with a client-side `close()`, and the leaving socket's close does not schedule a reconnect.
- `useGameState.pauseRoom()` clears any pending join-time `prevId`, sends `LEAVE`, and pauses; `resumeRoom()` reconnects only after the leave acknowledgement. Resume sends no `prevId` on the acknowledged path. Reopening the tour while that leave is still pending keeps waiting on the same leave promise rather than issuing a second `LEAVE` from the paused (socket-less) state, and invalidates any earlier waiting resume.
- If no socket is open when the tutorial opens, or the leave acknowledgement times out (for example after a network interruption), resume falls back to sending the last server-assigned ID as `prevId` so a ghost participant is still evicted. The shared localStorage ID is never used for this, preserving multi-tab coexistence.

## Alternatives

- **Reuse `prevId` on every tutorial resume:** the previous approach; simpler backend, but conflates deliberate departure with ghost eviction and keeps server-ID bookkeeping in the pause path for the normal case.
- **Close the socket and rely on `unregister`:** no protocol change, but removal is asynchronous and the client cannot tell when it has happened; the immediate-resume race and network-drop ghost remain.
- **Keep the socket connected during the tour:** no identity churn, but the participant remains visible in the live room and can still hold a vote or the dealer seat.
- **Wait indefinitely for the server close event:** deterministic when the socket is healthy, but a dead connection can hang resume until the keepalive timeout.

## Consequences

- **Good:** deliberate leave is explicit and acknowledged; participants disappear immediately (modulo the leave acknowledgement) and rejoin with a fresh identity; `prevId` returns to being a room-switch/ghost-eviction fallback rather than the primary pause mechanism.
- **Bad / accepted:** adds one client action to the protocol and a small leave state machine in `useBacklogRoyale`; the unacknowledged-leave fallback still sends `prevId` in the failure path, so the frontend keeps the last-welcomed-ID reference for that case.
- **Compatibility:** older clients never send `LEAVE` and continue to leave via socket close/`unregister`. Against an older server that ignores the unknown action on the existing broadcast switch, the client waits for `LEFT` until `LEAVE_ACK_TIMEOUT_MS` (2 seconds) expires, then closes the leaving socket itself and falls back to the `prevId` eviction path on resume. The tour still opens immediately, but closing it may wait up to that timeout before rejoining the room.

## References

- `backend/constants.go`, `backend/room.go` (`handleLeave`), `backend/room_test.go`
- `frontend/src/constants.ts`, `frontend/src/hooks/useBacklogRoyale.ts` (`leave`), `frontend/src/hooks/useGameState.ts` (`pauseRoom`/`resumeRoom`)
- [Protocol reference](../reference/protocol.md)
- [ADR 0008 — Room eviction via per-room channel](0008-eviction-via-room-channel.md)
- [ADR 0018 — Client-side practice-table tutorial](0018-client-side-practice-table-tutorial.md)
