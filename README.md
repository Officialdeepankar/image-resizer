# Image Resizer & Photo Presets

A browser-only web app for cyber cafe operators in India with three clearly separated modes: **Presets** (ready-made photo, signature and card/document profiles for IBPS/SBI, SSC, Railway RRB, Army Agniveer, PAN Protean/NSDL, PAN UTIITSL, Aadhaar, PAN card, other ID cards, Passport Seva, Driving Licence Sarathi, Voter ID and 3.5 × 4.5 cm photos), **Crop → Resize** (crop-then-resize pipeline with automatic KB range checking), and **Custom Resize** (resize any JPG/PNG to a target KB, pixel dimensions, or both, with optional document/card quick-fill presets). All processing happens on the device; nothing is uploaded.

## Choosing a mode & UI layout

- **Three large mode cards** sit at the top (`Presets`, `Crop → Resize`, `Custom Resize`), each stating what it does and "Best for: …" so operators can tell them apart at a glance. The active card is highlighted with a **Selected** badge. Tabs support keyboard `ArrowLeft` / `ArrowRight` / `Home` / `End`. On narrow screens the cards stack into compact rows.
- **Each mode has its own numbered flow**: a short banner with a 3-step strip, followed by numbered **Step 1 … Step N** headings and one prominent primary action per step.
- **Official rules & size reference** tables (ID/travel document rules and the merged exam photo/signature KB chart) live once in a shared section at the bottom of the page, outside all three mode panels. "Open the exam size chart" links inside Crop → Resize and Custom Resize open that `<details>` and scroll straight to it.

## Signature legibility & Govt form sizes

Real pen signatures scanned or photographed on paper start around 150–350 KB (often ~206 KB), with blue-black thin strokes on grey/shadowed paper. Two older behaviours made them unreadable: shrinking straight to `140 × 60` in one jump (twice, once in Cropper and once in canvas draw), and letting Custom/Pipeline drop JPG quality to 45% and pixel width down to 16 px while still labelling the result "Done".

Fixes built into the app:

- **Two-stage paper cleanup & ink darkening** (`src/lib/signatureEnhance.ts`): first estimates local paper brightness on a bilinearly interpolated grid and normalises grey/shadowed paper to white on the native crop image before downscaling (so thin pen strokes become black-on-white before pixels are averaged), then darkens anti-aliased grey strokes after stepped downscaling with a gentle ink-boost curve that snaps clean paper to pure white while keeping blue-black ink tint.
- **Stepped high-quality downscaling** (`src/lib/canvasDraw.ts`): halves resolution in multiple high-smoothing passes instead of one giant jump, so 1–2 px pen strokes are averaged instead of skipped/aliased.
- **Strict quality and pixel floors** so the app never marks a blurry miniature as done:
  - General mode: JPG quality ≥ **45%**, auto-shrink never below **200 px** on the longest side.
  - Signature mode: JPG quality ≥ **78%** (85% in IBPS Preset), auto-shrink never below **400 px** on the longest side. If a target KB cannot be met within those limits, the item shows a clear **Failed / Could not resize** error with suggested KB ranges — never a fake pass.
  - IBPS Preset signature pads up to the 10 KB minimum using valid inert JPEG `COM` comment segments (never dummy pixels); Custom/Pipeline never pad with comments.

Typical official limits (always confirm against the current exam/post notification; the same table is available in-app):

