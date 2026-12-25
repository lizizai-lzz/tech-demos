import type { CSSProperties } from "react"

type LayerProps = { className?: string; style?: CSSProperties }

export function CoverSceneBg(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <defs>
        <linearGradient id="c-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8eb4c9" />
          <stop offset="55%" stopColor="#c9d9c4" />
          <stop offset="100%" stopColor="#7a9a6e" />
        </linearGradient>
        <linearGradient id="c-mist" x1="0" y1="0.4" x2="1" y2="0.7">
          <stop offset="0%" stopColor="#e8efe4" stopOpacity="0" />
          <stop offset="50%" stopColor="#e8efe4" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#d5e0d0" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#c-sky)" />
      <path
        d="M0 520 L200 410 380 465 560 350 740 420 920 300 1100 380 1280 330 1600 400 L1600 900 L0 900 Z"
        fill="#4d6b58"
      />
      <path
        d="M0 580 L240 500 480 540 720 470 960 510 1200 460 1600 500 L1600 900 L0 900 Z"
        fill="#3f5a49"
      />
      <rect width="1600" height="900" fill="url(#c-mist)" />
    </svg>
  )
}

export function CoverMidTea(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path
        d="M0 720 Q400 640 800 700 T1600 680 L1600 900 L0 900 Z"
        fill="#2f4f3a"
        opacity="0.85"
      />
      <g fill="#5a7d52" opacity="0.9">
        {Array.from({ length: 18 }).map((_, i) => (
          <ellipse key={i} cx={90 + i * 85} cy={760 - (i % 3) * 12} rx="46" ry="18" />
        ))}
      </g>
    </svg>
  )
}

export function CoverNearBranch(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path
        d="M1200 0 C1320 80 1450 40 1600 120 L1600 0 Z"
        fill="#2a3d2c"
      />
      <path
        d="M1280 0 C1380 160 1500 200 1600 380 L1600 0 Z"
        fill="#1f3224"
        opacity="0.92"
      />
      <path
        d="M1100 0 Q1250 220 1400 420 Q1300 280 1150 0 Z"
        fill="#3d5c3f"
        opacity="0.75"
      />
      <path
        d="M900 720 L1600 520 L1600 900 L820 900 Z"
        fill="#1a2e1f"
        opacity="0.88"
      />
    </svg>
  )
}

export function TerraceSceneBg(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <defs>
        <linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0c9a0" />
          <stop offset="100%" stopColor="#8cb8a8" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#t-sky)" />
      <circle cx="1220" cy="180" r="95" fill="#ffe3b8" opacity="0.85" />
      {Array.from({ length: 7 }).map((_, i) => (
        <path
          key={i}
          d={`M0 ${520 + i * 38} L1600 ${480 + i * 42} L1600 900 L0 900 Z`}
          fill={i % 2 === 0 ? "#4a6e4f" : "#3d5d42"}
          opacity={0.9 - i * 0.04}
        />
      ))}
    </svg>
  )
}

export function TerraceMidPath(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path d="M0 820 L520 760 L1600 830 L1600 900 L0 900 Z" fill="#6d5340" opacity="0.9" />
      <path d="M480 760 L620 680 L780 710 L1600 800 L1600 900 L400 900 Z" fill="#2f4f38" />
    </svg>
  )
}

export function TerraceNearPost(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <rect x="-40" y="320" width="180" height="580" fill="#3e2f25" rx="8" />
      <rect x="0" y="0" width="120" height="420" fill="#2a2119" opacity="0.7" />
    </svg>
  )
}

export function PickSceneBg(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <rect width="1600" height="900" fill="#9ec4b0" />
      <path d="M0 400 L1600 360 L1600 900 L0 900 Z" fill="#5f8a68" />
      <path d="M200 900 L600 520 L1000 900 Z" fill="#4a7355" opacity="0.85" />
    </svg>
  )
}

export function PickMidWorker(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <ellipse cx="520" cy="820" rx="220" ry="50" fill="#2d4636" />
      <path d="M440 820 L480 560 L540 560 L580 820 Z" fill="#3a5c45" />
      <circle cx="510" cy="520" r="42" fill="#d4b896" />
      <path d="M300 900 L460 640 L520 640 L360 900 Z" fill="#234030" opacity="0.95" />
    </svg>
  )
}

