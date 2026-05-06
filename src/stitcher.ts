export type StitchImage = {
  name: string
  width: number
  height: number
  data: Uint8ClampedArray
}

export type StitchSettings = {
  fastMatch: boolean
  tolerance: number
  threshold: number
  minOverlap: number
  blockSize: number
  blockStep: number
  maxCandidates: number
  maxPairNeighbors: number
  exhaustivePairLimit: number
}

export type PairEdge = {
  from: number
  to: number
  dx: number
  dy: number
  score: number
  overlapPixels: number
  checkedPixels: number
  weight: number
  votes: number
}

export type Placement = {
  x: number
  y: number
}

export type StitchResultData = {
  width: number
  height: number
  edges: PairEdge[]
  selectedEdges: PairEdge[]
  placements: Placement[]
  settings: StitchSettings
  warnings: string[]
}

export type ComposedStitchData = {
  data: Uint8ClampedArray
  width: number
  height: number
}

export type ProgressState = {
  label: string
  done: number
  total: number
}

type TranslationCandidate = {
  dx: number
  dy: number
  votes: number
}

type FeaturePoint = {
  x: number
  y: number
  key: number
  strength: number
}

type FeatureIndex = Map<number, FeaturePoint[]>

type PairCandidate = {
  from: number
  to: number
  score: number
}

const maxFeatureBucketImages = 12

export const defaultSettings: StitchSettings = {
  fastMatch: true,
  tolerance: 12,
  threshold: 0.97,
  minOverlap: 8000,
  blockSize: 28,
  blockStep: 1,
  maxCandidates: 80,
  maxPairNeighbors: 6,
  exhaustivePairLimit: 8,
}

export function pixelOffset(width: number, x: number, y: number) {
  return (y * width + x) * 4
}

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

export function evaluateTranslation(a: StitchImage, b: StitchImage, dx: number, dy: number, tolerance: number) {
  const startX = Math.max(0, dx)
  const startY = Math.max(0, dy)
  const endX = Math.min(a.width, dx + b.width)
  const endY = Math.min(a.height, dy + b.height)
  const overlapWidth = endX - startX
  const overlapHeight = endY - startY

  if (overlapWidth <= 0 || overlapHeight <= 0) {
    return { score: 0, overlapPixels: 0, checkedPixels: 0 }
  }

  const overlapPixels = overlapWidth * overlapHeight
  const stride = overlapPixels > 1_500_000 ? 3 : overlapPixels > 500_000 ? 2 : 1
  let matched = 0
  let checked = 0

  for (let y = startY; y < endY; y += stride) {
    let aOffset = pixelOffset(a.width, startX, y)
    let bOffset = pixelOffset(b.width, startX - dx, y - dy)

    for (let x = startX; x < endX; x += stride) {
      const dr = Math.abs(a.data[aOffset] - b.data[bOffset])
      const dg = Math.abs(a.data[aOffset + 1] - b.data[bOffset + 1])
      const db = Math.abs(a.data[aOffset + 2] - b.data[bOffset + 2])

      if (dr <= tolerance && dg <= tolerance && db <= tolerance) {
        matched += 1
      }

      checked += 1
      aOffset += 4 * stride
      bOffset += 4 * stride
    }
  }

  return {
    score: checked === 0 ? 0 : matched / checked,
    overlapPixels,
    checkedPixels: checked,
  }
}

function grayAt(image: StitchImage, x: number, y: number) {
  const offset = pixelOffset(image.width, x, y)
  return (image.data[offset] * 77 + image.data[offset + 1] * 150 + image.data[offset + 2] * 29) >> 8
}

function featureKey(image: StitchImage, x: number, y: number) {
  const center = grayAt(image, x, y) >> 4
  const left = grayAt(image, x - 2, y) >> 5
  const right = grayAt(image, x + 2, y) >> 5
  const up = grayAt(image, x, y - 2) >> 5
  const down = grayAt(image, x, y + 2) >> 5
  const nw = grayAt(image, x - 2, y - 2) >> 5
  const se = grayAt(image, x + 2, y + 2) >> 5

  return center | (left << 4) | (right << 7) | (up << 10) | (down << 13) | (nw << 16) | (se << 19)
}

