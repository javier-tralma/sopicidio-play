type ProgressMeterProps = {
  current: number
  total: number
}

export function ProgressMeter({ current, total }: ProgressMeterProps) {
  const percentage = total === 0 ? 0 : Math.round((current / total) * 100)

  return (
    <div className="progress" aria-label={`${current} de ${total} palabras encontradas`}>
      <div className="progress__copy">
        <span>Progreso de rastreo</span>
        <strong>{percentage}%</strong>
      </div>
      <div className="progress__track" aria-hidden="true">
        <span style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}
