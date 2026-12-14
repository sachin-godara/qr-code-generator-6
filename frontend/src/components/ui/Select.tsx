import React, { useId } from "react";
import { ChevronDown } from "lucide-react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: React.ReactNode;
  wrapperClassName?: string;
}

/**
 * Standardized native select field with crisp hairline border and Lucide chevron.
 */
export function Select({
  label,
  id: propId,
  name: propName,
  className = "",
  wrapperClassName = "",
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const id = propId || generatedId;
  const name = propName || id;

  return (
    <div className={`space-y-1 ${wrapperClassName}`}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-on-surface-variant">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          name={name}
          className={`w-full h-10 pl-3 pr-9 rounded-md border border-outline-variant bg-surface-container-lowest text-sm font-medium text-on-surface hover:border-outline focus:outline-none focus:border-accent transition-colors appearance-none cursor-pointer ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-on-surface-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