| Form | Photo | Signature | Preferred pixels / notes |
| --- | --- | --- | --- |
| **IBPS / SBI** | 20–50 KB | **10–20 KB** | 200×230 (photo preferred), 140×60 (sig preferred — IBPS wording is "preferred"; must be clearly visible) |
| **UPSC** | 20–200 KB | **20–100 KB** | Signature 350–500 px (3 signatures in one image); photo ≥3/4 face |
| **NEET / NTA** | 10–200 KB | **10–100 KB** | No pixel dimension limit stated |
| **India Post GDS** | 30–100 KB | **20–50 KB** safe overlap | Portal manual: sig 20–50 KB (5:2, ~300×120 rec), photo 30–100 KB (5:4 / 4:5 portrait, 320×400 rec). Notification allows sig up to 100 KB |
| **SSC** (CGL, CHSL, GD) | Live photo on portal (no file upload) | **10–20 KB** | JPG, ~6.0 × 2.0 cm at 300 DPI (709 × 236 px) in clause 9.6; annexure step 1(b) says 4.0 × 2.0 cm (472 × 236 px). Signature must fill ≥80% of a drawn box; miniature/blurred sigs rejected |
| **RRB / Railway** (NTPC, Group D, ALP, JE, SM) | Live photo on portal (no file upload) | **30–49 KB** | JPG/JPEG, minimum 140×60 px, ≥100 DPI, black ink on white paper, running handwriting (no capitals). Box 35×20 mm (most CENs) or 50×20 mm (Station Master CEN 08/2026) |
| **Indian Army (Agniveer)** | **5–20 KB** colour photo (older guides: 10–20 KB) | **5–10 KB** | Official e-book (11 Feb 2026, para 17.10); Army states no pixel size. Preset photo lands at 10–20 KB (fits 5–20 and 10–20 KB) with a 20–50 KB variant; sig 5–10 KB (fits 5–10 and 5–20 KB). Check live portal |

In short, photos are commonly **20–200 KB** (UPSC) or **10–200 KB** (NEET), with narrower **20–50 KB** bands in banking; general signatures are most often **20–100 KB** at **300–500 px** wide, while **10–20 KB** is the rule for IBPS/SBI and SSC, **30–49 KB** for RRB, and **5–10 KB** for Army Agniveer. SSC and RRB capture photos **live** in the portal (do not photograph a printed or screen photo); only Army Agniveer in this group uploads a photo file.

## Crop → Resize Pipeline

Switch to the **Crop → Resize** tab:

1. **Step 1 · Set KB range & image type**: choose **Image type** (`Photo / general` or `Signature / handwriting`, which enables paper cleanup, 78%+ JPG quality and the 400 px longest-side floor on new crops and Step 3 output). Set the desired **KB range** (default 20–50 KB, or use the preset chips including `20–100 KB`, or use min 0 for "under max KB only"). Optional max width/height caps and auto-adjust of pixel dimensions are in **Optional: max pixel width / height & auto-adjust** in this step.
2. **Step 2 · Upload & crop images**: drop or choose up to 50 JPG/PNG images. Each image opens in the crop editor (free aspect by default, or 1:1, 3:4, 4:3, 2:3, IBPS Photo 200×230, IBPS Signature 140×60, India Post Sig 5:2, ID Card 85.6:54, PAN Photo 197:276, PAN Sig 354:157, Passport Photo 630:810, DL Photo 420:525, DL Sig 256:64, A4 Portrait 210:297, plus rotate/zoom/reset). Click **Crop & check size**:
   - The crop is encoded as a JPG at 92% quality and 200 DPI (with paper cleanup if Signature mode is on), then checked against the range bounds (`min KB × 1,024` to `max KB × 1,000` bytes, so files pass whether a site counts 1 KB as 1,000 or 1,024 bytes).
   - Inside the range: the image is marked **Already within range** and **skips Step 3**. Its JPG is downloadable immediately with **no re-compression** (bytes identical to the checked crop).
   - Outside the range (too large or too small): the image is marked **Needs resize** / **Queued for resize** and added to the Step 3 resize queue with the reason shown.
   - After each crop, the next uncropped image automatically opens in the crop box so batches move quickly. After the last uncropped image, the page scrolls to **Step 3** (if images need resizing) or **Step 4** (if everything is already in range). Changing the KB range or Image type later re-checks already-cropped images and moves them between `Already within range` and Step 3 accordingly.
