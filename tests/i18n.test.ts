import { describe, expect, it } from 'vitest';
import { lookupHindi } from '../src/i18n';

describe('Hindi translations', () => {
  it.each([
    ['Image Resizer', 'इमेज रीसाइज़र'],
    ['Presets', 'प्रीसेट'],
    ['Crop → Resize', 'क्रॉप → रीसाइज़'],
    ['Custom Resize', 'कस्टम रीसाइज़'],
    ['Best for: any specific KB / pixel target', 'किसी खास KB / पिक्सेल लक्ष्य के लिए बेहतर'],
  ])('translates %s', (english, hindi) => {
    expect(lookupHindi(english)).toBe(hindi);
  });

  it('leaves unknown text unchanged', () => {
    expect(lookupHindi('A label without a translation')).toBe('A label without a translation');
  });
});