function buildFeaturePoints(image: StitchImage, settings: StitchSettings) {
  const features: FeaturePoint[] = []
  const stride = Math.max(1, Math.round(settings.blockStep))
  const border = 3

  for (let y = border; y < image.height - border; y += stride) {
    for (let x = border; x < image.width - border; x += stride) {
      const gx = Math.abs(grayAt(image, x + 1, y) - grayAt(image, x - 1, y))
      const gy = Math.abs(grayAt(image, x, y + 1) - grayAt(image, x, y - 1))
      const gd = Math.abs(grayAt(image, x + 1, y + 1) - grayAt(image, x - 1, y - 1))
      const strength = gx + gy + Math.floor(gd / 2)

      if (strength < settings.blockSize) continue

      features.push({
        x,
        y,
        key: featureKey(image, x, y),
        strength,
      })
    }
  }

  return features.sort((left, right) => right.strength - left.strength).slice(0, 7000)
}

function buildFeatureIndex(features: FeaturePoint[]): FeatureIndex {
  const index = new Map<number, FeaturePoint[]>()

  for (const feature of features) {
    const entries = index.get(feature.key)
    if (entries) {
      if (entries.length < 60) entries.push(feature)
    } else {
      index.set(feature.key, [feature])
    }
  }

  for (const [key, entries] of index) {
    if (entries.length > 45) index.delete(key)
  }

  return index
}

function pairKey(from: number, to: number) {
  return `${from},${to}`
}

function allPairCandidates(imageCount: number): PairCandidate[] {
  const pairs: PairCandidate[] = []

  for (let from = 0; from < imageCount; from++) {
    for (let to = from + 1; to < imageCount; to++) {
      pairs.push({ from, to, score: 0 })
    }
  }

  return pairs
}

function buildPairCandidates(featureIndexes: FeatureIndex[], imageCount: number, settings: StitchSettings) {
  if (!settings.fastMatch || imageCount <= settings.exhaustivePairLimit) return allPairCandidates(imageCount)

  const keyImages = new Map<number, Array<{ count: number; image: number }>>()

  for (let image = 0; image < featureIndexes.length; image++) {
    for (const [key, entries] of featureIndexes[image]) {
      const images = keyImages.get(key)
      const item = { count: entries.length, image }

      if (images) {
        images.push(item)
      } else {
        keyImages.set(key, [item])
      }
    }
  }

  const pairScores = new Map<string, PairCandidate>()

  for (const images of keyImages.values()) {
    if (images.length < 2 || images.length > maxFeatureBucketImages) continue

    for (let left = 0; left < images.length; left++) {
      for (let right = left + 1; right < images.length; right++) {
        const from = Math.min(images[left].image, images[right].image)
        const to = Math.max(images[left].image, images[right].image)
        const key = pairKey(from, to)
        const score = Math.min(images[left].count, images[right].count)
        const candidate = pairScores.get(key)

        if (candidate) {
          candidate.score += score
        } else {
          pairScores.set(key, { from, to, score })
        }
      }
    }
  }

  if (pairScores.size === 0) return allPairCandidates(imageCount)

  const neighborLimit = Math.min(imageCount - 1, Math.max(1, Math.round(settings.maxPairNeighbors)))
  const candidatesByImage = Array.from({ length: imageCount }, () => [] as PairCandidate[])

  for (const candidate of pairScores.values()) {
    candidatesByImage[candidate.from].push(candidate)
    candidatesByImage[candidate.to].push(candidate)
  }

  const selected = new Map<string, PairCandidate>()

  for (const candidates of candidatesByImage) {
    for (const candidate of candidates.sort((left, right) => right.score - left.score).slice(0, neighborLimit)) {
      selected.set(pairKey(candidate.from, candidate.to), candidate)
    }
  }

  return [...selected.values()].sort((left, right) => right.score - left.score)
}

function findTranslationCandidates(
  a: StitchImage,
  b: StitchImage,
  aFeatures: FeaturePoint[],
  bIndex: FeatureIndex,
  settings: StitchSettings,
) {
  const votes = new Map<string, TranslationCandidate>()

  for (const aFeature of aFeatures) {
    const matches = bIndex.get(aFeature.key)
    if (!matches) continue

    for (const bFeature of matches) {
      const dx = aFeature.x - bFeature.x
      const dy = aFeature.y - bFeature.y
      const overlapWidth = Math.min(a.width, dx + b.width) - Math.max(0, dx)
      const overlapHeight = Math.min(a.height, dy + b.height) - Math.max(0, dy)

      if (overlapWidth * overlapHeight < settings.minOverlap) continue

      const key = `${dx},${dy}`
      const candidate = votes.get(key)

      if (candidate) {
        candidate.votes += 1
      } else {
        votes.set(key, { dx, dy, votes: 1 })
      }
    }
  }

  return [...votes.values()]
    .sort((left, right) => right.votes - left.votes)
    .slice(0, Math.max(settings.maxCandidates, 12))
}

