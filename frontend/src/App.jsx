import { useEffect, useMemo, useRef, useState } from 'react'
import Background3D from './components/Background3D.jsx'
import Board2D from './components/Board2D.jsx'
import HUD from './components/HUD.jsx'
import useCursorEffect from './hooks/useCursorEffect.js'

const ROWS = 6
const COLS = 7

function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 0))
}

export default function App() {
  const { normalized } = useCursorEffect()

  const [difficulty, setDifficulty] = useState('hard')

  const [stats, setStats] = useState(() => {
    try {
      const raw = localStorage.getItem('neosapien_stats_v1')
      if (raw) return JSON.parse(raw)
    } catch {
      // ignore
    }
    return {
      user: { win: 0, loss: 0, draw: 0 },
      ai: { win: 0, loss: 0, draw: 0 },
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('neosapien_stats_v1', JSON.stringify(stats))
    } catch {
      // ignore
    }
  }, [stats])

  const [wsState, setWsState] = useState({
    connected: false,
    aiThinking: false,
    state: {
      board: emptyBoard(),
      currentTurn: 1,
      status: 'waiting',
      winner: 0,
      lastMove: null,
      message: '',
    },
  })

  const wsRef = useRef(null)
  const lastServerMoveRef = useRef(null)
  const lastResultKeyRef = useRef(null)

  const [pendingDrop, setPendingDrop] = useState(null)
  const [isLocked, setIsLocked] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)

  const canInteract = useMemo(() => {
    const st = wsState.state
    return (
      wsState.connected &&
      !wsState.aiThinking &&
      !isLocked &&
      !pendingDrop &&
      st.status === 'in_progress' &&
      st.currentTurn === 1
    )
  }, [wsState, isLocked, pendingDrop])

  useEffect(() => {
    const url = `ws://${window.location.hostname}:8080/ws`
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      setWsState((s) => ({ ...s, connected: true }))
      ws.send(JSON.stringify({ type: 'new_game' }))
    }

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.type !== 'state') return
        setWsState({ connected: true, aiThinking: !!msg.aiThinking, state: msg.state })
      } catch {
        // ignore
      }
    }

    ws.onclose = () => {
      setWsState((s) => ({ ...s, connected: false }))
    }

    return () => {
      ws.close()
    }
  }, [])

  // Unlock board only when it's truly the user's turn AND animations are done.
  useEffect(() => {
    const st = wsState.state
    if (!st) return

    if (st.status !== 'in_progress') {
      setIsLocked(true)
      setResultOpen(true)
      return
    }

    if (st.currentTurn === 1 && !wsState.aiThinking && pendingDrop == null) {
      setIsLocked(false)
      setResultOpen(false)
    }
  }, [wsState.state?.status, wsState.state?.currentTurn, wsState.aiThinking, pendingDrop])

  // Falling animation when server reports a new lastMove that we haven't animated.
  useEffect(() => {
    const mv = wsState.state?.lastMove
    if (!mv) return

    const key = `${mv.row}-${mv.col}-${mv.player}`
    if (lastServerMoveRef.current === key) return
    lastServerMoveRef.current = key

    setIsLocked(true)

    setPendingDrop({ row: mv.row, col: mv.col, player: mv.player })

    const t = setTimeout(() => setPendingDrop(null), 420)
    return () => clearTimeout(t)
  }, [wsState.state?.lastMove])

  // Result accounting (once per terminal state)
  useEffect(() => {
    const st = wsState.state
    if (!st) return
    if (st.status !== 'win' && st.status !== 'draw') return

    const resKey = `${st.status}-${st.winner}-${st.lastMove?.row ?? 'x'}-${st.lastMove?.col ?? 'x'}`
    if (lastResultKeyRef.current === resKey) return
    lastResultKeyRef.current = resKey

    setStats((prev) => {
      const next = structuredClone(prev)
      if (st.status === 'draw') {
        next.user.draw += 1
        next.ai.draw += 1
        return next
      }
      if (st.winner === 1) {
        next.user.win += 1
        next.ai.loss += 1
        return next
      }
      next.user.loss += 1
      next.ai.win += 1
      return next
    })
  }, [wsState.state?.status, wsState.state?.winner, wsState.state?.lastMove])

  const send = (obj) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify(obj))
  }

  const onNewGame = () => {
    lastServerMoveRef.current = null
    lastResultKeyRef.current = null
    setPendingDrop(null)
    setIsLocked(false)
    setResultOpen(false)
    send({ type: 'new_game' })
  }

  const onResetBoard = () => {
    onNewGame()
  }

  const handleUserMove = (col) => {
    if (!canInteract) return
    setIsLocked(true)
    send({ type: 'player_move', col })
  }

  const resultCopy = useMemo(() => {
    const st = wsState.state
    if (!st) return null
    if (st.status === 'draw') {
      return {
        title: 'QUANTUM STALEMATE',
        body: 'Draw. Both minds matched in the grid.',
      }
    }
    if (st.status === 'win' && st.winner === 1) {
      return {
        title: 'CONGRATULATIONS',
        body: 'You outsmarted the Quantum AI. +1 Victory added.',
      }
    }
    if (st.status === 'win' && st.winner === 2) {
      return {
        title: 'AI DOMINATES',
        body: 'You lost this quantum battle. Try again?',
      }
    }
    return null
  }, [wsState.state])

  return (
    <div className="relative h-full w-full">
      <Background3D cursor={normalized} />

      <div className="game-ui absolute inset-0 flex items-center justify-center p-4">
        <div className="app-layout">
          <div className="stats-panel">
            <h3 className="panel-title">Stats</h3>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Wins</th>
                  <th>Losses</th>
                  <th>Draws</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>You</td>
                  <td>{stats.user.win}</td>
                  <td>{stats.user.loss}</td>
                  <td>{stats.user.draw}</td>
                </tr>
                <tr>
                  <td>AI (Minimax)</td>
                  <td>{stats.ai.win}</td>
                  <td>{stats.ai.loss}</td>
                  <td>{stats.ai.draw}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <HUD state={wsState.state} aiThinking={wsState.aiThinking} onNewGame={onNewGame} />
            <div className="board-wrapper">
              <Board2D board={wsState.state.board} pendingDrop={pendingDrop} isLocked={!canInteract} onMove={handleUserMove} />
            </div>
          </div>

          <div className="controls-panel">
            <div className="text-sm font-semibold neon-text">Controls</div>

            <div className="mt-3 flex flex-col gap-3">
              <button className="control-btn" onClick={onNewGame} disabled={wsState.aiThinking}>
                New Game
              </button>
              <button className="control-btn" onClick={onResetBoard} disabled={wsState.aiThinking}>
                Reset Board
              </button>

              <div className="rounded-xl border border-cyber-line bg-white/5 p-3">
                <div className="text-xs text-white/60">Difficulty</div>
                <select
                  className="mt-2 w-full rounded-xl border border-cyber-line bg-black/30 px-3 py-2 text-sm text-white/90"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  disabled={wsState.aiThinking}
                >
                  <option value="easy">Easy</option>
                  <option value="hard">Hard</option>
                </select>
                <div className="mt-2 text-xs text-white/60">
                  {difficulty === 'easy' ? 'Faster, more forgiving AI.' : 'Depth-focused Minimax AI.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {resultOpen && resultCopy && (
        <div className="result-modal absolute inset-0 z-20 flex items-center justify-center p-4">
          <div className="result-card w-full max-w-[520px] border border-white/10">
            <div className="text-xs tracking-[0.3em] text-white/60">{wsState.state.status === 'win' ? 'RESULT' : 'DRAW'}</div>
            <div className="mt-3 text-2xl font-semibold neon-text">{resultCopy.title}</div>
            <div className="mt-2 text-sm text-white/75">{resultCopy.body}</div>
            <div className="mt-6 flex justify-center gap-3">
              <button
                className="rounded-xl border border-cyber-line bg-white/5 px-4 py-2 text-sm text-white/90 hover:bg-white/10"
                onClick={onNewGame}
              >
                New Game
              </button>
              <button
                className="rounded-xl border border-cyber-line bg-white/5 px-4 py-2 text-sm text-white/70 hover:bg-white/10"
                onClick={() => setResultOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
