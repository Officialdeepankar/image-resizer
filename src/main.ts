import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';
import JSZip from 'jszip';
import { ASSET_KINDS, type AssetKind, type Preset } from './config';
import { buildTaggedAssetFilename, buildZipFilename } from './lib/naming';
import { prepareImageForCropper, type PreparedImage } from './lib/imageInput';
import { processCroppedCanvas, type ProcessedAsset } from './lib/processImage';
import { initCustomResizeUI } from './customUi';
import { initPipelineUI } from './pipelineUi';
import { initLanguageControls } from './i18n';
import { initTextSizeControls } from './textSize';
import {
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
  type ProfileSlot,
} from './profiles';

interface CardElements {
  card: HTMLElement;
  title: HTMLElement;
  status: HTMLElement;
  dropzone: HTMLElement;
  dropTitle: HTMLElement;
  pick: HTMLButtonElement;
  file: HTMLInputElement;
  error: HTMLElement;
  cropPanel: HTMLElement;
  cropImage: HTMLImageElement;
  cropHint: HTMLElement;
  resultPanel: HTMLElement;
  preview: HTMLImageElement;
  dimensions: HTMLElement;
  size: HTMLElement;
  filename: HTMLElement;
  reason: HTMLElement;
  recrop: HTMLButtonElement;
  download: HTMLButtonElement;
  spec: HTMLElement;
  variantSelect: HTMLSelectElement;
  variantLabel: HTMLElement;
  hint: HTMLElement;
}

interface AssetState {
  prepared: PreparedImage | null;
  cropper: Cropper | null;
  cropCanvas: HTMLCanvasElement | null;
  processed: ProcessedAsset | null;
  errorMessage: string | null;
  variantId: string | null;
  cropAspect: number;
}

const nameInput = document.getElementById('customer-name') as HTMLInputElement;
const processBtn = document.getElementById('process-btn') as HTMLButtonElement;
const processHint = document.getElementById('process-hint') as HTMLElement;
const resultsSection = document.getElementById('results') as HTMLElement;
const resultsGrid = document.getElementById('results-grid') as HTMLElement;
const resultsSummary = document.getElementById('results-summary') as HTMLElement;
const downloadBtn = document.getElementById('download-btn') as HTMLButtonElement;
const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;

const profileSelect = document.getElementById('preset-profile-select') as HTMLSelectElement;
const profileFilterRow = document.getElementById('preset-filter-row') as HTMLElement;
const profileTileGrid = document.getElementById('preset-tile-grid') as HTMLElement;
const selectedProfileTitle = document.getElementById('preset-selected-title') as HTMLElement;
const profileSpecSummary = document.getElementById('preset-spec-summary') as HTMLElement;
const profileDesc = document.getElementById('preset-profile-desc') as HTMLElement;
const profileSource = document.getElementById('preset-profile-source') as HTMLAnchorElement;
const aspectGroup = document.getElementById('preset-aspect-group') as HTMLElement;
const aspectSelect = document.getElementById('preset-aspect-select') as HTMLSelectElement;
const itemTogglesWrap = document.getElementById('preset-item-toggles') as HTMLElement;
const cardsWrap = document.getElementById('preset-cards') as HTMLElement;
const presetFooter = document.getElementById('preset-footer') as HTMLElement;

const toggleInputs: Record<AssetKind, HTMLInputElement> = {
  photo: document.querySelector<HTMLInputElement>('[data-item-toggle="photo"]')!,
  signature: document.querySelector<HTMLInputElement>('[data-item-toggle="signature"]')!,
};
const toggleLabels: Record<AssetKind, HTMLElement> = {
  photo: document.getElementById('toggle-label-photo')!,
  signature: document.getElementById('toggle-label-signature')!,
};

const elements: Record<AssetKind, CardElements> = {
  photo: getCardElements('photo'),
  signature: getCardElements('signature'),
};

const state: Record<AssetKind, AssetState> = {
  photo: emptyState(),
  signature: emptyState(),
};

let activeProfile: PresetProfile = getProfileById(DEFAULT_PROFILE_ID);
let activeProfileFilter = 'all';
let enabledKinds: Record<AssetKind, boolean> = { photo: true, signature: true };
let selectedAspectId: string | undefined = activeProfile.defaultAspectId;
let processHintNotice: { text: string; color: string } | null = null;
let busy = false;
const loadTokens: Record<AssetKind, number> = { photo: 0, signature: 0 };

