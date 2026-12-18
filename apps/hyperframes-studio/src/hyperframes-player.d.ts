import type { HyperframesPlayer as HfPlayerElement } from "@hyperframes/player"

declare module "@hyperframes/player" {
  interface HyperframesPlayer {
    srcdoc: string
  }
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "hyperframes-player": React.ClassAttributes<HfPlayerElement> &
        Partial<HfPlayerElement> & {
          width?: number | string
          height?: number | string
          controls?: boolean
          loop?: boolean
          muted?: boolean
          autoplay?: boolean
          "playback-rate"?: number
        }
    }
  }
}

export {}