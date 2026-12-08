import { useState, useEffect, useRef, lazy, Suspense } from "react"
import { ArrowRight, Download, Redo2, RotateCcw, Undo2, WifiOff } from "lucide-react"
import { useQuery, keepPreviousData } from "@tanstack/react-query"
import { useQRStore } from "@/store/useQRStore"
import { useToast } from "@/hooks/useToast"
import { useOnlineStatus } from "@/hooks/useOnlineStatus"
import { useMiniPreview } from "@/hooks/useMiniPreview"
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts"
import { useDebounce, useSmartQRSettingsDebounce } from "@/hooks/useDebounce"
import { useDownloadHandlers } from "@/hooks/useDownloadHandlers"
import { useHybridQRPreview } from "@/hooks/useHybridQRPreview"
import { useDownloadStore } from "@/store/useDownloadStore"
import { inferStudioContentType } from "./scanner/scannerUtils"
import { fetchQRPreview } from "@/services/qrApi"
import { ContentPanel } from "./panels/ContentPanel"

const TemplatesPanel = lazy(() => import("./panels/TemplatesPanel").then((m) => ({ default: m.TemplatesPanel })));
const DesignPanel = lazy(() => import("./panels/DesignPanel").then((m) => ({ default: m.DesignPanel })));
const LogoPanel = lazy(() => import("./panels/LogoPanel").then((m) => ({ default: m.LogoPanel })));
const FramesPanel = lazy(() => import("./panels/FramesPanel").then((m) => ({ default: m.FramesPanel })));
const EffectsPanel = lazy(() => import("./panels/EffectsPanel").then((m) => ({ default: m.EffectsPanel })));
const AdvancedPanel = lazy(() => import("./panels/AdvancedPanel").then((m) => ({ default: m.AdvancedPanel })));
const DownloadPanel = lazy(() => import("./panels/DownloadPanel").then((m) => ({ default: m.DownloadPanel })));

function PanelLoadingSkeleton() {
  return (
    <div className="space-y-4 py-2 animate-pulse" aria-hidden="true">
      <div className="h-5 w-1/3 rounded-md bg-surface-container-high" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="h-20 rounded-xl bg-surface-container" />
        <div className="h-20 rounded-xl bg-surface-container" />
        <div className="h-20 rounded-xl bg-surface-container" />
      </div>
      <div className="h-12 w-full rounded-xl bg-surface-container" />
    </div>
  );
}
import { DesktopPreviewPane, MobileBottomBar, FullscreenLightbox } from "./preview"
import { useTranslation } from "@/i18n/useTranslation"
import { ReactLanguageSwitcher } from "./components/ReactLanguageSwitcher"
import {
  BookGuideIcon,
  CloseIcon,
  JournalIcon,
  MenuIcon,
  ScanReticleIcon,
  TabAdvancedIcon,
  TabContentIcon,
  TabDesignIcon,
  TabDownloadIcon,
  TabEffectsIcon,
  TabFramesIcon,
  TabLogoIcon,
  TabTemplatesIcon,
  ToastIcon,
} from "./components/StudioIcons"
import { getLocalizedUrl } from "@/i18n/urlUtils"

