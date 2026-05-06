import { ChevronDown, Gauge, Settings2, SlidersHorizontal, Target } from 'lucide-react'
import { defaultSettings, type StitchSettings } from '../stitcher'
import { formatScore } from '../utils/format'

type SettingsPanelProps = {
  settings: StitchSettings
  onChange: (settings: StitchSettings) => void
}

const presets: Array<{ icon: typeof Gauge; label: string; settings: StitchSettings }> = [
  {
    icon: Gauge,
    label: 'Fast Match',
    settings: defaultSettings,
  },
  {
    icon: Target,
    label: 'Accurate',
    settings: {
      ...defaultSettings,
      fastMatch: false,
      threshold: 0.985,
      maxCandidates: 120,
    },
  },
  {
    icon: SlidersHorizontal,
    label: 'Loose',
    settings: {
      ...defaultSettings,
      tolerance: 20,
      threshold: 0.94,
      minOverlap: 4000,
      maxPairNeighbors: 10,
    },
  },
]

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
        <div className="mb-4 grid grid-cols-3 gap-2" aria-label="Matching presets">
          {presets.map((preset) => {
            const Icon = preset.icon

            return (
              <button
                className="flex h-10 items-center justify-center gap-1.5 rounded-md border border-[#cfc7b9] bg-[#fbfaf6] text-xs font-semibold text-[#4d473e] transition hover:border-[#1d6154] hover:text-[#1d6154]"
                key={preset.label}
                onClick={() => onChange(preset.settings)}
                type="button"
              >
                <Icon size={14} />
                {preset.label}
              </button>
            )
          })}
        </div>

        <label className="mb-4 flex items-start gap-3 rounded-md border border-[#d8d2c7] bg-[#fbfaf6] p-3 text-sm">
          <input
            checked={settings.fastMatch}
            className="mt-0.5 h-4 w-4 accent-[#1d6154]"
            onChange={(event) => onChange({ ...settings, fastMatch: event.target.checked })}
            type="checkbox"
          />
          <span>
            <span className="block text-xs font-semibold text-[#5f594f]">Fast Match</span>
            <span className="mt-1 block text-xs leading-4 text-[#746c60]">
              Limits expensive pair checks to the strongest feature neighbors.
            </span>
          </span>
        </label>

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

        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-[#5f594f]">
            Pair neighbors
            <input
              className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm disabled:bg-[#eee9df]"
              disabled={!settings.fastMatch}
              max={24}
              min={1}
              onChange={(event) => onChange({ ...settings, maxPairNeighbors: Number(event.target.value) })}
              type="number"
              value={settings.maxPairNeighbors}
            />
            <span className="mt-1 block text-xs font-normal leading-4 text-[#746c60]">Higher tries more nearby matches.</span>
          </label>
          <label className="text-xs font-medium text-[#5f594f]">
            Exhaustive below
            <input
              className="mt-1 h-10 w-full rounded-md border border-[#cfc7b9] px-3 text-sm disabled:bg-[#eee9df]"
              disabled={!settings.fastMatch}
              max={32}
              min={2}
              onChange={(event) => onChange({ ...settings, exhaustivePairLimit: Number(event.target.value) })}
              type="number"
              value={settings.exhaustivePairLimit}
            />
            <span className="mt-1 block text-xs font-normal leading-4 text-[#746c60]">Small sets still compare every pair.</span>
          </label>
        </div>
      </div>
    </details>
  )
}
