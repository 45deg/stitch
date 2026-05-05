import type { LoadedImage } from '../types/app'

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export async function fileToLoadedImage(file: File): Promise<LoadedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, bitmap.width, bitmap.height)
  context.drawImage(bitmap, 0, 0)
  bitmap.close()

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
  return {
    id: makeId(),
    name: file.name,
    width: canvas.width,
    height: canvas.height,
    data: imageData.data,
    url: URL.createObjectURL(file),
  }
}

export function revokeLoadedImages(images: LoadedImage[]) {
  for (const image of images) URL.revokeObjectURL(image.url)
}
