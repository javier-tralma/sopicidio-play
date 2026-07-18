type CaseMetadataProps = {
  location: string
  victim: string
}

const MetadataRow = ({ label, value }: { label: string; value: string }) => (
  <div className="metadata-row">
    <dt>{label}</dt>
    <dd>{value}</dd>
  </div>
)

export function CaseMetadata({ location, victim }: CaseMetadataProps) {
  return (
    <dl className="metadata-list">
      <MetadataRow label="Lugar" value={location} />
      <MetadataRow label="Víctima" value={victim} />
    </dl>
  )
}
