import React from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';

interface StylePreviewCardProps {
  title: string;
  isSelected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

export function StylePreviewCard({ title, isSelected, onClick, children }: StylePreviewCardProps) {
  const { dict } = useTranslation();

  const studioDict = (dict as any)?.studio;
  const displayTitle = 
    studioDict?.styleNames?.[title] || 
    studioDict?.templateNames?.[title] || 
    title.replace(/_/g, ' ');

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group/card relative w-full min-w-0 flex flex-col items-center justify-start p-1.5 gap-1.5 rounded-xl border cursor-pointer tab-spring touch-press
        min-h-[60px] sm:min-h-0
        ${isSelected 
          ? 'border-accent border-2 ring-2 ring-accent/15 bg-accent/[0.05] shadow-md' 
          : 'border-transparent border surface-ring-interactive bg-surface-container-lowest hover:bg-surface-container/60'
        }
      `}
    >
      {/* Selected Indicator — small, clean checkmark */}
      {isSelected && (
        <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-accent text-on-accent rounded-full flex items-center justify-center shadow-sm z-20 animate-celebrate">
          <Check className="w-2.5 h-2.5 shrink-0" strokeWidth={2.75} aria-hidden="true" />
        </div>
      )}

      {/* Preview Container */}
      <div className={`w-full aspect-square rounded-lg flex items-center justify-center overflow-hidden relative transition-colors duration-200
        ${isSelected ? 'bg-surface-container-lowest' : 'bg-surface-container-lowest group-hover/card:bg-surface-container-low/50'}
      `}>
         <div className="relative z-10 w-full h-full flex items-center justify-center p-0.5">
           {children}
         </div>
      </div>

      {/* Title */}
      <span className={`text-[9px] sm:text-[10px] font-medium text-center w-full px-1 capitalize transition-colors duration-200 leading-tight whitespace-normal break-words h-7 flex items-center justify-center
        ${isSelected ? 'text-accent font-semibold' : 'text-on-surface-variant group-hover/card:text-on-surface'}
      `}>
        {displayTitle}
      </span>
    </button>
  );
}
