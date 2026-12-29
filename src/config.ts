export type AssetKind = 'photo' | 'signature';

export interface Preset {
  kind: AssetKind;
  label: string;
  width: number;
  height: number;
  minBytes: number;
  maxBytes: number;
  minKB: number;
  maxKB: number;
  format: 'image/jpeg';
  extension: 'jpg';
  minQuality?: number;
  cleanSignature?: boolean;
  dpi?: number;
  grayscale?: boolean;
  exactSize?: boolean;
  minLongestSide?: number;
  sizeLabel?: string;
}

export const JPEG_DPI = 200;

export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'] as const;

export const PRESETS: Record<AssetKind, Preset> = {
  photo: {
    kind: 'photo',
    label: 'Photo',
    width: 200,
    height: 230,
    minBytes: 20480,
    maxBytes: 50000,
    minKB: 20,
    maxKB: 50,
    format: 'image/jpeg',
    extension: 'jpg',
  },
  signature: {
    kind: 'signature',
    label: 'Signature',
    width: 140,
    height: 60,
    minBytes: 10240,
    maxBytes: 20000,
    minKB: 10,
    maxKB: 20,
    format: 'image/jpeg',
    extension: 'jpg',
    minQuality: 0.85,
    cleanSignature: true,
  },
};

export interface SignatureSizeChoice {
  id: 'ibps-preferred' | 'extra-sharp';
  label: string;
  width: number;
  height: number;
}

export const SIGNATURE_SIZE_CHOICES: readonly SignatureSizeChoice[] = [
  { id: 'ibps-preferred', label: 'Standard 140 × 60 px (IBPS preferred)', width: 140, height: 60 },
  { id: 'extra-sharp', label: 'Extra sharp 280 × 120 px (same 7:3 shape)', width: 280, height: 120 },
];

export const ASSET_KINDS: AssetKind[] = ['photo', 'signature'];

export const MAX_CUSTOM_IMAGES = 50;
export const MIN_CUSTOM_TARGET_KB = 1;
export const MAX_CUSTOM_TARGET_KB = 10240;
export const MAX_CUSTOM_DIMENSION = 12000;
export const CUSTOM_TARGET_PRESETS_KB = [10, 20, 50, 100, 200] as const;
