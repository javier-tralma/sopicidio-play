import { motion } from 'framer-motion'
import { ConfidentialStamp } from '../components/ConfidentialStamp'
import { CornerFrame } from '../components/CornerFrame'
import { PageTransition } from '../components/PageTransition'
import { cases } from '../data/cases'
import { useGameStore } from '../store/gameStore'

export function HomeScreen() {
  const openCase = useGameStore((state) => state.openCase)
  const reviewCase = useGameStore((state) => state.reviewCase)
  const completionsByCase = useGameStore((state) => state.completionsByCase)
  const resolvedCases = cases.filter((gameCase) =>
    Boolean(completionsByCase[gameCase.id]?.length),
  ).length

  return (
    <PageTransition>
      <div className="home-screen paper-surface">
        <CornerFrame className="home-hero">
          <div className="home-hero__topline">
            <span>Archivo de investigación narrativa</span>
            <span>Serie Nº 01—{String(cases.length).padStart(2, '0')}</span>
          </div>

          <div className="home-hero__body">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 }}
            >
              <p className="home-hero__kicker">Colección de casos confidenciales</p>
              <h1>SOPI<span>CI</span>DIOS</h1>
              <p className="home-hero__intro">
                Lee el archivo. Rastrea las palabras. Reconstruye el crimen.
              </p>
            </motion.div>

            <div className="home-hero__mark" aria-hidden="true">
              <span>{String(resolvedCases).padStart(2, '0')}</span>
              <small>cerrados / {String(cases.length).padStart(2, '0')}</small>
            </div>
          </div>

          <section className="case-catalog" aria-labelledby="case-catalog-title">
            <div className="case-catalog__heading">
              <div>
                <p className="section-code">Índice de investigación</p>
                <h2 id="case-catalog-title">Expedientes disponibles</h2>
              </div>
              <span>{resolvedCases}/{cases.length} resueltos</span>
            </div>

            <div className="case-catalog__grid">
              {cases.map((gameCase, index) => {
                const completions = completionsByCase[gameCase.id] ?? []
                const isResolved = completions.length > 0

                return (
                  <motion.article
                    className={`case-ticket ${isResolved ? 'case-ticket--resolved' : ''}`}
                    key={gameCase.id}
                    initial={{ opacity: 0, y: 24, rotate: index % 2 === 0 ? -0.6 : 0.6 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{ delay: 0.18 + Math.min(index * 0.06, 0.3), duration: 0.42 }}
                  >
                    <ConfidentialStamp
                      label={isResolved ? 'Resuelto' : 'Disponible'}
                      className={isResolved ? 'stamp--resolved' : ''}
                    />
                    <div className="case-ticket__number">{gameCase.caseNumber}</div>
                    <div className="case-ticket__copy">
                      <p>{isResolved ? 'Expediente cerrado' : `Archivo ${gameCase.caseNumber}`}</p>
                      <h3>{gameCase.title}</h3>
                      <dl>
                        <div>
                          <dt>Nivel</dt>
                          <dd>{String(gameCase.level).padStart(2, '0')}</dd>
                        </div>
                        <div>
                          <dt>Lugar</dt>
                          <dd>{gameCase.location}</dd>
                        </div>
                        {isResolved && (
                          <div>
                            <dt>Partidas</dt>
                            <dd>{String(completions.length).padStart(2, '0')}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                    <button
                      type="button"
                      className="primary-button case-ticket__button"
                      onClick={() =>
                        isResolved ? reviewCase(gameCase.id) : openCase(gameCase.id)
                      }
                    >
                      <span>{isResolved ? 'Revisar caso' : 'Iniciar caso'}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </motion.article>
                )
              })}
            </div>
          </section>

          <div className="home-hero__footer">
            <span>Un expediente puede mentir.</span>
            <span>Las letras, no.</span>
          </div>
        </CornerFrame>
      </div>
    </PageTransition>
  )
}
