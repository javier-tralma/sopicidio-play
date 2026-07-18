import type { Coordinate } from '../types/case'

export const coordinateKey = ({ row, col }: Coordinate) => `${row}-${col}`

export const getLineCoordinates = (
  start: Coordinate,
  end: Coordinate,
): Coordinate[] => {
  const rowDistance = end.row - start.row
  const colDistance = end.col - start.col
  const isStraight =
    rowDistance === 0 ||
    colDistance === 0 ||
    Math.abs(rowDistance) === Math.abs(colDistance)

  if (!isStraight) return [start]

  const steps = Math.max(Math.abs(rowDistance), Math.abs(colDistance))
  const rowStep = Math.sign(rowDistance)
  const colStep = Math.sign(colDistance)

  return Array.from({ length: steps + 1 }, (_, index) => ({
    row: start.row + index * rowStep,
    col: start.col + index * colStep,
  }))
}

export const getSelectionWord = (
  grid: string[][],
  selection: Coordinate[],
) => selection.map(({ row, col }) => grid[row]?.[col] ?? '').join('')

export const matchSelection = (
  grid: string[][],
  selection: Coordinate[],
  words: string[],
) => {
  const selectedWord = getSelectionWord(grid, selection).toLocaleUpperCase('es')
  const reversedWord = [...selectedWord].reverse().join('')

  return words.find((word) => {
    const normalizedWord = word.toLocaleUpperCase('es')
    return normalizedWord === selectedWord || normalizedWord === reversedWord
  })
}
