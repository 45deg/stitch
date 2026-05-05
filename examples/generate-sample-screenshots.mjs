import { mkdirSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const examplesDir = join(root, 'examples')
const tempDir = join(examplesDir, '.generated-sites')
const siteDir = join(tempDir, 'site')
const distDir = join(tempDir, 'dist')
const size = { width: 1440, height: 1080 }

const samples = [
  {
    id: '01',
    title: 'Aurora Bank',
    html: bankHtml,
    crops: [
      [0, 0, 860, 620],
      [560, 120, 880, 620],
      [120, 520, 900, 560],
    ],
  },
  {
    id: '02',
    title: 'Mori Table',
    html: restaurantHtml,
    crops: [
      [0, 0, 760, 650],
      [620, 0, 820, 650],
      [220, 520, 820, 560],
      [760, 500, 680, 580],
    ],
  },
  {
    id: '03',
    title: 'Tidal Notes',
    html: editorialHtml,
    crops: [
      [0, 0, 920, 620],
      [660, 0, 780, 700],
    ],
  },
  {
    id: '04',
    title: 'ForgeGrid',
    html: saasHtml,
    crops: [
      [0, 0, 800, 620],
      [640, 0, 800, 620],
      [0, 460, 820, 620],
      [620, 440, 820, 640],
    ],
  },
  {
    id: '05',
    title: 'Oriel Gallery',
    html: galleryHtml,
    crops: [
      [0, 0, 840, 660],
      [560, 0, 880, 660],
      [260, 520, 900, 560],
    ],
  },
]

function run(command, args, label) {
  const result = spawnSync(command, args, { encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`Failed to ${label}:\n${result.stderr || result.stdout}`)
  }
}

function findBinary(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' })
  return result.status === 0 ? command : null
}

function imageTool() {
  const magick = findBinary('magick', ['-version'])
  if (magick) return magick
  const convert = findBinary('convert', ['-version'])
  if (convert) return convert
  throw new Error('ImageMagick was not found. Install magick/convert to crop screenshots.')
}

function chromeBinary() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    findBinary('google-chrome', ['--version']),
    findBinary('chromium', ['--version']),
    findBinary('chromium-browser', ['--version']),
  ].filter(Boolean)

  return candidates[0] ?? null
}

function page(title, bodyClass, content) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <script type="module" src="/src/main.js"></script>
  </head>
  <body class="${bodyClass}">
    <main class="h-[1080px] w-[1440px] overflow-hidden">${content}</main>
  </body>
