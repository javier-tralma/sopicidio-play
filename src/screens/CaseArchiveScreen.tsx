import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { CaseHeader } from '../components/CaseHeader'
import { ConfidentialStamp } from '../components/ConfidentialStamp'
import { CornerFrame } from '../components/CornerFrame'
import { PageTransition } from '../components/PageTransition'
import { useGameStore } from '../store/gameStore'
import type { CaseCompletion, GameCase } from '../types/case'

const dateFormatter = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'long',
  timeStyle: 'short',
})

const formatDate = (date: string) => dateFormatter.format(new Date(date))

type CaseArchiveScreenProps = {
  gameCase: GameCase
  completions: CaseCompletion[]
}

export function CaseArchiveScreen({ gameCase, completions }: CaseArchiveScreenProps) {
  const [showHistory, setShowHistory] = useState(false)
  const goTo = useGameStore((state) => state.goTo)
  const openCase = useGameStore((state) => state.openCase)
  const latestCompletion = completions.at(-1)

  return (
    <PageTransition>
      <div className="case-archive-screen paper-surface">
        <CornerFrame className="case-archive">
          <nav className="investigation__nav" aria-label="Navegación del archivo">
            <button className="text-button" type="button" onClick={() => goTo('home')}>
              ← Volver a casos
            </button>
            <span>Registro permanente</span>
          </nav>

          <CaseHeader caseNumber={gameCase.caseNumber} compact />

          <div className="case-archive__heading">
            <div>
              <p className="section-code">Estado del expediente</p>
              <h1>Expediente cerrado.</h1>
              <p>
                <strong>{gameCase.title}</strong> ya fue resuelto. Puedes consultar el registro o
                abrir una investigación nueva desde cero.
              </p>
            </div>
            <ConfidentialStamp label="Resuelto" className="stamp--resolved" />
          </div>

          {latestCompletion && (
            <motion.section
              className="archive-summary"
              initial={{ opacity: 0, y: 16, rotate: -0.4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.12 }}
              aria-labelledby="latest-completion-title"
            >
              <div className="archive-summary__index">
                <span>Último cierre</span>
                <strong>{String(completions.length).padStart(2, '0')}</strong>
              </div>
              <div className="archive-summary__body">
                <p id="latest-completion-title">Resolución registrada</p>
                <time dateTime={latestCompletion.completedAt}>
                  {formatDate(latestCompletion.completedAt)}
                </time>
                <dl>
                  <div>
                    <dt>A</dt>
                    <dd>{latestCompletion.answers.killer}</dd>
                  </div>
                  <div>
                    <dt>W</dt>
                    <dd>{latestCompletion.answers.weapon}</dd>
                  </div>
                  <div>
                    <dt>L</dt>
                    <dd>{latestCompletion.answers.scene}</dd>
                  </div>
                </dl>
              </div>
            </motion.section>
          )}

          <section className="archive-choice" aria-labelledby="archive-choice-title">
            <div>
              <span aria-hidden="true">// DECISIÓN</span>
              <h2 id="archive-choice-title">¿Qué quieres hacer?</h2>
            </div>
            <div className="archive-choice__actions">
              <button
                className="archive-secondary-button"
                type="button"
                onClick={() => setShowHistory((current) => !current)}
                aria-expanded={showHistory}
                aria-controls="case-history"
              >
                <span>{showHistory ? 'Ocultar historial' : 'Ver historial'}</span>
                <span aria-hidden="true">{showHistory ? '↑' : '↓'}</span>
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => openCase(gameCase.id)}
              >
                <span>Jugar nuevamente</span>
                <span aria-hidden="true">↻</span>
              </button>
            </div>
          </section>

          <AnimatePresence initial={false}>
            {showHistory && (
              <motion.section
                id="case-history"
                className="case-history"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35 }}
                aria-labelledby="case-history-title"
              >
                <div className="case-history__heading">
                  <div>
                    <p className="section-code">Libro de registros</p>
                    <h2 id="case-history-title">Historial de partidas</h2>
                  </div>
                  <span>{completions.length} {completions.length === 1 ? 'cierre' : 'cierres'}</span>
                </div>

                <div className="case-history__list">
                  {[...completions].reverse().map((completion, reverseIndex) => {
                    const attemptNumber = completions.length - reverseIndex

                    return (
                      <article className="history-record" key={completion.id}>
                        <div className="history-record__topline">
                          <strong>Partida {String(attemptNumber).padStart(2, '0')}</strong>
                          <time dateTime={completion.completedAt}>
                            {formatDate(completion.completedAt)}
                          </time>
                        </div>
                        <dl>
                          <div>
                            <dt>Asesino</dt>
                            <dd>{completion.answers.killer}</dd>
                          </div>
                          <div>
                            <dt>Arma</dt>
                            <dd>{completion.answers.weapon}</dd>
                          </div>
                          <div>
                            <dt>Lugar</dt>
                            <dd>{completion.answers.scene}</dd>
                          </div>
                        </dl>
                        <div className="history-record__evidence">
                          <span>{completion.foundWords.length} palabras registradas</span>
                          <span>
                            Hipótesis: {completion.deductions.length > 0
                              ? completion.deductions.join(' · ')
                              : 'sin archivos auxiliares'}
                          </span>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </CornerFrame>
      </div>
    </PageTransition>
  )
}