3. **Step 3 · Resize images outside range**: only out-of-range crops appear here (the step is hidden when there are none). Click **Resize N images into range** to bring them into the desired KB range (no comment padding). Resizing uses stepped downscaling from a cleaned base image in Signature mode and respects the quality/pixel floors and max pixel caps from Step 1, then scrolls to the download summary.
4. **Step 4 · Summary & download**: download individual JPGs or **Download N JPGs (ZIP)** to combine both `Already within range` crops and resized images in one archive named `<customer>.zip` (or `cropped_images.zip` if no customer name is entered). Filenames inside the ZIP are `<original_name>.jpg` (deduplicated). **Next customer** clears everything.

## Custom Image Resize

Switch to the **Custom Resize** tab:

1. **Step 1 · Add images**: drop or choose 1–50 JPG/PNG images first (EXIF rotation respected, white background fill). Cards appear immediately showing their original dimensions and size.
2. **Step 2 · Set target size**: choose **Image type** (`Photo / general` or `Signature / handwriting`). Enter a **target file size in KB** (or pick a quick chip: 10, 20, 50, 100, 200 KB), and/or open **Advanced: desired width / height (px) & auto-shrink** for **desired width / height in px**. Leave KB blank for pixel-only resizing (JPG at 92% quality); leave pixels blank to keep original dimensions. Aspect ratio is always preserved (images are never stretched).
   - **Auto-shrink dimensions**: if an image cannot reach the target KB by JPG quality alone (at ≥45% quality for general, ≥78% for signature), pixel dimensions are scaled down proportionally within the 200 px (general) / 400 px (signature) longest-side floor. Without auto-shrink — or once the floor is reached — unreachable targets fail with a clear reason instead of returning an unreadable image.
   - A live **Target summary** line (`#custom-size-summary`) always spells out the current KB target, pixel caps, image mode and auto-shrink state.
3. **Step 3 · Resize & download**: click **Resize Images**. Images are processed one by one and verified (JPEG structure, pixel dimensions, byte bounds, 200 DPI header, browser decode). Target bytes use `target KB × 1,000` as the maximum so files stay under the target whether 1 KB = 1,000 or 1,024 bytes. No comment padding is added in Custom Resize.
4. Download each JPG individually with **Download JPG** on its card (in Step 1) or click the primary **Download ZIP** button in Step 3 (all passing images). Filenames are `<original_name>_resized.jpg` (deduplicated inside the ZIP). Signature mode applies paper cleanup and stepped downscaling before encoding.

**Common size shortcut**: the dropdown in Step 2 fills target KB, max width/height, auto-shrink and Image type for common needs (card scans at ≤50/100/200/500 KB with 1400–1600 px max, UIDAI document upload under 2 MB at ≤1654 px, PAN supporting doc at ≤300 KB, and clean signatures at ≤20/50/100 KB). Shortcuts that include pixel caps automatically open the Advanced width/height section so you can see what was filled. You can still edit any field afterwards before clicking Resize Images.

## Presets (`src/profiles.ts` + `src/config.ts`)

Profile metadata (dimensions, DPI, byte bounds, quality floors, grayscale, fixed vs flexible output, crop aspect and dropdown options) lives in `src/profiles.ts`. The **IBPS / SBI** profile remains the default and behaves exactly as before (`PRESETS` in `src/config.ts`).

### Built-in profiles