function App() {
  const { t, locale } = useTranslation()
  const { settings, undo, redo, resetSettings, history, historyIndex } = useQRStore()
  const { hasComplexStyling } = useDownloadHandlers()
  const { isDownloading, isBatchGenerating, downloadSize, downloadFormat, copySuccess } = useDownloadStore()
  const { toast, setToast } = useToast()
  const { isOffline } = useOnlineStatus()

  const [activeTab, setActiveTab] = useState<string>("Content")
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [mobileMainTab, setMobileMainTab] = useState<'content' | 'design' | 'logo' | 'more' | 'download'>('content')

  const handleMobileTabChange = (tab: 'content' | 'design' | 'logo' | 'more' | 'download') => {
    setMobileMainTab(tab)
    if (tab === 'content') setActiveTab('Content')
    else if (tab === 'design') {
       if (!['Templates', 'Design', 'Frames'].includes(activeTab)) setActiveTab('Design')
    }
    else if (tab === 'logo') setActiveTab('Logo')
    else if (tab === 'more') {
       if (!['Effects', 'Advanced'].includes(activeTab)) setActiveTab('Effects')
    }
    else if (tab === 'download') setActiveTab('Download')
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const previewRef = useRef<HTMLDivElement>(null)
  const { showMiniPreview } = useMiniPreview(previewRef)

  const [isComparing, setIsComparing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    // Check URL query parameters (e.g. from QR scanner or external links)
    const urlParams = new URLSearchParams(window.location.search);
    const queryText = urlParams.get('url') || urlParams.get('text') || urlParams.get('content');
    const queryType = urlParams.get('type') as any;

    if (queryText) {
      const detectedType = inferStudioContentType(queryText, queryType);
      useQRStore.getState().updateSettings({
        contentType: detectedType as any,
        contentData: queryText
      });
      return;
    }

    // Automatically select the correct content type based on the landing page URL
    const path = window.location.pathname;
    let expectedType = null;
    if (path.includes("wifi")) expectedType = "wifi";
    else if (path.includes("vcard") || path.includes("contact")) expectedType = "vcard";
    else if (path.includes("event") || path.includes("calendar")) expectedType = "event";
    else if (path.includes("email")) expectedType = "email";
    else if (path.includes("url-qr-code")) expectedType = "url";
    
    if (expectedType && useQRStore.getState().settings.contentType !== expectedType) {
      useQRStore.getState().updateSettings({ contentType: expectedType as any, contentData: "" });
    }

    if (path.includes("qr-code-with-logo")) {
      setActiveTab('Logo');
      setMobileMainTab('logo');
    }
  }, []);

  // Listen for custom content-type selection events from the lower landing section
  useEffect(() => {
    const handleSelectContentType = (e: CustomEvent<{ type: string }>) => {
      if (e.detail?.type) {
        useQRStore.getState().updateSettings({ contentType: e.detail.type as any, contentData: "" });
        setActiveTab("Content");
        handleMobileTabChange("content");
        const generatorEl = document.getElementById("generator");
        if (generatorEl) {
          generatorEl.scrollIntoView({ behavior: "smooth" });
        }
      }
    };
    window.addEventListener("select-qr-content-type", handleSelectContentType as EventListener);
    return () => {
      window.removeEventListener("select-qr-content-type", handleSelectContentType as EventListener);
    };
  }, []);

  // Listen for Astro-to-React template showcase clicks
  useEffect(() => {
    const handleApplyTemplate = async (ev: Event) => {
      const e = ev as CustomEvent<{ name?: string }>;
      const tplName = e.detail?.name;
      if (!tplName) return;
      const { PRESET_TEMPLATES } = await import("@/data/templates");
      const tpl = PRESET_TEMPLATES.find((item) => item.name === tplName);
      if (!tpl) return;
      useQRStore.getState().applyTemplate(tpl.settings);
      const tplAnim = tpl.settings.animation_style;
      if (tplAnim && tplAnim !== "none") {
        useDownloadStore.getState().setDownloadFormat("GIF");
        const curSize = useDownloadStore.getState().downloadSize;
        if (!curSize || curSize > 1024) {
          useDownloadStore.getState().setDownloadSize(560);
        }
      } else if (useDownloadStore.getState().downloadFormat === "GIF") {
        useDownloadStore.getState().setDownloadFormat("PNG");
      }
      setActiveTab("Design");
      handleMobileTabChange("design");
      setToast({
        message: t("studio.labels.templateApplied", { name: tpl.name }, `Applied ${tpl.name}`),
        icon: "template",
      });
      document.getElementById("generator")?.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener("apply-qr-template", handleApplyTemplate);
    return () => {
      window.removeEventListener("apply-qr-template", handleApplyTemplate);
    };
  }, [t]);

  // Listen for Astro-to-React tab navigation events (e.g. "Browse all presets")
  useEffect(() => {
    const handleOpenTab = (e: CustomEvent<{ tab?: string }>) => {
      const targetTab = e.detail?.tab;
      if (!targetTab) return;
      setActiveTab(targetTab);
      if (['Templates', 'Design', 'Frames'].includes(targetTab)) setMobileMainTab('design');
      else if (['Effects', 'Advanced'].includes(targetTab)) setMobileMainTab('more');
      else if (targetTab === 'Logo') setMobileMainTab('logo');
      else if (targetTab === 'Download') setMobileMainTab('download');
      else setMobileMainTab('content');
      document.getElementById("generator")?.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener("open-studio-tab", handleOpenTab as EventListener);
    return () => {
      window.removeEventListener("open-studio-tab", handleOpenTab as EventListener);
    };
  }, []);

  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFullscreen]);

  const [previewBg, setPreviewBg] = useState<"white" | "light" | "dark" | "transparent">("white");
  const [touchDistance, setTouchDistance] = useState<number | null>(null);
  const [initialZoom, setInitialZoom] = useState<number>(1);
  const [lastTap, setLastTap] = useState<number>(0);

  // Hybrid live preview engine: 100% in-browser Canvas 2D (<2ms) with instant 60 FPS updates,
  // and seamless automatic fallback to Python FastAPI server preview if needed.
  const {
    imageUrl,
    isLoading,
    isFetching,
    isError,
    renderTimeMs,
    isClientRendered
  } = useHybridQRPreview(settings);

  const handleFullscreen = () => {
    setIsFullscreen(prev => !prev);
  };

  const handleShare = async () => {
    if (navigator.share && imageUrl) {
      try {
        const blob = await (await fetch(imageUrl)).blob();
        const file = new File([blob], 'qrcode.png', { type: 'image/png' });
        await navigator.share({
          title: 'QR Code',
          text: 'Check out my custom QR code!',
          files: [file]
        });
      } catch (e) {
        console.error(e);
      }
    } else if (imageUrl) {
      navigator.clipboard.writeText(imageUrl);
      setToast({ message: t("studio.buttons.copied"), icon: "link" });
    }
  }

  const sidebarTabs = [
    { name: "Content", label: t("studio.tabs.content"), Icon: TabContentIcon },
    { name: "Templates", label: t("studio.tabs.templates"), Icon: TabTemplatesIcon },
    { name: "Design", label: t("studio.tabs.design"), Icon: TabDesignIcon },
    { name: "Logo", label: t("studio.tabs.logo"), Icon: TabLogoIcon },
    { name: "Frames", label: t("studio.tabs.frames"), Icon: TabFramesIcon },
    { name: "Effects", label: t("studio.tabs.effects"), Icon: TabEffectsIcon },
    { name: "Advanced", label: t("studio.tabs.advanced"), Icon: TabAdvancedIcon },
    { name: "Download", label: t("studio.tabs.download"), Icon: TabDownloadIcon },
  ]

  const goToNextTab = (currentTabName: string) => {
    const currentIndex = sidebarTabs.findIndex(t => t.name === currentTabName);
    if (currentIndex >= 0 && currentIndex < sidebarTabs.length - 1) {
      const nextTab = sidebarTabs[currentIndex + 1];
      setActiveTab(nextTab.name);
      
      // Sync mobile main tab if on mobile
      if (['Templates', 'Design', 'Frames'].includes(nextTab.name)) setMobileMainTab('design');
      else if (['Effects', 'Advanced'].includes(nextTab.name)) setMobileMainTab('more');
      else if (nextTab.name === 'Logo') setMobileMainTab('logo');
      else if (nextTab.name === 'Download') setMobileMainTab('download');
      
      // Scroll to top
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderNextStepButton = (currentTabName: string) => {
    const currentIndex = sidebarTabs.findIndex(t => t.name === currentTabName);
    if (currentIndex >= 0 && currentIndex < sidebarTabs.length - 1) {
      const currentTab = sidebarTabs[currentIndex];
      const nextTab = sidebarTabs[currentIndex + 1];
      return (
        <div className="mt-6 pt-5 border-t border-outline-variant/60 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="text-xs sm:text-sm text-on-surface-variant font-medium hidden sm:block">
            {t("studio.buttons.doneWith", { tab: currentTab.label })}
          </div>
          <div className="flex items-center gap-2.5 flex-col sm:flex-row w-full sm:w-auto">
            {currentTabName !== "Download" && currentTabName !== sidebarTabs[sidebarTabs.length - 2].name && (
              <button
                onClick={() => {
                  setActiveTab("Download");
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-outline-variant hover:border-outline text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-all hover:bg-surface-container-low cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{t("studio.buttons.skipToDownload") || "Skip to Download"}</span>
              </button>
            )}
            <button
              onClick={() => goToNextTab(currentTabName)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-5 py-2.5 rounded-xl text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              <span>{t("studio.buttons.continueTo", { tab: nextTab.label })}</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderPanelContent = (tabName: string) => {
    if (tabName === "Content") return <ContentPanel />;
    return (
      <Suspense fallback={<PanelLoadingSkeleton />}>
        {(() => {
          switch (tabName) {
            case "Templates": return <TemplatesPanel />;
            case "Design": return <DesignPanel />;
            case "Logo": return <LogoPanel />;
            case "Frames": return <FramesPanel />;
            case "Effects": return <EffectsPanel />;
            case "Advanced": return <AdvancedPanel />;
            case "Download":
              return (
                <DownloadPanel onNavigateToContent={() => {
                  setActiveTab("Content");
                  setMobileMainTab("content");
                }} />
              );
            default: return null;
          }
        })()}
      </Suspense>
    );
  };

  // Global Keyboard Shortcuts
  useKeyboardShortcuts({
    onUndo: () => {
      undo();
      setToast({ message: t("studio.buttons.undo"), icon: "undo" });
    },
    onRedo: () => {
      redo();
      setToast({ message: t("studio.buttons.redo"), icon: "redo" });
    }
  });

  // Tab-aware context metadata for dynamic headlines
  const TAB_META: Record<string, { headline: string; sub: string; step: number }> = {
    Content:   { headline: t("studio.tabHeadlines.content_title"),   sub: t("studio.tabHeadlines.content_sub"),   step: 1 },
    Templates: { headline: t("studio.tabHeadlines.templates_title"), sub: t("studio.tabHeadlines.templates_sub"), step: 2 },
    Design:    { headline: t("studio.tabHeadlines.design_title"),    sub: t("studio.tabHeadlines.design_sub"),    step: 3 },
    Logo:      { headline: t("studio.tabHeadlines.logo_title"),      sub: t("studio.tabHeadlines.logo_sub"),      step: 4 },
    Frames:    { headline: t("studio.tabHeadlines.frames_title"),    sub: t("studio.tabHeadlines.frames_sub"),    step: 5 },
    Effects:   { headline: t("studio.tabHeadlines.effects_title"),   sub: t("studio.tabHeadlines.effects_sub"),   step: 6 },
    Advanced:  { headline: t("studio.tabHeadlines.advanced_title"),  sub: t("studio.tabHeadlines.advanced_sub"),  step: 7 },
    Download:  { headline: t("studio.tabHeadlines.download_title"),  sub: t("studio.tabHeadlines.download_sub"),  step: 8 },
  }
  const meta = TAB_META[activeTab] ?? TAB_META["Content"]

  return (
    <div className="flex flex-col font-body-md text-on-surface bg-surface antialiased pt-14 border-b border-outline-variant">
      
      {/* TopNavBar with mobile hamburger */}
      <nav className="fixed w-full top-0 z-50 bg-surface-container-lowest/95 border-b border-outline-variant backdrop-blur-md safe-top">
        <div className="flex justify-between items-center h-14 px-4 sm:px-6 max-w-[1400px] mx-auto w-full">
          <div className="flex items-center gap-4 sm:gap-8">
            {/* Brand Wordmark */}
            <a href={getLocalizedUrl(locale, '/')} className="flex items-center gap-2.5 group shrink-0" title="GenerateCustomQR — Home">
              <div className="w-7 h-7 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm group-hover:drop-shadow-md transition-all">
                  <defs>
                    <mask id="app-logo-mask">
                      <rect width="100" height="100" fill="white"/>
                      <rect x="21" y="21" width="14" height="14" rx="4" fill="black"/>
                      <rect x="65" y="21" width="14" height="14" rx="4" fill="black"/>
                      <rect x="21" y="65" width="14" height="14" rx="4" fill="black"/>
                    </mask>
                  </defs>
                  <g mask="url(#app-logo-mask)" fill="#18181b">
                    <rect x="8" y="8" width="40" height="40" rx="12"/>
                    <rect x="52" y="8" width="40" height="40" rx="12"/>
                    <rect x="8" y="52" width="40" height="40" rx="12"/>
                  </g>
                  <g>
                    <rect x="54" y="54" width="18" height="18" rx="6" fill="#18181b"/>
                    <rect x="54" y="76" width="12" height="12" rx="4" fill="#71717a"/>
                    <rect x="70" y="76" width="12" height="12" rx="4" fill="#18181b"/>
                  </g>
                </svg>
              </div>
              <span className="text-[15px] font-bold tracking-tight text-on-surface whitespace-nowrap">GenerateCustomQR</span>
            </a>
            <div className="hidden md:flex items-center gap-5 lg:gap-6">
              <button
                onClick={() => setActiveTab("Content")}
                className={`text-sm font-semibold transition-colors duration-200 py-1.5 border-b-2 cursor-pointer ${activeTab === "Content" && settings.contentType !== "batch" ? "text-on-surface border-accent" : "text-on-surface-variant border-transparent hover:text-on-surface"}`}
                aria-current="page"
              >
                {t("nav.generator")}
              </button>
              <a
                href={getLocalizedUrl(locale, '/how-to-use')}
                className="text-sm font-semibold transition-colors duration-200 text-on-surface-variant hover:text-on-surface py-1.5 border-b-2 border-transparent"
              >
                {t("nav.guide")}
              </a>
              <a
                href={getLocalizedUrl(locale, '/blog')}
                className="text-sm font-semibold transition-colors duration-200 text-on-surface-variant hover:text-on-surface py-1.5 border-b-2 border-transparent"
              >
                {t("nav.blog")}
              </a>
              <a
                href={getLocalizedUrl(locale, '/qr-code-scanner')}
                className="text-sm font-semibold transition-colors flex items-center gap-1.5 px-3 py-1 rounded-full border border-outline-variant text-on-surface hover:border-outline hover:bg-surface-container-low"
              >
                <ScanReticleIcon className="w-4 h-4 shrink-0" />
                {t("nav.scan")}
              </a>
            </div>
          </div>

          {/* Right Area: Language Switcher + Mobile Hamburger Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ReactLanguageSwitcher />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-xl hover:bg-surface-container transition-colors touch-press"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu-react"
            >
              {mobileMenuOpen ? (
                <CloseIcon className="w-5 h-5 text-on-surface" />
              ) : (
                <MenuIcon className="w-5 h-5 text-on-surface" />
              )}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div id="mobile-menu-react" className="md:hidden border-t border-outline-variant bg-surface-container-lowest px-4 py-3 space-y-1 shadow-lg">
            <button
              onClick={() => { setActiveTab("Content"); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 p-3 rounded-xl min-h-[48px] font-bold ${activeTab === "Content" && settings.contentType !== "batch" ? "bg-primary/10 text-primary" : "text-on-surface-variant hover:bg-surface-container"}`}
              aria-current="page"
            >
              <TabContentIcon className="w-[18px] h-[18px] shrink-0" />
              {t("nav.generator")}
            </button>
            <a
              href={getLocalizedUrl(locale, '/how-to-use')}
              className="w-full flex items-center gap-3 p-3 rounded-xl min-h-[48px] font-bold text-on-surface-variant hover:bg-surface-container"
              onClick={() => setMobileMenuOpen(false)}
            >
              <BookGuideIcon className="w-[18px] h-[18px] shrink-0" />
              {t("nav.guide")}
            </a>
            <a
              href={getLocalizedUrl(locale, '/blog')}
              className="w-full flex items-center gap-3 p-3 rounded-xl min-h-[48px] font-bold text-on-surface-variant hover:bg-surface-container"
              onClick={() => setMobileMenuOpen(false)}
            >
              <JournalIcon className="w-[18px] h-[18px] shrink-0" />
              {t("nav.blog")}
            </a>
            <a
              href={getLocalizedUrl(locale, '/qr-code-scanner')}
              className="w-full flex items-center gap-3 p-3 rounded-xl min-h-[48px] font-bold text-primary bg-primary/5 border border-primary/20"
              onClick={() => setMobileMenuOpen(false)}
            >
              <ScanReticleIcon className="w-[18px] h-[18px] shrink-0" />
              {t("nav.scanQR")}
            </a>
          </div>
        )}

      </nav>

      {isOffline && (
        <div className="bg-error text-on-error px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-md z-40">
          <WifiOff className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {t("studio.labels.offlineMessage") || "You are offline. QR code updates are paused until connection is restored."}
        </div>
      )}
      
      <div className="flex flex-1 w-full max-w-[1400px] mx-auto relative">
        {/* Desktop Sidebar — Compact transparent floating rail (zero dead white slab) */}
        <aside className="w-16 xl:w-52 bg-transparent border-r-0 hidden lg:flex flex-col pt-5 pb-6 pl-4 xl:pl-6 pr-2 gap-1 self-start sticky top-[60px] shrink-0">
          <div className="mb-2 px-1 xl:px-2 flex flex-col items-center xl:items-start text-center xl:text-left overflow-hidden">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant truncate w-full">
              <span className="xl:hidden">{t("studio.labels.tools") || "Tools"}</span>
              <span className="hidden xl:inline">{t("studio.labels.customization") || "Customization"}</span>
            </p>
          </div>
          <div className="space-y-0.5">
            {sidebarTabs.map((tab) => {
              const isActive = activeTab === tab.name;
              const TabIcon = tab.Icon;
              return (
                <button
                  key={tab.name}
                  onClick={() => {
                    setActiveTab(tab.name);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  title={tab.label}
                  className={`w-full flex items-center justify-center xl:justify-start gap-2.5 px-0 xl:px-3 py-2 rounded-lg text-[13px] font-medium tab-spring relative sidebar-item cursor-pointer ${isActive
                      ? "sidebar-item-active"
                      : "text-on-surface-variant hover:text-on-surface"
                    }`}
                >
                  <TabIcon
                    active={isActive}
                    className={`w-[20px] h-[20px] xl:w-[18px] xl:h-[18px] shrink-0 transition-colors ${isActive ? "text-accent" : "text-on-surface-variant"}`}
                  />
                  <span className="hidden xl:inline whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Workspace panel */}
        <div className="flex-1 min-w-0 max-w-full bg-surface">
          <div className="w-full max-w-full">
            {/* DESKTOP LAYOUT (lg and above) */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-5 xl:gap-6 items-start pt-5 pb-6 px-4 xl:px-6 max-w-full">
              {/* Left Column: Desktop Config Card */}
              <div className="lg:col-span-7 max-w-full">
                <div className="bg-surface-container-lowest rounded-2xl surface-ring-vercel max-w-full">
                  <header className="flex items-start justify-between gap-4 px-5 md:px-6 pt-4 md:pt-5 pb-3.5 border-b border-outline-variant/60">
                    <div className="flex-1 min-w-0">
                      {/* Step progress dashes */}
                      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                        {sidebarTabs.map((tab, i) => (
                          <button
                            key={tab.name}
                            onClick={() => {
                              setActiveTab(tab.name);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            title={tab.label}
                            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                              tab.name === activeTab
                                ? 'w-6 bg-accent'
                                : i < sidebarTabs.findIndex(t => t.name === activeTab)
                                  ? 'w-3 bg-accent/40'
                                  : 'w-3 bg-outline-variant'
                            }`}
                          />
                        ))}
                        <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-widest ml-1">
                          {t("studio.labels.step", { current: meta.step, total: sidebarTabs.length }) || `Step ${meta.step} / ${sidebarTabs.length}`}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-on-surface tracking-tight panel-enter" key={`h-${activeTab}`}>{meta.headline}</div>
                      <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 panel-enter" key={`s-${activeTab}`}>
                        {meta.sub}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant/80 shrink-0 select-none">
                      <button
                        onClick={undo}
                        disabled={historyIndex <= 0}
                        className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant disabled:opacity-35 disabled:pointer-events-none transition-colors flex items-center justify-center group cursor-pointer"
                        title={t("studio.buttons.undo")}
                      >
                        <Undo2 className="w-[15px] h-[15px] group-active:-rotate-45 transition-transform duration-150" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <button
                        onClick={redo}
                        disabled={historyIndex >= history.length - 1}
                        className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant disabled:opacity-35 disabled:pointer-events-none transition-colors flex items-center justify-center group cursor-pointer"
                        title={t("studio.buttons.redo")}
                      >
                        <Redo2 className="w-[15px] h-[15px] group-active:rotate-45 transition-transform duration-150" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <div className="w-[1px] h-4 bg-outline-variant mx-0.5"></div>
                      <button
                        onClick={resetSettings}
                        className="py-1.5 px-2.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/60 font-medium text-xs transition-colors flex items-center gap-1 group cursor-pointer"
                        title={t("studio.buttons.reset")}
                      >
                        <RotateCcw className="w-[14px] h-[14px] group-hover:-rotate-180 transition-transform duration-300" strokeWidth={1.75} aria-hidden="true" />
                        <span>{t("studio.buttons.reset")}</span>
                      </button>
                    </div>
                  </header>

                  <div className="p-5 md:p-6 min-h-[380px] panel-enter" key={activeTab}>
                    {renderPanelContent(activeTab)}
                    {renderNextStepButton(activeTab)}
                  </div>
                </div>
              </div>

              {/* Right Column: Sticky Live Preview */}
              <DesktopPreviewPane
                previewRef={previewRef}
                previewBg={previewBg}
                setPreviewBg={setPreviewBg}
                zoomLevel={zoomLevel}
                setZoomLevel={setZoomLevel}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                imageUrl={imageUrl}
                isComparing={isComparing}
                setIsComparing={setIsComparing}
                handleFullscreen={handleFullscreen}
                handleShare={handleShare}
                renderTimeMs={renderTimeMs}
                isClientRendered={isClientRendered}
                forcePaused={isFullscreen}
              />
            </div>
            
            <MobileBottomBar 
              isLoading={isLoading}
              isFetching={isFetching}
              isError={isError}
              imageUrl={imageUrl}
              handleFullscreen={() => setIsFullscreen(true)}
              mobileMainTab={mobileMainTab}
              setMobileMainTab={handleMobileTabChange}
              showMiniPreview={showMiniPreview}
              isClientRendered={isClientRendered}
            />
            {/* The Mobile Content area follows underneath the sticky header */}
            <div className="lg:hidden p-4 sm:p-5 pb-24 sm:pb-28 bg-surface-container-lowest min-h-[50vh] relative z-0">
                {mobileMainTab === 'content' ? (
                  <div key="content" className="panel-enter flex flex-col gap-4">
                    <div className="flex items-center gap-2 pb-1">
                      <div className="w-6 h-6 rounded-full bg-accent-soft text-accent border border-accent flex items-center justify-center text-xs font-bold shrink-0">1</div>
                      <div>
                        <p className="text-sm font-bold text-on-surface">{t("studio.labels.enterContent") || "Enter your content"}</p>
                        <p className="text-[11px] text-on-surface-variant">{t("studio.labels.enterContentSub") || "Pick a type below, then fill in your data"}</p>
                      </div>
                    </div>
                    {renderPanelContent('Content')}
                    {renderNextStepButton('Content')}
                  </div>
                ) : mobileMainTab === 'download' ? (
                  <div key="download" className="panel-enter flex flex-col gap-4">
                    {/* Step indicator */}
                    <div className="flex items-center gap-2 pb-1">
                      <div className="w-6 h-6 rounded-full bg-accent-soft text-accent border border-accent/40 flex items-center justify-center text-xs font-bold shrink-0">✓</div>
                      <div>
                        <p className="text-sm font-bold text-on-surface">{t("studio.labels.saveQR") || "Save your QR code"}</p>
                        <p className="text-[11px] text-on-surface-variant">{t("studio.labels.saveQRSub") || "Choose a format and download"}</p>
                      </div>
                    </div>
                    {renderPanelContent('Download')}
                    {renderNextStepButton('Download')}
                  </div>
                ) : mobileMainTab === 'logo' ? (
                  <div key="logo" className="panel-enter flex flex-col gap-4">
                    {renderPanelContent('Logo')}
                    {renderNextStepButton('Logo')}
                  </div>
                ) : mobileMainTab === 'design' ? (
                  <div key="design" className="panel-enter flex flex-col gap-4">
                    <div className="flex bg-surface-container rounded-lg p-1 border border-outline-variant/50">
                      {([
                        { id: "Templates", label: t("studio.tabs.templates") || "Templates", Icon: TabTemplatesIcon },
                        { id: "Design",    label: t("studio.tabs.style") || "Style",         Icon: TabDesignIcon },
                        { id: "Frames",    label: t("studio.tabs.frames") || "Frames",       Icon: TabFramesIcon }
                      ] as const).map(tab => {
                        const SubIcon = tab.Icon;
                        const isSelected = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                            }}
                            className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md font-bold transition-colors text-xs outline-none ${
                              isSelected
                                ? 'text-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute inset-0 bg-white shadow-sm ring-1 ring-black/5 rounded-md transition-all duration-200" />
                            )}
                            <div className="relative z-10 flex items-center gap-1.5">
                              <SubIcon active={isSelected} className="w-3.5 h-3.5 shrink-0" />
                              <span>{tab.label}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div key={activeTab} className="panel-enter flex flex-col gap-4">
                      {renderPanelContent(activeTab)}
                      {renderNextStepButton(activeTab)}
                    </div>
                  </div>
                ) : (
                  <div key="more" className="panel-enter flex flex-col gap-4">
                    <div className="flex bg-surface-container rounded-lg p-1 border border-outline-variant/50 relative">
                      {([
                        { id: "Effects",  label: t("studio.tabs.effects") || "Effects",   Icon: TabEffectsIcon },
                        { id: "Advanced", label: t("studio.tabs.advanced") || "Advanced", Icon: TabAdvancedIcon },
                      ] as const).map(tab => {
                        const SubIcon = tab.Icon;
                        const isSelected = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                            }}
                            className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md font-bold transition-colors text-xs z-10 ${
                              isSelected
                                ? 'text-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {isSelected && (
                              <div
                                className="absolute inset-0 bg-white shadow-sm rounded-md transition-all duration-200"
                                style={{ zIndex: -1 }}
                              />
                            )}
                            <SubIcon active={isSelected} className="w-3.5 h-3.5 shrink-0" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div key={activeTab} className="panel-enter flex flex-col gap-4">
                      {renderPanelContent(activeTab)}
                      {renderNextStepButton(activeTab)}
                    </div>
                  </div>
                )}
            </div>

          </div>
        </div>
      </div>

      <FullscreenLightbox
        isFullscreen={isFullscreen}
        setIsFullscreen={setIsFullscreen}
        previewBg={previewBg}
        setPreviewBg={setPreviewBg}
        zoomLevel={zoomLevel}
        setZoomLevel={setZoomLevel as any}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        imageUrl={imageUrl}
        isComparing={isComparing}
        setIsComparing={setIsComparing}
        touchDistance={touchDistance}
        setTouchDistance={setTouchDistance}
        initialZoom={initialZoom}
        setInitialZoom={setInitialZoom}
        lastTap={lastTap}
        setLastTap={setLastTap}
        isClientRendered={isClientRendered}
      />
      
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 z-50 popover-enter">
          <ToastIcon name={toast.icon} />
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}
    </div>
  )
}
export default App;
