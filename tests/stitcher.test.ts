import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { defaultSettings, stitchImages, type StitchImage, type StitchSettings } from '../src/stitcher'

function rgba(width: number, height: number, fill = [250, 250, 250]) {
  const data = new Uint8ClampedArray(width * height * 4)

  for (let index = 0; index < width * height; index++) {
    const offset = index * 4
    data[offset] = fill[0]
    data[offset + 1] = fill[1]
    data[offset + 2] = fill[2]
    data[offset + 3] = 255
  }

  return data
}

function offset(width: number, x: number, y: number) {
  return (y * width + x) * 4
}

function makePatternImage(name: string, width: number, height: number, seed: number): StitchImage {
  const data = rgba(width, height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const target = offset(width, x, y)
      const base = (x * 17 + y * 31 + seed * 43) % 256
      data[target] = (base + ((x * y + seed) % 29)) % 256
      data[target + 1] = (base * 3 + x * 5 + seed) % 256
      data[target + 2] = (base * 7 + y * 11 + seed * 2) % 256
    }
  }

  for (let y = 16; y < height; y += 37) {
    for (let x = 0; x < width; x++) {
      const target = offset(width, x, y)
      data[target] = 24
      data[target + 1] = 88
      data[target + 2] = 163
    }
  }

  for (let x = 21; x < width; x += 41) {
    for (let y = 0; y < height; y++) {
      const target = offset(width, x, y)
      data[target] = 218
      data[target + 1] = 94
      data[target + 2] = 51
    }
  }

  return { name, width, height, data }
}

function crop(source: StitchImage, name: string, x: number, y: number, width: number, height: number): StitchImage {
  const data = rgba(width, height)

  for (let yy = 0; yy < height; yy++) {
    for (let xx = 0; xx < width; xx++) {
      const sourceOffset = offset(source.width, x + xx, y + yy)
      const targetOffset = offset(width, xx, yy)
      data[targetOffset] = source.data[sourceOffset]
      data[targetOffset + 1] = source.data[sourceOffset + 1]
      data[targetOffset + 2] = source.data[sourceOffset + 2]
      data[targetOffset + 3] = 255
    }
  }

  return { name, width, height, data }
}

function withSmallNoise(image: StitchImage, name: string, delta: number): StitchImage {
  const data = new Uint8ClampedArray(image.data)

  for (let y = 7; y < image.height; y += 19) {
    for (let x = 5; x < image.width; x += 23) {
      const target = offset(image.width, x, y)
      data[target] = Math.min(255, data[target] + delta)
      data[target + 1] = Math.min(255, data[target + 1] + delta)
      data[target + 2] = Math.min(255, data[target + 2] + delta)
    }
  }

  return { ...image, name, data }
}

async function readPngFixture(path: string): Promise<StitchImage> {
  const buffer = await readFile(new URL(path, import.meta.url))
  const signature = buffer.subarray(0, 8)
  const expectedSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  expect(signature.equals(expectedSignature)).toBe(true)

  let cursor = 8
  let width = 0
  let height = 0
  let colorType = 0
  const compressedParts: Buffer[] = []

  while (cursor < buffer.length) {
    const length = buffer.readUInt32BE(cursor)
    const type = buffer.toString('ascii', cursor + 4, cursor + 8)
    const data = buffer.subarray(cursor + 8, cursor + 8 + length)

    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      colorType = data[9]
      expect(data[8]).toBe(8)
      expect(data[10]).toBe(0)
      expect(data[11]).toBe(0)
      expect(data[12]).toBe(0)
    } else if (type === 'IDAT') {
      compressedParts.push(data)
    } else if (type === 'IEND') {
      break
    }

    cursor += 12 + length
  }

  expect(colorType).toBe(2)

  const bytesPerPixel = 3
  const stride = width * bytesPerPixel
  const inflated = inflateSync(Buffer.concat(compressedParts))
  const data = new Uint8ClampedArray(width * height * 4)
  let sourceOffset = 0
  let previous = new Uint8Array(stride)

  for (let y = 0; y < height; y++) {
    const filter = inflated[sourceOffset]
    sourceOffset += 1
    const row = new Uint8Array(stride)

    for (let x = 0; x < stride; x++) {
      const raw = inflated[sourceOffset + x]
      const left = x >= bytesPerPixel ? row[x - bytesPerPixel] : 0
      const up = previous[x] ?? 0
      const upLeft = x >= bytesPerPixel ? previous[x - bytesPerPixel] : 0

      if (filter === 0) {
        row[x] = raw
      } else if (filter === 1) {
        row[x] = raw + left
      } else if (filter === 2) {
        row[x] = raw + up
      } else if (filter === 3) {
        row[x] = raw + Math.floor((left + up) / 2)
      } else if (filter === 4) {
        const predictor = left + up - upLeft
        const distanceLeft = Math.abs(predictor - left)
        const distanceUp = Math.abs(predictor - up)
        const distanceUpLeft = Math.abs(predictor - upLeft)
        const paeth = distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft ? left : distanceUp <= distanceUpLeft ? up : upLeft
        row[x] = raw + paeth
      } else {
        throw new Error(`Unsupported PNG filter ${filter}`)
      }
    }

    for (let x = 0; x < width; x++) {
      const source = x * bytesPerPixel
      const target = offset(width, x, y)
      data[target] = row[source]
      data[target + 1] = row[source + 1]
      data[target + 2] = row[source + 2]
      data[target + 3] = 255
    }

    sourceOffset += stride
    previous = row
  }

  return { name: path.split('/').at(-1) ?? path, width, height, data }
}

