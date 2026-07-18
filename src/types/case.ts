export type CaseSolution = {
  killer: string
  weapon: string
  scene: string
}

export type WordSearch = {
  grid: string[][]
  words: string[]
  wordPatterns?: string[]
  missingWordRole: 'killer' | 'weapon' | 'scene'
}

export type CaseSource = {
  casePage: number
  puzzlePage: number
  solutionPage: number
  solutionSlot: number
}

export type GameCase = {
  id: string
  caseNumber: string
  title: string
  level: number
  status: string
  location: string
  victim: string
  report: string
  objective: {
    find: string[]
  }
  wordSearch: WordSearch
  solution: CaseSolution
  finalExplanation: string
  source?: CaseSource
}

export type Coordinate = {
  row: number
  col: number
}

export type LetterTile = Coordinate & {
  id: string
  letter: string
}

export type Deduction = {
  id: string
  word: string
  letterIds: string[]
}

export type CaseCompletion = {
  id: string
  caseId: string
  completedAt: string
  answers: CaseSolution
  foundWords: string[]
  deductions: string[]
}

export type GameScreen =
  | 'home'
  | 'dossier'
  | 'investigation'
  | 'resolution'
  | 'caseArchive'
