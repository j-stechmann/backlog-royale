package main

import (
	"encoding/json"
	"log/slog"
	"sort"
	"strings"
	"sync"
)

var allowedVotes = map[string]bool{
	"1":  true,
	"2":  true,
	"3":  true,
	"5":  true,
	"8":  true,
	"13": true,
	"21": true,
	"?":  true,
	"A":  true,
}

type ActionMessage struct {
	Type     string `json:"type"`
	Vote     string `json:"vote,omitempty"`
	UserID   string `json:"userId,omitempty"`
	Instance string `json:"instance,omitempty"`
	Round    *int   `json:"round,omitempty"`
}

type ClientMessage struct {
	client  *Client
	payload []byte
}

type Room struct {
	ID           string
	clients      map[string]*Client // Changed from map[*Client]bool to map[string]*Client
	broadcast    chan ClientMessage
	register     chan *Client
	unregister   chan *Client
	evict        chan string
	hub          *Hub
	mu           sync.Mutex
	isRevealed   bool
	participants map[string]string // ID -> Vote
	dealerID     string
	round        int
	instance     string // opaque token distinguishing room instances with the same ID
}

func NewRoom(id string, hub *Hub) *Room {
	return &Room{
		ID:           id,
		clients:      make(map[string]*Client),
		broadcast:    make(chan ClientMessage, 64),
		register:     make(chan *Client, 16),
		unregister:   make(chan *Client, 64),
		evict:        make(chan string, 64),
		hub:          hub,
		participants: make(map[string]string),
		instance:     generateID(),
	}
}

type WelcomeMessage struct {
	Type string `json:"type"`
	ID   string `json:"id"`
}

type RoomState struct {
	Type     string `json:"type"`
	ID       string `json:"id"`
	Instance string `json:"instance"`
	Round    int    `json:"round"`
	Users    []User `json:"users"`
	Reveal   bool   `json:"reveal"`
	DealerID string `json:"dealerId"`
}

type User struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	HasVoted bool   `json:"hasVoted"`
	Vote     string `json:"vote,omitempty"`
	Role     string `json:"role"`
}

func (r *Room) Run() {
	slog.Info("Room started", "id", r.ID)
	for {
		select {
		case client := <-r.register:
			// If client with same ID already exists, close the old one
			if oldClient, ok := r.clients[client.ID]; ok {
				close(oldClient.send)
				if oldClient.conn != nil {
					oldClient.conn.Close()
				}
			}
			r.clients[client.ID] = client
			r.hub.Associate(client.ID, r)
			r.broadcastState()
		case client := <-r.unregister:
			if current, ok := r.clients[client.ID]; ok && current == client {
				delete(r.clients, client.ID)
				close(client.send)
				r.mu.Lock()
				delete(r.participants, client.ID)
				if r.dealerID == client.ID {
					r.dealerID = ""
				}
				r.mu.Unlock()
				r.hub.Disassociate(client.ID)
				r.broadcastState()
			}
		case clientID := <-r.evict:
			if client, ok := r.clients[clientID]; ok {
				delete(r.clients, clientID)
				close(client.send)
				if client.conn != nil {
					client.conn.Close()
				}
				r.mu.Lock()
				delete(r.participants, clientID)
				if r.dealerID == clientID {
					r.dealerID = ""
				}
				r.mu.Unlock()
				r.hub.Disassociate(clientID)
				r.broadcastState()
			}
		case message := <-r.broadcast:
			var action ActionMessage
			if err := json.Unmarshal(message.payload, &action); err != nil {
				slog.Warn("failed to unmarshal action", "error", err)
				continue
			}

			r.handleAction(action, message.client)
		}

		if len(r.clients) == 0 {
			if !r.hub.CloseRoomIfEmpty(r) {
				continue
			}
			slog.Info("Room closing", "id", r.ID)
			return
		}
	}
}

