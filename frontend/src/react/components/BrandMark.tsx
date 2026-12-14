import {
  BRAND_COLORS,
  BRAND_MARK_PATHS,
  BRAND_MARK_VIEWBOX,
  BRAND_NAME,
} from "../../data/brandIdentity"

interface BrandMarkProps {
  size?: "sm" | "md"
  showWordmark?: boolean
}

export function BrandMark({ size = "sm", showWordmark = true }: BrandMarkProps) {
  const boxClass = size === "md" ? "w-8 h-8" : "w-7 h-7"
  const wordmarkClass =
    size === "md"
      ? "font-display text-lg font-bold tracking-tight text-on-surface whitespace-nowrap"
      : "font-display text-[15px] font-bold tracking-tight text-on-surface whitespace-nowrap"

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      <span className={`${boxClass} flex-shrink-0 block`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={BRAND_MARK_VIEWBOX}
          className="w-full h-full drop-shadow-sm group-hover:drop-shadow-md transition-all"
          aria-hidden="true"
          focusable="false"
        >
          <path fill={BRAND_COLORS.ink} fillRule="evenodd" d={BRAND_MARK_PATHS.eyeTopLeft} />
          <path fill={BRAND_COLORS.ink} fillRule="evenodd" d={BRAND_MARK_PATHS.eyeTopRight} />
          <path fill={BRAND_COLORS.ink} fillRule="evenodd" d={BRAND_MARK_PATHS.eyeBottomLeft} />
          <path fill={BRAND_COLORS.ink} d={BRAND_MARK_PATHS.brLead} />
          <path fill={BRAND_COLORS.accent} d={BRAND_MARK_PATHS.brAccent} />
          <path fill={BRAND_COLORS.ink} d={BRAND_MARK_PATHS.brCorner} />
        </svg>
      </span>
      {showWordmark && <span className={wordmarkClass}>{BRAND_NAME}</span>}
    </span>
  )
}

