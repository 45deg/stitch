import type { StitchImage, StitchResultData } from '../stitcher'

export type LoadedImage = StitchImage & {
  id: string
  url: string
}

export type StitchResult = StitchResultData

export type CanvasBackground = 'transparent' | 'white' | 'black'

export type CanvasBackgroundOption = {
  label: string
  value: CanvasBackground
}

export type NormalizedPlacement = {
  image: LoadedImage
  x: number
  y: number
}
