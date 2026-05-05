import { ChevronDown, Settings2 } from 'lucide-react'
import type { StitchSettings } from '../stitcher'
import { formatScore } from '../utils/format'

type SettingsPanelProps = {
  settings: StitchSettings
  onChange: (settings: StitchSettings) => void
}

export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  return (
    <details className="group rounded-lg border border-[#d8d2c7] bg-white p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#151515]">
        <span className="flex items-center gap-2">
          <Settings2 size={16} />
          Parameters
        </span>
        <ChevronDown className="text-[#6a6258] transition group-open:rotate-180" size={16} />
      </summary>

      <p className="mt-3 text-xs leading-5 text-[#746c60]">
        Matching is stricter when values go up. Loosen these if screenshots fail to connect; tighten them when false
        overlaps appear.
      </p>

      <div className="mt-4">
        <label className="mb-4 block text-sm">
          <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
            Tolerance <strong>{settings.tolerance}</strong>
          </span>
          <input
            className="w-full accent-[#1d6154]"
            max={48}
            min={0}
            onChange={(event) => onChange({ ...settings, tolerance: Number(event.target.value) })}
            type="range"
            value={settings.tolerance}
          />
          <span className="mt-1 block text-xs leading-4 text-[#746c60]">Allowed RGB difference per pixel.</span>
        </label>

        <label className="mb-4 block text-sm">
          <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
            Score threshold <strong>{formatScore(settings.threshold)}</strong>
          </span>
          <input
            className="w-full accent-[#1d6154]"
            max={1}
            min={0.9}
            onChange={(event) => onChange({ ...settings, threshold: Number(event.target.value) })}
            step={0.001}
            type="range"
            value={settings.threshold}
          />
          <span className="mt-1 block text-xs leading-4 text-[#746c60]">Minimum match quality for a pair.</span>
        </label>

        <label className="mb-4 block text-sm">
          <span className="mb-1 flex justify-between text-xs font-medium text-[#5f594f]">
            Minimum overlap <strong>{settings.minOverlap.toLocaleString()} px</strong>
          </span>
          <input
            className="w-full accent-[#1d6154]"
            max={80000}
            min={1000}
            onChange={(event) => onChange({ ...settings, minOverlap: Number(event.target.value) })}
            step={1000}
            type="range"
            value={settings.minOverlap}
          />
          <span className="mt-1 block text-xs leading-4 text-[#746c60]">Required shared area before a match is trusted.</span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-[#5f594f]">
            Feature strength
            <input
              className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm"
              max={96}
              min={8}
              onChange={(event) => onChange({ ...settings, blockSize: Number(event.target.value) })}
              type="number"
              value={settings.blockSize}
            />
            <span className="mt-1 block text-xs font-normal leading-4 text-[#746c60]">Higher keeps sharper anchors.</span>
          </label>
          <label className="text-xs font-medium text-[#5f594f]">
            Feature stride
            <input
              className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm"
              max={24}
              min={1}
              onChange={(event) => onChange({ ...settings, blockStep: Number(event.target.value) })}
              type="number"
              value={settings.blockStep}
            />
            <span className="mt-1 block text-xs font-normal leading-4 text-[#746c60]">Higher scans faster with fewer anchors.</span>
          </label>
        </div>
      </div>
    </details>
  )
}
