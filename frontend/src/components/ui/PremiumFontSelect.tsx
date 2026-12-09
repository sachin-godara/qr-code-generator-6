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
        className="w-full flex items-center justify-between p-3 border-2 border-outline-variant bg-white rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none group hover:border-primary/50 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-lg bg-primary/5 text-primary flex items-center justify-center text-lg shadow-inner border border-primary/10"
            style={{ fontFamily: selectedFontFamily }}
            aria-hidden="true"
          >
            Ag
          </div>
          <span 
            className="font-semibold text-on-surface text-sm"
            style={{ fontFamily: selectedFontFamily }}
          >
            {value}
          </span>
        </div>
        <svg
          className={`w-5 h-5 text-on-surface-variant transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : "group-hover:text-primary/70"}`}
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
          className="absolute z-50 w-full mt-2 bg-white/95 backdrop-blur-xl border border-outline-variant shadow-[0_12px_40px_-10px_rgb(0,0,0,0.15)] rounded-2xl overflow-hidden max-h-72 flex flex-col custom-scrollbar popover-enter"
        >
          <div className="p-2 flex flex-col gap-1 overflow-y-auto">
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
                  className={`flex items-center gap-3 w-full p-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
                    isSelected 
                      ? "bg-primary text-white shadow-md shadow-primary/30" 
                      : "hover:bg-primary/5 text-on-surface hover:translate-x-1"
                  }`}
                >
                  <span 
                    className={`text-2xl leading-none w-10 text-center ${isSelected ? "text-white" : "text-primary/70"}`}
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
