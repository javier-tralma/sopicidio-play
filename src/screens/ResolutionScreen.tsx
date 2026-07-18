import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { CaseHeader } from '../components/CaseHeader'
import { ConfidentialStamp } from '../components/ConfidentialStamp'
import { CornerFrame } from '../components/CornerFrame'
import { PageTransition } from '../components/PageTransition'
import { useGameStore } from '../store/gameStore'
import type { GameCase } from '../types/case'

const normalizeAnswer = (answer: string) =>
  answer
    .trim()
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export function ResolutionScreen({ gameCase }: { gameCase: GameCase }) {
  const goTo = useGameStore((state) => state.goTo)
  const answers = useGameStore((state) => state.answers)
  const setAnswer = useGameStore((state) => state.setAnswer)
  const resolutionMessage = useGameStore((state) => state.resolutionMessage)
  const resolutionStatus = useGameStore((state) => state.resolutionStatus)
  const setResolutionResult = useGameStore((state) => state.setResolutionResult)
  const completeCase = useGameStore((state) => state.completeCase)
  const restartCase = useGameStore((state) => state.restartCase)

  const hasConfiguredSolution = Object.values(gameCase.solution).every(Boolean)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!hasConfiguredSolution) {
      setResolutionResult(
        'Modo prototipo: la solución oficial de este caso todavía no está cargada. Tu hipótesis quedó registrada, detective.',
        'error',
      )
      return
    }

    if (Object.values(answers).some((answer) => !answer.trim())) {
      setResolutionResult('Completa los tres campos antes de cerrar el expediente.', 'error')
      return
    }

    const isCorrect =
      normalizeAnswer(answers.killer) === normalizeAnswer(gameCase.solution.killer) &&
      normalizeAnswer(answers.weapon) === normalizeAnswer(gameCase.solution.weapon) &&
      normalizeAnswer(answers.scene) === normalizeAnswer(gameCase.solution.scene)

    if (isCorrect && resolutionStatus !== 'success') {
      completeCase(gameCase.id)
    }

    setResolutionResult(
      isCorrect
        ? gameCase.finalExplanation ||
            `Caso resuelto: ${gameCase.solution.killer} fue responsable. ${gameCase.solution.weapon} fue el arma y la escena fue ${gameCase.solution.scene}.`
        : 'La hipótesis no encaja con todas las evidencias. Revisa el tablero e inténtalo de nuevo.',
      isCorrect ? 'success' : 'error',
    )
  }

  return (
    <PageTransition>
      <div className="resolution-screen paper-surface">
        <CornerFrame className="resolution">
          <nav className="investigation__nav" aria-label="Navegación del caso">
            <button className="text-button" type="button" onClick={() => goTo('investigation')}>
              ← Volver a las pistas
            </button>
            <span>Fase 03 / Hipótesis</span>
          </nav>

          <CaseHeader caseNumber={gameCase.caseNumber} compact />

          <div className="resolution__heading">
            <div>
              <p className="section-code">Declaración final</p>
              <h1>Cierra el círculo.</h1>
              <p>Escribe tu reconstrucción. Cada respuesta debe sostenerse frente al expediente.</p>
            </div>
            <ConfidentialStamp label={resolutionStatus === 'success' ? 'Caso cerrado' : 'Sin resolver'} />
          </div>

          <form className="answer-panel" onSubmit={handleSubmit}>
            <label>
              <span><b>A</b> Asesino</span>
              <input
                type="text"
                value={answers.killer}
                onChange={(event) => setAnswer('killer', event.target.value)}
                placeholder="Nombre o identidad"
                autoComplete="off"
                disabled={resolutionStatus === 'success'}
              />
            </label>
            <label>
              <span><b>W</b> Arma</span>
              <input
                type="text"
                value={answers.weapon}
                onChange={(event) => setAnswer('weapon', event.target.value)}
                placeholder="Objeto utilizado"
                autoComplete="off"
                disabled={resolutionStatus === 'success'}
              />
            </label>
            <label>
              <span><b>L</b> Escena</span>
              <input
                type="text"
                value={answers.scene}
                onChange={(event) => setAnswer('scene', event.target.value)}
                placeholder="Lugar exacto"
                autoComplete="off"
                disabled={resolutionStatus === 'success'}
              />
            </label>

            <button
              className="primary-button answer-panel__submit"
              type="submit"
              disabled={resolutionStatus === 'success'}
            >
              <span>Resolver caso</span>
              <span aria-hidden="true">✓</span>
            </button>
          </form>

          {resolutionMessage && (
            <motion.div
              className={`resolution-message resolution-message--${resolutionStatus}`}
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              role="status"
            >
              <p>{resolutionMessage}</p>
              {resolutionStatus === 'success' && <strong className="resolution-message__verdict">Resuelto</strong>}
              <div>
                {resolutionStatus === 'success' ? (
                  <>
                    <button className="text-button" type="button" onClick={() => goTo('home')}>
                      Volver al archivo
                    </button>
                    <button className="text-button" type="button" onClick={restartCase}>
                      Jugar nuevamente
                    </button>
                  </>
                ) : (
                  <button className="text-button" type="button" onClick={() => goTo('investigation')}>
                    Revisar pistas
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </CornerFrame>
      </div>
    </PageTransition>
  )
}
