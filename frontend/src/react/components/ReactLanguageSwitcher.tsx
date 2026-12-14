import React, { useState, useRef, useEffect, useId } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { locales, localeConfig, type Locale } from '../../i18n/config';
import { useTranslation } from '../../i18n/useTranslation';
import { getCleanPathname, getLocalizedUrl } from '../../i18n/urlUtils';

export function FlagIcon({ code }: { code: Locale }) {
  switch (code) {
    case 'en':
      return (
        <svg className="w-4 h-4 rounded-full overflow-hidden shadow-2xs shrink-0 border border-black/10" viewBox="0 0 640 480" aria-hidden="true">
          <path fill="#bd3d44" d="M0 0h640v480H0z"/>
          <path stroke="#fff" strokeWidth="37" d="M0 55h640M0 129h640M0 203h640M0 277h640M0 351h640M0 425h640"/>
          <path fill="#192f5d" d="M0 0h260v260H0z"/>
          <circle cx="130" cy="130" r="10" fill="#fff"/>
        </svg>
      );
    case 'es':
      return (
        <svg className="w-4 h-4 rounded-full overflow-hidden shadow-2xs shrink-0 border border-black/10" viewBox="0 0 640 480" aria-hidden="true">
          <path fill="#c60b1e" d="M0 0h640v480H0z"/>
          <path fill="#ffc400" d="M0 120h640v240H0z"/>
        </svg>
      );
    case 'pt':
      return (
        <svg className="w-4 h-4 rounded-full overflow-hidden shadow-2xs shrink-0 border border-black/10" viewBox="0 0 640 480" aria-hidden="true">
          <path fill="#009c3b" d="M0 0h640v480H0z"/>
          <path fill="#ffdf00" d="M320 60l260 180-260 180L60 240z"/>
          <circle cx="320" cy="240" r="85" fill="#002776"/>
        </svg>
      );
    case 'de':
      return (
        <svg className="w-4 h-4 rounded-full overflow-hidden shadow-2xs shrink-0 border border-black/10" viewBox="0 0 640 480" aria-hidden="true">
          <path fill="#000" d="M0 0h640v160H0z"/>
          <path fill="#d00" d="M0 160h640v160H0z"/>
          <path fill="#ffce00" d="M0 320h640v160H0z"/>
        </svg>
      );
    case 'tr':
      return (
        <svg className="w-4 h-4 rounded-full overflow-hidden shadow-2xs shrink-0 border border-black/10" viewBox="0 0 1200 800" aria-hidden="true">
          <rect width="1200" height="800" fill="#e30a17"/>
          <circle cx="425" cy="400" r="200" fill="#fff"/>
          <circle cx="475" cy="400" r="160" fill="#e30a17"/>
          <polygon fill="#fff" points="583.33,400 700.93,438.2 628.24,338.2 628.24,461.8 700.93,361.8"/>
        </svg>
      );
    default:
      return <Globe className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} aria-hidden="true" />;

  }
}

export function ReactLanguageSwitcher({ className = '', pathname }: { className?: string; pathname?: string }) {
  const { t, locale: currentLocale } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [supportsPopover, setSupportsPopover] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    setSupportsPopover(
      typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover')
    );
  }, []);

  const currentInfo = localeConfig[currentLocale] || localeConfig.en;

  useEffect(() => {
    const popover = popoverRef.current;
    if (!supportsPopover || !popover) return;

    const handleToggle = (event: Event) => {
      const open = (event as ToggleEvent).newState === 'open';
      setIsOpen(open);
      if (open && buttonRef.current && typeof CSS !== 'undefined' && !CSS.supports('position-area: block-end')) {
        const rect = buttonRef.current.getBoundingClientRect();
        popover.style.position = 'fixed';
        popover.style.inset = 'auto';
        popover.style.margin = '0';
        popover.style.top = `${Math.round(rect.bottom + 6)}px`;
        popover.style.right = `${Math.max(8, Math.round(window.innerWidth - rect.right))}px`;
      }
    };

    popover.addEventListener('toggle', handleToggle);
    return () => popover.removeEventListener('toggle', handleToggle);
  }, [supportsPopover]);

  useEffect(() => {
    if (supportsPopover) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [supportsPopover, isOpen]);

  const getTargetUrl = (targetLocale: Locale) => {
    const activePath =
      pathname ||
      (typeof window !== 'undefined'
        ? window.location.pathname
        : targetLocale === 'en'
          ? '/'
          : `/${currentLocale}/`);
    const cleanPath = getCleanPathname(activePath);
    return getLocalizedUrl(targetLocale, cleanPath);
  };

  const closeMenu = () => {
    if (supportsPopover && popoverRef.current && typeof popoverRef.current.hidePopover === 'function') {
      try {
        popoverRef.current.hidePopover();
      } catch {
        setIsOpen(false);
      }
    } else {
      setIsOpen(false);
    }
  };

  return (
    <div ref={dropdownRef} className={`relative inline-block text-left ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        {...(supportsPopover ? { popoverTarget: popoverId } : { onClick: () => setIsOpen(!isOpen) })}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-on-surface bg-surface-container-lowest hover:bg-surface-container-low active:bg-surface-container border border-outline-variant hover:border-outline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        aria-expanded={isOpen}
        aria-controls={popoverId}
        aria-label={t('nav.language')}
      >
        <FlagIcon code={currentLocale} />
        <span className="font-bold text-on-surface text-xs tracking-wide">{currentInfo.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-on-surface-variant transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      <div
        ref={popoverRef}
        id={popoverId}
        {...(supportsPopover ? { popover: 'auto' } : {})}
        className={`${supportsPopover ? 'anchored-dropdown' : `absolute right-0 mt-1.5 ${isOpen ? '' : 'hidden'}`} w-44 rounded-lg bg-surface-container-lowest border border-outline-variant shadow-[0_8px_24px_rgba(0,0,0,0.08)] py-1.5 z-50 popover-enter`}
      >
        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70 border-b border-outline-variant/30">
          {t('nav.language')}
        </div>
        <ul className="list-none m-0 p-0">
          {locales.map((loc) => {
            const info = localeConfig[loc];
            const isCurrent = loc === currentLocale;
            const targetUrl = getTargetUrl(loc);

            return (
              <li key={loc}>
                <a
                  href={targetUrl}
                  onClick={closeMenu}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`flex items-center justify-between px-3 py-2 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-surface-container-low text-on-surface font-semibold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <FlagIcon code={loc} />
                    <span>{info.name}</span>
                  </span>
                  {isCurrent && (
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2} aria-hidden="true" />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
