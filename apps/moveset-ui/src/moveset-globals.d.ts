export {}

declare global {
  interface Window {
    Moveset?: {
      muted?: boolean
      manual?: boolean
      define?: unknown
    }
  }
}