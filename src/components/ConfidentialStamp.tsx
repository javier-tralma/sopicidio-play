type ConfidentialStampProps = {
  label?: string
  className?: string
}

export function ConfidentialStamp({
  label = 'Confidencial',
  className = '',
}: ConfidentialStampProps) {
  return (
    <span className={`stamp ${className}`} aria-label={label}>
      {label}
    </span>
  )
}