</html>`
}

function nav(brand, markClass, textClass = 'text-neutral-900', navClass = 'text-neutral-500') {
  return `<header class="flex h-[104px] items-center border-b border-black/10 px-12">
    <div class="${markClass} mr-4 h-9 w-9 rounded-lg"></div>
    <div class="${textClass} text-[22px] font-bold">${brand}</div>
    <nav class="${navClass} ml-auto flex gap-9 text-sm font-semibold">
      <span>Overview</span><span>Work</span><span>Signals</span><span>Contact</span>
    </nav>
  </header>`
}

function bankHtml() {
  return page(
    'Aurora Bank',
    'm-0 bg-[#f4f0e7] font-sans text-neutral-950',
    `${nav('Aurora Bank', 'bg-teal-700')}
    <section class="grid grid-cols-[1fr_620px] gap-16 px-14 pt-11">
      <div class="pt-3">
        <p class="mb-8 text-sm font-extrabold tracking-[0.14em] text-teal-700">FINTECH COMMAND CENTER</p>
        <h1 class="max-w-[610px] text-[62px] font-extrabold leading-[1.05]">Cashflow without the clutter</h1>
        <p class="mt-6 max-w-[620px] text-[22px] leading-8 text-neutral-600">Balances, cards, savings goals, and risk alerts share one dense workspace.</p>
        <div class="mt-12 flex gap-6">
          <button class="h-12 rounded-lg bg-teal-700 px-6 text-[15px] font-bold text-white">Review accounts</button>
          <button class="h-12 rounded-lg border border-stone-300 bg-white px-7 text-[15px] font-bold">Export CSV</button>
        </div>
      </div>
      <div class="rounded-lg bg-[#10231f] p-8 text-white">
        <p class="text-sm font-bold text-white/70">Live snapshot</p>
        <div class="mt-12 flex h-[300px] items-end gap-7">
          ${[180, 270, 150, 330, 230, 290].map((height, index) => `<div class="w-[54px] rounded-t-lg ${index % 2 ? 'bg-teal-700' : 'bg-stone-200'}" style="height:${height}px"></div>`).join('')}
        </div>
        <div class="mt-4 grid grid-cols-3 gap-5">${['Flow +18%', 'Risk low', 'Goals 72%'].map((item) => `<div class="rounded-lg bg-white/10 p-4 text-lg font-bold">${item}</div>`).join('')}</div>
      </div>
    </section>
    <section class="grid grid-cols-[590px_1fr] gap-11 px-14 pt-14">
      <div class="rounded-lg border border-stone-300 bg-white p-8"><h2 class="text-xl font-bold">Operating rhythm</h2>${['Discovery', 'Planning', 'Delivery', 'Review', 'Close'].map((row, index) => `<div class="mt-6 grid grid-cols-[130px_1fr] items-center gap-3 text-[15px] font-semibold"><span>${row}</span><div class="h-2.5 rounded-full bg-stone-200"><div class="h-2.5 rounded-full bg-teal-700" style="width:${54 + index * 8}%"></div></div></div>`).join('')}</div>
      <div class="rounded-lg border border-stone-300 bg-white p-8"><h2 class="text-xl font-bold">Transactions</h2>${['Payroll +4,820', 'Travel -420', 'Vendor -1,140', 'Card -86', 'Reserve +900'].map((row) => `<div class="mt-5 flex items-center border-t border-stone-100 pt-4"><span class="mr-4 h-5 w-5 rounded-full bg-teal-700"></span><span class="text-[15px] font-semibold">${row}</span></div>`).join('')}</div>
    </section>`,
  )
}

function restaurantHtml() {
  return page(
    'Mori Table',
    'm-0 bg-[#211715] font-sans text-[#2b201d]',
    `<div class="grid h-full grid-cols-[760px_1fr]">
      <div class="bg-[#f7eee8]">${nav('Mori Table', 'bg-rose-700', 'text-[#2b201d]', 'text-[#7c645e]')}
        <section class="px-16 pt-14"><p class="text-sm font-extrabold tracking-[0.14em] text-rose-700">SEASONAL RESTAURANT</p><h1 class="mt-10 text-[60px] font-extrabold leading-[1.06]">Fermentation, fire, and quiet service</h1><p class="mt-6 text-[22px] leading-8 text-[#62524d]">A compact tasting menu built from morning market finds and cellar notes.</p><button class="mt-12 h-12 rounded-lg bg-rose-700 px-11 text-[15px] font-bold text-white">Reserve</button></section>
        <section class="mx-16 mt-60 rounded-lg bg-white/70 p-8"><h2 class="text-[22px] font-bold">Menu notes</h2>${['Koji turnip broth', 'Charcoal river fish', 'Aged rice custard', 'Plum leaf granita'].map((item, index) => `<div class="mt-6 flex border-t border-[#ddc9bd] pt-5 text-[19px] font-semibold"><span>${item}</span><span class="ml-auto text-sm font-bold text-rose-700">0${index + 1}</span></div>`).join('')}</section>
      </div>
      <div class="px-8 pt-[130px] text-white">
        <div class="relative h-[380px] rounded-lg bg-[#3a2520]"><div class="absolute left-[150px] top-[62px] h-[252px] w-[252px] rounded-full bg-[#e3b47d]"></div><div class="absolute left-[230px] top-[72px] h-[156px] w-[156px] rounded-full bg-red-900/80"></div><div class="absolute left-[334px] top-[122px] h-[184px] w-[184px] rounded-full bg-[#f3dac0]"></div></div>
        <div class="mt-9 grid grid-cols-2 gap-7"><div class="rounded-lg bg-[#f4dfca] p-6 text-[#2b201d]"><p class="text-lg font-bold">Tonight</p><p class="mt-5 text-[28px] font-extrabold">2 seats at 20:30</p></div><div class="rounded-lg bg-[#5b342d] p-6"><p class="text-lg font-bold">Menu</p><p class="mt-5 text-[28px] font-extrabold">7 courses</p></div></div>
        <div class="mt-10 rounded-lg bg-[#2f1c18] p-8"><h2 class="text-[26px] font-extrabold">Cellar pairing</h2><p class="mt-5 text-xl leading-8 text-[#d8c8be]">Three chilled pours, one warm sake, and a bitter citrus finish.</p></div>
      </div>
    </div>`,
  )
}

function editorialHtml() {
  return page(
    'Tidal Notes',
    'm-0 bg-[#eef4f8] font-sans text-slate-950',
    `${nav('Tidal Notes', 'bg-blue-600')}
    <section class="grid grid-cols-[1fr_560px] gap-24 px-14 pt-11">
      <div class="pt-3"><p class="text-sm font-extrabold tracking-[0.16em] text-blue-600">ISSUE 14</p><h1 class="mt-12 text-[70px] font-extrabold leading-[1.05]">Cities make their own midnight weather</h1><p class="mt-6 text-[23px] leading-9 text-slate-600">Essays on music rooms, waterfront trains, and the rituals of small hours.</p><button class="mt-12 h-12 rounded-lg bg-slate-950 px-8 text-[15px] font-bold text-white">Read the issue</button></div>
      <article class="h-[740px] rounded-lg bg-slate-950 p-[50px] text-white"><div class="h-[260px] bg-blue-600/75"></div><div class="mt-16 border-t-2 border-white/50 pt-12"><p class="text-sm font-extrabold tracking-[0.14em] text-blue-300">FEATURE</p><h2 class="mt-7 text-[44px] font-extrabold leading-tight">The long echo of basement clubs</h2><p class="mt-7 text-lg text-blue-100">By Lina Crest</p></div></article>
    </section>
    <section class="mx-14 mt-[-280px] w-[610px] rounded-lg border border-slate-300 bg-white p-8">${['The terminal after rain', 'How labels archive silence', 'A night bus atlas'].map((item, index) => `<div class="border-b border-slate-200 py-5"><h2 class="text-[28px] font-bold">${item}</h2><p class="mt-1 text-sm font-bold text-blue-600">${[12, 18, 9][index]} min</p></div>`).join('')}</section>`,
  )
}

function saasHtml() {
  return page(
    'ForgeGrid',
    'm-0 bg-[#f3f1f7] font-sans text-neutral-950',
    `<div class="grid h-full grid-cols-[250px_1fr]">
      <aside class="bg-[#1f1b2e] px-7 py-10 text-white"><h1 class="text-2xl font-extrabold">ForgeGrid</h1><nav class="mt-14 space-y-4">${['Ops', 'Routes', 'Inventory', 'Alerts', 'Teams'].map((item, index) => `<div class="rounded-lg ${index === 0 ? 'bg-violet-600' : 'bg-white/10'} px-7 py-3.5 text-[15px] font-bold">${item}</div>`).join('')}</nav></aside>
      <section class="px-12 pt-10"><h1 class="text-[38px] font-extrabold">Field operations</h1><p class="mt-3 text-lg text-[#5b5565]">Dispatch, inventory, and exceptions for distributed service teams.</p>
        <div class="mt-9 grid grid-cols-3 gap-8">${['99.98% uptime', '128 sites', '23 alerts'].map((item) => `<div class="rounded-lg border border-violet-200 bg-white p-6"><p class="text-4xl font-extrabold text-[#1f1b2e]">${item.split(' ')[0]}</p><p class="mt-3 text-[15px] font-bold text-violet-600">${item.split(' ').slice(1).join(' ')}</p></div>`).join('')}</div>
        <div class="mt-11 grid grid-cols-[520px_1fr] gap-10"><div class="rounded-lg border border-violet-200 bg-white p-8"><h2 class="text-[21px] font-bold">Route health</h2><div class="mt-10 flex h-[220px] items-end gap-7">${[120, 180, 90, 220, 160, 250].map((height, index) => `<div class="w-11 rounded-t-lg ${index % 2 ? 'bg-violet-600' : 'bg-violet-300'}" style="height:${height}px"></div>`).join('')}</div></div><div class="rounded-lg border border-violet-200 bg-white p-8"><h2 class="text-[21px] font-bold">Open exceptions</h2>${['Forklift battery low', 'Dock B late handoff', 'Van 42 check-in missed', 'Reorder cable kits'].map((item, index) => `<div class="mt-6 flex border-t border-violet-100 pt-5"><span class="mr-4 h-5 w-5 rounded-full ${index === 1 ? 'bg-red-500' : 'bg-violet-600'}"></span><span class="text-base font-semibold">${item}</span></div>`).join('')}</div></div>
        <div class="mt-11 rounded-lg border border-violet-200 bg-white p-8"><h2 class="text-[21px] font-bold">Regional inventory</h2><div class="mt-8 grid grid-cols-4 gap-11">${['North', 'East', 'South', 'West'].map((item, index) => `<div class="rounded-lg bg-violet-50 p-6"><p class="text-lg font-bold">${item}</p><div class="mt-7 h-3 rounded-full bg-violet-200"><div class="h-3 rounded-full bg-violet-600" style="width:${48 + index * 12}%"></div></div></div>`).join('')}</div></div>
      </section>
    </div>`,
  )
}

function galleryHtml() {
  return page(
    'Oriel Gallery',
    'm-0 bg-[#f5f2f8] font-sans text-[#21152b]',
    `${nav('Oriel Gallery', 'bg-purple-600')}
    <section class="grid grid-cols-[1fr_560px] gap-20 px-14 pt-9">
      <div><p class="mt-10 text-sm font-extrabold tracking-[0.14em] text-purple-600">NEW EXHIBITION</p><h1 class="mt-10 text-[78px] font-extrabold leading-none">Quiet Geometry</h1><p class="mt-8 text-[23px] leading-8 text-[#5a5063]">Limited editions, installation views, and collector previews.</p><button class="mt-12 h-12 rounded-lg bg-purple-600 px-8 text-[15px] font-bold text-white">Enter room</button></div>
      <div class="relative h-[360px] rounded-lg bg-[#21152b]"><div class="absolute left-[52px] top-[46px] h-[250px] w-[180px] bg-[#f5f2f8]"></div><div class="absolute left-[286px] top-[46px] h-[180px] w-[220px] bg-purple-300"></div><div class="absolute left-[348px] top-[76px] h-[124px] w-[124px] rounded-full bg-purple-600/80"></div></div>
    </section>
    <section class="mt-[102px] grid grid-cols-3 gap-9 px-14">
      <article class="h-[350px] rounded-lg bg-[#21152b] p-8 text-white"><div class="h-[220px] bg-violet-300"></div><h2 class="mt-8 text-[22px] font-bold">No. 18</h2></article>
      <article class="h-[350px] rounded-lg border border-purple-200 bg-white p-8"><div class="mx-auto mt-4 h-[200px] w-[200px] rounded-full bg-purple-600/80"></div><h2 class="mt-10 text-[22px] font-bold">No. 24</h2></article>
      <article class="h-[350px] rounded-lg bg-[#ece6f2] p-8"><div class="mx-auto mt-5 h-[210px] w-[276px] bg-[#21152b]"></div><h2 class="mt-8 text-[22px] font-bold">No. 31</h2></article>
    </section>`,
  )
}

function writeSite() {
  mkdirSync(join(siteDir, 'src'), { recursive: true })
  writeFileSync(join(siteDir, 'src', 'main.js'), "import './style.css'\n", 'utf8')
  writeFileSync(join(siteDir, 'src', 'style.css'), "@import 'tailwindcss';\n@source '../*.html';\n", 'utf8')
  writeFileSync(
    join(siteDir, 'vite.config.mjs'),
    `import { defineConfig } from 'vite'\nimport tailwindcss from '@tailwindcss/vite'\n\nexport default defineConfig({\n  root: ${JSON.stringify(siteDir)},\n  base: './',\n  plugins: [tailwindcss()],\n  build: {\n    outDir: ${JSON.stringify(distDir)},\n    emptyOutDir: true,\n    rollupOptions: {\n      input: {\n${samples.map((sample) => `        sample_site_${sample.id}: ${JSON.stringify(join(siteDir, `sample_site_${sample.id}.html`))},`).join('\n')}\n      },\n    },\n  },\n})\n`,
    'utf8',
  )

  for (const sample of samples) {
    writeFileSync(join(siteDir, `sample_site_${sample.id}.html`), sample.html(), 'utf8')
  }
}

mkdirSync(tempDir, { recursive: true })
for (const entry of readdirSync(examplesDir)) {
  if (/^sample_site_\d\d(_part_\d\d)?\.png$/.test(entry)) unlinkSync(join(examplesDir, entry))
}

writeSite()
run(join(root, 'node_modules/.bin/vite'), ['build', '--config', join(siteDir, 'vite.config.mjs')], 'build Tailwind sample HTML')

const chrome = chromeBinary()
if (!chrome) throw new Error('Chrome/Chromium was not found. Install Chrome to regenerate HTML screenshots.')

const cropImage = imageTool()
for (const sample of samples) {
  const fullPngPath = join(tempDir, `sample_site_${sample.id}_full.png`)
  const pageUrl = pathToFileURL(join(distDir, `sample_site_${sample.id}.html`)).href
  run(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--allow-file-access-from-files',
      `--window-size=${size.width},${size.height}`,
      '--force-device-scale-factor=1',
      '--virtual-time-budget=1000',
      `--screenshot=${fullPngPath}`,
      pageUrl,
    ],
    `capture ${sample.title}`,
  )

  for (const [index, [x, y, width, height]] of sample.crops.entries()) {
    const part = String(index + 1).padStart(2, '0')
    const outputPath = join(examplesDir, `sample_site_${sample.id}_part_${part}.png`)
    run(cropImage, [fullPngPath, '-crop', `${width}x${height}+${x}+${y}`, '+repage', outputPath], `crop ${sample.title} part ${part}`)
    console.log(`created sample_site_${sample.id}_part_${part}.png`)
  }
}

if (process.env.KEEP_EXAMPLE_TEMP !== '1') {
  rmSync(tempDir, { recursive: true, force: true })
}
