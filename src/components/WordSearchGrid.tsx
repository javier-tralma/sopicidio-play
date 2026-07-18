import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  coordinateKey,
  getLineCoordinates,
  matchSelection,
} from '../lib/wordSearch'
import type { Coordinate } from '../types/case'

type WordSearchGridProps = {
  grid: string[][]
  words: string[]
  foundWords: string[]
  foundPaths: Record<string, Coordinate[]>
  onFound: (word: string, path: Coordinate[]) => void
}

const sameCoordinate = (first: Coordinate, second: Coordinate) =>
  first.row === second.row && first.col === second.col

export function WordSearchGrid({
  grid,
  words,
  foundWords,
  foundPaths,
  onFound,
}: WordSearchGridProps) {
  const [activePath, setActivePath] = useState<Coordinate[]>([])
  const [clickAnchor, setClickAnchor] = useState<Coordinate | null>(null)
  const [message, setMessage] = useState('Arrastra en línea recta o marca inicio y final.')
  const gridRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const dragMoved = useRef(false)
  const dragStart = useRef<Coordinate | null>(null)
  const activePathRef = useRef<Coordinate[]>([])

  const foundCellKeys = useMemo(
    () =>
      new Set(
        Object.values(foundPaths)
          .flat()
          .map(coordinateKey),
      ),
    [foundPaths],
  )

  const activeCellKeys = useMemo(
    () => new Set(activePath.map(coordinateKey)),
    [activePath],
  )

  const updateActivePath = (path: Coordinate[]) => {
    activePathRef.current = path
    setActivePath(path)
  }

  const clearSelection = () => {
    updateActivePath([])
    setClickAnchor(null)
  }

  const finishSelection = (path: Coordinate[]) => {
    const matchedWord = matchSelection(grid, path, words)

    if (!matchedWord) {
      setMessage('Esa secuencia no figura en el expediente. Intenta otra línea.')
      clearSelection()
      return
    }

    if (foundWords.includes(matchedWord)) {
      setMessage(`${matchedWord} ya estaba registrada.`)
      clearSelection()
      return
    }

    onFound(matchedWord, path)
    setMessage(`Pista localizada: ${matchedWord}.`)
    clearSelection()
  }

  const coordinateFromPoint = (x: number, y: number) => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell]')
    if (!element || !gridRef.current?.contains(element)) return null

    return {
      row: Number(element.dataset.row),
      col: Number(element.dataset.col),
    }
  }

  const startPointerSelection = (
    event: React.PointerEvent<HTMLButtonElement>,
    coordinate: Coordinate,
  ) => {
    event.preventDefault()
    dragging.current = true
    dragMoved.current = false
    dragStart.current = clickAnchor ?? coordinate
    updateActivePath(getLineCoordinates(dragStart.current, coordinate))
    gridRef.current?.setPointerCapture(event.pointerId)
  }

  const movePointerSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !dragStart.current) return
    const coordinate = coordinateFromPoint(event.clientX, event.clientY)
    if (!coordinate) return

    const path = getLineCoordinates(dragStart.current, coordinate)
    const previousEnd = activePathRef.current.at(-1)
    if (!previousEnd || !sameCoordinate(previousEnd, coordinate)) {
      dragMoved.current = true
      updateActivePath(path)
    }
  }

  const endPointerSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !dragStart.current) return
    dragging.current = false
    if (gridRef.current?.hasPointerCapture(event.pointerId)) {
      gridRef.current.releasePointerCapture(event.pointerId)
    }

    if (dragMoved.current && activePathRef.current.length > 1) {
      finishSelection(activePathRef.current)
      return
    }

    const clickedCoordinate = activePathRef.current.at(-1) ?? dragStart.current
    if (!clickAnchor) {
      setClickAnchor(clickedCoordinate)
      updateActivePath([clickedCoordinate])
      setMessage('Punto inicial fijado. Ahora marca la última letra.')
      return
    }

    const path = getLineCoordinates(clickAnchor, clickedCoordinate)
    if (path.length === 1 && sameCoordinate(clickAnchor, clickedCoordinate)) {
      setMessage('Selección cancelada.')
      clearSelection()
      return
    }
    finishSelection(path)
  }

  const handleKeyboardSelection = (coordinate: Coordinate) => {
    if (!clickAnchor) {
      setClickAnchor(coordinate)
      updateActivePath([coordinate])
      setMessage('Punto inicial fijado. Ahora marca la última letra.')
      return
    }

    finishSelection(getLineCoordinates(clickAnchor, coordinate))
  }

  return (
    <section className="search-board" aria-labelledby="search-board-title">
      <div className="search-board__label">
        <span aria-hidden="true">// 01</span>
        <h2 id="search-board-title">Zona de rastreo</h2>
      </div>
      <motion.div
        className="word-grid-wrap"
        initial={{ opacity: 0, rotate: -0.5, y: 14 }}
        animate={{ opacity: 1, rotate: 0, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div
          ref={gridRef}
          className="word-grid"
          style={{ gridTemplateColumns: `repeat(${grid[0]?.length ?? 10}, 1fr)` }}
          onPointerMove={movePointerSelection}
          onPointerUp={endPointerSelection}
          onPointerCancel={endPointerSelection}
          onContextMenu={(event) => event.preventDefault()}
          role="grid"
          aria-label="Sopa de letras"
        >
          {grid.map((row, rowIndex) =>
            row.map((letter, colIndex) => {
              const coordinate = { row: rowIndex, col: colIndex }
              const key = coordinateKey(coordinate)
              const isActive = activeCellKeys.has(key)
              const isFound = foundCellKeys.has(key)

              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  data-cell
                  data-row={rowIndex}
                  data-col={colIndex}
                  className={`word-cell ${isFound ? 'is-found' : ''} ${isActive ? 'is-active' : ''}`}
                  aria-label={`Fila ${rowIndex + 1}, columna ${colIndex + 1}, letra ${letter}`}
                  aria-pressed={isActive || isFound}
                  onPointerDown={(event) => startPointerSelection(event, coordinate)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      handleKeyboardSelection(coordinate)
                    }
                  }}
                >
                  {letter}
                </button>
              )
            }),
          )}
        </div>
      </motion.div>
      <p className="search-board__message" aria-live="polite">
        <span aria-hidden="true">●</span> {message}
      </p>
    </section>
  )
}
