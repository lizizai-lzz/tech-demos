/// <reference path="../hyperframes-player.d.ts" />
import "@hyperframes/player"
import { HyperframesPlayer } from "@hyperframes/player"
import { useEffect, useImperativeHandle, useRef, forwardRef } from "react"
import { cn } from "@/lib/utils"

export type StageAspect = "16:9" | "9:16"

export type ColorGradingState = {
  brightness: number
  contrast: number
  saturation: number
}

export type HyperframesStageHandle = {
  play: () => void
  pause: () => void
  seek: (seconds: number, keepPlaying?: boolean) => void
  getPlayer: () => HyperframesPlayer | null
}

type HyperframesStageProps = {
  html: string
  aspect: StageAspect
  blocked: boolean
  loop: boolean
  playbackRate: number
  colorGrading: ColorGradingState
  className?: string
  onReady?: (duration: number) => void
  onTimeUpdate?: (time: number) => void
  onPausedChange?: (paused: boolean) => void
}

const FRAME_PRESETS: Record<
  StageAspect,
  { width: number; height: number }
> = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
}

export const HyperframesStage = forwardRef<
  HyperframesStageHandle,
  HyperframesStageProps
>(function HyperframesStage(
  {
    html,
    aspect,
    blocked,
    loop,
    playbackRate,
    colorGrading,
    className,
    onReady,
    onTimeUpdate,
    onPausedChange,
  },
  ref,
) {
  const playerRef = useRef<HyperframesPlayer | null>(null)
  const frame = FRAME_PRESETS[aspect]

  useImperativeHandle(ref, () => ({
    play: () => playerRef.current?.play(),
    pause: () => playerRef.current?.pause(),
    seek: (seconds, keepPlaying) =>
      playerRef.current?.seek(seconds, { keepPlaying }),
    getPlayer: () => playerRef.current,
  }))

  useEffect(() => {
    const player = playerRef.current
    if (!player || blocked) return
    if (html) {
      player.setAttribute("srcdoc", html)
    } else {
      player.removeAttribute("srcdoc")
    }
  }, [html, blocked])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    player.loop = loop
  }, [loop])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    player.playbackRate = playbackRate
  }, [playbackRate])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    player.setColorGrading("main", {
      enabled: true,
      adjust: {
        exposure: colorGrading.brightness,
        contrast: colorGrading.contrast,
        saturation: colorGrading.saturation,
      },
    })
  }, [colorGrading])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return

    const handleReady = (event: Event) => {
      const detail = (event as CustomEvent<{ duration: number }>).detail
      onReady?.(detail.duration)
      // 停在首帧，避免未播放时舞台全空
      player.seek(0.05)
    }
    const handleTime = (event: Event) => {
      const detail = (event as CustomEvent<{ currentTime: number }>).detail
      onTimeUpdate?.(detail.currentTime)
    }
    const handlePlay = () => onPausedChange?.(false)
    const handlePause = () => onPausedChange?.(true)

    player.addEventListener("ready", handleReady)
    player.addEventListener("timeupdate", handleTime)
    player.addEventListener("play", handlePlay)
    player.addEventListener("pause", handlePause)
    return () => {
      player.removeEventListener("ready", handleReady)
      player.removeEventListener("timeupdate", handleTime)
      player.removeEventListener("play", handlePlay)
      player.removeEventListener("pause", handlePause)
    }
  }, [onPausedChange, onReady, onTimeUpdate])

  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-xl border bg-black/90",
        aspect === "16:9" ? "aspect-video" : "aspect-[9/16] max-h-[min(70vh,720px)]",
        className,
      )}
    >
      <hyperframes-player
        ref={(node) => {
          playerRef.current = node
        }}
        width={frame.width}
        height={frame.height}
        muted
        className="block h-full w-full"
      />
      {blocked ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 p-6 text-center backdrop-blur-sm">
          <p className="text-sm font-medium text-destructive">校验未通过</p>
          <p className="text-muted-foreground text-xs">
            请修复错误后再预览渲染。警告项可继续播放。
          </p>
        </div>
      ) : null}
    </div>
  )
})