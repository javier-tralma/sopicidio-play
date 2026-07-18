import { CaseHeader } from '../components/CaseHeader'
import { ConfidentialStamp } from '../components/ConfidentialStamp'
import { CornerFrame } from '../components/CornerFrame'
import { DeductionBoard } from '../components/DeductionBoard'
import { PageTransition } from '../components/PageTransition'
import { ProgressMeter } from '../components/ProgressMeter'
import { WordList } from '../components/WordList'
import { WordSearchGrid } from '../components/WordSearchGrid'
import { useGameStore } from '../store/gameStore'
import type { GameCase } from '../types/case'

export function InvestigationScreen({ gameCase }: { gameCase: GameCase }) {
  const goTo = useGameStore((state) => state.goTo)
  const foundWords = useGameStore((state) => state.foundWords)
  const foundPaths = useGameStore((state) => state.foundPaths)
  const registerFoundWord = useGameStore((state) => state.registerFoundWord)
  const totalWords = gameCase.wordSearch.words.length
  const requiredWords = totalWords - 1
  const canResolve = foundWords.length >= requiredWords
  const missingRoleLabels = {
    killer: 'el asesino',
    weapon: 'el arma',
    scene: 'la escena',
  }

  return (
    <PageTransition>
      <div className="investigation-screen paper-surface">
        <CornerFrame className="investigation">
          <nav className="investigation__nav" aria-label="Navegación del caso">
            <button className="text-button" type="button" onClick={() => goTo('dossier')}>
              ← Expediente
            </button>
            <span>Fase 02 / Rastreo</span>
          </nav>

          <CaseHeader caseNumber={gameCase.caseNumber} compact />

          <div className="investigation__intro">
            <div>
              <p className="section-code">Documento de trabajo</p>
              <h1>Busca lo que el informe calla.</h1>
            </div>
            <ConfidentialStamp label="Evidencia" />
          </div>

          <ProgressMeter current={foundWords.length} total={totalWords} />

          <div className="investigation__workspace">
            <WordSearchGrid
              grid={gameCase.wordSearch.grid}
              words={gameCase.wordSearch.words}
              foundWords={foundWords}
              foundPaths={foundPaths}
              onFound={registerFoundWord}
            />
            <div className="investigation__sidebar">
              <WordList
                words={gameCase.wordSearch.words}
                patterns={gameCase.wordSearch.wordPatterns}
                foundWords={foundWords}
              />
              <div className="missing-clue">
                <span aria-hidden="true">!</span>
                <p>
                  <strong>Nota marginal:</strong> una palabra de la lista no vive en la sopa. Esa
                  ausencia señala {missingRoleLabels[gameCase.wordSearch.missingWordRole]}.
                </p>
              </div>
            </div>
          </div>

          <DeductionBoard
            grid={gameCase.wordSearch.grid}
            foundPaths={foundPaths}
            foundCount={foundWords.length}
            requiredCount={requiredWords}
          />

          <div className="investigation__action">
            <p>
              {foundWords.length}/{totalWords} evidencias verbales registradas
            </p>
            <button
              className="primary-button"
              type="button"
              onClick={() => goTo('resolution')}
              disabled={!canResolve}
            >
              <span>{canResolve ? 'Ir a resolución' : 'Rastreo incompleto'}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </CornerFrame>
      </div>
    </PageTransition>
  )
}
