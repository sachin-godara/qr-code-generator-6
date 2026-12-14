import React from 'react';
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
      aria-pressed={isSelected}
      className={`group/card relative w-full min-w-0 flex flex-col items-center justify-start p-1.5 gap-1.5 rounded-lg border cursor-pointer transition-colors duration-150
        min-h-[60px] sm:min-h-0
        ${isSelected 
          ? 'border-accent border-2 bg-surface-container-lowest' 
          : 'border-outline-variant bg-surface-container-lowest hover:border-outline hover:bg-surface-container-low/50'
        }
      `}
    >
      {/* Preview Container */}
      <div className="w-full aspect-square rounded-md flex items-center justify-center overflow-hidden relative bg-surface-container-lowest">
         <div className="relative z-10 w-full h-full flex items-center justify-center p-0.5">
           {children}
         </div>
      </div>

      {/* Title */}
      <span className={`text-[11px] text-center w-full px-1 capitalize transition-colors duration-150 leading-tight whitespace-normal break-words h-7 flex items-center justify-center
        ${isSelected ? 'text-on-surface font-semibold' : 'text-on-surface-variant font-medium group-hover/card:text-on-surface'}
      `}>
        {displayTitle}
      </span>
    </button>
  );
}
