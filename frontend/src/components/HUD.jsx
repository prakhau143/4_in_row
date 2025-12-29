import { motion } from 'framer-motion'

function statusLine(state, aiThinking) {
  if (!state) return 'Connecting…'
  if (state.status === 'win') {
    return state.winner === 1 ? 'You win.' : 'AI wins.'
  }
  if (state.status === 'draw') return 'Draw.'
  if (aiThinking) return 'AI thinking…'
  return state.currentTurn === 1 ? 'Your move' : 'AI move'
}

export default function HUD({ state, aiThinking, onNewGame }) {
  return (
    <div className="glass w-full max-w-[680px] rounded-2xl p-4 shadow-neon">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-lg font-semibold tracking-wide neon-text">NeoSapien: Quantum Grid</div>
          <div className="mt-1 text-sm text-white/75">{statusLine(state, aiThinking)}</div>
          {state?.message ? <div className="mt-1 text-xs text-cyber-warn">{state.message}</div> : null}
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          className="shrink-0 rounded-xl border border-cyber-line bg-white/5 px-3 py-2 text-sm text-white/90 hover:bg-white/10"
          onClick={onNewGame}
        >
          New Game
        </motion.button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-white/70">
        <div className="rounded-xl border border-cyber-line bg-white/5 px-3 py-2">
          <div className="text-white/50">You</div>
          <div className="mt-1 text-white">Neon Cyan</div>
        </div>
        <div className="rounded-xl border border-cyber-line bg-white/5 px-3 py-2">
          <div className="text-white/50">Opponent</div>
          <div className="mt-1 text-white">roar Ai</div>
        </div>
      </div>
    </div>
  )
}
