import { PRESETS, type AssetKind, type Preset } from './config';

export interface ProfileVariant {
  id: string;
  label: string;
  preset: Preset;
  hint?: string;
}

export interface ProfileAspectOption {
  id: string;
  label: string;
  ratio: number;
}

export interface ProfileSlot {
  key: AssetKind;
  label: string;
  fileTag: string;
  pickLabel: string;
  dropTitle: string;
  preset: Preset;
  variants?: ProfileVariant[];
  defaultVariantId?: string;
  hint: string;
  cropHint: string;
  freeAspect?: boolean;
  useProfileAspect?: boolean;
}

export interface PresetProfile {
  id: string;
  group: string;
  label: string;
  shortTitle: string;
  description: string;
  sourceLabel: string;
  sourceUrl: string;
  footer: string;
  slots: ProfileSlot[];
  aspectOptions?: ProfileAspectOption[];
  defaultAspectId?: string;
}

export interface CustomQuickPreset {
  id: string;
  label: string;
  targetKb: string;
  maxWidth: string;
  maxHeight: string;
  mode: 'general' | 'signature';
}

const CARD_ASPECT_OPTIONS: readonly ProfileAspectOption[] = [
  {
    id: 'card',
    label: 'Card shape (85.6 : 54 — Aadhaar, PAN, Voter, DL card)',
    ratio: 85.6 / 54,
  },
  {
    id: 'a4-landscape',
    label: 'Paper landscape (A4 297 : 210 — letter or page sideways)',
    ratio: 297 / 210,
  },
  {
    id: 'a4-portrait',
    label: 'Paper portrait (A4 210 : 297 — upright page)',
    ratio: 210 / 297,
  },
  {
    id: 'free',
    label: 'Free shape (any crop box)',
    ratio: 0,
  },
];

function makeJpegPreset(
  kind: AssetKind,
  label: string,
  width: number,
  height: number,
  minBytes: number,
  maxBytes: number,
  minKB: number,
  maxKB: number,
  extra: Partial<Preset> = {},
): Preset {
  return {
    kind,
    label,
    width,
    height,
    minBytes,
    maxBytes,
    minKB,
    maxKB,
    format: 'image/jpeg',
    extension: 'jpg',
    ...extra,
  };
}

interface ScanLimitSpec {
  id: string;
  label: string;
  maxBytes: number;
  maxKB: number;
  sizeLabel: string;
}

function makeCardScanVariants(label: string, specs: readonly ScanLimitSpec[]): ProfileVariant[] {
  return specs.map((spec) => ({
    id: spec.id,
    label: spec.label,
    preset: makeJpegPreset('photo', label, 1400, 1400, 0, spec.maxBytes, 0, spec.maxKB, {
      exactSize: false,
      minLongestSide: 700,
      dpi: 200,
      minQuality: 0.45,
      sizeLabel: spec.sizeLabel,
    }),
  }));
}

const CARD_SCAN_LIMITS: readonly ScanLimitSpec[] = [
  { id: 'kb-50', label: 'Under 50 KB', maxBytes: 49999, maxKB: 50, sizeLabel: 'Under 50 KB' },
  { id: 'kb-100', label: 'Under 100 KB', maxBytes: 99999, maxKB: 100, sizeLabel: 'Under 100 KB' },
  { id: 'kb-200', label: 'Under 200 KB', maxBytes: 199999, maxKB: 200, sizeLabel: 'Under 200 KB' },
  { id: 'kb-300', label: 'Under 300 KB', maxBytes: 299999, maxKB: 300, sizeLabel: 'Under 300 KB' },
  { id: 'kb-500', label: 'Under 500 KB', maxBytes: 499999, maxKB: 500, sizeLabel: 'Under 500 KB' },
  { id: 'mb-2', label: 'Under 2 MB', maxBytes: 1999999, maxKB: 2000, sizeLabel: 'Under 2 MB' },
];

const CARD_200_VARIANTS = makeCardScanVariants('Aadhaar Card', [
  CARD_SCAN_LIMITS[2],
  CARD_SCAN_LIMITS[0],
  CARD_SCAN_LIMITS[1],
  CARD_SCAN_LIMITS[3],
  CARD_SCAN_LIMITS[4],
  CARD_SCAN_LIMITS[5],
]);

const CARD_PAN_VARIANTS = makeCardScanVariants('PAN Card', [
  CARD_SCAN_LIMITS[1],
  CARD_SCAN_LIMITS[0],
  CARD_SCAN_LIMITS[2],
  CARD_SCAN_LIMITS[3],
  CARD_SCAN_LIMITS[4],
  CARD_SCAN_LIMITS[5],
]);

const CARD_OTHER_VARIANTS = makeCardScanVariants('ID Card', [
  CARD_SCAN_LIMITS[2],
  CARD_SCAN_LIMITS[0],
  CARD_SCAN_LIMITS[1],
  CARD_SCAN_LIMITS[3],
  CARD_SCAN_LIMITS[4],
  CARD_SCAN_LIMITS[5],
]);

