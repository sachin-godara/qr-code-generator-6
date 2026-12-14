import { useRef } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '../react/App'
import { LocationForm } from '../components/generator/forms/ContentForms'
import { DesignPanel } from '../react/panels/DesignPanel'
import { DownloadPanel } from '../react/panels/DownloadPanel'
import { LogoPanel } from '../react/panels/LogoPanel'
import { DesktopPreviewPane } from '../react/preview/DesktopPreviewPane'
import { ScannabilityAlert } from '../components/ui/ScannabilityAlert'
import { useQRStore } from '../store/useQRStore'

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

describe('Phase 1 Studio Controls & Route Pre-Selection', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/')
    useQRStore.getState().updateSettings({
      contentType: 'url',
      contentData: 'https://example.com',
      bg_transparent: false,
    })
  })

  it('pre-selects email content type when initialTool="email" is passed to App', () => {
    const queryClient = createQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <App initialTool="email" />
      </QueryClientProvider>
    )

    expect(useQRStore.getState().settings.contentType).toBe('email')
    expect(screen.getAllByText('Email Address').length).toBeGreaterThan(0)
  })

  it('infers email content type from /email-qr-code/ pathname when initialTool is omitted', () => {
    window.history.replaceState({}, '', '/email-qr-code/')
    const queryClient = createQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    )

    expect(useQRStore.getState().settings.contentType).toBe('email')
  })

  it('renders accessible role="switch" controls in DesignPanel and toggles transparent background', () => {
    render(<DesignPanel />)
    const bgSwitch = screen.getByRole('switch', { name: /transparent/i })
    expect(bgSwitch).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(bgSwitch)
    expect(useQRStore.getState().settings.bg_transparent).toBe(true)
  })

  it('renders ScannabilityAlert with localized Scan Check title in full mode and compact text in compact mode', () => {
    const { rerender } = render(<ScannabilityAlert show message="Low contrast detected" />)
    expect(screen.getByText('Scan Check')).toBeInTheDocument()
    expect(screen.getByText('Low contrast detected')).toBeInTheDocument()

    rerender(<ScannabilityAlert show compact message="Compact contrast warning" />)
    expect(screen.queryByText('Scan Check')).not.toBeInTheDocument()
    expect(screen.getByText('Compact contrast warning')).toBeInTheDocument()
  })

  it('renders DownloadPanel section headings without numbered prefixes', () => {
    render(<DownloadPanel />)
    expect(screen.getByText('Select Format')).toBeInTheDocument()
    expect(screen.getByText('Output Resolution')).toBeInTheDocument()
    expect(screen.queryByText(/^1\.\s+Select Format/)).not.toBeInTheDocument()
    expect(screen.queryByText(/^2\.\s+Output Resolution/)).not.toBeInTheDocument()
  })

  it('does not forward non-boolean active prop onto SVG icons in UnderlineTabs', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const queryClient = createQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    )

    const activeAttrWarnings = errorSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('non-boolean attribute') && arg.includes('active'))
    )
    errorSpy.mockRestore()
    expect(activeAttrWarnings).toHaveLength(0)
  })

  it('renders LocationForm with localized button and geolocation error copy', () => {
    const origGeo = navigator.geolocation
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    })

    render(<LocationForm />)
    const btn = screen.getByRole('button', { name: 'Use My Current Location' })
    expect(btn).toBeInTheDocument()

    fireEvent.click(btn)
    expect(screen.getByText('Geolocation is not supported by this browser.')).toBeInTheDocument()

    Object.defineProperty(navigator, 'geolocation', {
      value: origGeo,
      configurable: true,
    })
  })

  it('does not show live contrast status in DesignPanel or DesktopPreviewPane', () => {
    useQRStore.getState().updateSettings({
      dots_color: '#000000',
      bg_color: '#ffffff',
      bg_transparent: false,
      invert_colors: false,
    })
    render(<DesignPanel />)
    expect(screen.queryByText(/21\.0:1/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Contrast Ratio/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Excellent Contrast/i)).not.toBeInTheDocument()

    function PreviewWrapper() {
      const ref = useRef<HTMLDivElement | null>(null)
      return (
        <DesktopPreviewPane
          previewRef={ref}
          previewBg="white"
          setPreviewBg={() => {}}
          zoomLevel={1}
          setZoomLevel={() => {}}
          isLoading={false}
          isFetching={false}
          isError={false}
          imageUrl="data:image/png;base64,test"
          isComparing={false}
          setIsComparing={() => {}}
          handleFullscreen={() => {}}
          handleShare={() => {}}
        />
      )
    }

    render(<PreviewWrapper />)
    expect(screen.queryByText(/21\.0:1/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Easy to scan/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Check contrast/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Low contrast/i)).not.toBeInTheDocument()
  })

  it('auto-bumps ECC to H only on initial none->logo transition in LogoPanel', () => {
    useQRStore.getState().updateSettings({
      preset_logo: 'None',
      logo_image: null,
      error_correction: 'L',
    })
    render(<LogoPanel />)

    // Selecting a preset icon when no logo was active bumps L -> H
    const wifiBtn = screen.getByRole('button', { name: 'WiFi' })
    fireEvent.click(wifiBtn)
    expect(useQRStore.getState().settings.preset_logo.toLowerCase()).toBe('wifi')
    expect(useQRStore.getState().settings.error_correction).toBe('H')

    // Power user intentionally steps down to Q while a logo is active -> switching preset preserves Q
    useQRStore.getState().updateSettings({ error_correction: 'Q' })
    const instagramBtn = screen.getByRole('button', { name: 'Instagram' })
    fireEvent.click(instagramBtn)
    expect(useQRStore.getState().settings.preset_logo.toLowerCase()).toBe('instagram')
    expect(useQRStore.getState().settings.error_correction).toBe('Q')
  })
})