const testSettings: StitchSettings = {
  ...defaultSettings,
  tolerance: 14,
  threshold: 0.98,
  minOverlap: 2_000,
  blockSize: 20,
  blockStep: 1,
  maxCandidates: 50,
}

describe('stitchImages', () => {
  test('stitches two translated screenshots at integer-pixel precision', async () => {
    const base = makePatternImage('base', 180, 150, 1)
    const first = crop(base, 'first', 0, 0, 100, 86)
    const second = crop(base, 'second', 37, 29, 106, 92)

    const result = await stitchImages([first, second], testSettings)

    expect(result.warnings).toHaveLength(0)
    expect(result.selectedEdges).toHaveLength(1)
    expect(result.selectedEdges[0]).toMatchObject({ dx: 37, dy: 29, score: 1 })
    expect(result.width).toBe(143)
    expect(result.height).toBe(121)
  })

  test('places unordered n=3 screenshots through the maximum spanning tree', async () => {
    const base = makePatternImage('base', 220, 190, 2)
    const root = crop(base, 'root', 24, 18, 112, 92)
    const leftTop = crop(base, 'leftTop', 0, 0, 116, 92)
    const lowerRight = crop(base, 'lowerRight', 69, 61, 120, 98)

    const result = await stitchImages([lowerRight, root, leftTop], testSettings)

    expect(result.warnings).toHaveLength(0)
    expect(result.selectedEdges).toHaveLength(2)
    expect(result.width).toBe(189)
    expect(result.height).toBe(159)

    const rootPlacement = result.placements[1]
    const leftTopPlacement = result.placements[2]
    expect(rootPlacement.x - leftTopPlacement.x).toBe(24)
    expect(rootPlacement.y - leftTopPlacement.y).toBe(18)
  })

  test('keeps slightly noisy overlap connected when under tolerance', async () => {
    const base = makePatternImage('base', 180, 150, 3)
    const first = crop(base, 'first', 0, 0, 100, 86)
    const second = withSmallNoise(crop(base, 'second', 37, 29, 106, 92), 'second-noisy', 5)

    const result = await stitchImages([first, second], testSettings)

    expect(result.warnings).toHaveLength(0)
    expect(result.selectedEdges[0]).toMatchObject({ dx: 37, dy: 29 })
    expect(result.selectedEdges[0].score).toBeGreaterThan(0.99)
  })

  test('does not connect unrelated screenshots', async () => {
    const first = crop(makePatternImage('base-a', 180, 150, 4), 'first', 0, 0, 100, 86)
    const second = crop(makePatternImage('base-b', 180, 150, 99), 'second', 37, 29, 106, 92)

    const result = await stitchImages([first, second], testSettings)

    expect(result.selectedEdges).toHaveLength(0)
    expect(result.warnings.some((warning) => warning.includes('Not all images could be connected'))).toBe(true)
  })

  test('stitches example screenshot crops from disk', async () => {
    const first = await readPngFixture('../examples/sample_site_03_part_01.png')
    const second = await readPngFixture('../examples/sample_site_03_part_02.png')

    const result = await stitchImages([first, second], defaultSettings)

    expect(result.warnings).toHaveLength(0)
    expect(result.selectedEdges).toHaveLength(1)
    expect(result.selectedEdges[0]).toMatchObject({ dx: 660, dy: 0, score: 1 })
    expect(result.width).toBe(1440)
    expect(result.height).toBe(700)
  })
})
