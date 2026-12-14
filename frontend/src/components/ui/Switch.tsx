import React, { useId } from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  ariaLabel?: string;
  id?: string;
  name?: string;
  title?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Accessible switch control with a minimum 40px mobile touch target.
 */
export function Switch({
  checked,
  onChange,
  label,
  description,
  ariaLabel,
  id: propId,
  name,
  title,
  compact = false,
  className = "",
}: SwitchProps) {
  const generatedId = useId();
  const switchId = propId || generatedId;

  const track = (
    <button
      id={switchId}
      name={name}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || (typeof label === "string" ? label : undefined)}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 ${
        checked ? "bg-primary border-primary" : "bg-outline-variant border-outline-variant"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
          checked ? "translate-x-[18px]" : "translate-x-[2px]"
        }`}
      />
    </button>
  );

  if (!label && !description) {
    return (
      <div className={`inline-flex items-center min-h-[40px] ${className}`} title={title}>
        {track}
      </div>
    );
  }

  return (
    <label
      htmlFor={switchId}
      title={title}
      className={`flex items-center justify-between gap-3 cursor-pointer select-none min-h-[40px] ${
        compact ? "py-1" : "py-1.5"
      } ${className}`}
    >
      <span className="min-w-0 flex-1">
        {label && (
          <span className="block text-xs sm:text-[13px] font-semibold text-on-surface leading-snug">
            {label}
          </span>
        )}
        {description && (
          <span className="block text-xs text-on-surface-variant leading-relaxed mt-0.5">
            {description}
          </span>
        )}
      </span>
      {track}
    </label>
  );
}
