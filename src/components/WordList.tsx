import { motion } from 'framer-motion'

type WordListProps = {
  words: string[]
  patterns?: string[]
  foundWords: string[]
}

export function WordList({ words, patterns, foundWords }: WordListProps) {
  return (
    <section className="word-list" aria-labelledby="word-list-title">
      <div className="word-list__heading">
        <span aria-hidden="true">// 02</span>
        <h2 id="word-list-title">Palabras bajo sospecha</h2>
      </div>
      <ul>
        {words.map((word, index) => {
          const isFound = foundWords.includes(word)
          const displayedWord = patterns?.[index] || word

          return (
            <motion.li
              key={word}
              className={isFound ? 'is-found' : ''}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(index * 0.025, 0.35) }}
            >
              <span className="word-list__index">{String(index + 1).padStart(2, '0')}</span>
              <span className="word-list__word" aria-label={displayedWord.replaceAll('_', ' letra oculta ')}>
                {displayedWord}
              </span>
              <span className="word-list__status" aria-label={isFound ? 'Encontrada' : 'Pendiente'}>
                {isFound ? '✓' : '—'}
              </span>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