export function PickNearLeaves(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path d="M0 0 L0 360 Q200 280 0 180 Z" fill="#1e3628" />
      <path d="M1600 200 L1600 600 Q1400 500 1600 380 Z" fill="#264032" opacity="0.9" />
      <path d="M0 650 L280 900 L0 900 Z" fill="#15261c" opacity="0.85" />
    </svg>
  )
}

export function RoastSceneBg(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <rect width="1600" height="900" fill="#4a4035" />
      <rect x="200" y="120" width="1200" height="680" fill="#5c4e42" rx="12" />
      <circle cx="800" cy="480" r="140" fill="#c47840" opacity="0.35" />
    </svg>
  )
}

export function RoastMidWok(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <ellipse cx="820" cy="720" rx="280" ry="70" fill="#2a2520" />
      <path d="M640 720 Q820 520 1000 720 Z" fill="#4a4845" />
      <path d="M760 520 L820 420 L880 520 Z" fill="#e8a05a" opacity="0.6" />
    </svg>
  )
}

export function RoastNearTools(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path d="M1350 900 L1480 420 L1600 450 L1600 900 Z" fill="#1f1c19" />
      <rect x="0" y="500" width="200" height="400" fill="#25211d" opacity="0.88" />
    </svg>
  )
}

export function FinaleSceneBg(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <defs>
        <linearGradient id="f-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a3d52" />
          <stop offset="100%" stopColor="#1a2830" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#f-night)" />
      <circle cx="280" cy="160" r="4" fill="#e8dcc8" opacity="0.8" />
      <circle cx="420" cy="110" r="3" fill="#e8dcc8" opacity="0.6" />
      <path d="M0 620 L1600 580 L1600 900 L0 900 Z" fill="#243830" />
    </svg>
  )
}

export function FinaleMidTable(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <rect x="480" y="620" width="640" height="40" fill="#4a382c" rx="6" />
      <ellipse cx="800" cy="680" rx="90" ry="24" fill="#c9e8dc" opacity="0.85" />
      <path d="M760 680 Q800 640 840 680" fill="none" stroke="#6a9a78" strokeWidth="3" />
    </svg>
  )
}

export function FinaleNearFrame(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 900" className={props.className} style={props.style} aria-hidden>
      <path d="M0 0 L0 200 L220 900 L0 900 Z" fill="#141c18" opacity="0.9" />
      <path d="M1600 0 L1600 900 L1180 900 L1400 180 Z" fill="#121a16" opacity="0.92" />
      <rect x="0" y="0" width="1600" height="80" fill="#0f1612" opacity="0.75" />
    </svg>
  )
}

/** 转场用前景擦除层（树干） */
export function WipeTrunk(props: LayerProps & { side?: "left" | "right" }) {
  const side = props.side ?? "left"
  return (
    <svg viewBox="0 0 400 900" className={props.className} style={props.style} aria-hidden>
      <rect width="400" height="900" fill="#2a2118" />
      <path
        d={
          side === "left"
            ? "M180 900 L220 120 Q240 80 200 0 L140 0 Q100 200 120 500 Q140 720 160 900 Z"
            : "M220 900 L180 120 Q160 80 200 0 L260 0 Q300 200 280 500 Q260 720 240 900 Z"
        }
        fill="#3d3026"
      />
    </svg>
  )
}

export function DoorPanel(props: LayerProps & { side: "left" | "right" }) {
  return (
    <svg viewBox="0 0 800 900" className={props.className} style={props.style} aria-hidden>
      <rect width="800" height="900" fill="#3a3028" />
      <rect x="40" y="80" width="720" height="740" fill="#4d4036" rx="8" />
      <path d="M360 200 L360 700" stroke="#6a5a4a" strokeWidth="4" />
    </svg>
  )
}

export function LiftAwning(props: LayerProps) {
  return (
    <svg viewBox="0 0 1600 220" className={props.className} style={props.style} aria-hidden>
      <path d="M0 80 Q800 220 1600 80 L1600 0 L0 0 Z" fill="#2c2620" />
      <rect width="1600" height="60" fill="#3d342c" />
    </svg>
  )
}