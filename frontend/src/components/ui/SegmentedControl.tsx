import React from "react";

export interface SegmentedOption<T extends string = string> {
  id: T;
  label: string;
  Icon?: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean | "true" | "false" }>;
}

interface SegmentedControlProps<T extends string = string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

/**
 * Compact warm-stone segmented selector for secondary Studio options.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "sm",
  fullWidth = true,
  className = "",
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`${fullWidth ? "grid" : "inline-grid"} gap-0.5 bg-surface-container-low p-0.5 rounded-md border border-outline-variant ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const isSelected = opt.id === value;
        const OptIcon = opt.Icon;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(opt.id)}
            className={`flex items-center justify-center gap-1.5 rounded-[4px] border transition-colors outline-none cursor-pointer ${
              size === "md" ? "py-2 px-2.5 text-xs sm:text-sm" : "py-1.5 px-2 text-xs"
            } ${
              isSelected
                ? "bg-surface-container-lowest text-on-surface border-outline-variant font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface font-medium"
            }`}
          >
            {OptIcon && <OptIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
