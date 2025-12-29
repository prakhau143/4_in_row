package main

import (
	"errors"
)

const (
	Rows    = 6
	Cols    = 7
	Player1 = 1
	Player2 = 2
)

type GameStatus string

const (
	StatusWaiting    GameStatus = "waiting"
	StatusInProgress GameStatus = "in_progress"
	StatusWin        GameStatus = "win"
	StatusDraw       GameStatus = "draw"
)

type Move struct {
	Row    int `json:"row"`
	Col    int `json:"col"`
	Player int `json:"player"`
}

type GameState struct {
	Board       [][]int     `json:"board"`
	CurrentTurn int         `json:"currentTurn"`
	Status      GameStatus  `json:"status"`
	Winner      int         `json:"winner"`
	LastMove    *Move       `json:"lastMove,omitempty"`
	Message     string      `json:"message,omitempty"`
}

type Game struct {
	board       [Rows][Cols]int
	currentTurn int
	status      GameStatus
	winner      int
	lastMove    *Move
}

func NewGame() *Game {
	g := &Game{}
	g.Reset()
	return g
}

func (g *Game) Reset() {
	g.board = [Rows][Cols]int{}
	g.currentTurn = Player1
	g.status = StatusInProgress
	g.winner = 0
	g.lastMove = nil
}

func (g *Game) Clone() *Game {
	ng := &Game{}
	ng.board = g.board
	ng.currentTurn = g.currentTurn
	ng.status = g.status
	ng.winner = g.winner
	if g.lastMove != nil {
		mv := *g.lastMove
		ng.lastMove = &mv
	}
	return ng
}

func (g *Game) Board2D() [][]int {
	out := make([][]int, Rows)
	for r := 0; r < Rows; r++ {
		out[r] = make([]int, Cols)
		for c := 0; c < Cols; c++ {
			out[r][c] = g.board[r][c]
		}
	}
	return out
}

func (g *Game) ToState(message string) GameState {
	st := GameState{
		Board:       g.Board2D(),
		CurrentTurn: g.currentTurn,
		Status:      g.status,
		Winner:      g.winner,
		LastMove:    g.lastMove,
		Message:     message,
	}
	return st
}

func (g *Game) IsTerminal() bool {
	return g.status == StatusWin || g.status == StatusDraw
}

func (g *Game) ValidMoves() []int {
	moves := make([]int, 0, Cols)
	for c := 0; c < Cols; c++ {
		if g.board[0][c] == 0 {
			moves = append(moves, c)
		}
	}
	return moves
}

func (g *Game) Drop(col int, player int) (*Move, error) {
	if g.status != StatusInProgress {
		return nil, errors.New("game not in progress")
	}
	if col < 0 || col >= Cols {
		return nil, errors.New("invalid column")
	}
	if player != g.currentTurn {
		return nil, errors.New("not your turn")
	}
	row := -1
	for r := Rows - 1; r >= 0; r-- {
		if g.board[r][col] == 0 {
			row = r
			break
		}
	}
	if row == -1 {
		return nil, errors.New("column full")
	}

	g.board[row][col] = player
	mv := &Move{Row: row, Col: col, Player: player}
	g.lastMove = mv

	if checkWin(&g.board, player) {
		g.status = StatusWin
		g.winner = player
		return mv, nil
	}
	if len(g.ValidMoves()) == 0 {
		g.status = StatusDraw
		g.winner = 0
		return mv, nil
	}

	if g.currentTurn == Player1 {
		g.currentTurn = Player2
	} else {
		g.currentTurn = Player1
	}
	return mv, nil
}

func checkWin(b *[Rows][Cols]int, player int) bool {
	// Horizontal
	for r := 0; r < Rows; r++ {
		for c := 0; c <= Cols-4; c++ {
			if b[r][c] == player && b[r][c+1] == player && b[r][c+2] == player && b[r][c+3] == player {
				return true
			}
		}
	}
	// Vertical
	for c := 0; c < Cols; c++ {
		for r := 0; r <= Rows-4; r++ {
			if b[r][c] == player && b[r+1][c] == player && b[r+2][c] == player && b[r+3][c] == player {
				return true
			}
		}
	}
	// Diagonal down-right
	for r := 0; r <= Rows-4; r++ {
		for c := 0; c <= Cols-4; c++ {
			if b[r][c] == player && b[r+1][c+1] == player && b[r+2][c+2] == player && b[r+3][c+3] == player {
				return true
			}
		}
	}
	// Diagonal up-right
	for r := 3; r < Rows; r++ {
		for c := 0; c <= Cols-4; c++ {
			if b[r][c] == player && b[r-1][c+1] == player && b[r-2][c+2] == player && b[r-3][c+3] == player {
				return true
			}
		}
	}
	return false
}
