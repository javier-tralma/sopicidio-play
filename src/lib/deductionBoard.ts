import { coordinateKey } from './wordSearch'
import type { Coordinate, Deduction, LetterTile } from '../types/case'

export const getRemainingLetterTiles = (
  grid: string[][],
  foundPaths: Record<string, Coordinate[]>,
  deductions: Deduction[],
): LetterTile[] => {
  const usedBySearch = new Set(
    Object.values(foundPaths)
      .flat()
      .map(coordinateKey),
  )
  const usedByDeductions = new Set(deductions.flatMap(({ letterIds }) => letterIds))

  return grid.flatMap((row, rowIndex) =>
    row.flatMap((letter, colIndex) => {
      const coordinate = { row: rowIndex, col: colIndex }
      const id = coordinateKey(coordinate)

      if (usedBySearch.has(id) || usedByDeductions.has(id)) return []

      return [{ ...coordinate, id, letter }]
    }),
  )
}
