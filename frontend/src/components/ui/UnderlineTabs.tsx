import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

export interface UnderlineTabItem<T extends string = string> {
  id: T;
  label: string;
  Icon?: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean | "true" | "false"; active?: boolean }>;
  passActive?: boolean;
}

interface UnderlineTabsProps<T extends string = string> {
  tabs: ReadonlyArray<UnderlineTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  scrollable?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Unified matte underline tablist shared across Studio panels and mobile sub-rails.
 * Supports optional horizontal scrolling with a right-edge fade cue and scroll button.
 */
export function UnderlineTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  scrollable = false,
  ariaLabel,
  className = "",
}: UnderlineTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkOverflow = useCallback(() => {
    const el = listRef.current;
    if (!el || !scrollable) {
      setCanScrollRight(false);
      return;
    }
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, [scrollable]);

  useEffect(() => {
    checkOverflow();
    if (!scrollable) return;

    const el = listRef.current;
    const ro = typeof ResizeObserver !== "undefined" && el ? new ResizeObserver(checkOverflow) : null;
    if (ro && el) ro.observe(el);
    window.addEventListener("resize", checkOverflow);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, [checkOverflow, scrollable, tabs.length]);

  const handleScrollRight = () => {
    listRef.current?.scrollBy({ left: 160, behavior: "smooth" });
  };

  return (
    <div className={`relative ${className}`}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        onScroll={scrollable ? checkOverflow : undefined}
        className={`flex border-b border-outline-variant ${
          scrollable
            ? "gap-4 sm:gap-5 overflow-x-auto no-scrollbar pr-8"
            : "flex-wrap gap-4 sm:gap-5"
        }`}
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === activeId;
          const TabIcon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChange(tab.id)}
              className={`relative flex items-center gap-1.5 pb-2.5 -mb-px border-b-2 text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap outline-none cursor-pointer shrink-0 ${
                isSelected
                  ? "border-accent text-on-surface"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {TabIcon && (
                <TabIcon
                  {...(tab.passActive ? { active: isSelected } : {})}
                  className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-accent" : ""}`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {scrollable && canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pl-6 bg-gradient-to-l from-surface-container-lowest via-surface-container-lowest/90 to-transparent">
          <button
            type="button"
            onClick={handleScrollRight}
            aria-label="Scroll categories right"
            className="pointer-events-auto mb-1.5 w-6 h-6 rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