function emptyState(): AssetState {
  return {
    prepared: null,
    cropper: null,
    cropCanvas: null,
    processed: null,
    errorMessage: null,
    variantId: null,
    cropAspect: NaN,
  };
}

function getCardElements(kind: AssetKind): CardElements {
  const card = document.querySelector<HTMLElement>(`.card[data-kind="${kind}"]`);
  if (!card) throw new Error('Missing card for ' + kind);
  const byRole = <T extends HTMLElement>(role: string): T => {
    const el = card.querySelector<T>(`[data-role="${role}"]`);
    if (!el) throw new Error(`Missing ${role} for ${kind}`);
    return el;
  };
  return {
    card,
    title: byRole('title'),
    status: byRole('status'),
    dropzone: byRole('dropzone'),
    dropTitle: byRole('drop-title'),
    pick: byRole<HTMLButtonElement>('pick'),
    file: byRole<HTMLInputElement>('file'),
    error: byRole('error'),
    cropPanel: byRole('crop-panel'),
    cropImage: byRole<HTMLImageElement>('crop-image'),
    cropHint: byRole('crop-hint'),
    resultPanel: byRole('result-panel'),
    preview: byRole<HTMLImageElement>('preview'),
    dimensions: byRole('dimensions'),
    size: byRole('size'),
    filename: byRole('filename'),
    reason: byRole('reason'),
    recrop: card.querySelector<HTMLButtonElement>('[data-action="recrop"]')!,
    download: byRole<HTMLButtonElement>('download'),
    spec: byRole('spec'),
    variantSelect: byRole<HTMLSelectElement>('variant-select'),
    variantLabel: byRole('variant-label'),
    hint: byRole('slot-hint'),
  };
}

function getSlot(kind: AssetKind): ProfileSlot | undefined {
  return activeProfile.slots.find((slot) => slot.key === kind);
}

function isKindEnabled(kind: AssetKind): boolean {
  return Boolean(getSlot(kind)) && enabledKinds[kind];
}

function activeKinds(): AssetKind[] {
  return ASSET_KINDS.filter(isKindEnabled);
}

function getActivePreset(kind: AssetKind): Preset {
  const slot = getSlot(kind);
  if (!slot) throw new Error(`Slot ${kind} is not part of the selected profile.`);
  return getSlotPreset(slot, state[kind].variantId ?? undefined);
}

function getCropAspect(kind: AssetKind): number {
  const slot = getSlot(kind);
  if (!slot) return NaN;
  return getSlotCropAspect(activeProfile, slot, getActivePreset(kind), selectedAspectId);
}

function cropSavedText(kind: AssetKind): string {
  const preset = getActivePreset(kind);
  if (preset.exactSize === false) {
    return preset.width === preset.height
      ? `Crop saved — longest side up to ${preset.width} px`
      : `Crop saved — max ${preset.width} × ${preset.height} px`;
  }
  return `Crop saved — output ${preset.width} × ${preset.height} px`;
}

function buildCropperOptions(kind: AssetKind): Cropper.Options {
  return {
    aspectRatio: getCropAspect(kind),
    viewMode: 1,
    autoCropArea: 0.95,
    checkOrientation: false,
    guides: true,
    center: true,
    rotatable: true,
    zoomable: true,
    scalable: false,
    responsive: true,
    restore: false,
  };
}

function setStatus(kind: AssetKind, text: string, tone: 'neutral' | 'good' | 'bad' | 'warn' = 'neutral'): void {
  const badge = elements[kind].status;
  badge.textContent = text;
  badge.className = `badge badge-${tone}`;
}

function showError(kind: AssetKind, message: string | null): void {
  const el = elements[kind].error;
  el.textContent = message ?? '';
  el.hidden = !message;
}

function showReason(kind: AssetKind, message: string | null): void {
  const el = elements[kind].reason;
  el.textContent = message ?? '';
  el.hidden = !message;
}

function clearProcessed(kind: AssetKind): void {
  const current = state[kind].processed;
  if (current) URL.revokeObjectURL(current.previewUrl);
  state[kind].processed = null;
  elements[kind].preview.removeAttribute('src');
  elements[kind].download.hidden = true;
  elements[kind].download.disabled = true;
  resultsSection.hidden = true;
  downloadBtn.disabled = true;
}

function destroyCropper(kind: AssetKind): void {
  loadTokens[kind] += 1;
  const asset = state[kind];
  if (asset.cropper) {
    asset.cropper.destroy();
    asset.cropper = null;
  }
  if (asset.prepared) {
    asset.prepared.cleanup();
    asset.prepared = null;
  }
  asset.cropCanvas = null;
  const el = elements[kind];
  el.cropImage.removeAttribute('src');
  el.cropPanel.hidden = true;
  el.resultPanel.hidden = true;
}

