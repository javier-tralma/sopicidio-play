import { AnimatePresence } from 'framer-motion'
import { getCaseById } from './data/cases'
import { CaseArchiveScreen } from './screens/CaseArchiveScreen'
import { DossierScreen } from './screens/DossierScreen'
import { HomeScreen } from './screens/HomeScreen'
import { InvestigationScreen } from './screens/InvestigationScreen'
import { ResolutionScreen } from './screens/ResolutionScreen'
import { useGameStore } from './store/gameStore'

export default function App() {
  const screen = useGameStore((state) => state.screen)
  const activeCaseId = useGameStore((state) => state.activeCaseId)
  const completionsByCase = useGameStore((state) => state.completionsByCase)
  const completions = completionsByCase[activeCaseId] ?? []
  const gameCase = getCaseById(activeCaseId)

  if (!gameCase) {
    return <p className="fatal-message">No se encontró el expediente solicitado.</p>
  }

  return (
    <AnimatePresence mode="wait">
      {screen === 'home' && <HomeScreen key="home" />}
      {screen === 'dossier' && <DossierScreen key="dossier" gameCase={gameCase} />}
      {screen === 'investigation' && (
        <InvestigationScreen key="investigation" gameCase={gameCase} />
      )}
      {screen === 'resolution' && <ResolutionScreen key="resolution" gameCase={gameCase} />}
      {screen === 'caseArchive' && (
        <CaseArchiveScreen
          key="caseArchive"
          gameCase={gameCase}
          completions={completions}
        />
      )}
    </AnimatePresence>
  )
}