export const PRESET_PROFILES: readonly PresetProfile[] = [
  {
    id: 'ibps',
    group: 'Exam & recruitment',
    label: 'IBPS / SBI — Photo & Signature',
    shortTitle: 'IBPS / SBI',
    description:
      'Default banking exam preset: photo 200 × 230 px (20–50 KB) and signature 140 × 60 px or Extra sharp 280 × 120 px (10–20 KB), JPG at 200 DPI. Tick or untick items below if you only need one of the two.',
    sourceLabel: 'IBPS / SBI recruitment photo & signature norms (check current notification)',
    sourceUrl: 'https://www.ibps.in/',
    footer:
      'IBPS preset: Photo 200 × 230 px (20–50 KB) · Signature 140 × 60 px or Extra sharp 280 × 120 px (10–20 KB) · JPG, 200 DPI',
    slots: [
      {
        key: 'photo',
        label: 'Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop photo here',
        preset: PRESETS.photo,
        hint: 'IBPS photo: 20–50 KB and 200 × 230 px (preferred). Output is JPG at 200 DPI.',
        cropHint: 'Crop box is locked to 200 × 230. Drag to move, use the buttons to rotate or zoom.',
      },
      {
        key: 'signature',
        label: 'Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop signature here',
        preset: PRESETS.signature,
        variants: [
          {
            id: 'ibps-preferred',
            label: 'Standard 140 × 60 px (IBPS preferred)',
            preset: { ...PRESETS.signature, width: 140, height: 60 },
          },
          {
            id: 'extra-sharp',
            label: 'Extra sharp 280 × 120 px (same 7:3 shape)',
            preset: { ...PRESETS.signature, width: 280, height: 120 },
          },
        ],
        defaultVariantId: 'ibps-preferred',
        hint:
          'IBPS strictly requires 10–20 KB and a clearly visible signature (140 × 60 px is “preferred”). Paper is cleaned to white and ink darkened so strokes stay sharp.',
        cropHint:
          'Crop box keeps the wide 7:3 signature shape. Sign tightly around the signature so strokes fill the frame. Drag to move, use the buttons to rotate or zoom.',
      },
    ],
  },
  {
    id: 'ssc',
    group: 'Exam & recruitment',
    label: 'SSC — Signature (CGL, CHSL, GD, JE)',
    shortTitle: 'SSC',
    description:
      'SSC forms (CGL, CHSL, GD, JE, etc.) capture your photo LIVE on the portal by webcam or phone — there is no photo file to upload. You upload only your signature: JPEG/JPG 10–20 KB, about 6.0 × 2.0 cm (709 × 236 px at 300 DPI) in main clause 9.6, or 4.0 × 2.0 cm (472 × 236 px at 300 DPI) in annexure upload step 1(b). Live photo tip: plain background, no cap or spectacles, frontal view — do not capture a printed or screen photo.',
    sourceLabel: 'Official SSC CGL 2026 notice (paras 9.4, 9.6 & annexure step 1b) and SSC signature instructions PDF',
    sourceUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf',
    footer:
      'SSC: Photo captured live on portal (no photo file) · Signature JPG 10–20 KB at 300 DPI, cleaned white paper and dark ink (COM padding if under 10 KB)',
    slots: [
      {
        key: 'signature',
        label: 'SSC Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop SSC signature here',
        preset: makeJpegPreset('signature', 'SSC Signature', 709, 236, 10240, 20000, 10, 20, {
          dpi: 300,
          cleanSignature: true,
          minQuality: 0.55,
          sizeLabel: '10–20 KB',
        }),
        variants: [
          {
            id: 'ssc-6x2',
            label: '6.0 × 2.0 cm — 709 × 236 px (main rule 9.6)',
            hint:
              'Main SSC rule (para 9.6): 6.0 × 2.0 cm at 300 DPI = 709 × 236 px, 10–20 KB JPG. Blurred or miniature signatures are rejected summarily (applications using Aadhaar-Based Authentication are exempt per notice). If an unusually dense signature still cannot fit 20 KB, switch to the 4.0 × 2.0 cm option below.',
            preset: makeJpegPreset('signature', 'SSC Signature', 709, 236, 10240, 20000, 10, 20, {
              dpi: 300,
              cleanSignature: true,
              minQuality: 0.55,
              sizeLabel: '10–20 KB',
            }),
          },
          {
            id: 'ssc-4x2',
            label: '4.0 × 2.0 cm — 472 × 236 px (annexure step 1b)',
            hint:
              'SSC annexure upload step 1(b) says 4.0 × 2.0 cm instead of 6.0 × 2.0 cm — choose this 472 × 236 px (300 DPI) option if your form screen asks for 4 × 2 cm, or for very dense signatures that need a smaller pixel grid to stay in 10–20 KB at high JPG quality. File size stays 10–20 KB JPG.',
            preset: makeJpegPreset('signature', 'SSC Signature', 472, 236, 10240, 20000, 10, 20, {
              dpi: 300,
              cleanSignature: true,
              minQuality: 0.65,
              sizeLabel: '10–20 KB',
            }),
          },
        ],
        defaultVariantId: 'ssc-6x2',
        hint:
          'SSC rule: JPEG/JPG 10–20 KB, about 6.0 × 2.0 cm at 300 DPI. Sign horizontally in dark ink on plain white paper — SSC lists “miniature” signatures as a major rejection reason.',
        cropHint:
          'Official SSC tip: draw a box, cut it out and sign inside it so the signature fills at least 80% of the box. Crop along that box edge so strokes fill the frame. Sign horizontally, never upright.',
      },
    ],
  },
  {
    id: 'rrb-railway',
    group: 'Exam & recruitment',
    label: 'Railway RRB — Signature (NTPC, Group D, ALP, SM)',
    shortTitle: 'Railway RRB',
    description:
      'Railway Recruitment Board (RRB) CEN forms capture your photo LIVE on the portal (webcam or phone front camera) — no pre-existing photo upload. Upload only your signature: JPG/JPEG, 30–49 KB, minimum 140 × 60 px, scanned at 100 DPI or more, in black ink on white paper using running handwriting. Box size differs by notice: 35 × 20 mm for NTPC, Group D, ALP and JE, and 50 × 20 mm for Station Master CEN 08/2026.',
    sourceLabel: 'Official unified RRB portal — CEN 14.5.1 / 16.5.1 (35×20 mm box) and CEN 08/2026 paras 16.5–16.6 (50×20 mm box)',
    sourceUrl: 'https://rrb.indianrailways.gov.in/',
    footer:
      'RRB / Railway: Live photo on portal · Signature JPG 30–49 KB (enforced 30,720–49,000 B), black on white, ≥140 × 60 px, 300 DPI output (notice asks ≥100 DPI)',
    slots: [
      {
        key: 'signature',
        label: 'RRB Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop RRB signature here',
        preset: makeJpegPreset('signature', 'RRB Signature', 413, 236, 30720, 49000, 30, 49, {
          dpi: 300,
          cleanSignature: true,
          grayscale: true,
          minQuality: 0.78,
          sizeLabel: '30–49 KB',
        }),
        variants: [
          {
            id: 'rrb-35x20',
            label: '35 × 20 mm box — 413 × 236 px (NTPC, Group D, ALP, JE)',
            hint:
              'For CENs with a 35 × 20 mm box (NTPC CEN 06/2025, Group D, ALP, JE etc.): 413 × 236 px at 300 DPI, well above the 140 × 60 px minimum. Blue ink and non-white paper are rejection grounds, so output is cleaned to black on white and padded cleanly into 30–49 KB.',
            preset: makeJpegPreset('signature', 'RRB Signature', 413, 236, 30720, 49000, 30, 49, {
              dpi: 300,
              cleanSignature: true,
              grayscale: true,
              minQuality: 0.78,
              sizeLabel: '30–49 KB',
            }),
          },
          {
            id: 'rrb-50x20',
            label: '50 × 20 mm box — 591 × 236 px (Station Master CEN 08/2026)',
            hint:
              'Station Master CEN 08/2026 para 16.6 uses a wider 50 × 20 mm box: 591 × 236 px at 300 DPI. Same 30–49 KB JPG, minimum 140 × 60 px and black-on-white rules. Inert JPEG comments top up small files to 30 KB — never dummy pixels.',
            preset: makeJpegPreset('signature', 'RRB Signature', 591, 236, 30720, 49000, 30, 49, {
              dpi: 300,
              cleanSignature: true,
              grayscale: true,
              minQuality: 0.78,
              sizeLabel: '30–49 KB',
            }),
          },
        ],
        defaultVariantId: 'rrb-35x20',
        hint:
          'RRB rule: JPG/JPEG 30–49 KB, at least 140 × 60 px, 100 DPI or higher. Sign in black ink on white paper in running joined handwriting (not BLOCK, CAPITAL or disjointed letters).',
        cropHint:
          'Mark the 35 × 20 mm (or 50 × 20 mm) box on white paper and sign inside it in running handwriting, centred so no stroke is cut off. Crop along the box edges. Live photo: pure white background, dark non-white clothes covering shoulders/chest, no cap/mask/glasses, head at least 50% of frame.',
      },
    ],
  },
  {
    id: 'army-agniveer',
    group: 'Exam & recruitment',
    label: 'Indian Army (Agniveer) — Photo & Signature',
    shortTitle: 'Army Agniveer',
    description:
      'For Indian Army Agniveer registration on joinindianarmy.nic.in (Army uploads a photo file, unlike SSC/RRB). Official e-book (11 Feb 2026, para 17.10): recent colour passport-size photograph 5–20 KB and scanned signature 5–10 KB. Army publishes no fixed pixel size and limits vary by notice — default photo output lands at 10–20 KB (passes both 5–20 KB and 10–20 KB portals) with a 20–50 KB option for rally/CEE notices that ask for it, and signature at 5–10 KB (also inside 5–20 KB). Always check the live portal upload box. Air Force Agniveer Vayu has different rules (slate photo, thumb impression) — use Custom Resize there.',
    sourceLabel: 'Official Join Indian Army e-Book Illustrative Guidance for Agniveers (11 Feb 2026, para 17.10)',
    sourceUrl:
      'https://joinindianarmy.nic.in/writereaddata/Portal/Images/pdf/Amdt_e_Book_Agniveer_and_Recruitment_Process_11_FEB_2026.pdf',
    footer:
      'Army Agniveer: Colour photo 276 × 354 px (3.5 × 4.5 cm @ 200 DPI) JPG, 5–20 KB rule (lands 10–20 KB; 20–50 KB option) · Sig 276 × 118 px JPG 5–10 KB · Confirm live portal limits',
    slots: [
      {
        key: 'photo',
        label: 'Army Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop Army colour photo here',
        preset: makeJpegPreset('photo', 'Army Photo', 276, 354, 10240, 20000, 5, 20, {
          dpi: 200,
          minQuality: 0.45,
          sizeLabel: '5–20 KB',
        }),
        variants: [
          {
            id: 'army-photo-5-20',
            label: '5–20 KB rule · 10–20 KB safe target (e-book para 17.10)',
            hint:
              'Official e-book para 17.10 says 5–20 KB colour photo. Output is kept between 10,240 and 20,000 bytes so it passes both 5–20 KB and older 10–20 KB portal checks. 276 × 354 px = 3.5 × 4.5 cm at 200 DPI (Army specifies no fixed pixels).',
            preset: makeJpegPreset('photo', 'Army Photo', 276, 354, 10240, 20000, 5, 20, {
              dpi: 200,
              minQuality: 0.45,
              sizeLabel: '5–20 KB',
            }),
          },
          {
            id: 'army-photo-20-50',
            label: '20–50 KB option (for notices/portal boxes asking 20–50 KB)',
            hint:
              'Pick this only if your rally/CEE notification or the live joinindianarmy.nic.in upload box states 20–50 KB for the photo. Same 276 × 354 px (3.5 × 4.5 cm @ 200 DPI) colour JPG, 20,480–50,000 bytes.',
            preset: makeJpegPreset('photo', 'Army Photo', 276, 354, 20480, 50000, 20, 50, {
              dpi: 200,
              minQuality: 0.45,
              sizeLabel: '20–50 KB',
            }),
          },
        ],
        defaultVariantId: 'army-photo-5-20',
        hint:
          'Recent colour passport-size photo on a plain white/light background, no cap or dark glasses, face and ears visible. Check the KB range printed beside the live portal upload box.',
        cropHint:
          'Crop box is the 3.5 : 4.5 passport ratio (276 × 354 px at 200 DPI). Keep head and shoulders centred with a little space above the head on a plain background.',
      },
      {
        key: 'signature',
        label: 'Army Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop Army signature here',
        preset: makeJpegPreset('signature', 'Army Signature', 276, 118, 5120, 10000, 5, 10, {
          dpi: 200,
          cleanSignature: true,
          minQuality: 0.78,
          sizeLabel: '5–10 KB',
        }),
        hint:
          'Official e-book asks for 5–10 KB signature (some rally notices allow 5–20 KB — 5–10 KB fits both). 276 × 118 px = 3.5 × 1.5 cm at 200 DPI, JPG. Sign naturally in running handwriting (not capital letters) in dark ink on white paper; paper shadows are cleaned automatically.',
        cropHint:
          'Crop closely around your signature in a wide shape (3.5 : 1.5, 276 × 118 px). Keep the whole signature inside the frame with only a thin margin of white paper.',
      },
    ],
  },
  {
    id: 'pan-protean',
    group: 'PAN card application',
    label: 'PAN (Protean / NSDL) — Photo & Signature',
    shortTitle: 'PAN Protean / NSDL',
    description:
      'For new PAN card applications on Protean (formerly NSDL). Photo 3.5 × 2.5 cm at 200 DPI = 197 × 276 px (max 20 KB); signature 4.5 × 2.0 cm at 200 DPI = 354 × 157 px (max 10 KB), both colour JPG. No minimum KB is added. These strict caps also stay within Protean e-Sign’s 50 KB photo/signature caps.',
    sourceLabel: 'Official Protean (NSDL) PAN DSC scan specifications (form49Adsc.html)',
    sourceUrl: 'https://tin.tin.proteantech.in/pan/form49Adsc.html',
    footer:
      'PAN Protean: Photo 197 × 276 px (3.5 × 2.5 cm, max 20 KB) · Signature 354 × 157 px (4.5 × 2.0 cm, max 10 KB) · Colour JPG, 200 DPI',
    slots: [
      {
        key: 'photo',
        label: 'PAN Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop PAN photo here',
        preset: makeJpegPreset('photo', 'PAN Photo', 197, 276, 0, 20000, 0, 20, {
          dpi: 200,
          minQuality: 0.45,
          sizeLabel: 'Max 20 KB',
        }),
        hint:
          'Protean DSC rule: 3.5 × 2.5 cm colour photo, 200 DPI, JPEG, max 20 KB (197 × 276 px). Use a recent plain-background passport photo.',
        cropHint:
          'Crop tightly around head and shoulders in the 3.5:2.5 passport ratio (locked to 197 × 276). Face should be centred on a light plain background.',
      },
      {
        key: 'signature',
        label: 'PAN Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop PAN signature here',
        preset: makeJpegPreset('signature', 'PAN Signature', 354, 157, 0, 10000, 0, 10, {
          dpi: 200,
          cleanSignature: true,
          minQuality: 0.78,
          sizeLabel: 'Max 10 KB',
        }),
        hint:
          'Protean DSC rule: 4.5 × 2.0 cm colour signature, 200 DPI, JPEG, max 10 KB (354 × 157 px). Paper shadows are cleaned and ink darkened; JPG quality stays at 78% or higher.',
        cropHint:
          'Crop box is locked to 4.5 : 2.0 (354 × 157 px). Crop closely around the signature so it fills the frame. Drag to move or rotate.',
      },
    ],
  },
  {
    id: 'pan-utiitsl',
    group: 'PAN card application',
    label: 'PAN (UTIITSL) — Photo & B&W Signature',
    shortTitle: 'PAN UTIITSL',
    description:
      'For PAN applications on UTIITSL. Photo: 300 DPI colour JPG, 213 × 213 px, strictly under 30 KB (capped at 29,999 bytes). Signature: black & white JPG at 600 DPI, strictly under 60 KB — UTIITSL publishes no fixed pixel size for the signature, so crop tightly in any shape.',
    sourceLabel: 'Official UTIITSL scan specifications (scanSpecification.html)',
    sourceUrl: 'https://myutiitsl.com/panonlineservices/scanSpecification.html',
    footer:
      'PAN UTIITSL: Photo 213 × 213 px (<30 KB, 300 DPI colour) · Signature B&W 600 DPI (<60 KB) · JPG',
    slots: [
      {
        key: 'photo',
        label: 'PAN Photo (UTIITSL)',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop UTIITSL photo here',
        preset: makeJpegPreset('photo', 'PAN Photo (UTIITSL)', 213, 213, 0, 29999, 0, 30, {
          dpi: 300,
          minQuality: 0.45,
          sizeLabel: 'Under 30 KB',
        }),
        hint:
          'UTIITSL rule: 300 DPI, colour, 213 × 213 px square photo, size less than 30 KB, JPEG. Output is capped at 29,999 bytes.',
        cropHint:
          'Crop box is locked to a 1:1 square (213 × 213 px output). Keep head and shoulders centred on a plain background.',
      },
      {
        key: 'signature',
        label: 'PAN Signature (B&W)',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop signature here',
        preset: makeJpegPreset('signature', 'PAN Signature (B&W)', 1200, 1200, 0, 59999, 0, 60, {
          exactSize: false,
          minLongestSide: 450,
          dpi: 600,
          grayscale: true,
          cleanSignature: true,
          minQuality: 0.78,
          sizeLabel: 'Under 60 KB',
        }),
        freeAspect: true,
        hint:
          'UTIITSL rule: 600 DPI, black & white, less than 60 KB, JPEG (no fixed pixel size given). Freely crop around the signature — paper is cleaned and converted to pure black & white.',
        cropHint:
          'Free crop box: drag all four corners to draw a tight rectangle around only the signature. Output keeps your crop’s shape at up to 1200 px wide.',
      },
    ],
  },
  {
    id: 'aadhaar-card',
    group: 'Aadhaar & ID card scans',
    label: 'Aadhaar Card — Scan / Photo for Upload',
    shortTitle: 'Aadhaar card upload',
    description:
      'Resizes a photo or scan of an Aadhaar card or letter for KYC, bank, job or scholarship portals. Pick Card shape for a plastic card, Paper shape for a letter page, or Free shape. For UIDAI MyAadhaar online document update choose “Under 2 MB” (JPG output — UIDAI allows JPEG, PNG or PDF under 2 MB). Note: new Aadhaar enrolment photos are taken live at the Aadhaar centre; UIDAI does not publish an online enrolment photo upload size.',
    sourceLabel: 'UIDAI official website (Aadhaar enrolment & document update rules)',
    sourceUrl: 'https://uidai.gov.in/',
    footer:
      'Aadhaar card scan: aspect kept (never stretched), JPG 200 DPI, longest side up to 1400 px (auto-shrinks only down to 700 px minimum if needed for KB cap)',
    slots: [
      {
        key: 'photo',
        label: 'Aadhaar Card / Letter',
        fileTag: 'aadhaar_card',
        pickLabel: 'Choose Aadhaar Image',
        dropTitle: 'Drop Aadhaar card or letter photo here',
        preset: CARD_200_VARIANTS[0].preset,
        variants: CARD_200_VARIANTS,
        defaultVariantId: 'kb-200',
        hint:
          'Pick the KB cap required by the website you are uploading to. Card numbers and QR code are kept sharp (JPG quality ≥ 45% and longest side never shrunk below 700 px).',
        cropHint:
          'Align the crop box edges with the card or page edges so nothing is cut off. Use Rotate left/right if the card was photographed sideways.',
      },
    ],
    aspectOptions: [...CARD_ASPECT_OPTIONS],
    defaultAspectId: 'card',
  },
  {
    id: 'pan-card',
    group: 'Aadhaar & ID card scans',
    label: 'PAN Card — Scan / Photo for Upload',
    shortTitle: 'PAN card upload',
    description:
      'Resizes a photo or scan of an existing PAN card for bank account opening, employer KYC, SIM or other portals. This is for uploading a copy of a PAN card — to apply for a new PAN card use “PAN (Protean / NSDL)” or “PAN (UTIITSL)” above, and for PAN supporting documents (POI/POA) use “PAN Supporting Doc (B&W)”. KB limits for PAN card scans are set by each receiving website, not by one fixed rule.',
    sourceLabel: 'Protean (NSDL) PAN services portal (see also receiving portal’s upload screen)',
    sourceUrl: 'https://tin.tin.proteantech.in/',
    footer:
      'PAN card scan: aspect kept, JPG 200 DPI, longest side up to 1400 px (minimum 700 px when auto-shrinking to fit KB cap)',
    slots: [
      {
        key: 'photo',
        label: 'PAN Card (front)',
        fileTag: 'pan_card',
        pickLabel: 'Choose PAN Card Image',
        dropTitle: 'Drop PAN card photo here',
        preset: CARD_PAN_VARIANTS[0].preset,
        variants: CARD_PAN_VARIANTS,
        defaultVariantId: 'kb-100',
        hint:
          'Default is Under 100 KB; switch the dropdown to match the exact limit shown on the upload page (50 KB, 200 KB, 500 KB or 2 MB).',
        cropHint:
          'Crop to the four corners of the PAN card so the PAN number, photo and signature on the card stay inside the frame.',
      },
    ],
    aspectOptions: [...CARD_ASPECT_OPTIONS],
    defaultAspectId: 'card',
  },
  {
    id: 'other-card',
    group: 'Aadhaar & ID card scans',
    label: 'Other ID Card / Document — Voter, DL, Ration, etc.',
    shortTitle: 'ID card / document',
    description:
      'Resizes photos or scans of Voter ID cards, Driving Licence cards, ration cards, student/employee ID cards or paper certificates to common upload KB limits. Choose the card ratio for wallet-size cards or a paper/free shape for certificates.',
    sourceLabel: 'Receiving portal upload rules (KB cap varies by website — always check the upload box)',
    sourceUrl: 'https://voters.eci.gov.in/',
    footer:
      'ID card / document scan: aspect kept, JPG 200 DPI, longest side up to 1400 px (minimum 700 px when auto-shrinking)',
    slots: [
      {
        key: 'photo',
        label: 'ID Card / Document',
        fileTag: 'id_card',
        pickLabel: 'Choose Card / Document',
        dropTitle: 'Drop ID card or document photo here',
        preset: CARD_OTHER_VARIANTS[0].preset,
        variants: CARD_OTHER_VARIANTS,
        defaultVariantId: 'kb-200',
        hint:
          'Aspect ratio is preserved — images are never stretched. Use Rotate left/right for landscape cards and check the KB limit on the destination website.',
        cropHint:
          'Drag to frame the full card or document without cutting off corners or text. Use Rotate buttons to make text upright.',
      },
    ],
    aspectOptions: [...CARD_ASPECT_OPTIONS],
    defaultAspectId: 'card',
  },
  {
    id: 'protean-doc',
    group: 'PAN card application',
    label: 'PAN Supporting Doc (POI/POA) — B&W JPG',
    shortTitle: 'PAN supporting doc',
    description:
      'Protean PAN supporting documents (Proof of Identity / Proof of Address / Proof of Date of Birth, such as Aadhaar or PAN card) are specified as 200 DPI, Black & White, PDF/A or JPEG, max 300 KB per page. This preset produces a clean B&W JPG (up to 1654 px on the longest side = A4 width at 200 DPI). If your PAN application mode’s upload box specifically requires PDF/A (not JPEG) or clubbing multiple pages into one PDF, upload a PDF there instead.',
    sourceLabel: 'Official Protean PAN DSC instructions — supporting documents row',
    sourceUrl: 'https://tin.tin.proteantech.in/pan/form49Adsc.html',
    footer:
      'PAN supporting doc: B&W JPG, 200 DPI, max 300 KB per page (longest side up to 1654 px, minimum 1000 px)',
    slots: [
      {
        key: 'photo',
        label: 'Supporting Document',
        fileTag: 'supporting_doc',
        pickLabel: 'Choose Document Image',
        dropTitle: 'Drop Aadhaar / POI / POA document photo here',
        preset: makeJpegPreset('photo', 'Supporting Document', 1654, 1654, 0, 300000, 0, 300, {
          exactSize: false,
          minLongestSide: 1000,
          dpi: 200,
          grayscale: true,
          minQuality: 0.45,
          sizeLabel: 'Max 300 KB',
        }),
        hint:
          'Converted to black & white at 200 DPI for Protean’s supporting document rule (max 300 KB/page). Longest side stays at least 1000 px so printed text remains readable.',
        cropHint:
          'Frame the full document page or card including all printed details. Choose the matching paper or card shape below before cropping.',
      },
    ],
    aspectOptions: [...CARD_ASPECT_OPTIONS],
    defaultAspectId: 'a4-portrait',
  },
  {
    id: 'passport',
    group: 'Passport, Driving Licence & Voter ID',
    label: 'Passport Seva — Photo & Signature',
    shortTitle: 'Passport Seva',
    description:
      'Official Passport Seva photo upload instructions: exact 630 × 810 px JPEG and less than 250 KB (capped at 249,999 bytes); signature instructions: plain white background, clean dark strokes and file size under 100 KB (capped at 99,999 bytes). Note: most domestic adult passport applications capture the photo live at the Passport Seva Kendra — use these files where the portal offers photo/signature file upload.',
    sourceLabel: 'Passport Seva — ICAO compliant photo guidelines (PDF) & photo upload instructions',
    sourceUrl:
      'https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf',
    footer:
      'Passport upload: Photo 630 × 810 px (<250 KB, JPG) · Signature <100 KB, clean white background (JPG)',
    slots: [
      {
        key: 'photo',
        label: 'Passport Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop passport photo here',
        preset: makeJpegPreset('photo', 'Passport Photo', 630, 810, 0, 249999, 0, 250, {
          dpi: 300,
          minQuality: 0.5,
          sizeLabel: 'Under 250 KB',
        }),
        hint:
          'Official upload spec: exactly 630 × 810 px, JPEG, less than 250 KB. Face should cover ~80% of the photo, forehead and ears visible, plain white background, no shadows.',
        cropHint:
          'Crop box is locked to 630 : 810 (3.5 : 4.5). Leave a small space above the head and keep ears close to the sides as in passport guidelines.',
      },
      {
        key: 'signature',
        label: 'Passport Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop signature here',
        preset: makeJpegPreset('signature', 'Passport Signature', 1200, 1200, 0, 99999, 0, 100, {
          exactSize: false,
          minLongestSide: 450,
          dpi: 300,
          cleanSignature: true,
          minQuality: 0.78,
          sizeLabel: 'Under 100 KB',
        }),
        freeAspect: true,
        hint:
          'Official upload instruction: sign on plain white paper in bold black or blue pen, crop only the signature area, background clean white, final JPG under 100 KB (99,999 bytes max).',
        cropHint:
          'Free crop box: drag around the signature neatly so only the signature (not the whole page) is inside. Paper is cleaned to white.',
      },
    ],
  },
  {
    id: 'dl-sarathi',
    group: 'Passport, Driving Licence & Voter ID',
    label: 'Driving Licence (Sarathi) — Photo & Signature',
    shortTitle: 'Sarathi DL',
    description:
      'Official Sarathi Parivahan PhotoSign.pdf specifies JPG format, minimum 300 DPI, True Color and file size not exceeding 20 KB, with preferred dimensions 420 × 525 px for photo (35 × 45 mm) and 256 × 64 px for signature, listed as 10–20 KB. Output is held to 10,240–20,000 bytes at 300 DPI. Some state Sarathi portals show larger limits on their live upload screen — check your state’s screen if it permits bigger files.',
    sourceLabel: 'Official Sarathi Parivahan — Photo and Signature Scan & Upload Process (PDF)',
    sourceUrl: 'https://sarathi.parivahan.gov.in/sarathiservice/pdf/PhotoSign.pdf',
    footer:
      'Sarathi DL: Photo 420 × 525 px (10–20 KB) · Signature 256 × 64 px (10–20 KB) · JPG, 300 DPI',
    slots: [
      {
        key: 'photo',
        label: 'DL Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop DL photo here',
        preset: makeJpegPreset('photo', 'DL Photo', 420, 525, 10240, 20000, 10, 20, {
          dpi: 300,
          sizeLabel: '10–20 KB',
        }),
        hint:
          'Sarathi dimensions 420 × 525 px (35 × 45 mm) at 300 DPI. Kept within 10–20 KB (10,240–20,000 bytes) using safe byte overlap.',
        cropHint:
          'Crop box is locked to 420 : 525 (4 : 5 portrait). Keep face centred and clearly lit on a light background.',
      },
      {
        key: 'signature',
        label: 'DL Signature',
        fileTag: 'signature',
        pickLabel: 'Choose Signature',
        dropTitle: 'Drop signature here',
        preset: makeJpegPreset('signature', 'DL Signature', 256, 64, 10240, 20000, 10, 20, {
          dpi: 300,
          cleanSignature: true,
          minQuality: 0.85,
          sizeLabel: '10–20 KB',
        }),
        hint:
          'Sarathi signature dimensions 256 × 64 px at 300 DPI. Paper is cleaned to white and ink darkened at 85%+ JPG quality.',
        cropHint:
          'Crop box is locked to 4 : 1 (256 × 64 px). Sign wide on white paper and frame closely around the signature.',
      },
    ],
  },
  {
    id: 'voter-photo',
    group: 'Passport, Driving Licence & Voter ID',
    label: 'Voter ID (ECI Form 6) — Photo',
    shortTitle: 'Voter ID photo',
    description:
      'ECI Form 6 asks for a recent colour passport-size photograph of 4.5 cm (height) × 3.5 cm (width) on a white background, unsigned. The voter portal JPG/JPEG upload box allows files up to 2 MB and ECI does not publish fixed pixel dimensions. Output is 413 × 531 px (exact 3.5 : 4.5 ratio at 300 DPI) and capped below 2 MB (1,999,999 bytes).',
    sourceLabel: 'Election Commission of India — voters.eci.gov.in (Form 6 / photo upload)',
    sourceUrl: 'https://voters.eci.gov.in/',
    footer: 'Voter ID photo: 413 × 531 px (3.5 × 4.5 cm at 300 DPI), JPG, under 2 MB',
    slots: [
      {
        key: 'photo',
        label: 'Voter ID Photo',
        fileTag: 'voter_photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop voter ID photo here',
        preset: makeJpegPreset('photo', 'Voter ID Photo', 413, 531, 0, 1999999, 0, 2000, {
          dpi: 300,
          minQuality: 0.5,
          sizeLabel: 'Under 2 MB',
        }),
        hint:
          '3.5 × 4.5 cm portrait photo on a plain white background. JPG output capped under 2 MB (also passes 2 MiB = 2,097,152 byte checks).',
        cropHint:
          'Crop box is locked to 3.5 : 4.5. Keep head and shoulders centred with a little space above the head.',
      },
    ],
  },
  {
    id: 'general-photo',
    group: 'General passport-size photo',
    label: 'Passport-size Photo (3.5 × 4.5 cm) — Various KB',
    shortTitle: '3.5 × 4.5 cm photo',
    description:
      'Standard Indian passport-size photograph (3.5 × 4.5 cm) for forms, jobs, college admissions and ID cards that ask for a 3.5 × 4.5 cm or passport-size JPG. Choose 413 × 531 px (300 DPI) or 276 × 354 px (200 DPI) and the KB cap you need.',
    sourceLabel: 'Physical 3.5 × 4.5 cm size converted at exact 200 or 300 DPI (check form notification for KB cap)',
    sourceUrl: 'https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf',
    footer: 'Passport-size photo 3.5 × 4.5 cm — exact pixels and KB selected in the size dropdown above each card',
    slots: [
      {
        key: 'photo',
        label: 'Passport-size Photo',
        fileTag: 'photo',
        pickLabel: 'Choose Photo',
        dropTitle: 'Drop photo here',
        preset: makeJpegPreset('photo', 'Passport-size Photo', 413, 531, 0, 99999, 0, 100, {
          dpi: 300,
          minQuality: 0.45,
          sizeLabel: 'Under 100 KB',
        }),
        variants: [
          {
            id: '413x531-100',
            label: '413 × 531 px (300 DPI) · Under 100 KB',
            preset: makeJpegPreset('photo', 'Passport-size Photo', 413, 531, 0, 99999, 0, 100, {
              dpi: 300,
              minQuality: 0.45,
              sizeLabel: 'Under 100 KB',
            }),
          },
          {
            id: '413x531-50',
            label: '413 × 531 px (300 DPI) · Under 50 KB',
            preset: makeJpegPreset('photo', 'Passport-size Photo', 413, 531, 0, 49999, 0, 50, {
              dpi: 300,
              minQuality: 0.45,
              sizeLabel: 'Under 50 KB',
            }),
          },
          {
            id: '413x531-200',
            label: '413 × 531 px (300 DPI) · Under 200 KB',
            preset: makeJpegPreset('photo', 'Passport-size Photo', 413, 531, 0, 199999, 0, 200, {
              dpi: 300,
              minQuality: 0.45,
              sizeLabel: 'Under 200 KB',
            }),
          },
          {
            id: '276x354-50',
            label: '276 × 354 px (200 DPI) · Under 50 KB',
            preset: makeJpegPreset('photo', 'Passport-size Photo', 276, 354, 0, 49999, 0, 50, {
              dpi: 200,
              minQuality: 0.45,
              sizeLabel: 'Under 50 KB',
            }),
          },
          {
            id: '276x354-20',
            label: '276 × 354 px (200 DPI) · Under 20 KB',
            preset: makeJpegPreset('photo', 'Passport-size Photo', 276, 354, 0, 19999, 0, 20, {
              dpi: 200,
              minQuality: 0.45,
              sizeLabel: 'Under 20 KB',
            }),
          },
        ],
        defaultVariantId: '413x531-100',
        hint: 'Exact 3.5 × 4.5 cm ratio (7 : 9). Choose the pixel size and KB cap from the dropdown above.',
        cropHint:
          'Crop box is locked to 3.5 : 4.5. Position head and shoulders neatly on a light background, then click Use this crop.',
      },
    ],
  },
];

