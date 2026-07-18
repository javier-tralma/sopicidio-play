import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { getRemainingLetterTiles } from '../lib/deductionBoard'
import { useGameStore } from '../store/gameStore'
import type { Coordinate } from '../types/case'

type DeductionBoardProps = {
  grid: string[][]
  foundPaths: Record<string, Coordinate[]>
  foundCount: number
  requiredCount: number
}

const shuffle = <T,>(items: T[]) => {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[randomIndex]] = [result[randomIndex], result[index]]
  }
  return result
}

export function DeductionBoard({
  grid,
  foundPaths,
  foundCount,
  requiredCount,
}: DeductionBoardProps) {
  const deductions = useGameStore((state) => state.deductions)
  const addDeduction = useGameStore((state) => state.addDeduction)
  const removeDeduction = useGameStore((state) => state.removeDeduction)
  const setAnswer = useGameStore((state) => state.setAnswer)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [poolOrder, setPoolOrder] = useState<string[]>([])
  const [message, setMessage] = useState('Toca las fichas en el orden de tu hipótesis.')
  const isReady = foundCount >= requiredCount
  const cluesToUnlock = Math.max(requiredCount - foundCount, 0)

  const remainingTiles = useMemo(
    () => getRemainingLetterTiles(grid, foundPaths, deductions),
    [deductions, foundPaths, grid],
  )
  const tileById = useMemo(
    () => new Map(remainingTiles.map((tile) => [tile.id, tile])),
    [remainingTiles],
  )

  const validSelectedIds = selectedIds.filter((id) => tileById.has(id))
  const remainingIds = remainingTiles.map(({ id }) => id)
  const knownOrder = poolOrder.length > 0 ? poolOrder : remainingIds
  const orderedRemainingIds = [
    ...knownOrder.filter((id) => tileById.has(id)),
    ...remainingIds.filter((id) => !knownOrder.includes(id)),
  ]

  const selectedTiles = validSelectedIds.flatMap((id) => {
    const tile = tileById.get(id)
    return tile ? [tile] : []
  })
  const selectedIdSet = new Set(validSelectedIds)
  const poolTiles = orderedRemainingIds.flatMap((id) => {
    const tile = tileById.get(id)
    return tile && !selectedIdSet.has(id) ? [tile] : []
  })
  const draftWord = selectedTiles.map(({ letter }) => letter).join('')

  const selectTile = (tileId: string) => {
    setSelectedIds((current) => (current.includes(tileId) ? current : [...current, tileId]))
    setMessage('Sigue ordenando letras o archiva la hipótesis.')
  }

  const returnTile = (tileId: string) => {
    setSelectedIds((current) => current.filter((id) => id !== tileId))
  }

  const archiveDeduction = () => {
    if (validSelectedIds.length < 2) {
      setMessage('Selecciona al menos dos letras para formar una hipótesis.')
      return
    }

    addDeduction(draftWord, validSelectedIds)
    setSelectedIds([])
    setMessage(`${draftWord} fue archivada. Sus fichas salieron de la mesa.`)
  }

  const restoreDeduction = (deductionId: string, word: string) => {
    removeDeduction(deductionId)
    setMessage(`${word} volvió a la mesa de trabajo.`)
  }

  return (
    <section className="deduction-board" aria-labelledby="deduction-board-title">
      <div className="deduction-board__heading">
        <div>
          <p className="section-code">// 03 · Laboratorio de letras</p>
          <h2 id="deduction-board-title">Pizarra de deducción</h2>
          <p>
            Las letras no utilizadas son evidencia residual. Ordénalas, guarda una hipótesis y
            continúa con las que queden.
          </p>
        </div>
        <div
          className="deduction-board__counter"
          aria-label={isReady ? `${remainingTiles.length} fichas libres` : `${cluesToUnlock} pistas pendientes`}
        >
          <strong>{String(isReady ? remainingTiles.length : cluesToUnlock).padStart(2, '0')}</strong>
          <span>{isReady ? 'fichas libres' : 'pistas pendientes'}</span>
        </div>
      </div>

      {!isReady ? (
        <div className="deduction-board__locked">
          <span aria-hidden="true">×</span>
          <div>
            <strong>Mesa bajo reserva</strong>
            <p>
              Localiza {cluesToUnlock} {cluesToUnlock === 1 ? 'palabra más' : 'palabras más'}. Al
              completar el rastreo, retiraremos las letras utilizadas y abriremos la pizarra con
              el inventario residual.
            </p>
          </div>
          <small>{foundCount}/{requiredCount} localizadas</small>
        </div>
      ) : (
        <>
          <div className="deduction-board__workspace">
        <div className="letter-pool">
          <div className="letter-pool__toolbar">
            <span>Inventario restante</span>
            <button
              type="button"
              onClick={() => setPoolOrder(shuffle(orderedRemainingIds))}
              disabled={poolTiles.length < 2}
            >
              Mezclar ↻
            </button>
          </div>

          <motion.div className="letter-pool__tiles" layout aria-label="Letras disponibles">
            <AnimatePresence initial={false}>
              {poolTiles.map((tile) => (
                <motion.button
                  layout
                  key={tile.id}
                  type="button"
                  className="letter-tile"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5, pointerEvents: 'none' }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => selectTile(tile.id)}
                  aria-label={`Usar letra ${tile.letter}, fila ${tile.row + 1}, columna ${tile.col + 1}`}
                >
                  {tile.letter}
                  <small>{tile.row + 1}.{tile.col + 1}</small>
                </motion.button>
              ))}
            </AnimatePresence>
            {poolTiles.length === 0 && (
              <p className="letter-pool__empty">No quedan fichas libres en la mesa.</p>
            )}
          </motion.div>
        </div>

        <div className="deduction-desk">
          <div className="deduction-draft">
            <p>Hipótesis en curso</p>
            <div className="deduction-draft__line" aria-label={`Palabra actual: ${draftWord || 'vacía'}`}>
              <AnimatePresence initial={false}>
                {selectedTiles.map((tile) => (
                  <motion.button
                    layout
                    key={tile.id}
                    type="button"
                    className="letter-tile letter-tile--selected"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    onClick={() => returnTile(tile.id)}
                    aria-label={`Devolver letra ${tile.letter}`}
                  >
                    {tile.letter}
                  </motion.button>
                ))}
              </AnimatePresence>
              {selectedTiles.length === 0 && <span>Toca una letra para comenzar…</span>}
            </div>

            <div className="deduction-draft__actions">
              <button
                className="text-button"
                type="button"
                onClick={() => setSelectedIds([])}
                disabled={validSelectedIds.length === 0}
              >
                Limpiar
              </button>
              <button
                className="deduction-archive-button"
                type="button"
                onClick={archiveDeduction}
                disabled={validSelectedIds.length < 2}
              >
                Archivar hipótesis
              </button>
            </div>
          </div>

          <div className="deduction-files">
            <div className="deduction-files__title">
              <span>Hipótesis archivadas</span>
              <strong>{deductions.length}</strong>
            </div>
            <div className="deduction-files__list">
              <AnimatePresence initial={false}>
                {deductions.map((deduction) => (
                  <motion.article
                    layout
                    key={deduction.id}
                    className="deduction-file"
                    initial={{ opacity: 0, rotate: -2, y: 8 }}
                    animate={{ opacity: 1, rotate: 0, y: 0 }}
                    exit={{ opacity: 0, x: 18 }}
                  >
                    <div>
                      <span>Posible evidencia</span>
                      <strong>{deduction.word}</strong>
                    </div>
                    <div className="deduction-file__assign" aria-label="Asignar a respuesta">
                      <button type="button" onClick={() => setAnswer('killer', deduction.word)} title="Usar como asesino">A</button>
                      <button type="button" onClick={() => setAnswer('weapon', deduction.word)} title="Usar como arma">W</button>
                      <button type="button" onClick={() => setAnswer('scene', deduction.word)} title="Usar como escena">L</button>
                    </div>
                    <button
                      className="deduction-file__restore"
                      type="button"
                      onClick={() => restoreDeduction(deduction.id, deduction.word)}
                    >
                      Devolver fichas
                    </button>
                  </motion.article>
                ))}
              </AnimatePresence>
              {deductions.length === 0 && (
                <p className="deduction-files__empty">Aún no has archivado ninguna combinación.</p>
              )}
            </div>
          </div>
        </div>
          </div>

          <p className="deduction-board__message" aria-live="polite">
            <span aria-hidden="true">●</span> {message}
          </p>
          <p className="deduction-board__note">
            A, W y L permiten enviar una hipótesis al campo de asesino, arma o lugar antes de ir a
            resolución.
          </p>
        </>
      )}
    </section>
  )
}