function refineCandidate(a: StitchImage, b: StitchImage, candidate: TranslationCandidate, settings: StitchSettings) {
  const radius = Math.max(1, Math.floor(settings.blockStep / 2))
  let best = candidate
  let bestEvaluation = evaluateTranslation(a, b, candidate.dx, candidate.dy, settings.tolerance)

  for (let dy = candidate.dy - radius; dy <= candidate.dy + radius; dy++) {
    for (let dx = candidate.dx - radius; dx <= candidate.dx + radius; dx++) {
      if (dx === candidate.dx && dy === candidate.dy) continue

      const evaluation = evaluateTranslation(a, b, dx, dy, settings.tolerance)
      const nextWeight = evaluation.score * evaluation.overlapPixels
      const bestWeight = bestEvaluation.score * bestEvaluation.overlapPixels

      if (evaluation.overlapPixels >= settings.minOverlap && nextWeight > bestWeight) {
        best = { dx, dy, votes: candidate.votes }
        bestEvaluation = evaluation
      }
    }
  }

  return { candidate: best, evaluation: bestEvaluation }
}

function findPairEdge(
  a: StitchImage,
  b: StitchImage,
  from: number,
  to: number,
  aFeatures: FeaturePoint[],
  bIndex: FeatureIndex,
  settings: StitchSettings,
): PairEdge | null {
  let best: PairEdge | null = null

  for (const roughCandidate of findTranslationCandidates(a, b, aFeatures, bIndex, settings)) {
    const { candidate, evaluation } = refineCandidate(a, b, roughCandidate, settings)

    if (evaluation.overlapPixels < settings.minOverlap || evaluation.score < settings.threshold) {
      continue
    }

    const edge: PairEdge = {
      from,
      to,
      dx: candidate.dx,
      dy: candidate.dy,
      score: evaluation.score,
      overlapPixels: evaluation.overlapPixels,
      checkedPixels: evaluation.checkedPixels,
      weight: evaluation.score * evaluation.overlapPixels,
      votes: candidate.votes,
    }

    if (!best || edge.weight > best.weight) {
      best = edge
    }
  }

  return best
}

class DisjointSet {
  private parents: number[]

  constructor(size: number) {
    this.parents = Array.from({ length: size }, (_, index) => index)
  }

  find(value: number): number {
    if (this.parents[value] !== value) {
      this.parents[value] = this.find(this.parents[value])
    }
    return this.parents[value]
  }

  union(a: number, b: number) {
    const rootA = this.find(a)
    const rootB = this.find(b)

    if (rootA === rootB) return false

    this.parents[rootB] = rootA
    return true
  }
}

function maximumSpanningTree(edges: PairEdge[], imageCount: number) {
  const selected: PairEdge[] = []
  const sets = new DisjointSet(imageCount)

  for (const edge of [...edges].sort((left, right) => right.weight - left.weight)) {
    if (sets.union(edge.from, edge.to)) {
      selected.push(edge)
    }
    if (selected.length === imageCount - 1) break
  }

  return selected
}

function calculatePlacements(edges: PairEdge[], imageCount: number) {
  const placements: Array<Placement | null> = Array.from({ length: imageCount }, () => null)
  const adjacency = Array.from({ length: imageCount }, () => [] as Array<{ next: number; dx: number; dy: number }>)

  for (const edge of edges) {
    adjacency[edge.from].push({ next: edge.to, dx: edge.dx, dy: edge.dy })
    adjacency[edge.to].push({ next: edge.from, dx: -edge.dx, dy: -edge.dy })
  }

  placements[0] = { x: 0, y: 0 }
  const queue = [0]

  while (queue.length > 0) {
    const current = queue.shift()!
    const currentPlacement = placements[current]!

    for (const edge of adjacency[current]) {
      if (placements[edge.next]) continue

      placements[edge.next] = {
        x: currentPlacement.x + edge.dx,
        y: currentPlacement.y + edge.dy,
      }
      queue.push(edge.next)
    }
  }

  return placements
}

