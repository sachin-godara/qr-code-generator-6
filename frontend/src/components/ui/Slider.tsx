import React from 'react';

interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: number;
  min: number | string;
  max: number | string;
  step?: number | string;
  onChange: (value: number) => void;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({ 
  value, 
  min, 
  max, 
  step = 1, 
  onChange, 
  className = '', 
  ...props 
}) => {
  const numericMin = Number(min);
  const numericMax = Number(max);
  const span = numericMax - numericMin;
  // Calculate percentage to fill the active portion of the track via CSS custom property
  const percentage = span > 0 ? Math.min(Math.max(((value - numericMin) / span) * 100, 0), 100) : 0;
  
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className={`w-full h-1.5 rounded-full appearance-none cursor-pointer transition-all ${className}`}
      style={{
        '--slider-progress': `${percentage}%`,
      } as React.CSSProperties}
      {...props}
    />
  );
};