export const DEFAULT_PROFILE_ID = 'ibps';

export function getProfileById(id: string): PresetProfile {
  return PRESET_PROFILES.find((profile) => profile.id === id) ?? PRESET_PROFILES[0];
}

export function getSlotVariantId(slot: ProfileSlot, selectedId?: string): string | null {
  if (!slot.variants || slot.variants.length === 0) return null;
  if (selectedId && slot.variants.some((variant) => variant.id === selectedId)) return selectedId;
  if (slot.defaultVariantId && slot.variants.some((variant) => variant.id === slot.defaultVariantId)) {
    return slot.defaultVariantId;
  }
  return slot.variants[0].id;
}

export function getSlotPreset(slot: ProfileSlot, selectedVariantId?: string): Preset {
  if (!slot.variants || slot.variants.length === 0) return slot.preset;
  const id = getSlotVariantId(slot, selectedVariantId);
  return slot.variants.find((variant) => variant.id === id)?.preset ?? slot.preset;
}

export function formatPresetSpec(preset: Preset): string {
  const dims =
    preset.exactSize === false
      ? preset.width === preset.height
        ? `Max ${preset.width} px longest side`
        : `Max ${preset.width} × ${preset.height} px`
      : `${preset.width} × ${preset.height} px`;
  const dpiPart = preset.dpi !== undefined ? ` · ${preset.dpi} DPI` : '';
  const sizePart = preset.sizeLabel ?? `${preset.minKB}–${preset.maxKB} KB`;
  return `${dims} · JPG${dpiPart} · ${sizePart}`;
}

