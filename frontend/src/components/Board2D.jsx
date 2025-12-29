import { useMemo } from 'react'

const ROWS = 6
const COLS = 7

export default function Board2D({ board, pendingDrop, isLocked, onMove }) {
  const cells = useMemo(() => {
    const out = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        out.push({ r, c, v: board?.[r]?.[c] ?? 0 })
      }
    }
    return out
  }, [board])

  const onCellClick = (col) => {
    if (isLocked) return
    onMove?.(col)
  }

  return (
    <div className="board" role="grid" aria-label="Quantum Grid">
      {cells.map((cell) => {
        const isUser = cell.v === 1
        const isAI = cell.v === 2
        const isFalling =
          pendingDrop && pendingDrop.row === cell.r && pendingDrop.col === cell.c && pendingDrop.player === cell.v

        const cls = [
          'cell',
          isUser ? 'user' : '',
          isAI ? 'ai' : '',
          isFalling ? 'fall' : '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <button
            key={`${cell.r}-${cell.c}`}
            type="button"
            className={cls}
            onClick={() => onCellClick(cell.c)}
            aria-label={`row ${cell.r + 1} col ${cell.c + 1}`}
          />
        )
      })}
    </div>
  )
}