| Profile | Output items | Pixels & aspect | DPI & colour | Size cap & bytes enforced | Notes / source |
| --- | --- | --- | --- | --- | --- |
| **IBPS / SBI** (`ibps`) | Photo + Signature (either can be unticked) | Photo 200 × 230; Sig 140 × 60 (default) or 280 × 120 (Extra sharp), same 7:3 ratio | 200 DPI, colour | Photo 20,480–50,000 B; Sig 10,240–20,000 B | IBPS wording "preferred"; clean white paper, ≥85% JPG quality, `COM` padding for 10 KB minimum |
| **SSC** (`ssc`) | **1 item (Signature only)** — SSC captures photo live on portal | Sig exact **709 × 236 px** (6.0 × 2.0 cm @ 300 DPI, default) or **472 × 236 px** (4.0 × 2.0 cm @ 300 DPI, annexure step 1b variant) | **300 DPI**, colour ink preserved, paper cleaned | **10–20 KB** (**10,240–20,000 B**), JPG | Verified from [SSC CGL 2026 notice](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf) paras 9.4 (live photo), 9.6 (10–20 KB, ~6.0×2.0 cm, miniature/blurred sigs rejected summarily; Aadhaar-auth exemption) and annexure 1(b) (4.0×2.0 cm). Official [signature instructions](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/instructions_photo_signature_15_08_2024.pdf): signature fills ≥80% of a drawn box. `cleanSignature`, `minQuality` fallback floor **55%** on 709×236 and **65%** on 472×236 (binary search still picks the highest quality ≤ 20 KB, typically Q60–95 on cleaned white paper so thin strokes stay sharp; 55% floor lets dense 6×2 handwriting fit 20 KB while very dense signatures can switch to 4×2), `COM` padding to 10 KB. Changing variant changes aspect → re-opens crop |
| **Railway RRB** (`rrb-railway`) | **1 item (Signature only)** — RRB captures photo live on portal | Sig exact **413 × 236 px** (35 × 20 mm box @ 300 DPI, default for NTPC/Group D/ALP/JE) or **591 × 236 px** (50 × 20 mm box @ 300 DPI, Station Master CEN 08/2026 variant) | **300 DPI** (notice requires ≥100 DPI), **black & white** (`grayscale`) | **30–49 KB** enforced as **30,720–49,000 B** (passes 30 KiB min and 49 KB max) | Verified from official RRB CEN texts ([rrb.indianrailways.gov.in](https://rrb.indianrailways.gov.in/), CEN 06/2025 para 14.5.1, CEN 09/2025 Level-1 paras 16.4/16.5.1, CEN 01/2026 paras 13.4/13.5.1, CEN 07/2026 para 14.5.1, CEN 08/2026 paras 16.5–16.6): JPG/JPEG 30–49 KB, min 140×60 px, ≥100 DPI, black ink on white paper, running handwriting (blue ink or non-white paper are rejection grounds). `cleanSignature` + `grayscale`, `minQuality: 0.78`, `COM` padding to 30 KB. Live photo notes: pure white background, dark non-white clothes, head ≥50% of frame, no cap/mask/glasses, do not photograph a printed photo. Changing box variant changes aspect → re-opens crop |
| **Indian Army (Agniveer)** (`army-agniveer`) | Photo + Signature (Army uploads photo file) | Photo exact **276 × 354 px** (3.5 × 4.5 cm @ 200 DPI); Sig exact **276 × 118 px** (3.5 × 1.5 cm @ 200 DPI) | **200 DPI**, photo **colour**, sig cleaned | Photo default **10,240–20,000 B** (`5–20 KB` label — lands inside both 5–20 KB and 10–20 KB), variant **20,480–50,000 B** (`20–50 KB`); Sig **5,120–10,000 B** (passes 5 KiB min and 10 KB max, fits both 5–10 and 5–20 KB) | Verified from official [Army Agniveer e-Book (11 Feb 2026)](https://joinindianarmy.nic.in/writereaddata/Portal/Images/pdf/Amdt_e_Book_Agniveer_and_Recruitment_Process_11_FEB_2026.pdf) para 17.10: recent colour passport photo 5–20 KB and scanned signature 5–10 KB. Army publishes no pixel size and limits vary across cycles/notices (some say photo 10–20 or 20–50 KB, sig 5–20 KB) — hints tell operators to confirm the live portal box. Photo variants share 276 × 354 px so switching KB band does **not** force re-crop. Sig `cleanSignature`, `minQuality: 0.78`, `COM` padding. Air Force Agniveer Vayu (slate photo, thumb impression) is intentionally not mixed into this preset |
| **PAN Protean / NSDL** (`pan-protean`) | PAN Photo + PAN Signature | Photo **197 × 276** (3.5 × 2.5 cm @ 200 DPI); Sig **354 × 157** (4.5 × 2.0 cm @ 200 DPI) | 200 DPI, colour | Photo ≤ 20,000 B (`Max 20 KB`); Sig ≤ 10,000 B (`Max 10 KB`) | Verified from [Protean form49Adsc.html](https://tin.tin.proteantech.in/pan/form49Adsc.html). `minBytes: 0` — never padded. Also within Protean e-Sign's 50 KB caps. Sig ≥78% quality, clean paper |
| **PAN UTIITSL** (`pan-utiitsl`) | PAN Photo + B&W Signature | Photo **213 × 213**; Sig flexible (longest side ≤ 1200 px, ≥ 450 px floor), **free crop shape** | Photo 300 DPI colour; Sig **600 DPI B&W** (`grayscale`) | Photo < 30 KB (≤ **29,999 B**); Sig < 60 KB (≤ **59,999 B**) | Verified from [UTIITSL scanSpecification.html](https://myutiitsl.com/panonlineservices/scanSpecification.html). UTIITSL gives no pixel size for signature |
| **Aadhaar Card upload** (`aadhaar-card`) | 1 item (Aadhaar card / letter scan) | Flexible, aspect never stretched; card ratio 85.6:54 by default, plus A4 landscape/portrait or Free shape; longest side ≤ 1400 px | 200 DPI, colour | Dropdown: **Under 200 KB (default)** (≤199,999 B), 50/100/300/500 KB (<N,000 B), or **Under 2 MB** (≤1,999,999 B) | Legibility floors: JPG quality ≥45%, longest side ≥700 px. [UIDAI](https://uidai.gov.in/) allows JPEG, PNG or PDF **under 2 MB** for MyAadhaar document update. Other KB caps are set by the receiving bank/KYC/job portal. New Aadhaar enrolment photo is captured live at centre (no online photo upload spec) |
| **PAN Card upload** (`pan-card`) | 1 item (existing PAN card scan) | Same as Aadhaar card (card 85.6:54 default, A4 or Free options, ≤1400 px longest side) | 200 DPI, colour | **Under 100 KB (default)** (≤99,999 B), plus 50/200/300/500 KB and Under 2 MB | For uploading a *copy* of a PAN card to banks/employers (limits are portal-specific). To *apply* for a PAN, use the PAN Photo & Signature profiles; for POI/POA supporting docs use the B&W preset |
| **Other ID Card / Document** (`other-card`) | 1 item (Voter, DL, Ration, student ID, certificate) | Same flexible engine, card / A4 / Free shapes | 200 DPI, colour | **Under 200 KB (default)**, 50/100/300/500 KB, Under 2 MB | Card text kept sharp (≥700 px longest side, ≥45% quality) |
| **PAN Supporting Doc (POI/POA)** (`protean-doc`) | 1 item (POI / POA / DOB document page) | Flexible (A4 portrait default, card/A4/Free options), longest side ≤ **1654 px** (A4 width @ 200 DPI) | **200 DPI, black & white** (`grayscale`) | **Max 300 KB** (≤ **300,000 B**), ≥45% JPG quality, longest side ≥ **1000 px** | Protean specifies 200 DPI, B&W, PDF/A **or JPEG**, max 300 KB/page. Outputs B&W JPG; if the portal mode specifically demands PDF/A (not JPEG) or a multi-page PDF, upload PDF there instead |
| **Passport Seva** (`passport`) | Photo + Signature | Photo exact **630 × 810 px**; Sig flexible (≤1200 px longest side, ≥450 px floor, free shape) | Photo 300 DPI colour header (Passport PDF does not mandate a DPI header, only 630 × 810 px); Sig 300 DPI, clean paper | Photo < 250 KB (≤ **249,999 B**); Sig < 100 KB (≤ **99,999 B**) | Verified from official Passport Seva [photo upload instructions PDF](https://assets.ctfassets.net/xxg4p8gt3sg6/5DZDC6YyETuMW75cMB9XsR/db661a47db55c1eb15fec824f9e2c41b/Photo_upload_instructions_passport.pdf) (630 × 810 px, <250 KB; signature white background, <100 KB) and [ICAO photo PDF](https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf). Most domestic adult applications capture live at PSK — upload applies where portal offers file upload |
| **Driving Licence — Sarathi** (`dl-sarathi`) | Photo + Signature | Photo exact **420 × 525 px**; Sig exact **256 × 64 px** | **300 DPI**, colour (True Color) | **10–20 KB** enforced as **10,240–20,000 B** | Verified text in [Sarathi PhotoSign.pdf](https://sarathi.parivahan.gov.in/sarathiservice/pdf/PhotoSign.pdf): JPG, min 300 DPI, True Color, size not exceeding 20 KB ("below 20KB"); preferred pixel table 420×525 and 256×64 listed as 10–20 KB. Some state portals display larger limits on the live screen — check yours |
| **Voter ID — ECI Form 6** (`voter-photo`) | 1 item (Voter photo) | Exact **413 × 531 px** (exact 3.5 : 4.5 ratio at 300 DPI) | 300 DPI, colour | **Under 2 MB** (≤ **1,999,999 B**) | Form 6 physical spec: 4.5 × 3.5 cm colour unsigned photo on white; portal JPG upload up to 2 MB. ECI publishes no fixed pixel size — 413 × 531 is 3.5 × 4.5 cm @ 300 DPI. Source: [voters.eci.gov.in](https://voters.eci.gov.in/) |
| **Passport-size Photo 3.5 × 4.5 cm** (`general-photo`) | 1 item | Exact **413 × 531 px** (300 DPI) or **276 × 354 px** (200 DPI) via variant dropdown | 300 or 200 DPI, colour | Under 100 KB (default), 50 KB or 200 KB | Generic 3.5 × 4.5 cm (7:9) photo for forms/jobs/colleges — pick variant to match form notification |

### How the Preset tab behaves

- **Step 1 · Choose what you are preparing**: category filter chips (**All presets (14)**, **PAN (4)**, **Aadhaar & ID cards (2)**, **Passport, DL, Voter (3)**, **Exams & photo (5)** — IBPS/SBI, SSC, Railway RRB, Army Agniveer and 3.5 × 4.5 cm photo) narrow a tile grid of clickable preset cards showing what is included (`Photo + Signature`, `Signature only`, `Single image / scan`, `Photo only`), a short title and KB summary. Clicking a tile (or setting the synced, screen-reader-only `<select>`) selects that profile and shows a **Selected preset** summary box with title, `Official source ↗` link, plain-language description, per-item spec pills (`#preset-spec-summary`, which follow variant changes), item toggles and the Crop shape / orientation select when applicable. Selecting a preset from outside the active filter automatically resets the filter to **All presets** so the selected tile is always visible. Clicking the already-active tile is a no-op so it never wipes crops in progress.
- **Customer name & ZIP**: files are named `<Name>_<tag>.jpg` (tags `photo`, `signature`, `aadhaar_card`, `pan_card`, `id_card`, `supporting_doc`, `voter_photo`), inside `<Name>.zip`. Switching profiles keeps the typed customer name and clears previous crops; **Next customer** clears everything including the name.
- **Item toggles**: on two-item profiles you can untick Photo or Signature to process only one card. At least one item must stay selected; unticking an item clears its uploaded file and ZIP inclusion. On single-item profiles the unused card is hidden and `.cards.single` centres the remaining card.
- **Exact vs flexible output**:
  - Exact (`exactSize` unset/true): drawn to `width × height`, binary search for highest JPG quality ≥ `minQuality` within byte bounds, optional `COM` padding when `minBytes > 0` (IBPS, SSC, RRB and Army minimum-KB presets).
  - Flexible (`exactSize: false`): initial canvas fits inside `width × height` and **never upscales** smaller crops (`scale = min(1, maxW/srcW, maxH/srcH)`). Binary search respects `minQuality` (45% for cards/docs, 78% for cleaned signatures); if quality alone cannot meet the byte cap, longest side shrinks proportionally down to `minLongestSide` (never below it). If still unreachable, it throws a clear error naming the size cap, legibility floor and suggestion (never marks a miniature as PASS).
- **Changing dropdowns after cropping**: changing KB variant without changing crop ratio re-uses the saved crop and only needs **Resize & Preview** again. Changing a variant or Crop shape option that changes aspect ratio re-opens Cropper on your saved source image with the new shape so you can re-frame cleanly.
- **DPI & grayscale**: output JFIF density uses `preset.dpi ?? 200`. `grayscale: true` composites alpha over white and writes equal R=G=B Rec.601 luma values on the final canvas. Signatures with `cleanSignature: true` run background/paper normalisation once at native crop resolution, then stepped downscaling + ink boost per attempt.

## Run locally

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

Other commands:

```bash
npm test          # unit tests (Vitest)
npm run typecheck # TypeScript check
npm run build     # production bundle in dist/
npm run preview   # serve the built bundle locally
```

## Deploy

The app is a static site with no backend, database, login or API calls. All libraries (Cropper.js, JSZip) are bundled by Vite, and `base: './'` makes `dist/` work from any subpath.

```bash
npm run build
```

Upload the `dist/` folder to any static host:

- **Netlify / Cloudflare Pages**: build command `npm run build`, publish directory `dist`.
- **Vercel**: framework preset Vite, build command `npm run build`, output directory `dist`.
- **GitHub Pages**: publish `dist/` (for example with GitHub Actions uploading `dist` as a Pages artifact), or copy `dist/` into a `gh-pages` branch.
- **Any web server**: serve `dist/` as static files over HTTPS (needed for camera/file features on phones).

### Run with Docker

Build the image and start a container:

```bash
docker build -t image-resizer .
docker run --rm -p 8080:80 image-resizer
```

Open <http://localhost:8080>. The first Dockerfile stage builds the Vite app with Node.js; the final stage copies the production `dist/` files into Nginx to serve them. Port `8080` on your machine is mapped to port `80` in the container.

### Build and push with AWS CodeBuild

[`buildspec.yml`](./buildspec.yml) describes a CodeBuild job that installs dependencies, runs the tests, builds the Docker image, and pushes it to the `image-resizer` ECR repository in `ap-south-1`. The Dockerfile performs the Vite production build inside its builder stage. Each image is tagged with the source commit ID and also with the mutable `latest` tag. CodeBuild puts the exact commit-tagged image URI, [`appspec.yml`](./appspec.yml), and deployment scripts in its output artifact for CodeDeploy.

Before running this buildspec from CodeBuild:

- Create the ECR repository named `image-resizer` in `ap-south-1`.
- Use a CodeBuild Linux standard image with Node.js 22 available and enable **Privileged** mode so Docker can build images.
- Give the CodeBuild service role permission to write build logs and push images to that ECR repository. `ecr:GetAuthorizationToken` must allow `Resource: "*"`, while the image upload actions can be scoped to the repository.
- Configure CodePipeline to use the intended CodeCommit repository and branch as its source, then use this buildspec for the CodeBuild action.

If tests, the Docker build (including the Vite production build), or ECR push fails, the CodeBuild action fails instead of publishing an image.

### Deploy to EC2 with CodeDeploy

[`appspec.yml`](./appspec.yml) and `scripts/` define a Linux EC2 deployment. CodeDeploy stops the old container, reads the exact image URI produced by CodeBuild, pulls that image from ECR, starts it with host port `8080` mapped to container port `80`, and checks that the app responds.

For this deployment:

- Configure the CodeDeploy deployment group to target the Ubuntu EC2 instance. Install and run the CodeDeploy agent, Docker, AWS CLI, and `curl` on the instance.
- Attach an EC2 instance profile that allows ECR login and image pulls from the `image-resizer` repository in `ap-south-1`.
- Configure the CodeDeploy action to use the **CodeBuild output artifact**, which contains `appspec.yml`, `image-uri.txt`, and `scripts/`.
- Allow inbound TCP port `8080` in the instance security group only from the client addresses that need to access the app.

## How it works (Presets tab)

1. **Step 1**: filter by category if helpful, then click a preset tile (optionally set Crop shape / orientation or tick only Photo / only Signature). The selected preset box summarises the exact rules.
2. **Step 2**: enter the customer's name and add JPG or PNG images (file picker or drag and drop) to each enabled card. Unsupported files show a clear message. The Step 3 hint names exactly which items still need cropping and reminds you if the customer name is missing.
3. Crop with rotate, zoom and reset controls and click **Use this crop**. Crop aspect is locked for fixed-shape profiles (7:3 for IBPS sig, 20:23 for IBPS photo, 3.5:2.5 for Protean photo, etc.) and chosen via **Crop shape / orientation** or free box for card/document and free-aspect signature profiles. Crops are stored at natural resolution capped at 2400 px so cleanup happens before downscaling.
4. **Step 3**: click **Resize & Preview**. For `cleanSignature` items, paper shadows are cleaned to white and ink darkened at native resolution first, then stepped down in halving passes and ink-boosted; `grayscale` items are converted to neutral black & white. Exact items are encoded to exact pixels; flexible items keep crop ratio and never upscale. Quality binary search writes the profile's JFIF DPI header and pads with inert `COM` comments only when `minBytes > 0`.
5. Each card and the inline **Your ready-to-upload files** summary show pixel size, KB/byte size, PASS/FAIL and failure reason. Passing items get a **Download JPG** button both on their card and in the summary; failing items get a primary **Re-crop** button and **Download ZIP** stays disabled until every enabled item passes.
6. **Download ZIP** produces `<name>.zip` containing `<name>_<tag>.jpg` for each enabled item. **Next customer** clears everything.

PASS is assigned only after verifying the final bytes: JPEG structure, pixel dimensions (`preset.width × preset.height` for exact presets, actual output dimensions for flexible presets), byte size within `[minBytes, maxBytes]`, JFIF density matching `preset.dpi ?? 200`, and successful browser decode at those exact dimensions.

## Assumptions

- 20–50 KB and 10–20 KB ranges are enforced using the safer intersection of 1 KB = 1000 and 1 KB = 1024 bytes: 20,480–50,000 and 10,240–20,000 bytes.
- "Max X KB" uses `X × 1000` bytes (`minBytes = 0` unless a range has a minimum). "Under X KB" uses `X × 1000 − 1` bytes; "Under 2 MB" uses `1,999,999` bytes so it passes whether a site treats 2 MB as `2,000,000` or `2 MiB = 2,097,152` bytes.
- Output JFIF density is 200 DPI by default (`density units = 1`), and 200/300/600 DPI when `preset.dpi` specifies otherwise (Protean 200, UTIITSL photo 300 and sig 600, Sarathi 300, Passport 300, Voter 300). Padding uses ASCII-space JPEG `COM` segments inserted after the JFIF `APP0` header, split into multiple segments when needed, so image viewers open the files normally. Quality is chosen before padding, so padding never pushes a file over the maximum.
- EXIF orientation is applied using `createImageBitmap(file, { imageOrientation: 'from-image' })` into a white-filled lossless PNG intermediate before cropping. In browsers without `createImageBitmap`, native `<img>` orientation is relied on. Cropper.js's own EXIF rotation check is disabled to avoid double rotation.
- Customer names are sanitized for filenames: Unicode letters, numbers and combining marks are kept, spaces and unsafe characters become `_`, and the name is capped at 80 characters. An empty name must be entered before processing; a name with no usable characters falls back to `customer`.
- Cropper.js 1.6 is used with `viewMode: 1` and locked `aspectRatio`; the operator explicitly confirms each crop before processing.
- One customer is processed at a time on the Presets tab, in English only, with JPG and PNG inputs only (Custom Resize handles batches of up to 50 images). PDF input/output, multi-page PDF merging, accounts and payments are out of scope.
