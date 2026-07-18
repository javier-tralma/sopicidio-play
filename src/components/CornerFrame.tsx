import type { ReactNode } from 'react'

type CornerFrameProps = {
  children: ReactNode
  className?: string
}

export function CornerFrame({ children, className = '' }: CornerFrameProps) {
  return (
    <div className={`corner-frame ${className}`}>
      <span aria-hidden="true" className="corner corner-tl" />
      <span aria-hidden="true" className="corner corner-tr" />
      <span aria-hidden="true" className="corner corner-bl" />
      <span aria-hidden="true" className="corner corner-br" />
      {children}
    </div>
  )
}
