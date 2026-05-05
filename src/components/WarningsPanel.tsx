type WarningsPanelProps = {
  warnings: string[]
}

export function WarningsPanel({ warnings }: WarningsPanelProps) {
  if (warnings.length === 0) return null

  return (
    <div className="rounded-lg border border-[#e3b8a8] bg-[#fff8f4] p-4">
      <h2 className="mb-3 text-sm font-semibold text-[#7f2d1c]">Warnings</h2>
      <div className="space-y-2">
        {warnings.map((warning) => (
          <p className="rounded-md bg-white px-3 py-2 text-sm text-[#8b331f]" key={warning}>
            {warning}
          </p>
        ))}
      </div>
    </div>
  )
}
