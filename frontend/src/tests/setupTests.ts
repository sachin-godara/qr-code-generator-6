import '@testing-library/jest-dom'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { dictionaries } from '../i18n/utils'

// Provide full dictionaries synchronously to React components in Vitest JSDOM
;(globalThis as any).__TEST_I18N_DICTS__ = dictionaries;

// Mock IntersectionObserver
class IntersectionObserverMock {
  disconnect = vi.fn()
  observe = vi.fn()
  takeRecords = vi.fn()
  unobserve = vi.fn()
}

vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)

// Mock HTMLCanvasElement 2D context for JSDOM unit tests
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = function (this: any, contextType: string) {
    if (contextType === '2d') {
      if (!this._mock2d) {
        this._mock2d = {
          canvas: this,
          fillRect: vi.fn(),
          clearRect: vi.fn(),
          getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })),
          putImageData: vi.fn(),
          createImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })),
          setTransform: vi.fn(),
          drawImage: vi.fn(),
          save: vi.fn(),
          fillText: vi.fn(),
          restore: vi.fn(),
          beginPath: vi.fn(),
          moveTo: vi.fn(),
          lineTo: vi.fn(),
          quadraticCurveTo: vi.fn(),
          bezierCurveTo: vi.fn(),
          closePath: vi.fn(),
          stroke: vi.fn(),
          translate: vi.fn(),
          scale: vi.fn(),
          rotate: vi.fn(),
          arc: vi.fn(),
          arcTo: vi.fn(),
          ellipse: vi.fn(),
          fill: vi.fn(),
          measureText: vi.fn(() => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 })),
          transform: vi.fn(),
          rect: vi.fn(),
          clip: vi.fn(),
          roundRect: vi.fn(),
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high',
        } as any;
      }
      return this._mock2d;
    }
    return null;
  } as any;

  HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/png;base64,mock');
  HTMLCanvasElement.prototype.toBlob = vi.fn(function (this: any, cb: any) {
    if (typeof cb === 'function') {
      cb(new Blob(['mock'], { type: 'image/png' }));
    }
  });
}

// Run cleanup after each test
afterEach(() => {
  cleanup()
})
