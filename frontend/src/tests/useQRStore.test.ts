import { describe, it, expect, beforeEach } from 'vitest'
import { useQRStore } from '../store/useQRStore'
import { defaultSettings } from '../types/qr'

describe('useQRStore', () => {
  beforeEach(() => {
    // Reset store before each test
    useQRStore.setState({
      settings: { ...defaultSettings },
      history: [{ ...defaultSettings }],
      historyIndex: 0,
    })
  })

  it('initializes with default settings', () => {
    const state = useQRStore.getState()
    expect(state.settings.contentData).toBe('https://example.com')
    expect(state.settings.error_correction).toBe('M')
    expect(state.settings.error_correction_manual).toBe(false)
  })

  it('auto-promotes error correction to H when a logo or halftone is added and steps back to M when removed', () => {
    const { updateSettings } = useQRStore.getState()
    expect(useQRStore.getState().settings.error_correction).toBe('M')

    updateSettings({ preset_logo: 'WiFi' })
    expect(useQRStore.getState().settings.error_correction).toBe('H')

    updateSettings({ preset_logo: 'None' })
    expect(useQRStore.getState().settings.error_correction).toBe('M')
  })

  it('respects manual error correction override and allows resetting back to Auto', () => {
    const { updateSettings } = useQRStore.getState()
    updateSettings({ error_correction: 'Q' })
    expect(useQRStore.getState().settings.error_correction).toBe('Q')
    expect(useQRStore.getState().settings.error_correction_manual).toBe(true)

    updateSettings({ error_correction_manual: false })
    expect(useQRStore.getState().settings.error_correction).toBe('M')
  })

  it('updates a specific setting and saves to history', () => {
    const { updateSettings } = useQRStore.getState()
    updateSettings({ contentData: 'https://vitest.dev', dots_color: '#123456' })
    
    const newState = useQRStore.getState()
    expect(newState.settings.contentData).toBe('https://vitest.dev')
    expect(newState.settings.dots_color).toBe('#123456')
    expect(newState.history.length).toBe(2)
    expect(newState.historyIndex).toBe(1)
  })

  it('supports undo and redo', () => {
    const { updateSettings, undo, redo } = useQRStore.getState()
    
    updateSettings({ dots_color: '#ff0000' })
    expect(useQRStore.getState().settings.dots_color).toBe('#ff0000')
    
    undo()
    expect(useQRStore.getState().settings.dots_color).toBe(defaultSettings.dots_color)
    expect(useQRStore.getState().historyIndex).toBe(0)
    
    redo()
    expect(useQRStore.getState().settings.dots_color).toBe('#ff0000')
    expect(useQRStore.getState().historyIndex).toBe(1)
  })
})
