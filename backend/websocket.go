package main

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type WSIn struct {
	Type string `json:"type"`
	Col  int    `json:"col,omitempty"`
}

type WSOut struct {
	Type       string    `json:"type"`
	State      GameState `json:"state"`
	AIThinking bool      `json:"aiThinking"`
}

type Session struct {
	mu         sync.Mutex
	game       *Game
	bot        *Bot
	conn       *websocket.Conn
	aiThinking bool
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func registerRoutes(mux *http.ServeMux) {
	mux.HandleFunc("/ws", wsHandler)
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})
}

func wsHandler(w http.ResponseWriter, r *http.Request) {
	c, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("ws upgrade error: %v", err)
		return
	}
	defer c.Close()

	s := &Session{
		game: NewGame(),
		bot:  NewBot(),
		conn: c,
	}

	_ = s.sendStateLocked("connected")

	for {
		_, msg, err := c.ReadMessage()
		if err != nil {
			log.Printf("ws read error: %v", err)
			return
		}

		var in WSIn
		if err := json.Unmarshal(msg, &in); err != nil {
			_ = s.sendStateLocked("bad message")
			continue
		}

		s.handleMessage(in)
	}
}

func (s *Session) handleMessage(in WSIn) {
	s.mu.Lock()
	defer s.mu.Unlock()

	switch in.Type {
	case "new_game":
		s.game.Reset()
		s.aiThinking = false
		_ = s.sendStateLocked("new game")
	case "player_move":
		if s.aiThinking {
			_ = s.sendStateLocked("ai thinking")
			return
		}
		if s.game.currentTurn != Player1 {
			_ = s.sendStateLocked("not your turn")
			return
		}
		_, err := s.game.Drop(in.Col, Player1)
		if err != nil {
			_ = s.sendStateLocked(err.Error())
			return
		}
		_ = s.sendStateLocked("")

		if s.game.IsTerminal() {
			return
		}

		s.aiThinking = true
		_ = s.sendStateLocked("ai thinking")

		go s.makeAIMove()
	default:
		_ = s.sendStateLocked("unknown message")
	}
}

func (s *Session) makeAIMove() {
	// Human-like delay
	time.Sleep(650 * time.Millisecond)

	s.mu.Lock()
	defer s.mu.Unlock()

	if s.game.IsTerminal() {
		s.aiThinking = false
		_ = s.sendStateLocked("")
		return
	}
	if s.game.currentTurn != Player2 {
		s.aiThinking = false
		_ = s.sendStateLocked("")
		return
	}

	col := s.bot.ChooseMove(s.game, Player2)
	if col >= 0 {
		_, _ = s.game.Drop(col, Player2)
	}

	s.aiThinking = false
	_ = s.sendStateLocked("")
}

func (s *Session) sendStateLocked(message string) error {
	out := WSOut{
		Type:       "state",
		State:      s.game.ToState(message),
		AIThinking: s.aiThinking,
	}
	b, _ := json.Marshal(out)
	return s.conn.WriteMessage(websocket.TextMessage, b)
}
