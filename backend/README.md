# Backlog Royale - Backend

The Go-based backend for Backlog Royale. It manages WebSocket connections, rooms, and real-time state broadcasting.

## 🏗️ Architecture

The server uses a Hub-and-Spoke model:
- **Hub**: Manages all active rooms.
- **Room**: A goroutine-backed session for a specific group of users.
- **Client**: A WebSocket connection wrapper.

For a more detailed overview, see the [architecture documentation](../docs/architecture/backend.md) and the [documentation map](../docs/README.md).

## 🚀 Getting Started

### Prerequisites
- Go 1.27 or higher

### Running Locally
1. Install dependencies:
   ```bash
   go mod download
   ```
2. Run the server:
   ```bash
   go run .
   ```
The server will be available at `http://localhost:8080`.

### Running Tests
```bash
go test -v ./...
```

## ⚙️ Configuration

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Server port |
| `ALLOWED_ORIGIN` | `*` | CORS restricted origin |

The WebSocket endpoint is `/ws`.

### Connection Parameters
- `room`: (Required) The unique ID of the room to join.
- `name`: (Required) The name of the user joining.
- `prevId`: (Optional) The server-assigned ID from a previous connection. The server will evict that client from any room it's still in, ensuring clean room transitions. Clients should send this when switching rooms, or as a fallback when an explicit `LEAVE` could not be acknowledged — sending it on every connection (e.g. from the shared localStorage ID) causes additional tabs of the same room to evict each other.

Example: `ws://localhost:8080/ws?room=my-room&name=Alice&prevId=abc123`

### Actions (Client -> Server)

Messages should be sent as JSON.

| Action | Payload | Description |
| :--- | :--- | :--- |
| `VOTE` | `{ "vote": "string", "instance": "string", "round": 0 }` | Casts a vote if it is from the room's current `instance` and `round`; stale round or instance votes are ignored. |
| `REVEAL` | `none` | Reveals all votes in the room. Authorized for the dealer, or for any non-AFK player when no dealer is present. |
| `RESET` | `none` | Resets the room for a new round and increments the room's `round` counter. Authorized for the dealer, or for any non-AFK player when no dealer is present. |
| `LEAVE` | `none` | Removes the calling participant from the room (clearing their vote and dealer seat), broadcasts the updated state to remaining clients, sends a `LEFT` acknowledgement, and closes the connection. |

### Events (Server -> Client)

| Event | Description |
| :--- | :--- |
| `WELCOME` | The server-assigned participant ID for the new connection (`{ "type": "WELCOME", "id": "..." }`). |
| `STATE` | The current state of the room, including its `instance` token and current `round`, sent after every change. |
| `LEFT` | Acknowledgement sent to a leaving client after its `LEAVE` action was processed, immediately before the server closes that socket. |

## 🛠️ Project Structure

- `main.go`: Server initialization and route handling.
- `hub.go`: Room management logic.
- `room.go`: Core game logic and broadcasting.
- `client.go`: WebSocket reader/writer loops.