export function getSlotCropAspect(
  profile: PresetProfile,
  slot: ProfileSlot,
  preset: Preset,
  aspectId?: string,
): number {
  if (slot.freeAspect) return NaN;
  if (profile.aspectOptions && slot.useProfileAspect !== false && preset.exactSize === false) {
    const fallbackId = profile.defaultAspectId ?? profile.aspectOptions[0]?.id;
    const option =
      profile.aspectOptions.find((entry) => entry.id === aspectId) ??
      profile.aspectOptions.find((entry) => entry.id === fallbackId) ??
      profile.aspectOptions[0];
    if (option) return option.ratio > 0 ? option.ratio : NaN;
  }
  return preset.width / preset.height;
}

export function aspectsEqual(a: number, b: number): boolean {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b);
  return Math.abs(a - b) < 1e-6;
}

function shortSizeText(preset: Preset): string {
  if (preset.sizeLabel) return preset.sizeLabel;
  if (preset.minKB > 0) return `${preset.minKB}–${preset.maxKB} KB`;
  if (preset.maxKB >= 1000 && preset.maxKB % 1000 === 0) return `Under ${preset.maxKB / 1000} MB`;
  return `Under ${preset.maxKB} KB`;
}

export function formatProfileSummary(profile: PresetProfile): string {
  const parts = profile.slots.map((slot) => {
    const preset = getSlotPreset(slot, getSlotVariantId(slot) ?? undefined);
    return { key: slot.key, text: shortSizeText(preset) };
  });
  if (parts.length === 1) return parts[0].text;
  const photo = parts.find((entry) => entry.key === 'photo');
  const signature = parts.find((entry) => entry.key === 'signature');
  if (photo && signature && photo.text === signature.text) return `Photo & signature ${photo.text}`;
  if (photo && signature) return `Photo ${photo.text} · Sig ${signature.text}`;
  return parts.map((entry) => entry.text).join(' · ');
}

