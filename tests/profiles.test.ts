import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/config';
import { parseCustomResizeInput } from '../src/lib/customResize';
import {
  CUSTOM_QUICK_PRESETS,
  DEFAULT_PROFILE_ID,
  PRESET_PROFILES,
  PROFILE_CATEGORIES,
  aspectsEqual,
  formatPresetSpec,
  formatProfileSummary,
  getProfileById,
  getProfileCategoryId,
  getSlotContentsLabel,
  getSlotCropAspect,
  getSlotPreset,
  getSlotVariantId,
  type PresetProfile,
} from '../src/profiles';

function slotOf(profile: PresetProfile, key: 'photo' | 'signature') {
  const slot = profile.slots.find((entry) => entry.key === key);
  if (!slot) throw new Error(`Missing slot ${key} on ${profile.id}`);
  return slot;
}

describe('preset profiles metadata & rules', () => {
  it('has unique profile IDs and defaults to IBPS', () => {
    const ids = PRESET_PROFILES.map((profile) => profile.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEFAULT_PROFILE_ID).toBe('ibps');
    expect(PRESET_PROFILES[0].id).toBe('ibps');
    expect(getProfileById('pan-protean').id).toBe('pan-protean');
    expect(getProfileById('does-not-exist').id).toBe('ibps');
  });

  it('every slot and variant preset has sane dimensions, byte bounds and quality floors', () => {
    for (const profile of PRESET_PROFILES) {
      expect(profile.slots.length).toBeGreaterThan(0);
      for (const slot of profile.slots) {
        const candidates = slot.variants && slot.variants.length > 0
          ? slot.variants.map((variant) => variant.preset)
          : [slot.preset];
        for (const preset of candidates) {
          expect(preset.kind).toBe(slot.key);
          expect(preset.format).toBe('image/jpeg');
          expect(preset.extension).toBe('jpg');
          expect(Number.isInteger(preset.width) && preset.width > 0).toBe(true);
          expect(Number.isInteger(preset.height) && preset.height > 0).toBe(true);
          expect(preset.minBytes).toBeGreaterThanOrEqual(0);
          expect(preset.maxBytes).toBeGreaterThanOrEqual(preset.minBytes);
          if (preset.minQuality !== undefined) {
            expect(preset.minQuality).toBeGreaterThanOrEqual(0.45);
            expect(preset.minQuality).toBeLessThan(1);
          }
          if (preset.dpi !== undefined) {
            expect([200, 300, 600]).toContain(preset.dpi);
          }
          if (preset.exactSize === false) {
            expect(slot.preset.minLongestSide ?? preset.minLongestSide).toBeDefined();
            const floor = preset.minLongestSide ?? 0;
            expect(floor).toBeGreaterThanOrEqual(400);
            expect(floor).toBeLessThan(preset.width);
            expect(floor).toBeLessThan(preset.height);
          }
        }
      }
    }
  });

  it('keeps IBPS default behaviour unchanged', () => {
    const ibps = getProfileById('ibps');
    const photoPreset = getSlotPreset(slotOf(ibps, 'photo'));
    const sigSlot = slotOf(ibps, 'signature');
    const sigPreset = getSlotPreset(sigSlot, getSlotVariantId(sigSlot) ?? undefined);
    const sharpPreset = getSlotPreset(sigSlot, 'extra-sharp');
    expect(photoPreset).toEqual(PRESETS.photo);
    expect(formatPresetSpec(photoPreset)).toBe('200 × 230 px · JPG · 20–50 KB');
    expect(sigPreset.width).toBe(140);
    expect(sigPreset.height).toBe(60);
    expect(sigPreset.minBytes).toBe(10240);
    expect(sigPreset.maxBytes).toBe(20000);
    expect(sharpPreset.width).toBe(280);
    expect(sharpPreset.height).toBe(120);
    expect(slotOf(ibps, 'photo').fileTag).toBe('photo');
    expect(slotOf(ibps, 'signature').fileTag).toBe('signature');
  });

  it('encodes Protean NSDL exact 200 DPI sizes and max-only caps', () => {
    const protean = getProfileById('pan-protean');
    const photo = slotOf(protean, 'photo').preset;
    const sig = slotOf(protean, 'signature').preset;
    expect([photo.width, photo.height]).toEqual([197, 276]);
    expect([sig.width, sig.height]).toEqual([354, 157]);
    expect(photo.dpi).toBe(200);
    expect(sig.dpi).toBe(200);
    expect(photo.minBytes).toBe(0);
    expect(photo.maxBytes).toBe(20000);
    expect(sig.minBytes).toBe(0);
    expect(sig.maxBytes).toBe(10000);
    expect(photo.grayscale).toBeUndefined();
    expect(sig.cleanSignature).toBe(true);
    expect(formatPresetSpec(photo)).toBe('197 × 276 px · JPG · 200 DPI · Max 20 KB');
  });

  it('encodes UTIITSL 300 DPI colour photo and 600 DPI B&W signature', () => {
    const utiitsl = getProfileById('pan-utiitsl');
    const photo = slotOf(utiitsl, 'photo').preset;
    const sigSlot = slotOf(utiitsl, 'signature');
    const sig = sigSlot.preset;
    expect([photo.width, photo.height]).toEqual([213, 213]);
    expect(photo.dpi).toBe(300);
    expect(photo.maxBytes).toBeLessThan(30000);
    expect(photo.maxBytes).toBeGreaterThanOrEqual(29900);
    expect(photo.grayscale).toBeUndefined();
    expect(sig.dpi).toBe(600);
    expect(sig.grayscale).toBe(true);
    expect(sig.exactSize).toBe(false);
    expect(sig.maxBytes).toBeLessThan(60000);
    expect(sigSlot.freeAspect).toBe(true);
    expect(Number.isNaN(getSlotCropAspect(utiitsl, sigSlot, sig))).toBe(true);
  });

  it('uses strictly-below byte caps for all "Under X" presets', () => {
    for (const profile of PRESET_PROFILES) {
      for (const slot of profile.slots) {
        const variants = slot.variants ?? [];
        for (const variant of variants) {
          if (variant.label.startsWith('Under ')) {
            expect(variant.preset.minBytes).toBe(0);
            if (variant.id === 'mb-2') {
              expect(variant.preset.maxBytes).toBeLessThan(2_000_000);
              expect(variant.preset.maxBytes).toBeLessThan(2_097_152);
            } else {
              expect(variant.preset.maxBytes).toBeLessThan(variant.preset.maxKB * 1000);
            }
          }
        }
      }
    }
  });

  it('computes crop aspects for card scans, paper shapes and free aspect', () => {
    const aadhaar = getProfileById('aadhaar-card');
    const slot = slotOf(aadhaar, 'photo');
    const defaultPreset = getSlotPreset(slot, getSlotVariantId(slot) ?? undefined);
    expect(getSlotVariantId(slot)).toBe('kb-200');
    expect(defaultPreset.maxBytes).toBe(199999);
    expect(getSlotCropAspect(aadhaar, slot, defaultPreset, 'card')).toBeCloseTo(85.6 / 54, 10);
    expect(getSlotCropAspect(aadhaar, slot, defaultPreset, 'a4-portrait')).toBeCloseTo(210 / 297, 10);
    expect(Number.isNaN(getSlotCropAspect(aadhaar, slot, defaultPreset, 'free'))).toBe(true);
    expect(formatPresetSpec(defaultPreset)).toBe('Max 1400 px longest side · JPG · 200 DPI · Under 200 KB');

    expect(aspectsEqual(NaN, NaN)).toBe(true);
    expect(aspectsEqual(NaN, 1)).toBe(false);
    expect(aspectsEqual(1.5, 1.5)).toBe(true);
    expect(aspectsEqual(1.5, 1.6)).toBe(false);
  });

  it('keeps passport and sarathi specs within official limits', () => {
    const passport = getProfileById('passport');
    const pPhoto = slotOf(passport, 'photo').preset;
    const pSig = slotOf(passport, 'signature').preset;
    expect([pPhoto.width, pPhoto.height]).toEqual([630, 810]);
    expect(pPhoto.maxBytes).toBeLessThan(250000);
    expect(pSig.maxBytes).toBeLessThan(100000);
    expect(pSig.cleanSignature).toBe(true);

    const sarathi = getProfileById('dl-sarathi');
    for (const slot of sarathi.slots) {
      expect(slot.preset.dpi).toBe(300);
      expect(slot.preset.minBytes).toBe(10240);
      expect(slot.preset.maxBytes).toBe(20000);
    }
    expect([slotOf(sarathi, 'photo').preset.width, slotOf(sarathi, 'photo').preset.height]).toEqual([420, 525]);
    expect([slotOf(sarathi, 'signature').preset.width, slotOf(sarathi, 'signature').preset.height]).toEqual([256, 64]);
  });

  it('keeps Protean supporting doc preset B&W at 200 DPI with max 300 KB cap', () => {
    const doc = getProfileById('protean-doc').slots[0].preset;
    expect(doc.grayscale).toBe(true);
    expect(doc.dpi).toBe(200);
    expect(doc.exactSize).toBe(false);
    expect(doc.maxBytes).toBe(300000);
    expect(doc.minLongestSide).toBe(1000);
  });

  it('produces concise, accurate tile summaries and categories for every profile', () => {
    expect(formatProfileSummary(getProfileById('ibps'))).toBe('Photo 20–50 KB · Sig 10–20 KB');
    expect(formatProfileSummary(getProfileById('pan-protean'))).toBe('Photo Max 20 KB · Sig Max 10 KB');
    expect(formatProfileSummary(getProfileById('dl-sarathi'))).toBe('Photo & signature 10–20 KB');
    expect(formatProfileSummary(getProfileById('aadhaar-card'))).toBe('Under 200 KB');
    expect(formatProfileSummary(getProfileById('voter-photo'))).toBe('Under 2 MB');
    expect(formatProfileSummary(getProfileById('protean-doc'))).toBe('Max 300 KB');

    expect(getSlotContentsLabel(getProfileById('ibps'))).toBe('Photo + Signature');
    expect(getSlotContentsLabel(getProfileById('aadhaar-card'))).toBe('Single image / scan');
    expect(getSlotContentsLabel(getProfileById('voter-photo'))).toBe('Photo only');

    const validCategoryIds = new Set(PROFILE_CATEGORIES.map((c) => c.id));
    for (const profile of PRESET_PROFILES) {
      const cat = getProfileCategoryId(profile);
      expect(cat).not.toBe('all');
      expect(validCategoryIds.has(cat)).toBe(true);
    }
    expect(getProfileCategoryId(getProfileById('pan-card'))).toBe('pan');
    expect(getProfileCategoryId(getProfileById('protean-doc'))).toBe('pan');
    expect(getProfileCategoryId(getProfileById('aadhaar-card'))).toBe('aadhaar-id');
  });

  it('includes researched SSC, Railway RRB and Army Agniveer profiles in the exam category', () => {
    expect(PRESET_PROFILES).toHaveLength(14);
    for (const id of ['ibps', 'ssc', 'rrb-railway', 'army-agniveer', 'general-photo']) {
      expect(getProfileCategoryId(getProfileById(id))).toBe('exam-photo');
    }
    expect(PRESET_PROFILES.filter((p) => getProfileCategoryId(p) === 'exam-photo')).toHaveLength(5);

    const ssc = getProfileById('ssc');
    expect(ssc.slots.map((s) => s.key)).toEqual(['signature']);
    expect(getSlotContentsLabel(ssc)).toBe('Signature only');
    expect(formatProfileSummary(ssc)).toBe('10–20 KB');
    expect(ssc.sourceUrl).toMatch(/^https:\/\/ssc\.gov\.in\//);
    const sscSig = slotOf(ssc, 'signature');
    expect(sscSig.fileTag).toBe('signature');
    const sscDefault = getSlotPreset(sscSig, getSlotVariantId(sscSig) ?? undefined);
    expect([sscDefault.width, sscDefault.height]).toEqual([709, 236]);
    expect([sscDefault.minBytes, sscDefault.maxBytes, sscDefault.dpi]).toEqual([10240, 20000, 300]);
    expect(sscDefault.cleanSignature).toBe(true);
    expect(sscDefault.minQuality).toBe(0.55);
    const sscAlt = getSlotPreset(sscSig, 'ssc-4x2');
    expect([sscAlt.width, sscAlt.height, sscAlt.minBytes, sscAlt.maxBytes]).toEqual([472, 236, 10240, 20000]);
    expect(sscAlt.dpi).toBe(300);
    expect(sscAlt.minQuality).toBe(0.65);
    expect(aspectsEqual(getSlotCropAspect(ssc, sscSig, sscDefault), getSlotCropAspect(ssc, sscSig, sscAlt))).toBe(false);

    const rrb = getProfileById('rrb-railway');
    expect(rrb.slots.map((s) => s.key)).toEqual(['signature']);
    expect(getSlotContentsLabel(rrb)).toBe('Signature only');
    expect(formatProfileSummary(rrb)).toBe('30–49 KB');
    const rrbSig = slotOf(rrb, 'signature');
    for (const variantId of ['rrb-35x20', 'rrb-50x20']) {
      const preset = getSlotPreset(rrbSig, variantId);
      expect(preset.minBytes).toBeGreaterThanOrEqual(30 * 1024);
      expect(preset.maxBytes).toBeLessThanOrEqual(49 * 1000);
      expect(preset.width).toBeGreaterThanOrEqual(140);
      expect(preset.height).toBeGreaterThanOrEqual(60);
      expect(preset.dpi).toBe(300);
      expect(preset.dpi!).toBeGreaterThanOrEqual(100);
      expect(preset.grayscale).toBe(true);
      expect(preset.cleanSignature).toBe(true);
    }
    const rrbDefault = getSlotPreset(rrbSig, 'rrb-35x20');
    const rrbWide = getSlotPreset(rrbSig, 'rrb-50x20');
    expect([rrbDefault.width, rrbDefault.height]).toEqual([413, 236]);
    expect([rrbWide.width, rrbWide.height]).toEqual([591, 236]);
    expect(aspectsEqual(getSlotCropAspect(rrb, rrbSig, rrbDefault), getSlotCropAspect(rrb, rrbSig, rrbWide))).toBe(false);

    const army = getProfileById('army-agniveer');
    expect(army.slots.map((s) => s.key)).toEqual(['photo', 'signature']);
    expect(getSlotContentsLabel(army)).toBe('Photo + Signature');
    expect(formatProfileSummary(army)).toBe('Photo 5–20 KB · Sig 5–10 KB');
    expect(army.sourceUrl).toMatch(/^https:\/\/joinindianarmy\.nic\.in\//);
    const armyPhoto = slotOf(army, 'photo');
    expect(armyPhoto.fileTag).toBe('photo');
    const armyPhotoDefault = getSlotPreset(armyPhoto, 'army-photo-5-20');
    expect([armyPhotoDefault.width, armyPhotoDefault.height]).toEqual([276, 354]);
    expect(armyPhotoDefault.minBytes).toBeGreaterThanOrEqual(5 * 1024);
    expect(armyPhotoDefault.maxBytes).toBeLessThanOrEqual(20 * 1000);
    expect(armyPhotoDefault.minBytes).toBeGreaterThanOrEqual(10 * 1024);
    expect(armyPhotoDefault.grayscale).toBeUndefined();
    expect(armyPhotoDefault.dpi).toBe(200);
    const armyPhoto20 = getSlotPreset(armyPhoto, 'army-photo-20-50');
    expect([armyPhoto20.width, armyPhoto20.height]).toEqual([276, 354]);
    expect([armyPhoto20.minBytes, armyPhoto20.maxBytes]).toEqual([20480, 50000]);
    expect(getSlotCropAspect(army, armyPhoto, armyPhotoDefault)).toBe(getSlotCropAspect(army, armyPhoto, armyPhoto20));

    const armySig = slotOf(army, 'signature').preset;
    expect([armySig.width, armySig.height]).toEqual([276, 118]);
    expect(armySig.minBytes).toBeGreaterThanOrEqual(5 * 1024);
    expect(armySig.maxBytes).toBeLessThanOrEqual(10 * 1000);
    expect(armySig.maxBytes).toBeLessThanOrEqual(5 * 1024 * 2);
    expect(armySig.cleanSignature).toBe(true);
    expect(armySig.dpi).toBe(200);
  });

  it('every Custom quick preset parses cleanly into valid Custom Resize options', () => {
    const ids = CUSTOM_QUICK_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const preset of CUSTOM_QUICK_PRESETS) {
      const parsed = parseCustomResizeInput({
        targetKb: preset.targetKb,
        desiredWidth: preset.maxWidth,
        desiredHeight: preset.maxHeight,
        autoShrink: true,
        mode: preset.mode,
      });
      expect(parsed.ok).toBe(true);
      if (parsed.ok) {
        expect(parsed.options.mode).toBe(preset.mode);
        expect(parsed.options.targetKB).toBe(Number(preset.targetKb));
      }
    }
  });
});
