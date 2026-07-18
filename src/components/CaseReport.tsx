type CaseReportProps = {
  report: string
}

export function CaseReport({ report }: CaseReportProps) {
  return (
    <section className="case-report" aria-labelledby="case-report-title">
      <h2 id="case-report-title">Informe del caso</h2>
      <div className="case-report__paper">
        <span className="case-report__clip" aria-hidden="true" />
        <p>{report}</p>
        <p className="case-report__note">Revisión asignada al detective en turno.</p>
      </div>
    </section>
  )
}
