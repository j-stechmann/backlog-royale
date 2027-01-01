package main

import (
	"log/slog"
	"sync"
)

// Hub maintains the set of active rooms and a global index of client
// connections by ID. The index is used to evict a client's previous
// connection from any room when it reconnects (e.g. when switching
// rooms), ensuring clean room transitions even if the old WebSocket
// has not fully closed yet.
type Hub struct {
	rooms map[string]*Room
	mu    sync.RWMutex

	index map[string]*Room
	idxMu sync.Mutex
}

func NewHub() *Hub {
	return &Hub{
		rooms: make(map[string]*Room),
		index: make(map[string]*Room),
	}
}

// RegisterClient looks up or creates the room for id, assigns it to client,
// and queues client on the room's register channel. The lookup, creation, and
// queueing happen under the hub lock so they are serialized with
// CloseRoomIfEmpty: a room cannot be removed while a registration for it has
// already been accepted, and a registration cannot be queued to a room whose
// Run goroutine has already exited. Returns false if the register channel is
// full so the caller can close the just-upgraded connection.
func (h *Hub) RegisterClient(id string, client *Client) bool {
	h.mu.Lock()
	defer h.mu.Unlock()

	room, ok := h.rooms[id]
	if !ok {
		slog.Info("Creating new room", "id", id)
		room = NewRoom(id, h)
		h.rooms[id] = room
		go room.Run()
	}

	client.room = room
	select {
	case room.register <- client:
		return true
	default:
		return false
	}
}

// CloseRoomIfEmpty removes room from the registry and reports whether its
// Run goroutine may exit. Called only by the room's own event loop when it
// has no clients. Holding the hub lock makes this check mutually exclusive
// with RegisterClient's queueing, so if a client registration was accepted
// for this room while it had zero clients, CloseRoomIfEmpty returns false and
// the event loop continues to process that registration instead of exiting
// and stranding the new connection. A room that was never registered in the
// hub (for example one created directly by a test) still exits once empty.
func (h *Hub) CloseRoomIfEmpty(room *Room) bool {
	h.mu.Lock()
	defer h.mu.Unlock()

	if current, ok := h.rooms[room.ID]; ok && current == room {
		if len(room.register) > 0 {
			return false
		}
		slog.Info("Removing room", "id", room.ID)
		delete(h.rooms, room.ID)
		return true
	}
	return len(room.register) == 0
}

// Associate records that a client with the given ID currently belongs
// to room. Called from the Room.register handler.
func (h *Hub) Associate(id string, room *Room) {
	h.idxMu.Lock()
	h.index[id] = room
	h.idxMu.Unlock()
}

// Disassociate removes a client ID from the global index. Called
// whenever a client is removed from a room (unregister, evict, or the
// broadcastStateLocked slow-client default path).
func (h *Hub) Disassociate(id string) {
	h.idxMu.Lock()
	delete(h.index, id)
	h.idxMu.Unlock()
}

// EvictClient removes the client with the given ID from whichever room
// it is currently in (if any). The actual removal is performed by the
// owning Room's Run goroutine via its evict channel, so no cross-
// goroutine mutation of r.clients occurs. The send is non-blocking so
// that EvictClient never waits on a room that may be busy or exiting.
func (h *Hub) EvictClient(id string) {
	h.idxMu.Lock()
	room, ok := h.index[id]
	h.idxMu.Unlock()

	if !ok {
		return
	}

	select {
	case room.evict <- id:
	default:
		slog.Warn("evict channel full, dropping eviction", "client", id, "room", room.ID)
	}
}
