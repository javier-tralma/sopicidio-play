import { motion } from 'framer-motion'
import { CaseHeader } from '../components/CaseHeader'
import { CaseMetadata } from '../components/CaseMetadata'
import { CaseReport } from '../components/CaseReport'
import { ConfidentialStamp } from '../components/ConfidentialStamp'
import { CornerFrame } from '../components/CornerFrame'
import { PageTransition } from '../components/PageTransition'
import { useGameStore } from '../store/gameStore'
import type { GameCase } from '../types/case'

export function DossierScreen({ gameCase }: { gameCase: GameCase }) {
  const goTo = useGameStore((state) => state.goTo)

  return (
    <PageTransition>
      <div className="dossier-screen paper-surface">
        <button className="text-button dossier-back" type="button" onClick={() => goTo('home')}>
          ← Volver al archivo
        </button>

        <CornerFrame className="dossier">
          <CaseHeader caseNumber={gameCase.caseNumber} />

          <motion.div
            className="dossier__title-row"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div>
              <p className="section-code">Apertura de expediente / {gameCase.id}</p>
              <h1>{gameCase.title}</h1>
            </div>
            <ConfidentialStamp />
          </motion.div>

          <div className="status-strip">
            <span>Nivel {String(gameCase.level).padStart(2, '0')}</span>
            <span>{gameCase.status}</span>
            <span>Registro activo</span>
          </div>

          <div className="dossier__content">
            <div>
              <CaseMetadata location={gameCase.location} victim={gameCase.victim} />
              <CaseReport report={gameCase.report} />
            </div>

            <aside className="objective-card">
              <div className="objective-card__tape" aria-hidden="true" />
              <p className="objective-card__code">Orden de búsqueda</p>
              <h2>Debes identificar</h2>
              <ol>
                {gameCase.objective.find.map((item, index) => (
                  <li key={item}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {item}
                  </li>
                ))}
              </ol>
              <p className="objective-card__warning">
                Una palabra clave no aparece en la cuadrícula. Su ausencia también es una pista.
              </p>
            </aside>
          </div>

          <div className="dossier__action">
            <p>El archivo se desbloqueará bajo tu responsabilidad.</p>
            <button className="primary-button" type="button" onClick={() => goTo('investigation')}>
              <span>Abrir investigación</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </CornerFrame>
      </div>
    </PageTransition>
  )
}
