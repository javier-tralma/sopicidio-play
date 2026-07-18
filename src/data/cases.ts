import case001Data from '../../content/cases/case-001.json'
import case002Data from '../../content/cases/case-002.json'
import case003Data from '../../content/cases/case-003.json'
import case004Data from '../../content/cases/case-004.json'
import case005Data from '../../content/cases/case-005.json'
import case006Data from '../../content/cases/case-006.json'
import case007Data from '../../content/cases/case-007.json'
import case008Data from '../../content/cases/case-008.json'
import case009Data from '../../content/cases/case-009.json'
import case010Data from '../../content/cases/case-010.json'
import case011Data from '../../content/cases/case-011.json'
import case012Data from '../../content/cases/case-012.json'
import case013Data from '../../content/cases/case-013.json'
import case014Data from '../../content/cases/case-014.json'
import case015Data from '../../content/cases/case-015.json'
import case016Data from '../../content/cases/case-016.json'
import case017Data from '../../content/cases/case-017.json'
import case018Data from '../../content/cases/case-018.json'
import case019Data from '../../content/cases/case-019.json'
import case020Data from '../../content/cases/case-020.json'
import case021Data from '../../content/cases/case-021.json'
import case022Data from '../../content/cases/case-022.json'
import case023Data from '../../content/cases/case-023.json'
import case024Data from '../../content/cases/case-024.json'
import case025Data from '../../content/cases/case-025.json'
import case026Data from '../../content/cases/case-026.json'
import case027Data from '../../content/cases/case-027.json'
import case028Data from '../../content/cases/case-028.json'
import case029Data from '../../content/cases/case-029.json'
import case030Data from '../../content/cases/case-030.json'
import type { GameCase } from '../types/case'

export const cases: GameCase[] = [
  case001Data,
  case002Data,
  case003Data,
  case004Data,
  case005Data,
  case006Data,
  case007Data,
  case008Data,
  case009Data,
  case010Data,
  case011Data,
  case012Data,
  case013Data,
  case014Data,
  case015Data,
  case016Data,
  case017Data,
  case018Data,
  case019Data,
  case020Data,
  case021Data,
  case022Data,
  case023Data,
  case024Data,
  case025Data,
  case026Data,
  case027Data,
  case028Data,
  case029Data,
  case030Data,
] as GameCase[]

export const getCaseById = (caseId: string) =>
  cases.find((gameCase) => gameCase.id === caseId)