function clearKindFiles(kind: AssetKind): void {
  destroyCropper(kind);
  clearProcessed(kind);
  showDropzone(kind, true);
  showError(kind, null);
  showReason(kind, null);
  state[kind].errorMessage = null;
  state[kind].cropAspect = NaN;
  setStatus(kind, 'Not added', 'neutral');
  elements[kind].file.value = '';
  elements[kind].preview.hidden = true;
  elements[kind].size.hidden = true;
  elements[kind].filename.hidden = true;
  elements[kind].resultPanel.hidden = true;
  elements[kind].download.hidden = true;
  elements[kind].download.disabled = true;
}

function showDropzone(kind: AssetKind, visible: boolean): void {
  elements[kind].dropzone.hidden = !visible;
}

function loadImageInto(src: string, image: HTMLImageElement): Promise<void> {
  return new Promise((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('The image could not be opened. Please try another file.'));
    image.src = src;
  });
}

async function loadFile(kind: AssetKind, file: File): Promise<void> {
  processHintNotice = null;
  showError(kind, null);
  showReason(kind, null);
  destroyCropper(kind);
  const token = loadTokens[kind];
  clearProcessed(kind);
  state[kind].errorMessage = null;
  setStatus(kind, 'Loading…');
  updateControls();

  try {
    const prepared = await prepareImageForCropper(file);
    if (token !== loadTokens[kind]) {
      prepared.cleanup();
      return;
    }
    state[kind].prepared = prepared;
    const el = elements[kind];
    await loadImageInto(prepared.src, el.cropImage);
    if (token !== loadTokens[kind] || state[kind].prepared !== prepared) return;
    state[kind].cropper = new Cropper(el.cropImage, buildCropperOptions(kind));
    state[kind].cropAspect = getCropAspect(kind);
    showDropzone(kind, false);
    el.cropPanel.hidden = false;
    setStatus(kind, 'Crop & confirm', 'warn');
  } catch (error) {
    if (token !== loadTokens[kind]) return;
    destroyCropper(kind);
    showDropzone(kind, true);
    setStatus(kind, 'Not added', 'neutral');
    const message = error instanceof Error ? error.message : 'Could not open this file.';
    state[kind].errorMessage = message;
    showError(kind, message);
  } finally {
    updateControls();
  }
}

function confirmCrop(kind: AssetKind): void {
  const cropper = state[kind].cropper;
  if (!cropper) return;
  const canvas = cropper.getCroppedCanvas({
    fillColor: '#ffffff',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    maxWidth: 2400,
    maxHeight: 2400,
  });
  if (!canvas) {
    showError(kind, 'Could not crop this image. Please try a different file.');
    return;
  }
  state[kind].cropCanvas = canvas;
  state[kind].cropAspect = getCropAspect(kind);
  state[kind].errorMessage = null;
  cropper.destroy();
  state[kind].cropper = null;
  const el = elements[kind];
  el.cropPanel.hidden = true;
  el.resultPanel.hidden = false;
  el.preview.hidden = true;
  el.download.hidden = true;
  el.size.hidden = true;
  el.filename.hidden = true;
  el.dimensions.textContent = cropSavedText(kind);
  showError(kind, null);
  showReason(kind, null);
  setStatus(kind, 'Crop ready', 'warn');
  updateControls();
}

function returnToCrop(kind: AssetKind): void {
  const asset = state[kind];
  if (!asset.prepared) return;
  const token = ++loadTokens[kind];
  clearProcessed(kind);
  state[kind].errorMessage = null;
  showError(kind, null);
  showReason(kind, null);
  asset.cropCanvas = null;
  if (asset.cropper) {
    asset.cropper.destroy();
    asset.cropper = null;
  }
  const el = elements[kind];
  el.resultPanel.hidden = true;
  el.cropImage.removeAttribute('src');
  void loadImageInto(asset.prepared.src, el.cropImage)
    .then(() => {
      if (token !== loadTokens[kind] || state[kind].prepared !== asset.prepared) return;
      state[kind].cropper = new Cropper(el.cropImage, buildCropperOptions(kind));
      state[kind].cropAspect = getCropAspect(kind);
      el.cropPanel.hidden = false;
      setStatus(kind, 'Crop & confirm', 'warn');
      updateControls();
    })
    .catch(() => {
      if (token !== loadTokens[kind]) return;
      showDropzone(kind, true);
      setStatus(kind, 'Not added', 'neutral');
      showError(kind, 'Could not reopen the crop view. Please choose the file again.');
      updateControls();
    });
  setStatus(kind, 'Opening crop…', 'warn');
  updateControls();
}