func (r *Room) handleAction(action ActionMessage, client *Client) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if client.left {
		return
	}

	slog.Debug("Handling action", "room", r.ID, "type", action.Type, "user", client.name, "id", client.ID)

	switch action.Type {
	case ActionVote:
		r.handleVote(client, action)
	case ActionReveal:
		r.handleReveal(client)
	case ActionReset:
		r.handleReset(client)
	case ActionToggleRole:
		r.handleToggleRole(client)
	case ActionToggleAFK:
		r.handleToggleAFK(client, action.UserID)
	case ActionLeave:
		r.handleLeave(client)
	}
	r.broadcastStateLocked()
}

func (r *Room) handleVote(client *Client, action ActionMessage) {
	if client.role != RolePlayer || !allowedVotes[action.Vote] {
		return
	}
	if action.Instance != r.instance || action.Round == nil || *action.Round != r.round {
		return
	}
	r.participants[client.ID] = action.Vote
}

func (r *Room) handleReveal(client *Client) {
	if client.ID == r.dealerID || (r.dealerID == "" && client.role == RolePlayer) {
		r.isRevealed = true
	}
}

func (r *Room) handleReset(client *Client) {
	if client.ID == r.dealerID || (r.dealerID == "" && client.role == RolePlayer) {
		r.isRevealed = false
		r.round++
		for k := range r.participants {
			r.participants[k] = ""
		}
	}
}

func (r *Room) handleToggleRole(client *Client) {
	if client.role == RoleDealer {
		client.role = RolePlayer
		r.dealerID = ""
	} else {
		if r.dealerID != "" {
			if oldDealer, ok := r.clients[r.dealerID]; ok {
				oldDealer.role = RolePlayer
			}
		}
		client.role = RoleDealer
		r.dealerID = client.ID
		delete(r.participants, client.ID)
	}
}

func (r *Room) handleLeave(client *Client) {
	current, ok := r.clients[client.ID]
	if !ok || current != client {
		return
	}
	client.left = true
	delete(r.clients, client.ID)
	delete(r.participants, client.ID)
	if r.dealerID == client.ID {
		r.dealerID = ""
	}
	r.hub.Disassociate(client.ID)

	// Acknowledge the removal before closing the socket. The close itself is
	// not proof that LEAVE was processed (proxies and networks can close a
	// socket independently), so the client waits for this explicit LEFT frame.
	if ack, err := json.Marshal(struct {
		Type string `json:"type"`
	}{Type: MessageTypeLeft}); err == nil {
		select {
		case client.send <- ack:
		default:
			slog.Warn("leave acknowledgement dropped, send buffer full", "client", client.name, "id", client.ID)
		}
	}
	close(client.send)
}

func (r *Room) handleToggleAFK(client *Client, targetID string) {
	target := client
	if targetID != "" && client.ID == r.dealerID {
		if t, ok := r.clients[targetID]; ok {
			target = t
		}
	}

	if target.role == RoleAFK {
		// Only allow un-AFKing if the user is doing it for themselves
		if client.ID != target.ID {
			return
		}
		target.role = RolePlayer
	} else {
		if target.role == RoleDealer {
			r.dealerID = ""
		}
		target.role = RoleAFK
		delete(r.participants, target.ID)
	}
}

func (r *Room) broadcastState() {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.broadcastStateLocked()
}

func (r *Room) broadcastStateLocked() {
	var users []User
	for _, client := range r.clients {
		vote := r.participants[client.ID]
		users = append(users, User{
			ID:       client.ID,
			Name:     client.name,
			HasVoted: vote != "",
			Vote:     r.getVisibleVote(vote),
			Role:     client.role,
		})
	}

	sort.Slice(users, func(i, j int) bool {
		return strings.ToLower(users[i].Name) < strings.ToLower(users[j].Name)
	})

	state := RoomState{
		Type:     MessageTypeState,
		ID:       r.ID,
		Instance: r.instance,
		Round:    r.round,
		Users:    users,
		Reveal:   r.isRevealed,
		DealerID: r.dealerID,
	}

	data, err := json.Marshal(state)
	if err != nil {
		slog.Error("failed to marshal state", "error", err)
		return
	}

	for id, client := range r.clients {
		select {
		case client.send <- data:
		default:
			close(client.send)
			delete(r.clients, id)
			r.hub.Disassociate(id)
		}
	}
}

func (r *Room) getVisibleVote(vote string) string {
	if r.isRevealed {
		return vote
	}
	return ""
}
