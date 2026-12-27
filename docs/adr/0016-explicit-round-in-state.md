# 0016. Explicit round identity in room state

**Status:** Proposed
**Date:** 2026-12-27

## Context

`STATE` is a full snapshot, so a reset that leaves the room empty and unrevealed can produce a snapshot identical to the previous one. The frontend inferred resets from vote counts dropping to zero or `reveal` flipping from true to false. That misses remote empty resets, can misfire on role or AFK changes, and required a local counter to reset round-scoped UI such as the card guide.

## Decision

Add a server-owned `round` counter to `RoomState`. It starts at `0` for a new room and increments only when an authorised `RESET` is applied, whether or not the rest of the state changes. Every snapshot carries the current value.

Clients scope round-local state by the pair (room ID, round). They compare values for equality; they do not infer rounds from other fields or advance the value locally. Round-scoped components use that identity as their React key, and local state such as the selected vote is stored with the identity it belongs to.

No server-to-client `RESET` message is added.

## Alternatives

- **Broadcast a transient `RESET` event:** clients could miss it or process it twice, and a reconnect after a missed reset would need separate recovery. It would also split reset semantics between events and snapshots.
- **Infer resets from snapshot differences:** inherently ambiguous when the resulting snapshot matches the previous one, and sensitive to unrelated transitions.
- **Let the client advance its own round counter:** local and remote resets diverge, and duplicate or missed changes cannot be reconciled.

## Consequences

- Resets, including empty and remote ones, are unambiguous and idempotent: repeated snapshots with the same round cause no UI reset.
- Reconnecting within a round preserves round-scoped UI; reconnecting after a missed reset observes the new round.
- The value is only meaningful within a room instance. Because rooms are in-memory, a server restart can reuse a room-and-round pair; an opaque token could remove that collision if it ever matters.
- `RESET` remains a client action with the same authorisation rules; rejected resets leave the round unchanged.

## References

- [Protocol reference](../reference/protocol.md)
- [ADR 0002](0002-full-state-broadcasts.md) — snapshots remain the sole synchronization mechanism
- [Frontend architecture](../architecture/frontend.md#round-identity)
