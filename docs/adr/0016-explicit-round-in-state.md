# 0016. Explicit round and room-instance identity in room state

**Status:** Proposed
**Date:** 2026-12-27

## Context

`STATE` is a full snapshot, so a reset that leaves the room empty and unrevealed can produce a snapshot identical to the previous one. The frontend inferred resets from vote counts dropping to zero or `reveal` flipping from true to false. That misses remote empty resets, can misfire on role or AFK changes, and required a local counter to reset round-scoped UI such as the card guide.

## Decision

Add a server-owned `round` counter to `RoomState`. It starts at `0` for a new room and increments only when an authorised `RESET` is applied, whether or not the rest of the state changes. Every snapshot carries the current value.

Also add a server-generated opaque `instance` token to `RoomState`, unique to each in-memory room object. Rooms are in-memory: an empty room is removed and recreated under the same room ID, and a server restart also starts fresh, so `(room ID, round)` alone can collide with an earlier room instance (for example a single-client room that reconnects after closing, reusing round `0`). The token changes whenever a new room instance is created, making the identity collision-free without adding persistent state.

Clients scope round-local state by the tuple (room ID, instance, round). They compare values for equality; they do not infer rounds from other fields or advance the value locally. Round-scoped components use that identity as their React key. The optimistic selected vote is additionally tied to the server-assigned client ID, because every WebSocket connection gets a fresh participant ID and the old connection's unregister removes its vote; without that component a reconnect within the same round would keep a highlight for a server-side vote that no longer exists.

`VOTE` actions carry the `instance` and `round` from the snapshot the player was looking at, and the server ignores votes whose identity does not match the current room. This prevents an in-flight vote from being applied to a new round or recreated room while the client's optimistic selection is still keyed to the old identity.

No server-to-client `RESET` message is added.

## Alternatives

- **Broadcast a transient `RESET` event:** clients could miss it or process it twice, and a reconnect after a missed reset would need separate recovery. It would also split reset semantics between events and snapshots.
- **Infer resets from snapshot differences:** inherently ambiguous when the resulting snapshot matches the previous one, and sensitive to unrelated transitions.
- **Let the client advance its own round counter:** local and remote resets diverge, and duplicate or missed changes cannot be reconciled.

## Consequences

- Resets, including empty and remote ones, are unambiguous and idempotent: repeated snapshots with the same round cause no UI reset.
- Reconnecting within a round (same room instance) preserves round-scoped UI such as the card guide, but clears the selected vote because the reconnect mints a new participant and the server drops the old participant's vote; reconnecting after a missed reset observes the new round; reconnecting to a recreated room observes a new instance and clears round-scoped state even when the room ID and round match.
- The instance token is regenerated on every room creation, so neither empty-room recreation nor a server restart can collide with an earlier room identity. The token is opaque to clients and adds a small fixed field to each snapshot.
- `RESET` remains a client action with the same authorisation rules; rejected resets leave the round unchanged.
- This supersedes the client-side reset heuristic enabled as a consequence of [ADR 0002](0002-full-state-broadcasts.md); the full-state broadcast decision itself is unchanged.

## References

- [Protocol reference](../reference/protocol.md)
- [ADR 0002](0002-full-state-broadcasts.md) — snapshots remain the sole synchronization mechanism
- [Frontend architecture](../architecture/frontend.md#round-identity)
