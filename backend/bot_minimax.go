package main

import (
	"math"
	"math/rand"
	"time"
)

type Bot struct {
	MaxDepth int
}

func NewBot() *Bot {
	return &Bot{MaxDepth: 4}
}

func (b *Bot) ChooseMove(g *Game, botPlayer int) int {
	moves := g.ValidMoves()
	if len(moves) == 0 {
		return -1
	}

	// Prefer center in ties
	ordered := orderMovesByCenter(moves)

	bestMove := ordered[0]
	bestScore := math.Inf(-1)
	alpha := math.Inf(-1)
	beta := math.Inf(1)

	for _, col := range ordered {
		cg := g.Clone()
		_, err := cg.Drop(col, cg.currentTurn)
		if err != nil {
			continue
		}
		score := b.minimax(cg, b.MaxDepth-1, alpha, beta, false, botPlayer)
		if score > bestScore {
			bestScore = score
			bestMove = col
		}
		if score > alpha {
			alpha = score
		}
	}

	// Small randomness for equal-ish scores to feel less robotic
	rand.Seed(time.Now().UnixNano())
	if rand.Float64() < 0.08 {
		return ordered[rand.Intn(len(ordered))]
	}

	return bestMove
}

func (b *Bot) minimax(g *Game, depth int, alpha float64, beta float64, maximizing bool, botPlayer int) float64 {
	if depth == 0 || g.IsTerminal() {
		return evaluate(g, botPlayer)
	}

	moves := orderMovesByCenter(g.ValidMoves())
	if maximizing {
		val := math.Inf(-1)
		for _, col := range moves {
			cg := g.Clone()
			_, err := cg.Drop(col, cg.currentTurn)
			if err != nil {
				continue
			}
			s := b.minimax(cg, depth-1, alpha, beta, false, botPlayer)
			if s > val {
				val = s
			}
			if val > alpha {
				alpha = val
			}
			if alpha >= beta {
				break
			}
		}
		return val
	}

	val := math.Inf(1)
	for _, col := range moves {
		cg := g.Clone()
		_, err := cg.Drop(col, cg.currentTurn)
		if err != nil {
			continue
		}
		s := b.minimax(cg, depth-1, alpha, beta, true, botPlayer)
		if s < val {
			val = s
		}
		if val < beta {
			beta = val
		}
		if alpha >= beta {
			break
		}
	}
	return val
}

func orderMovesByCenter(moves []int) []int {
	center := Cols / 2
	out := make([]int, len(moves))
	copy(out, moves)
	// simple insertion sort by distance to center
	for i := 1; i < len(out); i++ {
		j := i
		for j > 0 {
			d1 := absInt(out[j] - center)
			d2 := absInt(out[j-1] - center)
			if d1 >= d2 {
				break
			}
			out[j], out[j-1] = out[j-1], out[j]
			j--
		}
	}
	return out
}

func evaluate(g *Game, botPlayer int) float64 {
	if g.status == StatusWin {
		if g.winner == botPlayer {
			return 1_000_000
		}
		return -1_000_000
	}
	if g.status == StatusDraw {
		return 0
	}

	opp := Player1
	if botPlayer == Player1 {
		opp = Player2
	}

	score := 0.0

	// Center preference
	centerCol := Cols / 2
	centerCountBot := 0
	centerCountOpp := 0
	for r := 0; r < Rows; r++ {
		if g.board[r][centerCol] == botPlayer {
			centerCountBot++
		}
		if g.board[r][centerCol] == opp {
			centerCountOpp++
		}
	}
	score += float64(centerCountBot*6 - centerCountOpp*6)

	// Window scoring
	for r := 0; r < Rows; r++ {
		for c := 0; c <= Cols-4; c++ {
			score += scoreWindow([4]int{g.board[r][c], g.board[r][c+1], g.board[r][c+2], g.board[r][c+3]}, botPlayer)
		}
	}
	for c := 0; c < Cols; c++ {
		for r := 0; r <= Rows-4; r++ {
			score += scoreWindow([4]int{g.board[r][c], g.board[r+1][c], g.board[r+2][c], g.board[r+3][c]}, botPlayer)
		}
	}
	for r := 0; r <= Rows-4; r++ {
		for c := 0; c <= Cols-4; c++ {
			score += scoreWindow([4]int{g.board[r][c], g.board[r+1][c+1], g.board[r+2][c+2], g.board[r+3][c+3]}, botPlayer)
		}
	}
	for r := 3; r < Rows; r++ {
		for c := 0; c <= Cols-4; c++ {
			score += scoreWindow([4]int{g.board[r][c], g.board[r-1][c+1], g.board[r-2][c+2], g.board[r-3][c+3]}, botPlayer)
		}
	}

	return score
}

func scoreWindow(w [4]int, botPlayer int) float64 {
	opp := Player1
	if botPlayer == Player1 {
		opp = Player2
	}

	b, o, e := 0, 0, 0
	for _, v := range w {
		switch v {
		case botPlayer:
			b++
		case opp:
			o++
		default:
			e++
		}
	}

	// Favor winning / threats, strongly penalize opponent threats
	if b == 4 {
		return 10_000
	}
	if b == 3 && e == 1 {
		return 120
	}
	if b == 2 && e == 2 {
		return 12
	}
	if o == 3 && e == 1 {
		return -140
	}
	if o == 4 {
		return -10_000
	}
	return 0
}

func absInt(x int) int {
	if x < 0 {
		return -x
	}
	return x
}
