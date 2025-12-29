# NeoSapien: Quantum Grid

A futuristic Connect-4 inspired strategy game with a 3D cyber board (Three.js) and a Go WebSocket backend featuring a depth-4 Minimax AI (alpha-beta pruning).

## Project Structure

- `backend/` Go WebSocket server + game engine + minimax bot
- `frontend/` React + Vite + Three.js UI (3D board, cursor/touch parallax, neon theme)

## Run (Local)

### Backend

```bash
cd backend
go mod tidy
go run .
```

Backend runs on:

- `http://localhost:8080/health`
- WebSocket: `ws://localhost:8080/ws`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on:

- `http://localhost:5173`

## Controls

- Desktop: move cursor over the board to highlight a column, click to drop.
- Mobile: tap a column to drop.

## Notes

- The frontend connects to the backend via `ws://<host>:8080/ws`.
- AI is Player 2 (magenta) and uses Minimax depth 4 with alpha-beta pruning.
