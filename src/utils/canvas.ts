import type { CanvasBackground } from '../types/app'
import type { ComposedStitchData } from '../stitcher'

export const canvasBackgrounds: Array<{ label: string; value: CanvasBackground }> = [
  { label: 'Transparent', value: 'transparent' },
  { label: 'White', value: 'white' },
  { label: 'Black', value: 'black' },
]

function drawResultToCanvas(result: ComposedStitchData, background: CanvasBackground) {
  const canvas = document.createElement('canvas')
  canvas.width = result.width
  canvas.height = result.height
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  const pixels = new Uint8ClampedArray(result.data.length)
  pixels.set(result.data)

  if (background === 'transparent') {
    context.putImageData(new ImageData(pixels, result.width, result.height), 0, 0)
    return canvas
  }

  const imageCanvas = document.createElement('canvas')
  imageCanvas.width = result.width
  imageCanvas.height = result.height
  const imageContext = imageCanvas.getContext('2d')

  if (!imageContext) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  context.fillStyle = background === 'white' ? '#ffffff' : '#000000'
  context.fillRect(0, 0, result.width, result.height)
  imageContext.putImageData(new ImageData(pixels, result.width, result.height), 0, 0)
  context.drawImage(imageCanvas, 0, 0)

  return canvas
}

export function resultToDataUrl(result: ComposedStitchData, background: CanvasBackground) {
  const canvas = drawResultToCanvas(result, background)
  return canvas.toDataURL('image/png')
}

export function resultToBlob(result: ComposedStitchData, background: CanvasBackground) {
  const canvas = drawResultToCanvas(result, background)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Failed to export stitched PNG.'))
      }
    }, 'image/png')
  })
}
