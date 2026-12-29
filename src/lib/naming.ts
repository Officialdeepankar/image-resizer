import type { AssetKind } from '../config';

export function safeCustomerName(rawName: string): string {
  const normalized = rawName.normalize('NFKC').trim();
  const cleaned = normalized
    .replace(/[^\p{L}\p{N}\p{M}_-]+/gu, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 80)
    .replace(/[_.-]+$/g, '');
  return cleaned || 'customer';
}

export function buildTaggedAssetFilename(rawName: string, tag: string): string {
  return `${safeCustomerName(rawName)}_${safeCustomerName(tag)}.jpg`;
}

export function buildAssetFilename(rawName: string, kind: AssetKind): string {
  return buildTaggedAssetFilename(rawName, kind);
}

export function buildZipFilename(rawName: string): string {
  return `${safeCustomerName(rawName)}.zip`;
}

export function buildCustomFilename(originalFileName: string): string {
  const withoutExtension = originalFileName.replace(/\.[^./\\]+$/, '');
  return `${safeCustomerName(withoutExtension)}_resized.jpg`;
}

export function buildCustomZipFilename(firstOriginalName?: string): string {
  if (!firstOriginalName) return 'resized_images.zip';
  const withoutExtension = firstOriginalName.replace(/\.[^./\\]+$/, '');
  return `${safeCustomerName(withoutExtension)}_resized.zip`;
}

export function makeUniqueFilenames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    if (!used.has(name.toLowerCase())) {
      used.add(name.toLowerCase());
      return name;
    }
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let counter = 2;
    let candidate = `${stem}_${counter}${extension}`;
    while (used.has(candidate.toLowerCase())) {
      counter += 1;
      candidate = `${stem}_${counter}${extension}`;
    }
    used.add(candidate.toLowerCase());
    return candidate;
  });
}