function getCanvasBounds(images: StitchImage[], placements: Placement[]) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (let index = 0; index < images.length; index++) {
    const image = images[index]
    const placement = placements[index]
    minX = Math.min(minX, placement.x)
    minY = Math.min(minY, placement.y)
    maxX = Math.max(maxX, placement.x + image.width)
    maxY = Math.max(maxY, placement.y + image.height)
  }

  return {
    height: Math.ceil(maxY - minY),
    minX,
    minY,
    width: Math.ceil(maxX - minX),
  }
}

export function composeImages(
  images: StitchImage[],
  placements: Placement[],
  settings: StitchSettings,
): ComposedStitchData {
  const { height, minX, minY, width } = getCanvasBounds(images, placements)
  const output = new Uint8ClampedArray(width * height * 4)
  const filled = new Uint8Array(width * height)

  for (let index = 0; index < images.length; index++) {
    const image = images[index]
    const placement = placements[index]
    const offsetX = Math.round(placement.x - minX)
    const offsetY = Math.round(placement.y - minY)

    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const sourceOffset = pixelOffset(image.width, x, y)
        const outputIndex = (offsetY + y) * width + offsetX + x
        const outputOffset = outputIndex * 4

        if (filled[outputIndex] === 0) {
          output[outputOffset] = image.data[sourceOffset]
          output[outputOffset + 1] = image.data[sourceOffset + 1]
          output[outputOffset + 2] = image.data[sourceOffset + 2]
          output[outputOffset + 3] = 255
          filled[outputIndex] = 1
          continue
        }

        const dr = Math.abs(output[outputOffset] - image.data[sourceOffset])
        const dg = Math.abs(output[outputOffset + 1] - image.data[sourceOffset + 1])
        const db = Math.abs(output[outputOffset + 2] - image.data[sourceOffset + 2])

        if (dr <= settings.tolerance && dg <= settings.tolerance && db <= settings.tolerance) {
          output[outputOffset] = clampByte((output[outputOffset] + image.data[sourceOffset]) / 2)
          output[outputOffset + 1] = clampByte((output[outputOffset + 1] + image.data[sourceOffset + 1]) / 2)
          output[outputOffset + 2] = clampByte((output[outputOffset + 2] + image.data[sourceOffset + 2]) / 2)
        }
      }
    }
  }

  return {
    data: output,
    width,
    height,
  }
}

export async function stitchImages(
  images: StitchImage[],
  settings: StitchSettings,
  onProgress: (progress: ProgressState) => void = () => {},
  onYield: () => Promise<void> = async () => {},
): Promise<StitchResultData> {
  const features: FeaturePoint[][] = []
  const featureIndexes: FeatureIndex[] = []
  const edges: PairEdge[] = []
  let completedPairs = 0

  for (let index = 0; index < images.length; index++) {
    onProgress({
      label: `Extracting anchors from ${images[index].name}`,
      done: index,
      total: images.length,
    })
    const imageFeatures = buildFeaturePoints(images[index], settings)
    features.push(imageFeatures)
    featureIndexes.push(buildFeatureIndex(imageFeatures))
    await onYield()
  }

  const pairCandidates = buildPairCandidates(featureIndexes, images.length, settings)
  const totalPairs = pairCandidates.length

  for (const { from, to } of pairCandidates) {
    onProgress({
      label: `${images[from].name} / ${images[to].name}`,
      done: completedPairs,
      total: totalPairs,
    })

    const edge = findPairEdge(images[from], images[to], from, to, features[from], featureIndexes[to], settings)
    if (edge) edges.push(edge)

    completedPairs += 1
    await onYield()
  }

  onProgress({ label: 'Building placement graph', done: totalPairs, total: totalPairs })

  const selectedEdges = maximumSpanningTree(edges, images.length)
  const rawPlacements = calculatePlacements(selectedEdges, images.length)
  const warnings: string[] = []

  if (selectedEdges.length < images.length - 1) {
    warnings.push('Not all images could be connected. Loosen threshold/tolerance or lower minimum overlap.')
  }

  const connectedPlacements = rawPlacements.map((placement, index) => {
    if (placement) return placement
    warnings.push(`${images[index].name} was left unplaced.`)
    return { x: 0, y: 0 }
  })

  const { height, width } = getCanvasBounds(images, connectedPlacements)

  return {
    edges,
    height,
    selectedEdges,
    settings,
    placements: connectedPlacements,
    width,
    warnings,
  }
}
