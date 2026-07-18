import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { coordinateKey } from '../lib/wordSearch'
import type { CaseCompletion, Coordinate, Deduction, GameScreen } from '../types/case'

type Answers = {
  killer: string
  weapon: string
  scene: string
}

type GameState = {
  activeCaseId: string
  screen: GameScreen
  foundWords: string[]
  foundPaths: Record<string, Coordinate[]>
  deductions: Deduction[]
  answers: Answers
  resolutionMessage: string
  resolutionStatus: 'idle' | 'success' | 'error'
  currentRunCompleted: boolean
  completionsByCase: Record<string, CaseCompletion[]>
  openCase: (caseId: string) => void
  reviewCase: (caseId: string) => void
  goTo: (screen: GameScreen) => void
  registerFoundWord: (word: string, path: Coordinate[]) => void
  addDeduction: (word: string, letterIds: string[]) => void
  removeDeduction: (deductionId: string) => void
  setAnswer: (field: keyof Answers, value: string) => void
  setResolutionResult: (message: string, status: 'success' | 'error') => void
  completeCase: (caseId: string) => void
  restartCase: () => void
}

type PersistedGameState = Pick<GameState, 'completionsByCase'>

const emptyAnswers: Answers = { killer: '', weapon: '', scene: '' }

export const useGameStore = create<GameState>()(
  persist<GameState, [], [], PersistedGameState>(
    (set, get) => ({
      activeCaseId: 'case-001',
      screen: 'home',
      foundWords: [],
      foundPaths: {},
      deductions: [],
      answers: emptyAnswers,
      resolutionMessage: '',
      resolutionStatus: 'idle',
      currentRunCompleted: false,
      completionsByCase: {},
      openCase: (activeCaseId) =>
        set({
          activeCaseId,
          screen: 'dossier',
          foundWords: [],
          foundPaths: {},
          deductions: [],
          answers: emptyAnswers,
          resolutionMessage: '',
          resolutionStatus: 'idle',
          currentRunCompleted: false,
        }),
      reviewCase: (activeCaseId) =>
        set({
          activeCaseId,
          screen: 'caseArchive',
          resolutionMessage: '',
          resolutionStatus: 'idle',
        }),
      goTo: (screen) => set({ screen, resolutionMessage: '', resolutionStatus: 'idle' }),
      registerFoundWord: (word, path) =>
        set((state) => {
          if (state.foundWords.includes(word)) return state

          const pathIds = new Set(path.map(coordinateKey))

          return {
            foundWords: [...state.foundWords, word],
            foundPaths: { ...state.foundPaths, [word]: path },
            deductions: state.deductions.filter(({ letterIds }) =>
              letterIds.every((letterId) => !pathIds.has(letterId)),
            ),
          }
        }),
      addDeduction: (word, letterIds) =>
        set((state) => ({
          deductions: [
            ...state.deductions,
            { id: crypto.randomUUID(), word, letterIds },
          ],
        })),
      removeDeduction: (deductionId) =>
        set((state) => ({
          deductions: state.deductions.filter(({ id }) => id !== deductionId),
        })),
      setAnswer: (field, value) =>
        set((state) => ({ answers: { ...state.answers, [field]: value } })),
      setResolutionResult: (resolutionMessage, resolutionStatus) =>
        set({ resolutionMessage, resolutionStatus }),
      completeCase: (caseId) => {
        const state = get()
        if (state.currentRunCompleted) return

        const completion: CaseCompletion = {
          id: crypto.randomUUID(),
          caseId,
          completedAt: new Date().toISOString(),
          answers: { ...state.answers },
          foundWords: [...state.foundWords],
          deductions: state.deductions.map(({ word }) => word),
        }

        set((current) => ({
          currentRunCompleted: true,
          completionsByCase: {
            ...current.completionsByCase,
            [caseId]: [...(current.completionsByCase[caseId] ?? []), completion],
          },
        }))
      },
      restartCase: () =>
        set({
          screen: 'dossier',
          foundWords: [],
          foundPaths: {},
          deductions: [],
          answers: emptyAnswers,
          resolutionMessage: '',
          resolutionStatus: 'idle',
          currentRunCompleted: false,
        }),
    }),
    {
      name: 'sopicidios-case-history',
      version: 1,
      partialize: (state) => ({ completionsByCase: state.completionsByCase }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState as PersistedGameState),
      }),
    },
  ),
)
