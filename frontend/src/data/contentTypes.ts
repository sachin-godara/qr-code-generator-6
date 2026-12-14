/**
 * Pure TypeScript catalog of active QR code content types (zero UI/React imports).
 * Shared by ContentPanel and STUDIO_METRICS to guarantee single-source count parity.
 */
export const QR_CONTENT_TYPE_IDS = [
  'url',
  'text',
  'wifi',
  'vcard',
  'location',
  'event',
  'email',
  'sms',
  'whatsapp',
  'phone',
  'appstore',
  'googleplay',
  'social',
  'google_review',
  'gs1',
  'upi',
  'sepa',
  'pix',
  'crypto',
  'paypal',
] as const;

export type QRContentTypeId = (typeof QR_CONTENT_TYPE_IDS)[number] | 'batch';