function formatKindList(kinds: AssetKind[]): string {
  const labels = kinds.map((kind) => {
    const label = getSlot(kind)?.label ?? kind;
    return `the ${label.toLowerCase()}`;
  });
  if (labels.length <= 1) return labels[0] ?? 'your image';
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

function updateControls(): void {
  const kinds = activeKinds();
  const uncropped = kinds.filter((kind) => state[kind].cropCanvas === null);
  const ready = kinds.length > 0 && uncropped.length === 0;
  processBtn.disabled = busy || !ready;
  for (const kind of ASSET_KINDS) {
    const processed = state[kind].processed;
    if (processed) elements[kind].download.disabled = busy || !processed.validation.pass;
  }

  if (processHintNotice) {
    processHint.textContent = processHintNotice.text;
    processHint.style.color = processHintNotice.color;
    return;
  }
  processHint.style.color = '';

  if (busy) {
    processHint.textContent = 'Resizing and checking your images against the preset rules…';
  } else if (kinds.length === 0) {
    processHint.textContent = 'Select at least one item in Step 1 to continue.';
  } else if (uncropped.length > 0) {
    const anyLoaded = kinds.some((kind) => state[kind].prepared !== null);
    processHint.textContent = anyLoaded
      ? `Still to crop: ${formatKindList(uncropped)}. Adjust the frame and click “Use this crop” on each one.`
      : `Add and crop ${formatKindList(kinds)} above to continue.`;
  } else if (!nameInput.value.trim()) {
    processHint.textContent = 'Crops are ready. Enter the customer name in Step 2, then click “Resize & Preview”.';
  } else {
    processHint.textContent =
      kinds.length === 1
        ? 'Everything is ready — click “Resize & Preview” to create your file.'
        : 'Everything is ready — click “Resize & Preview” to create both files.';
  }
}

function formatBytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB (${bytes.toLocaleString('en-IN')} bytes)`;
}

function renderProcessedCard(kind: AssetKind): void {
  const asset = state[kind].processed;
  const el = elements[kind];
  const preset = getActivePreset(kind);
  const slot = getSlot(kind)!;

  el.resultPanel.hidden = false;
  el.dimensions.textContent = '';
  if (asset) {
    const { validation } = asset;
    el.preview.hidden = false;
    el.preview.src = asset.previewUrl;
    el.dimensions.textContent = `${validation.width ?? preset.width} × ${validation.height ?? preset.height} px`;
    el.size.hidden = false;
    el.size.textContent = formatBytes(validation.bytes);
    el.filename.hidden = false;
    el.filename.textContent = buildTaggedAssetFilename(nameInput.value, slot.fileTag);
    el.download.hidden = !validation.pass;
    el.download.disabled = busy || !validation.pass;
    setStatus(kind, validation.pass ? 'PASS' : 'FAIL', validation.pass ? 'good' : 'bad');
    showReason(kind, validation.reason);
  } else {
    el.preview.hidden = true;
    el.preview.removeAttribute('src');
    el.size.hidden = true;
    el.filename.hidden = true;
    el.download.hidden = true;
    el.download.disabled = true;
    setStatus(kind, 'FAIL', 'bad');
    showReason(kind, state[kind].errorMessage ?? 'Processing failed.');
  }
}

function renderResultsSection(): void {
  const kinds = activeKinds();
  resultsGrid.replaceChildren();
  for (const kind of kinds) {
    const asset = state[kind].processed;
    const preset = getActivePreset(kind);
    const slot = getSlot(kind)!;
    const card = document.createElement('div');
    card.className = 'result-card';

    const head = document.createElement('div');
    head.className = 'result-card-head';
    const title = document.createElement('h3');
    title.textContent = slot.label || preset.label;
    const badge = document.createElement('span');
    badge.className = `badge ${asset?.validation.pass ? 'badge-good' : 'badge-bad'}`;
    badge.textContent = asset?.validation.pass ? 'PASS' : 'FAIL';
    head.append(title, badge);

    const dims = document.createElement('p');
    dims.className = 'result-line';
    dims.textContent = asset
      ? `${asset.validation.width ?? preset.width} × ${asset.validation.height ?? preset.height} px`
      : 'Dimensions unavailable';

    const size = document.createElement('p');
    size.className = 'result-line';
    size.textContent = asset ? formatBytes(asset.validation.bytes) : 'Not available';

    const filename = document.createElement('p');
    filename.className = 'result-line';
    filename.dataset.noTranslate = 'true';
    filename.textContent = buildTaggedAssetFilename(nameInput.value, slot.fileTag);

    card.append(head);
    if (asset) {
      const image = document.createElement('img');
      image.className = 'result-preview';
      image.alt = `Final ${preset.label.toLowerCase()}`;
      image.src = asset.previewUrl;
      card.append(image);
    }
    card.append(dims, size, filename);

    const reason = asset?.validation.reason ?? state[kind].errorMessage ?? null;
    if (reason) {
      const reasonEl = document.createElement('p');
      reasonEl.className = 'error';
      reasonEl.textContent = reason;
      card.append(reasonEl);
    }

    const actions = document.createElement('div');
    actions.className = 'button-row result-card-actions';
    if (asset?.validation.pass) {
      const downloadSingleBtn = document.createElement('button');
      downloadSingleBtn.type = 'button';
      downloadSingleBtn.className = 'btn btn-primary btn-small';
      downloadSingleBtn.dataset.resultDownload = kind;
      downloadSingleBtn.textContent = 'Download JPG';
      downloadSingleBtn.addEventListener('click', () => downloadSingle(kind));
      actions.append(downloadSingleBtn);
    }
    const recropBtn = document.createElement('button');
    recropBtn.type = 'button';
    recropBtn.className = asset?.validation.pass ? 'btn btn-secondary btn-small' : 'btn btn-primary btn-small';
    recropBtn.textContent = 'Re-crop';
    recropBtn.addEventListener('click', () => returnToCrop(kind));
    actions.append(recropBtn);
    card.append(actions);

    resultsGrid.append(card);
  }

  const allPass = kinds.length > 0 && kinds.every((kind) => state[kind].processed?.validation.pass);
  resultsSummary.textContent = allPass
    ? kinds.length === 1
      ? 'Your file passed. Download it as a JPG below or save it with a ZIP.'
      : 'Both files passed. Download them individually or together as one ZIP.'
    : 'One or more files did not meet the preset rules. Click Re-crop on the failing file below, or choose a larger size option above.';
  downloadBtn.disabled = !allPass;
  resultsSection.hidden = false;
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function processAll(): Promise<void> {
  const kinds = activeKinds();
  if (busy || kinds.length === 0) return;
  if (!nameInput.value.trim()) {
    processHintNotice = { text: 'Please enter the customer name first so we can name your files.', color: '#b42318' };
    updateControls();
    nameInput.focus();
    return;
  }
  if (!kinds.every((kind) => state[kind].cropCanvas)) return;

  processHintNotice = null;
  busy = true;
  updateControls();
  downloadBtn.disabled = true;
  resultsSection.hidden = true;
  for (const kind of kinds) {
    setStatus(kind, 'Processing…');
    clearProcessed(kind);
    state[kind].errorMessage = null;
    showError(kind, null);
    showReason(kind, null);
    updateControls();
    const cropCanvas = state[kind].cropCanvas!;
    try {
      state[kind].processed = await processCroppedCanvas(cropCanvas, getActivePreset(kind));
      if (!state[kind].processed.validation.pass) {
        state[kind].errorMessage = state[kind].processed.validation.reason;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Processing failed.';
      state[kind].errorMessage = message;
      showError(kind, message);
      setStatus(kind, 'FAIL', 'bad');
    }
    renderProcessedCard(kind);
  }
  busy = false;
  updateControls();
  renderResultsSection();
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function downloadSingle(kind: AssetKind): void {
  const asset = state[kind].processed;
  if (!asset?.validation.pass || busy) return;
  const slot = getSlot(kind)!;
  triggerBlobDownload(asset.blob, buildTaggedAssetFilename(nameInput.value, slot.fileTag));
}

async function downloadZip(): Promise<void> {
  const kinds = activeKinds();
  if (!kinds.every((kind) => state[kind].processed?.validation.pass)) return;
  const zip = new JSZip();
  for (const kind of kinds) {
    const slot = getSlot(kind)!;
    zip.file(buildTaggedAssetFilename(nameInput.value, slot.fileTag), state[kind].processed!.bytes);
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  triggerBlobDownload(blob, buildZipFilename(nameInput.value));
}

function resetAll(options: { clearName?: boolean; focusName?: boolean } = {}): void {
  const { clearName = true, focusName = true } = options;
  for (const kind of ASSET_KINDS) clearKindFiles(kind);
  if (clearName) nameInput.value = '';
  resultsGrid.replaceChildren();
  resultsSection.hidden = true;
  processHintNotice = null;
  busy = false;
  updateControls();
  if (focusName) nameInput.focus();
}

function renderProfileSpecSummary(): void {
  profileSpecSummary.replaceChildren();
  for (const kind of activeKinds()) {
    const slot = getSlot(kind)!;
    const pill = document.createElement('span');
    pill.className = 'spec-pill';
    pill.textContent = `${slot.label}: ${formatPresetSpec(getActivePreset(kind))}`;
    profileSpecSummary.append(pill);
  }
}

function applySlotPresentation(kind: AssetKind): void {
  const slot = getSlot(kind);
  if (!slot) return;
  const el = elements[kind];
  const preset = getActivePreset(kind);
  state[kind].variantId = getSlotVariantId(slot, state[kind].variantId ?? undefined);

  el.title.textContent = slot.label;
  el.spec.textContent = formatPresetSpec(preset);
  el.dropTitle.textContent = slot.dropTitle;
  el.pick.textContent = slot.pickLabel;
  el.dropzone.setAttribute('aria-label', `Choose or drop ${slot.label.toLowerCase()}`);
  el.cropHint.textContent = slot.cropHint;
  el.hint.textContent = slot.hint;

  if (slot.variants && slot.variants.length > 0) {
    el.variantSelect.replaceChildren();
    for (const variant of slot.variants) {
      const option = document.createElement('option');
      option.value = variant.id;
      option.textContent = variant.label;
      el.variantSelect.append(option);
    }
    el.variantSelect.value = state[kind].variantId!;
    const activeVariant = slot.variants.find((variant) => variant.id === state[kind].variantId);
    if (activeVariant?.hint) el.hint.textContent = activeVariant.hint;
    el.variantSelect.hidden = false;
  } else {
    el.variantSelect.replaceChildren();
    el.variantSelect.hidden = true;
  }
  el.variantLabel.hidden = el.variantSelect.hidden;
  renderProfileSpecSummary();

  toggleLabels[kind].textContent = slot.label;
  toggleInputs[kind].checked = enabledKinds[kind];
  toggleInputs[kind].disabled = false;
}

function syncItemToggleVisibility(): void {
  for (const kind of ASSET_KINDS) {
    const slot = getSlot(kind);
    const toggleLabel = toggleInputs[kind].closest('label');
    if (!slot) {
      toggleInputs[kind].checked = false;
      toggleInputs[kind].disabled = true;
      if (toggleLabel) toggleLabel.hidden = true;
    } else {
      toggleInputs[kind].checked = enabledKinds[kind];
      toggleInputs[kind].disabled = false;
      if (toggleLabel) toggleLabel.hidden = false;
    }
    elements[kind].card.hidden = !isKindEnabled(kind);
  }
  itemTogglesWrap.hidden = activeProfile.slots.length < 2;
  cardsWrap.classList.toggle('single', activeKinds().length === 1);
  renderProfileSpecSummary();
}

function handleShapeOrRuleChange(kind: AssetKind): void {
  if (!isKindEnabled(kind)) return;
  const newAspect = getCropAspect(kind);
  if (state[kind].cropper) {
    state[kind].cropper.setAspectRatio(newAspect);
    state[kind].cropAspect = newAspect;
  }
  if (state[kind].cropCanvas) {
    if (!aspectsEqual(state[kind].cropAspect, newAspect)) {
      returnToCrop(kind);
      return;
    }
    clearProcessed(kind);
    state[kind].errorMessage = null;
    showError(kind, null);
    showReason(kind, null);
    const el = elements[kind];
    el.resultPanel.hidden = false;
    el.preview.hidden = true;
    el.download.hidden = true;
    el.size.hidden = true;
    el.filename.hidden = true;
    el.dimensions.textContent = cropSavedText(kind);
    setStatus(kind, 'Crop ready', 'warn');
  }
  updateControls();
}

function populateProfileSelect(): void {
  profileSelect.replaceChildren();
  const groups = new Map<string, PresetProfile[]>();
  for (const profile of PRESET_PROFILES) {
    const list = groups.get(profile.group) ?? [];
    list.push(profile);
    groups.set(profile.group, list);
  }
  for (const [groupName, profiles] of groups) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = groupName;
    for (const profile of profiles) {
      const option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.label;
      optgroup.append(option);
    }
    profileSelect.append(optgroup);
  }
}

function renderProfileFilterChips(): void {
  profileFilterRow.replaceChildren();
  for (const category of PROFILE_CATEGORIES) {
    const count =
      category.id === 'all'
        ? PRESET_PROFILES.length
        : PRESET_PROFILES.filter((profile) => getProfileCategoryId(profile) === category.id).length;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.profileFilter = category.id;
    button.textContent = `${category.label} (${count})`;
    button.addEventListener('click', () => {
      if (activeProfileFilter === category.id) return;
      activeProfileFilter = category.id;
      syncProfileFilterChips();
      renderProfileTiles();
    });
    profileFilterRow.append(button);
  }
  syncProfileFilterChips();
}

function syncProfileFilterChips(): void {
  for (const button of profileFilterRow.querySelectorAll<HTMLButtonElement>('[data-profile-filter]')) {
    const isActive = button.dataset.profileFilter === activeProfileFilter;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  }
}

function renderProfileTiles(): void {
  profileTileGrid.replaceChildren();
  for (const profile of PRESET_PROFILES) {
    if (activeProfileFilter !== 'all' && getProfileCategoryId(profile) !== activeProfileFilter) continue;
    const isActive = profile.id === activeProfile.id;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = isActive ? 'preset-tile active' : 'preset-tile';
    tile.dataset.profileId = profile.id;
    tile.setAttribute('aria-pressed', isActive ? 'true' : 'false');

    const tag = document.createElement('span');
    tag.className = 'preset-tile-tag';
    tag.textContent = getSlotContentsLabel(profile);
    const title = document.createElement('span');
    title.className = 'preset-tile-title';
    title.textContent = profile.shortTitle;
    const spec = document.createElement('span');
    spec.className = 'preset-tile-spec';
    spec.textContent = formatProfileSummary(profile);

    tile.append(tag, title, spec);
    tile.addEventListener('click', () => {
      if (profile.id !== activeProfile.id) applyProfile(profile);
    });
    profileTileGrid.append(tile);
  }
}

function syncProfileTiles(): void {
  for (const tile of profileTileGrid.querySelectorAll<HTMLButtonElement>('.preset-tile')) {
    const isActive = tile.dataset.profileId === activeProfile.id;
    tile.classList.toggle('active', isActive);
    tile.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  }
}

function applyProfile(profile: PresetProfile): void {
  activeProfile = profile;
  profileSelect.value = profile.id;
  processHintNotice = null;
  if (activeProfileFilter !== 'all' && getProfileCategoryId(profile) !== activeProfileFilter) {
    activeProfileFilter = 'all';
    syncProfileFilterChips();
    renderProfileTiles();
  } else {
    syncProfileTiles();
  }

  enabledKinds = {
    photo: profile.slots.some((slot) => slot.key === 'photo'),
    signature: profile.slots.some((slot) => slot.key === 'signature'),
  };
  selectedAspectId = profile.defaultAspectId ?? profile.aspectOptions?.[0]?.id;

  selectedProfileTitle.textContent = profile.label;
  profileDesc.textContent = profile.description;
  profileSource.textContent = 'Official source ↗';
  profileSource.title = profile.sourceLabel;
  profileSource.setAttribute('aria-label', profile.sourceLabel);
  profileSource.href = profile.sourceUrl;
  presetFooter.textContent = profile.footer;

  if (profile.aspectOptions && profile.aspectOptions.length > 0) {
    aspectSelect.replaceChildren();
    for (const optionSpec of profile.aspectOptions) {
      const option = document.createElement('option');
      option.value = optionSpec.id;
      option.textContent = optionSpec.label;
      aspectSelect.append(option);
    }
    aspectSelect.value = selectedAspectId!;
    aspectGroup.hidden = false;
  } else {
    aspectSelect.replaceChildren();
    selectedAspectId = undefined;
    aspectGroup.hidden = true;
  }

  for (const kind of ASSET_KINDS) {
    const slot = getSlot(kind);
    state[kind].variantId = slot
      ? getSlotVariantId(slot, slot.defaultVariantId)
      : null;
    clearKindFiles(kind);
    if (slot) applySlotPresentation(kind);
  }
  syncItemToggleVisibility();

  resultsGrid.replaceChildren();
  resultsSection.hidden = true;
  busy = false;
  updateControls();
}

function wireCard(kind: AssetKind): void {
  const el = elements[kind];
  el.pick.addEventListener('click', (event) => {
    event.stopPropagation();
    el.file.click();
  });
  el.dropzone.addEventListener('click', (event) => {
    if (!(event.target as HTMLElement).closest('button')) el.file.click();
  });
  el.dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      el.file.click();
    }
  });
  el.file.addEventListener('change', () => {
    const file = el.file.files?.[0];
    if (file) void loadFile(kind, file);
    el.file.value = '';
  });

  for (const eventName of ['dragenter', 'dragover']) {
    el.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      el.dropzone.classList.add('drag-over');
    });
  }
  for (const eventName of ['dragleave', 'dragend']) {
    el.dropzone.addEventListener(eventName, () => el.dropzone.classList.remove('drag-over'));
  }
  el.dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    el.dropzone.classList.remove('drag-over');
    const file = event.dataTransfer?.files?.[0];
    if (file) void loadFile(kind, file);
  });

  el.variantSelect.addEventListener('change', () => {
    if (el.variantSelect.hidden) return;
    state[kind].variantId = el.variantSelect.value;
    applySlotPresentation(kind);
    handleShapeOrRuleChange(kind);
  });

  el.card.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]');
    if (!button) return;
    const cropper = state[kind].cropper;
    switch (button.dataset.action) {
      case 'rotate-left':
        cropper?.rotate(-90);
        break;
      case 'rotate-right':
        cropper?.rotate(90);
        break;
      case 'zoom-in':
        cropper?.zoom(0.1);
        break;
      case 'zoom-out':
        cropper?.zoom(-0.1);
        break;
      case 'reset':
        cropper?.reset();
        break;
      case 'confirm':
        confirmCrop(kind);
        break;
      case 'replace':
        clearKindFiles(kind);
        updateControls();
        break;
      case 'recrop':
        returnToCrop(kind);
        break;
      case 'download':
        downloadSingle(kind);
        break;
    }
  });
}

for (const kind of ASSET_KINDS) {
  toggleInputs[kind].addEventListener('change', () => {
    const requested = toggleInputs[kind].checked;
    if (!requested) {
      const stillEnabled = ASSET_KINDS.filter((other) => other !== kind && isKindEnabled(other));
      if (stillEnabled.length === 0) {
        toggleInputs[kind].checked = true;
        processHintNotice = { text: 'Keep at least one item selected.', color: '#b45309' };
        updateControls();
        return;
      }
    }
    processHintNotice = null;
    enabledKinds[kind] = requested;
    if (!requested) clearKindFiles(kind);
    syncItemToggleVisibility();
    updateControls();
  });
}

profileSelect.addEventListener('change', () => {
  applyProfile(getProfileById(profileSelect.value));
});

nameInput.addEventListener('input', () => {
  if (processHintNotice) processHintNotice = null;
  updateControls();
});

for (const button of document.querySelectorAll<HTMLButtonElement>('.js-open-ref')) {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.refTarget ?? '');
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

aspectSelect.addEventListener('change', () => {
  selectedAspectId = aspectSelect.value;
  for (const kind of activeKinds()) {
    const slot = getSlot(kind);
    if (!slot || slot.freeAspect || slot.useProfileAspect === false) continue;
    if (getActivePreset(kind).exactSize === false) handleShapeOrRuleChange(kind);
  }
});

function initModeTabs(): void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode-tab]'));
  const panels: Record<string, HTMLElement> = {
    preset: document.getElementById('preset-panel')!,
    pipeline: document.getElementById('pipeline-panel')!,
    custom: document.getElementById('custom-panel')!,
  };

  const activate = (mode: string, focusTab: boolean) => {
    for (const tab of tabs) {
      const isActive = tab.dataset.modeTab === mode;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.tabIndex = isActive ? 0 : -1;
      if (isActive && focusTab) tab.focus();
    }
    for (const [key, panel] of Object.entries(panels)) {
      panel.hidden = key !== mode;
    }
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab.dataset.modeTab!, false));
    tab.addEventListener('keydown', (event) => {
      let nextIndex: number | null = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        activate(tabs[nextIndex].dataset.modeTab!, true);
      }
    });
  });
}

populateProfileSelect();
renderProfileFilterChips();
renderProfileTiles();
applyProfile(getProfileById(DEFAULT_PROFILE_ID));
for (const kind of ASSET_KINDS) wireCard(kind);
processBtn.addEventListener('click', () => void processAll());
downloadBtn.addEventListener('click', () => void downloadZip());
nextBtn.addEventListener('click', () => resetAll({ clearName: true, focusName: true }));
updateControls();
initCustomResizeUI();
initPipelineUI();
initModeTabs();
initLanguageControls();
initTextSizeControls();
