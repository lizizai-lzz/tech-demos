import { loadOfficeCharts } from '@extend-ai/office-charts/full'
import { loadPages, type Pages } from '@extend-ai/pages'
import { loadSlides, type Slides } from '@extend-ai/slides'

let pagesPromise: Promise<Pages> | undefined
let slidesPromise: Promise<Slides> | undefined
let chartsPromise: ReturnType<typeof loadOfficeCharts> | undefined

export function getPages() {
  pagesPromise ??= loadPages()
  return pagesPromise
}

export function getSlides() {
  slidesPromise ??= loadSlides()
  return slidesPromise
}

export function getOfficeCharts() {
  chartsPromise ??= loadOfficeCharts()
  return chartsPromise
}