export function getSlotContentsLabel(profile: PresetProfile): string {
  const hasPhoto = profile.slots.some((slot) => slot.key === 'photo');
  const hasSignature = profile.slots.some((slot) => slot.key === 'signature');
  if (hasPhoto && hasSignature) return 'Photo + Signature';
  const single = profile.slots[0];
  if (single && single.preset.exactSize === false) return 'Single image / scan';
  return hasPhoto ? 'Photo only' : 'Signature only';
}

export interface ProfileCategory {
  id: string;
  label: string;
}

export const PROFILE_CATEGORIES: readonly ProfileCategory[] = [
  { id: 'all', label: 'All presets' },
  { id: 'pan', label: 'PAN' },
  { id: 'aadhaar-id', label: 'Aadhaar & ID cards' },
  { id: 'travel-licence', label: 'Passport, DL, Voter' },
  { id: 'exam-photo', label: 'Exams & photo' },
];

export function getProfileCategoryId(profile: PresetProfile): string {
  if (profile.id.startsWith('pan-') || profile.id === 'protean-doc') return 'pan';
  if (profile.id === 'aadhaar-card' || profile.id === 'other-card') return 'aadhaar-id';
  if (profile.id === 'passport' || profile.id === 'dl-sarathi' || profile.id === 'voter-photo') {
    return 'travel-licence';
  }
  return 'exam-photo';
}

