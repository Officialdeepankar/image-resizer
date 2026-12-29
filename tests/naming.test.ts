import { describe, expect, it } from 'vitest';
import {
  buildAssetFilename,
  buildCustomFilename,
  buildTaggedAssetFilename,
  buildCustomZipFilename,
  buildZipFilename,
  makeUniqueFilenames,
  safeCustomerName,
} from '../src/lib/naming';

describe('file naming', () => {
  it('keeps ordinary names with underscores for spaces', () => {
    expect(safeCustomerName('Rahul Kumar')).toBe('Rahul_Kumar');
    expect(buildAssetFilename('Rahul Kumar', 'photo')).toBe('Rahul_Kumar_photo.jpg');
    expect(buildAssetFilename('Rahul Kumar', 'signature')).toBe('Rahul_Kumar_signature.jpg');
    expect(buildZipFilename('Rahul Kumar')).toBe('Rahul_Kumar.zip');
  });

  it('builds tagged filenames for non-IBPS profiles safely', () => {
    expect(buildTaggedAssetFilename('Rahul Kumar', 'aadhaar_card')).toBe('Rahul_Kumar_aadhaar_card.jpg');
    expect(buildTaggedAssetFilename('Rahul Kumar', 'pan_card')).toBe('Rahul_Kumar_pan_card.jpg');
    expect(buildTaggedAssetFilename('../../A. B / C', 'pan card')).toBe('A_B_C_pan_card.jpg');
    expect(buildTaggedAssetFilename('', '')).toBe('customer_customer.jpg');
  });

  it('strips path separators and unsafe characters', () => {
    expect(safeCustomerName('../../A. B / C')).toBe('A_B_C');
    expect(buildZipFilename('..\\evil')).toBe('evil.zip');
    expect(buildAssetFilename('Suresh@#1', 'signature')).toBe('Suresh_1_signature.jpg');
  });

  it('falls back to customer when the name is empty or only symbols', () => {
    expect(safeCustomerName('   ')).toBe('customer');
    expect(safeCustomerName('***')).toBe('customer');
    expect(buildAssetFilename('', 'photo')).toBe('customer_photo.jpg');
  });

  it('caps long names and trims trailing separators', () => {
    const long = 'A'.repeat(120);
    expect(safeCustomerName(long).length).toBe(80);
    expect(safeCustomerName('A_'.repeat(60))).not.toMatch(/[_.-]$/);
  });

  it('preserves Unicode letters in names', () => {
    expect(buildZipFilename('रोहित कुमार')).toBe('रोहित_कुमार.zip');
  });

  it('builds custom resize filenames from original names without double extensions', () => {
    expect(buildCustomFilename('Rahul Kumar.jpg')).toBe('Rahul_Kumar_resized.jpg');
    expect(buildCustomFilename('scan.final.PNG')).toBe('scan_final_resized.jpg');
    expect(buildCustomFilename('.jpeg')).toBe('customer_resized.jpg');
    expect(buildCustomZipFilename('Rahul Kumar.jpg')).toBe('Rahul_Kumar_resized.zip');
    expect(buildCustomZipFilename()).toBe('resized_images.zip');
  });

  it('deduplicates filenames case-insensitively while preserving extensions', () => {
    expect(
      makeUniqueFilenames(['a.jpg', 'A.jpg', 'a.jpg', 'b.jpg']),
    ).toEqual(['a.jpg', 'A_2.jpg', 'a_3.jpg', 'b.jpg']);
    expect(makeUniqueFilenames(['noext', 'noext'])).toEqual(['noext', 'noext_2']);
  });
});
