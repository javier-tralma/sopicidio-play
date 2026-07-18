type CaseHeaderProps = {
  caseNumber: string
  eyebrow?: string
  compact?: boolean
}

export function CaseHeader({
  caseNumber,
  eyebrow = 'Archivo central · Sopicidios',
  compact = false,
}: CaseHeaderProps) {
  return (
    <header className={`case-header ${compact ? 'case-header--compact' : ''}`}>
      <p className="case-header__eyebrow">{eyebrow}</p>
      <p className="case-header__number">CASO:{caseNumber}</p>
      <div className="case-header__rule" aria-hidden="true">
        <span />
      </div>
    </header>
  )
}