export const CUSTOM_QUICK_PRESETS: readonly CustomQuickPreset[] = [
  {
    id: 'card-50',
    label: 'Card / ID scan — ≤50 KB target, max 1400 px',
    targetKb: '50',
    maxWidth: '1400',
    maxHeight: '1400',
    mode: 'general',
  },
  {
    id: 'card-100',
    label: 'Card / ID scan — ≤100 KB target, max 1400 px',
    targetKb: '100',
    maxWidth: '1400',
    maxHeight: '1400',
    mode: 'general',
  },
  {
    id: 'card-200',
    label: 'Card / ID scan — ≤200 KB target, max 1400 px',
    targetKb: '200',
    maxWidth: '1400',
    maxHeight: '1400',
    mode: 'general',
  },
  {
    id: 'card-500',
    label: 'Card / ID scan — ≤500 KB target, max 1600 px',
    targetKb: '500',
    maxWidth: '1600',
    maxHeight: '1600',
    mode: 'general',
  },
  {
    id: 'uidai-2mb',
    label: 'UIDAI document upload — under 2 MB (max 1654 px)',
    targetKb: '1999',
    maxWidth: '1654',
    maxHeight: '1654',
    mode: 'general',
  },
  {
    id: 'protean-doc-300',
    label: 'PAN supporting doc — max 300 KB (max 1654 px)',
    targetKb: '300',
    maxWidth: '1654',
    maxHeight: '1654',
    mode: 'general',
  },
  {
    id: 'sig-20',
    label: 'Signature — ≤20 KB target (clean paper)',
    targetKb: '20',
    maxWidth: '',
    maxHeight: '',
    mode: 'signature',
  },
  {
    id: 'sig-50',
    label: 'Signature — ≤50 KB target (clean paper)',
    targetKb: '50',
    maxWidth: '',
    maxHeight: '',
    mode: 'signature',
  },
  {
    id: 'sig-100',
    label: 'Signature — ≤100 KB target (clean paper)',
    targetKb: '100',
    maxWidth: '',
    maxHeight: '',
    mode: 'signature',
  },
];
