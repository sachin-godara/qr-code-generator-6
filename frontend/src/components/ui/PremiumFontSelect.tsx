import { useState, useRef, useEffect, useId } from "react";
import { ensureStudioFontsLoaded } from "@/utils/loadStudioFonts";

interface PremiumFontSelectProps {
  value: string;
  onChange: (font: string) => void;
  fonts: string[];
}

export function PremiumFontSelect({ value, onChange, fonts }: PremiumFontSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  useEffect(() => {
    ensureStudioFontsLoaded();
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const selectedIdx = Math.max(0, fonts.indexOf(value));
    optionRefs.current[selectedIdx]?.focus();
  }, [isOpen, fonts, value]);

  const selectedFontFamily = value.split(" (")[0];

  const handleOptionKeyDown = (index: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (index + 1) % fonts.length;
      optionRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = (index - 1 + fonts.length) % fonts.length;
      optionRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      optionRefs.current[fonts.length - 1]?.focus();
    }
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        className="w-full flex items-center justify-between px-3 py-2.5 border border-outline-variant bg-surface-container-lowest rounded-md focus:border-accent transition-colors outline-none group hover:border-outline cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="text-base leading-none text-on-surface-variant w-6 text-center shrink-0"
            style={{ fontFamily: selectedFontFamily }}
            aria-hidden="true"
          >
            Ag
          </span>
          <span
            className="font-semibold text-on-surface text-sm"
            style={{ fontFamily: selectedFontFamily }}
          >
            {value}
          </span>
        </div>
        <svg
          className={`w-4 h-4 text-on-surface-variant transition-transform duration-150 ${isOpen ? "rotate-180 text-on-surface" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Font family"
          className="absolute z-50 w-full mt-1.5 bg-surface-container-lowest border border-outline-variant shadow-[0_8px_24px_rgba(0,0,0,0.08)] rounded-lg overflow-hidden max-h-72 flex flex-col custom-scrollbar popover-enter"
        >
          <div className="p-1.5 flex flex-col gap-0.5 overflow-y-auto">
            {fonts.map((font, index) => {
              const fontFamily = font.split(" (")[0];
              const isSelected = value === font;
              return (
                <button
                  key={font}
                  ref={(el) => { optionRefs.current[index] = el; }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onKeyDown={(e) => handleOptionKeyDown(index, e)}
                  onClick={() => {
                    onChange(font);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex items-center gap-3 w-full px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-surface-container-low text-on-surface font-semibold"
                      : "hover:bg-surface-container-low/60 text-on-surface"
                  }`}
                >
                  <span
                    className={`text-xl leading-none w-8 text-center ${isSelected ? "text-on-surface" : "text-on-surface-variant"}`}
                    style={{ fontFamily }}
                    aria-hidden="true"
                  >
                    Ag
                  </span>
                  <span 
                    className="text-sm font-semibold tracking-wide"
                    style={{ fontFamily }}
                  >
                    {font}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
