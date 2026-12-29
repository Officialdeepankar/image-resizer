import Cropper from 'cropperjs';
import JSZip from 'jszip';
import { MAX_CUSTOM_IMAGES } from './config';
import { getUnsupportedFileMessage, prepareImageForCropper, type PreparedImage } from './lib/imageInput';
import { makeUniqueFilenames, safeCustomerName } from './lib/naming';
import {
  processRangeImage,
  snapshotCroppedCanvas,
  type CroppedSnapshot,
  type RangeProcessedAsset,
} from './lib/processImage';
import { type ResizeContentMode } from './lib/customResize';
import {
  isWithinByteRange,
  parseRangeResizeInput,
  type RangeResizeOptions,
} from './lib/rangeResize';

type PipeStage = 'not-cropped' | 'in-range' | 'needs-resize';
type Tone = 'neutral' | 'good' | 'bad' | 'warn';

interface QueueRefs {
  badge: HTMLElement;
  thumb: HTMLImageElement;
  metaOut: HTMLElement;
  metaSub: HTMLElement;
  error: HTMLElement;
  crop: HTMLButtonElement;
  download: HTMLButtonElement;
  remove: HTMLButtonElement;
}

interface Step2Refs {
  badge: HTMLElement;
  thumb: HTMLImageElement;
  metaOut: HTMLElement;
  metaSub: HTMLElement;
  error: HTMLElement;
  download: HTMLButtonElement;
  remove: HTMLButtonElement;
}

interface PipelineItem {
  id: number;
  fileName: string;
  originalBytes: number;
  prepared: PreparedImage;
  stage: PipeStage;
  lastCropData: Cropper.Data | null;
  snapshot: CroppedSnapshot | null;
  cropImageEl: HTMLImageElement | null;
  result: RangeProcessedAsset | null;
  resizeError: string | null;
  processing: boolean;
  queueEl: HTMLElement;
  qRefs: QueueRefs;
  step2El: HTMLElement | null;
  s2Refs: Step2Refs | null;
}

const RANGE_HINT_DEFAULT =
  'Cropped images already inside this range are marked “Already within range” and skip Step 3 — no re-compression.';

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function setBadge(el: HTMLElement, text: string, tone: Tone): void {
  el.textContent = text;
  el.className = `badge badge-${tone}`;
}

function formatKbCompact(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB`;
}

function formatCompactSize(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(2)} MB` : `${(bytes / 1000).toFixed(1)} KB`;
}

function describeRange(options: RangeResizeOptions): string {
  return `${options.minKB}–${options.maxKB} KB`;
}

function outsideRangeReason(byteLength: number, options: RangeResizeOptions): string {
  if (byteLength > options.maxBytes) return `above the ${options.maxKB} KB maximum`;
  if (byteLength < options.minBytes) return `below the ${options.minKB} KB minimum`;
  return 'outside the range';
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^./\\]+$/, '');
}

function outputBaseName(item: PipelineItem): string {
  return `${safeCustomerName(stripExtension(item.fileName))}.jpg`;
}

function loadDrawableImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image could not be opened.'));
    image.src = src;
  });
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

function getReadyOutput(item: PipelineItem): { bytes: Uint8Array; blob: Blob } | null {
  if (item.stage === 'in-range' && item.snapshot) {
    return { bytes: item.snapshot.bytes, blob: item.snapshot.blob };
  }
  if (item.stage === 'needs-resize' && item.result?.validation.pass) {
    return { bytes: item.result.bytes, blob: item.result.blob };
  }
  return null;
}

function revokeItemOutputs(item: PipelineItem): void {
  if (item.snapshot) URL.revokeObjectURL(item.snapshot.previewUrl);
  if (item.result) URL.revokeObjectURL(item.result.previewUrl);
  item.snapshot = null;
  item.result = null;
  item.cropImageEl = null;
}

export function initPipelineUI(): void {
  const minKbInput = requireEl<HTMLInputElement>('pipe-min-kb');
  const maxKbInput = requireEl<HTMLInputElement>('pipe-max-kb');
  const rangeHint = requireEl<HTMLElement>('pipe-range-hint');
  const rangeChips = Array.from(document.querySelectorAll<HTMLButtonElement>('#pipeline-panel .chip[data-min-kb]'));
  const modeChips = Array.from(document.querySelectorAll<HTMLButtonElement>('#pipeline-panel .chip[data-pipe-mode]'));
  const modeHintEl = requireEl<HTMLElement>('pipe-mode-hint');
  const autoAdjustNoteEl = requireEl<HTMLElement>('pipe-auto-adjust-note');
  const dropzone = requireEl<HTMLElement>('pipe-dropzone');
  const pickBtn = requireEl<HTMLButtonElement>('pipe-pick-btn');
  const fileInput = requireEl<HTMLInputElement>('pipe-file-input');
  const messageEl = requireEl<HTMLElement>('pipe-message');
  const warningEl = requireEl<HTMLElement>('pipe-warning');
  const noticeEl = requireEl<HTMLElement>('pipe-notice');

  const editorSection = requireEl<HTMLElement>('pipe-editor-section');
  const editorTitle = requireEl<HTMLElement>('pipe-editor-title');
  const editorBadge = requireEl<HTMLElement>('pipe-editor-badge');
  const editorSub = requireEl<HTMLElement>('pipe-editor-sub');
  const cropImage = requireEl<HTMLImageElement>('pipe-crop-image');
  const aspectSelect = requireEl<HTMLSelectElement>('pipe-aspect');
  const cropBtn = requireEl<HTMLButtonElement>('pipe-crop-btn');
  const editorCloseBtn = requireEl<HTMLButtonElement>('pipe-editor-close-btn');

  const queueSection = requireEl<HTMLElement>('pipe-queue-section');
  const queueCount = requireEl<HTMLElement>('pipe-queue-count');
  const queueGrid = requireEl<HTMLElement>('pipe-queue-grid');
  const clearBtn = requireEl<HTMLButtonElement>('pipe-clear-btn');

  const step2Section = requireEl<HTMLElement>('pipe-step2-section');
  const maxWidthInput = requireEl<HTMLInputElement>('pipe-max-width');
  const maxHeightInput = requireEl<HTMLInputElement>('pipe-max-height');
  const autoAdjustInput = requireEl<HTMLInputElement>('pipe-auto-adjust');
  const step2Grid = requireEl<HTMLElement>('pipe-step2-grid');
  const resizeBtn = requireEl<HTMLButtonElement>('pipe-resize-btn');
  const resizeHint = requireEl<HTMLElement>('pipe-resize-hint');

  const downloadSection = requireEl<HTMLElement>('pipe-download-section');
  const customerNameInput = requireEl<HTMLInputElement>('pipe-customer-name');
  const summaryEl = requireEl<HTMLElement>('pipe-summary');
  const downloadHint = requireEl<HTMLElement>('pipe-download-hint');
  const zipBtn = requireEl<HTMLButtonElement>('pipe-zip-btn');
  const nextBtn = requireEl<HTMLButtonElement>('pipe-next-btn');

  let items: PipelineItem[] = [];
  let nextId = 1;
  let busy = false;
  let busyHint: string | null = null;
  let cropInProgress = false;
  let editorCropper: Cropper | null = null;
  let editorItemId: number | null = null;
  let editorLoadToken = 0;
  let lastRangeKey: string | null = null;
  let pipeMode: ResizeContentMode = 'general';

  const readRangeInput = () => ({
    minKb: minKbInput.value,
    maxKb: maxKbInput.value,
    maxWidth: maxWidthInput.value,
    maxHeight: maxHeightInput.value,
    autoAdjust: autoAdjustInput.checked,
    mode: pipeMode,
  });

  const rangeKeyOf = (options: RangeResizeOptions): string =>
    `${options.minBytes}:${options.maxBytes}:${options.mode ?? 'general'}`;

  const syncModeChips = () => {
    for (const chip of modeChips) {
      chip.classList.toggle('active', chip.dataset.pipeMode === pipeMode);
      chip.disabled = busy || cropInProgress;
    }
    if (pipeMode === 'signature') {
      modeHintEl.textContent =
        'Signature mode cleans grey/shadowed paper to white and darkens ink on new crops, keeps JPG quality at 78% or higher, and never auto-shrinks below 400 px. Re-crop already-cropped items to clean their paper too.';
      autoAdjustNoteEl.textContent =
        'Keeps JPG quality at 78% or higher and never shrinks below 400 px on the longest side — protects thin pen strokes. Impossible tiny targets show a clear message instead of a blurry file.';
    } else {
      modeHintEl.textContent =
        'General mode keeps JPG quality at 45% or higher and never auto-shrinks below 200 px on the longest side. Choose Signature mode for pen signatures on paper.';
      autoAdjustNoteEl.textContent =
        'Adjusts width and height proportionally to hit the KB range while keeping JPG quality at 45% or higher (never shrinks below 200 px longest side).';
    }
  };

  const showMessage = (text: string | null) => {
    messageEl.textContent = text ?? '';
    messageEl.hidden = !text;
  };

  const showWarning = (text: string | null) => {
    warningEl.textContent = text ?? '';
    warningEl.hidden = !text;
  };

  const setNotice = (text: string | null) => {
    noticeEl.textContent = text ?? '';
    noticeEl.hidden = !text;
  };

  const currentAspect = (): number => {
    const value = Number(aspectSelect.value);
    return Number.isFinite(value) && value > 0 ? value : NaN;
  };

  const getEditorItem = (): PipelineItem | undefined =>
    editorItemId === null ? undefined : items.find((entry) => entry.id === editorItemId);

  const destroyEditorCropper = () => {
    if (editorCropper) {
      editorCropper.destroy();
      editorCropper = null;
    }
    cropImage.removeAttribute('src');
  };

  const closeEditor = () => {
    editorLoadToken += 1;
    destroyEditorCropper();
    editorItemId = null;
    editorSection.hidden = true;
    updateUi();
  };

  const syncChips = () => {
    const minRaw = minKbInput.value.trim();
    const maxRaw = maxKbInput.value.trim();
    for (const chip of rangeChips) {
      const chipMin = chip.dataset.minKb === '0' ? minRaw === '0' || minRaw === '' : minRaw !== '' && Number(minRaw) === Number(chip.dataset.minKb);
      const active = chipMin && maxRaw !== '' && Number(maxRaw) === Number(chip.dataset.maxKb);
      chip.classList.toggle('active', active);
    }
  };

  const buildStep2Card = (item: PipelineItem) => {
    const el = createEl('article', 'custom-item');
    const head = createEl('div', 'custom-item-head');
    const name = createEl('h3', 'custom-item-name', item.fileName);
    name.title = item.fileName;
    const badge = createEl('span', 'badge badge-warn', 'Waiting for resize');
    head.append(name, badge);

    const thumbWrap = createEl('div', 'custom-thumb-wrap');
    const thumb = createEl('img', 'custom-thumb');
    thumb.alt = `Cropped preview of ${item.fileName}`;
    thumbWrap.append(thumb);

    const meta = createEl('div', 'custom-meta');
    const metaOut = createEl('p', 'custom-meta-out');
    const metaSub = createEl('p', 'custom-meta-sub');
    meta.append(metaOut, metaSub);

    const error = createEl('p', 'error');
    error.hidden = true;

    const actions = createEl('div', 'custom-item-actions');
    const download = createEl('button', 'btn btn-primary btn-small', 'Download JPG');
    download.type = 'button';
    download.addEventListener('click', () => {
      const out = item.result;
      if (out?.validation.pass && !item.processing) {
        triggerBlobDownload(out.blob, outputBaseName(item));
      }
    });
    const remove = createEl('button', 'btn btn-secondary btn-small', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${item.fileName}`);
    remove.addEventListener('click', () => removeItem(item.id));
    actions.append(download, remove);

    el.append(head, thumbWrap, meta, error, actions);
    item.step2El = el;
    item.s2Refs = { badge, thumb, metaOut, metaSub, error, download, remove };
  };

  const syncStep2Dom = () => {
    for (const item of items) {
      const belongs = item.stage === 'needs-resize' && item.snapshot !== null;
      if (belongs && !item.step2El) buildStep2Card(item);
      if (!belongs && item.step2El) {
        item.step2El.remove();
        item.step2El = null;
        item.s2Refs = null;
      }
    }
    const els = items
      .map((entry) => entry.step2El)
      .filter((el): el is HTMLElement => el !== null);
    const orderMatches =
      step2Grid.childElementCount === els.length &&
      els.every((el, index) => step2Grid.children[index] === el);
    if (!orderMatches) step2Grid.append(...els);
    step2Section.hidden = els.length === 0;
  };

  const renderStep2Item = (item: PipelineItem, options: RangeResizeOptions | null) => {
    const refs = item.s2Refs;
    const snap = item.snapshot;
    if (!refs || !snap) return;

    const desiredSrc =
      item.result && !item.resizeError ? item.result.previewUrl : snap.previewUrl;
    if (refs.thumb.getAttribute('src') !== desiredSrc) refs.thumb.src = desiredSrc;

    const targetText = options ? describeRange(options) : 'desired range';
    const cropLine = `Cropped: ${formatKbCompact(snap.bytes.length)} (${snap.width} × ${snap.height} px)`;

    if (item.processing) {
      setBadge(refs.badge, 'Resizing…', 'warn');
      refs.metaOut.textContent = 'Resizing cropped image…';
      refs.metaSub.textContent = `Targeting ${targetText}`;
    } else if (item.result?.validation.pass) {
      setBadge(refs.badge, 'Resized · Ready', 'good');
      refs.metaOut.textContent = `${formatKbCompact(item.result.bytes.length)} · ${item.result.width} × ${item.result.height} px`;
      const parts = [`Was ${formatKbCompact(snap.bytes.length)}`, `JPG quality ${Math.round(item.result.quality * 100)}%`];
      if (item.result.adjustedDimensions) parts.push('dimensions adjusted');
      refs.metaSub.textContent = parts.join(' · ');
    } else if (item.resizeError) {
      setBadge(refs.badge, 'Could not resize', 'bad');
      refs.metaOut.textContent = cropLine;
      refs.metaSub.textContent = `Target: ${targetText} — click Resize below to retry`;
    } else {
      setBadge(refs.badge, 'Needs resize', 'warn');
      refs.metaOut.textContent = cropLine;
      refs.metaSub.textContent = options
        ? `${outsideRangeReason(snap.bytes.length, options).replace(/^above|^below/, (m) => (m === 'above' ? 'Above' : 'Below'))} · Target: ${targetText}`
        : `Outside target range · Target: ${targetText}`;
    }

    const reason = item.processing ? null : item.resizeError;
    refs.error.textContent = reason ?? '';
    refs.error.hidden = !reason;

    const canDownload = Boolean(item.result?.validation.pass && !item.processing && !busy);
    refs.download.disabled = !canDownload;
    refs.download.hidden = !item.result || item.processing;
    refs.remove.disabled = busy || item.processing;
  };

  const renderQueueItem = (item: PipelineItem, options: RangeResizeOptions | null) => {
    const { qRefs: refs } = item;
    const desiredSrc = item.snapshot ? item.snapshot.previewUrl : item.prepared.src;
    if (refs.thumb.getAttribute('src') !== desiredSrc) refs.thumb.src = desiredSrc;

    const isInEditor = editorItemId === item.id;
    item.queueEl.classList.toggle('is-selected', isInEditor);
    item.queueEl.classList.toggle('needs-attention', item.stage === 'needs-resize' && !item.result?.validation.pass);

    if (item.processing) {
      setBadge(refs.badge, 'Resizing…', 'warn');
      refs.metaOut.textContent = 'Resizing…';
      refs.metaSub.textContent = 'Please wait';
    } else if (isInEditor) {
      setBadge(refs.badge, 'In crop box', 'warn');
      refs.metaOut.textContent = 'Editing this image above';
      refs.metaSub.textContent = item.snapshot
        ? `Previous crop: ${formatKbCompact(item.snapshot.bytes.length)}`
        : 'Adjust the crop box, then click Crop & check size';
    } else if (item.stage === 'not-cropped') {
      setBadge(refs.badge, 'Not cropped yet', 'neutral');
      refs.metaOut.textContent = 'Waiting for crop';
      refs.metaSub.textContent = `Original: ${item.prepared.width} × ${item.prepared.height} px · ${formatCompactSize(item.originalBytes)}`;
    } else if (item.stage === 'in-range' && item.snapshot) {
      setBadge(refs.badge, 'Already within range', 'good');
      refs.metaOut.textContent = `${formatKbCompact(item.snapshot.bytes.length)} · ${item.snapshot.width} × ${item.snapshot.height} px`;
      refs.metaSub.textContent = 'Within range — saved directly without re-compression';
    } else if (item.stage === 'needs-resize' && item.snapshot) {
      if (item.result?.validation.pass) {
        setBadge(refs.badge, 'Resized to range', 'good');
        refs.metaOut.textContent = `${formatKbCompact(item.snapshot.bytes.length)} → ${formatKbCompact(item.result.bytes.length)}`;
        refs.metaSub.textContent = `Final: ${item.result.width} × ${item.result.height} px · Ready to download`;
      } else {
        setBadge(refs.badge, 'Queued for resize', 'warn');
        refs.metaOut.textContent = `Cropped: ${formatKbCompact(item.snapshot.bytes.length)} · ${item.snapshot.width} × ${item.snapshot.height} px`;
        refs.metaSub.textContent = options
          ? `${outsideRangeReason(item.snapshot.bytes.length, options)} (${describeRange(options)}) — see Step 3 below`
          : 'Outside target range — see Step 3 below';
      }
    }

    const queueError = !item.processing && item.stage === 'needs-resize' && !item.result?.validation.pass
      ? item.resizeError
      : null;
    refs.error.textContent = queueError ?? '';
    refs.error.hidden = !queueError;

    refs.crop.hidden = isInEditor;
    refs.crop.textContent = item.stage === 'not-cropped' ? 'Crop' : 'Re-crop';
    refs.crop.className = item.stage === 'not-cropped' ? 'btn btn-primary btn-small' : 'btn btn-secondary btn-small';
    refs.crop.disabled = busy || cropInProgress || item.processing;

    const ready = getReadyOutput(item);
    refs.download.hidden = !ready || isInEditor;
    refs.download.disabled = !ready || item.processing || busy || cropInProgress;
    refs.remove.disabled = busy || cropInProgress || item.processing;
  };

  const updateUi = () => {
    syncChips();
    syncStep2Dom();

    const parsed = parseRangeResizeInput(readRangeInput());
    const options = parsed.ok ? parsed.options : null;

    if (!parsed.ok) {
      rangeHint.textContent = parsed.error;
      rangeHint.style.color = '#b42318';
    } else {
      rangeHint.textContent =
        options?.mode === 'signature'
          ? 'Signature mode: crops are cleaned to white paper with darker ink. In-range crops skip Step 3; others resize at 78%+ JPG quality and at least 400 px on the longest side.'
          : RANGE_HINT_DEFAULT;
      rangeHint.style.color = '';
    }

    queueSection.hidden = items.length === 0 && !busy;
    queueCount.textContent = busy && busyHint ? busyHint : `${items.length} of ${MAX_CUSTOM_IMAGES} images added`;
    pickBtn.disabled = busy || cropInProgress;
    fileInput.disabled = busy || cropInProgress;
    clearBtn.disabled = busy || cropInProgress;
    dropzone.setAttribute('aria-disabled', busy || cropInProgress ? 'true' : 'false');

    const step2Items = items.filter((entry) => entry.stage === 'needs-resize' && entry.snapshot);
    cropBtn.disabled = busy || cropInProgress || !editorCropper || !options;
    editorCloseBtn.disabled = busy || cropInProgress;

    aspectSelect.disabled = busy || cropInProgress;
    document.querySelectorAll<HTMLButtonElement>('#pipeline-panel [data-pipe-action]').forEach((btn) => {
      btn.disabled = busy || cropInProgress || !editorCropper;
    });

    for (const item of items) {
      renderQueueItem(item, options);
      renderStep2Item(item, options);
    }

    resizeBtn.disabled = busy || cropInProgress || step2Items.length === 0 || !options;
    resizeBtn.textContent =
      step2Items.length > 0
        ? `Resize ${step2Items.length} image${step2Items.length === 1 ? '' : 's'} into range`
        : 'Resize outside-range images';

    if (busy) {
      resizeHint.textContent = busyHint ?? 'Working…';
      resizeHint.style.color = '';
    } else if (step2Items.length === 0) {
      resizeHint.textContent = 'Nothing to resize here. Crops already inside the KB range skip Step 3.';
      resizeHint.style.color = '';
    } else {
      const done = step2Items.filter((entry) => entry.result?.validation.pass && !entry.processing).length;
      const remaining = step2Items.length - done;
      if (!options) {
        resizeHint.textContent = 'Fix the KB range in Step 1 above before resizing.';
        resizeHint.style.color = '#b42318';
      } else if (remaining === 0) {
        resizeHint.textContent = `All ${done} image${done === 1 ? ' is' : 's are'} resized and inside ${describeRange(options)}.`;
        resizeHint.style.color = '#15803d';
      } else if (done === 0) {
        resizeHint.textContent = `${remaining} image${remaining === 1 ? '' : 's'} to resize into ${describeRange(options)}.`;
        resizeHint.style.color = '';
      } else {
        resizeHint.textContent = `${done} resized · ${remaining} still outside range — click Resize to retry the remaining.`;
        resizeHint.style.color = '#b45309';
      }
    }

    downloadSection.hidden = items.length === 0;
    const inRangeCount = items.filter((entry) => entry.stage === 'in-range').length;
    const resizedCount = items.filter((entry) => entry.stage === 'needs-resize' && entry.result?.validation.pass).length;
    const notCroppedCount = items.filter((entry) => entry.stage === 'not-cropped').length;
    const waitingCount = step2Items.length - resizedCount;
    const readyItems = items.filter((entry) => getReadyOutput(entry) !== null);

    const summaryParts: string[] = [];
    if (inRangeCount > 0) summaryParts.push(`${inRangeCount} already within range`);
    if (resizedCount > 0) summaryParts.push(`${resizedCount} resized`);
    if (waitingCount > 0) summaryParts.push(`${waitingCount} waiting for resize`);
    if (notCroppedCount > 0) summaryParts.push(`${notCroppedCount} not cropped yet`);
    summaryEl.textContent = summaryParts.length > 0 ? summaryParts.join(' · ') : 'No images ready yet';

    const unreadyCount = items.length - readyItems.length;
    zipBtn.disabled = busy || cropInProgress || readyItems.length === 0;
    zipBtn.textContent =
      readyItems.length > 0
        ? `Download ${readyItems.length} JPG${readyItems.length === 1 ? '' : 's'} (ZIP)`
        : 'Download all JPGs (ZIP)';

    if (readyItems.length === 0) {
      downloadHint.textContent = 'Crop images above to produce JPGs. “Already within range” crops are ready immediately.';
      downloadHint.style.color = '';
    } else if (unreadyCount > 0) {
      downloadHint.textContent = `The ZIP will include the ${readyItems.length} ready JPG${readyItems.length === 1 ? '' : 's'} only — ${unreadyCount} other image${unreadyCount === 1 ? ' is' : 's are'} not ready yet.`;
      downloadHint.style.color = '#b45309';
    } else {
      downloadHint.textContent = `All ${readyItems.length} image${readyItems.length === 1 ? ' is' : 's are'} ready. Download as one ZIP or individually from the cards above.`;
      downloadHint.style.color = '#15803d';
    }
  };

  const removeItem = (id: number) => {
    if (busy || cropInProgress) return;
    const index = items.findIndex((entry) => entry.id === id);
    if (index === -1 || items[index].processing) return;
    const item = items[index];
    if (editorItemId === item.id) closeEditor();
    revokeItemOutputs(item);
    item.prepared.cleanup();
    item.queueEl.remove();
    item.step2El?.remove();
    items.splice(index, 1);
    updateUi();
  };

  const disposeAll = () => {
    closeEditor();
    for (const item of items) {
      revokeItemOutputs(item);
      item.prepared.cleanup();
      item.queueEl.remove();
      item.step2El?.remove();
    }
    items = [];
    queueGrid.replaceChildren();
    step2Grid.replaceChildren();
    showMessage(null);
    showWarning(null);
    setNotice(null);
  };

  const buildQueueCard = (file: File, prepared: PreparedImage): PipelineItem => {
    const el = createEl('article', 'custom-item');
    const head = createEl('div', 'custom-item-head');
    const name = createEl('h3', 'custom-item-name', file.name);
    name.title = file.name;
    const badge = createEl('span', 'badge badge-neutral', 'Not cropped yet');
    head.append(name, badge);

    const thumbWrap = createEl('div', 'custom-thumb-wrap');
    const thumb = createEl('img', 'custom-thumb');
    thumb.alt = `Preview of ${file.name}`;
    thumb.src = prepared.src;
    thumbWrap.append(thumb);

    const meta = createEl('div', 'custom-meta');
    const metaOut = createEl('p', 'custom-meta-out', 'Waiting for crop');
    const metaSub = createEl('p', 'custom-meta-sub');
    meta.append(metaOut, metaSub);

    const error = createEl('p', 'error');
    error.hidden = true;

    const actions = createEl('div', 'custom-item-actions wrap');
    const crop = createEl('button', 'btn btn-primary btn-small', 'Crop');
    crop.type = 'button';
    const download = createEl('button', 'btn btn-primary btn-small', 'Download JPG');
    download.type = 'button';
    download.hidden = true;
    const remove = createEl('button', 'btn btn-secondary btn-small', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${file.name}`);
    actions.append(crop, download, remove);

    el.append(head, thumbWrap, meta, error, actions);

    const item: PipelineItem = {
      id: nextId++,
      fileName: file.name,
      originalBytes: file.size,
      prepared,
      stage: 'not-cropped',
      lastCropData: null,
      snapshot: null,
      cropImageEl: null,
      result: null,
      resizeError: null,
      processing: false,
      queueEl: el,
      qRefs: { badge, thumb, metaOut, metaSub, error, crop, download, remove },
      step2El: null,
      s2Refs: null,
    };

    crop.addEventListener('click', () => void openInEditor(item));
    download.addEventListener('click', () => {
      const ready = getReadyOutput(item);
      if (ready) triggerBlobDownload(ready.blob, outputBaseName(item));
    });
    remove.addEventListener('click', () => removeItem(item.id));

    queueGrid.append(el);
    return item;
  };

  const openInEditor = async (item: PipelineItem): Promise<void> => {
    if (busy || cropInProgress || !items.includes(item)) return;
    const token = ++editorLoadToken;
    destroyEditorCropper();
    editorItemId = item.id;
    showMessage(null);

    editorSection.hidden = false;
    editorTitle.textContent = item.fileName;
    setBadge(editorBadge, 'In crop box', 'warn');
    const parts = [`Original: ${item.prepared.width} × ${item.prepared.height} px`];
    if (item.snapshot) parts.push(`Previous crop: ${formatKbCompact(item.snapshot.bytes.length)}`);
    parts.push('Drag the box to frame, then click Crop & check size.');
    editorSub.textContent = parts.join(' · ');
    updateUi();

    try {
      await new Promise<void>((resolve, reject) => {
        const onLoad = () => {
          cleanup();
          resolve();
        };
        const onError = () => {
          cleanup();
          reject(new Error('The image could not be loaded into the crop box.'));
        };
        const cleanup = () => {
          cropImage.removeEventListener('load', onLoad);
          cropImage.removeEventListener('error', onError);
        };
        cropImage.addEventListener('load', onLoad);
        cropImage.addEventListener('error', onError);
        cropImage.src = item.prepared.src;
        if (cropImage.complete && cropImage.naturalWidth > 0) {
          cleanup();
          resolve();
        }
      });
    } catch (error) {
      if (token === editorLoadToken) {
        closeEditor();
        showMessage(error instanceof Error ? error.message : 'Could not open this image for cropping.');
      }
      return;
    }

    if (token !== editorLoadToken || editorItemId !== item.id || !items.includes(item)) return;

    editorCropper = new Cropper(cropImage, {
      aspectRatio: currentAspect(),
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
    });

    if (item.lastCropData) {
      const saved = item.lastCropData;
      try {
        if (saved.rotate) editorCropper.rotateTo(saved.rotate);
        editorCropper.setData({ x: saved.x, y: saved.y, width: saved.width, height: saved.height });
      } catch {
      }
    }

    updateUi();
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    editorSection.scrollIntoView({ block: 'nearest' });
  };

  const cropCurrent = async () => {
    const item = getEditorItem();
    const cropper = editorCropper;
    if (!item || !cropper || busy || cropInProgress) return;

    const parsed = parseRangeResizeInput(readRangeInput());
    if (!parsed.ok) {
      showMessage(parsed.error);
      updateUi();
      return;
    }
    const options = parsed.options;
    showMessage(null);
    cropInProgress = true;
    updateUi();

    let allCropsDone = false;
    try {
      const cropData = cropper.getData();
      const canvas = cropper.getCroppedCanvas({
        fillColor: '#ffffff',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        maxWidth: 8192,
        maxHeight: 8192,
      });
      if (!canvas || canvas.width < 2 || canvas.height < 2) {
        throw new Error('Crop area is too small. Please drag a larger crop box.');
      }

      const snapshot = await snapshotCroppedCanvas(canvas, options.mode === 'signature');
      revokeItemOutputs(item);
      item.lastCropData = cropData;
      item.snapshot = snapshot;
      try {
        item.cropImageEl = await loadDrawableImage(snapshot.previewUrl);
      } catch {
        item.cropImageEl = null;
      }

      const inRange = isWithinByteRange(snapshot.bytes.length, options.minBytes, options.maxBytes);
      item.stage = inRange ? 'in-range' : 'needs-resize';
      lastRangeKey = rangeKeyOf(options);

      const sizeText = `${formatKbCompact(snapshot.bytes.length)} (${snapshot.width} × ${snapshot.height} px)`;
      let message: string;
      if (inRange) {
        message = `Already within range: ${item.fileName} cropped to ${sizeText} — inside ${describeRange(options)}, so it skipped resizing (Step 3) and is ready to download.`;
      } else {
        message = `${item.fileName} cropped to ${sizeText} — ${outsideRangeReason(snapshot.bytes.length, options)}, so it was added to Step 3 for resizing.`;
      }

      cropInProgress = false;
      closeEditor();
      const nextUncropped = items.find((entry) => entry.stage === 'not-cropped');
      if (nextUncropped) {
        message += ' Next uncropped image opened in the crop box.';
        setNotice(message);
        await openInEditor(nextUncropped);
      } else {
        allCropsDone = true;
        const needsResize = items.some((entry) => entry.stage === 'needs-resize');
        message += needsResize
          ? ' Continue to Step 3 below to resize the images outside range.'
          : ' All crops are already within range — continue to Step 4 below to download.';
        setNotice(message);
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not crop this image. Please try again.');
    } finally {
      cropInProgress = false;
      updateUi();
    }

    if (allCropsDone) {
      const nextSection = !step2Section.hidden ? step2Section : downloadSection;
      requestAnimationFrame(() => nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const addFiles = async (incoming: File[]) => {
    if (busy || cropInProgress || incoming.length === 0) return;
    showMessage(null);
    showWarning(null);
    setNotice(null);

    const warnings: string[] = [];
    const supported = incoming.filter((file) => !getUnsupportedFileMessage(file));
    const unsupportedCount = incoming.length - supported.length;
    if (unsupportedCount > 0) {
      warnings.push(`${unsupportedCount} unsupported file${unsupportedCount === 1 ? '' : 's'} skipped — JPG and PNG only.`);
    }

    const slots = MAX_CUSTOM_IMAGES - items.length;
    if (slots <= 0) {
      showWarning(warnings.length > 0 ? warnings.join(' ') : null);
      showMessage(`You already have ${MAX_CUSTOM_IMAGES} images. Remove some or click Clear all first.`);
      return;
    }

    const batch = supported.slice(0, slots);
    if (supported.length > slots) {
      warnings.push(`Limit is ${MAX_CUSTOM_IMAGES} images — skipped ${supported.length - slots} extra file${supported.length - slots === 1 ? '' : 's'}.`);
    }

    busy = true;
    let failedToLoad = 0;

    for (let i = 0; i < batch.length; i += 1) {
      busyHint = `Loading image ${i + 1} of ${batch.length}…`;
      updateUi();
      const file = batch[i];
      let prepared: PreparedImage | null = null;
      try {
        prepared = await prepareImageForCropper(file);
        const item = buildQueueCard(file, prepared);
        items.push(item);
      } catch {
        failedToLoad += 1;
        prepared?.cleanup();
      }
      updateUi();
    }

    if (failedToLoad > 0) {
      warnings.push(`${failedToLoad} image${failedToLoad === 1 ? '' : 's'} could not be opened and ${failedToLoad === 1 ? 'was' : 'were'} skipped.`);
    }

    busy = false;
    busyHint = null;
    showWarning(warnings.length > 0 ? warnings.join(' ') : null);
    updateUi();

    if (!editorItemId) {
      const firstUncropped = items.find((entry) => entry.stage === 'not-cropped');
      if (firstUncropped) await openInEditor(firstUncropped);
    }
  };

  const resizeStep2 = async () => {
    if (busy || cropInProgress) return;
    const parsed = parseRangeResizeInput(readRangeInput());
    if (!parsed.ok) {
      showMessage(parsed.error);
      updateUi();
      return;
    }
    const options = parsed.options;
    const targets = items.filter((entry) => entry.stage === 'needs-resize' && entry.snapshot !== null);
    if (targets.length === 0) return;

    showMessage(null);
    setNotice(null);
    busy = true;

    for (let i = 0; i < targets.length; i += 1) {
      const item = targets[i];
      item.processing = true;
      item.resizeError = null;
      busyHint = `Resizing image ${i + 1} of ${targets.length}…`;
      updateUi();

      try {
        const snap = item.snapshot!;
        if (!item.cropImageEl) item.cropImageEl = await loadDrawableImage(snap.previewUrl);
        const processed = await processRangeImage(item.cropImageEl, snap.width, snap.height, options);
        if (item.result) URL.revokeObjectURL(item.result.previewUrl);
        item.result = processed;
        item.resizeError = processed.validation.pass
          ? null
          : processed.validation.reason ?? `Result is still outside ${describeRange(options)}.`;
      } catch (error) {
        if (item.result) URL.revokeObjectURL(item.result.previewUrl);
        item.result = null;
        item.resizeError = error instanceof Error ? error.message : 'Could not resize this image.';
      } finally {
        item.processing = false;
        updateUi();
      }
    }

    busy = false;
    busyHint = null;
    updateUi();
    if (!downloadSection.hidden) {
      downloadSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const downloadZip = async () => {
    if (busy || cropInProgress) return;
    const entries = items
      .map((item) => ({ item, ready: getReadyOutput(item) }))
      .filter((entry): entry is { item: PipelineItem; ready: { bytes: Uint8Array; blob: Blob } } => entry.ready !== null);
    if (entries.length === 0) return;

    zipBtn.disabled = true;
    try {
      const zip = new JSZip();
      const names = makeUniqueFilenames(entries.map((entry) => outputBaseName(entry.item)));
      entries.forEach((entry, index) => {
        zip.file(names[index], entry.ready.bytes, { compression: 'STORE' });
      });
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      const customer = customerNameInput.value.trim();
      const zipName = customer ? `${safeCustomerName(customer)}.zip` : 'cropped_images.zip';
      triggerBlobDownload(blob, zipName);
    } finally {
      updateUi();
    }
  };

  const reevaluateRange = () => {
    const parsed = parseRangeResizeInput(readRangeInput());
    if (parsed.ok) {
      const key = rangeKeyOf(parsed.options);
      if (key !== lastRangeKey) {
        lastRangeKey = key;
        for (const item of items) {
          if (!item.snapshot) continue;
          const inRange = isWithinByteRange(item.snapshot.bytes.length, parsed.options.minBytes, parsed.options.maxBytes);
          item.stage = inRange ? 'in-range' : 'needs-resize';
          if (item.result) {
            URL.revokeObjectURL(item.result.previewUrl);
            item.result = null;
          }
          item.resizeError = null;
        }
      }
    }
    showMessage(null);
    updateUi();
  };

  const clearResizeResults = () => {
    for (const item of items) {
      if (item.result) {
        URL.revokeObjectURL(item.result.previewUrl);
        item.result = null;
      }
      item.resizeError = null;
    }
    updateUi();
  };

  for (const chip of rangeChips) {
    chip.addEventListener('click', () => {
      if (busy || cropInProgress) return;
      minKbInput.value = chip.dataset.minKb ?? '0';
      maxKbInput.value = chip.dataset.maxKb ?? '';
      reevaluateRange();
    });
  }

  for (const control of [minKbInput, maxKbInput]) {
    control.addEventListener('input', reevaluateRange);
    control.addEventListener('change', reevaluateRange);
  }

  for (const control of [maxWidthInput, maxHeightInput]) {
    control.addEventListener('change', clearResizeResults);
  }
  autoAdjustInput.addEventListener('change', clearResizeResults);

  for (const chip of modeChips) {
    chip.addEventListener('click', () => {
      if (busy || cropInProgress) return;
      pipeMode = chip.dataset.pipeMode === 'signature' ? 'signature' : 'general';
      syncModeChips();
      const hadSnapshots = items.some((item) => item.snapshot !== null);
      reevaluateRange();
      if (pipeMode === 'signature' && hadSnapshots) {
        setNotice(
          'Switched to Signature mode: Step 3 resizing now uses white-paper cleanup, 78%+ JPG quality, and a 400 px minimum side. Re-crop items so “Already within range” crops also get paper cleanup.'
        );
      } else {
        setNotice(null);
      }
    });
  }

  aspectSelect.addEventListener('change', () => {
    editorCropper?.setAspectRatio(currentAspect());
  });

  document.querySelectorAll<HTMLButtonElement>('#pipeline-panel [data-pipe-action]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!editorCropper || busy || cropInProgress) return;
      switch (button.dataset.pipeAction) {
        case 'rotate-left':
          editorCropper.rotate(-90);
          break;
        case 'rotate-right':
          editorCropper.rotate(90);
          break;
        case 'zoom-in':
          editorCropper.zoom(0.1);
          break;
        case 'zoom-out':
          editorCropper.zoom(-0.1);
          break;
        case 'reset':
          editorCropper.reset();
          break;
      }
    });
  });

  cropBtn.addEventListener('click', () => void cropCurrent());
  editorCloseBtn.addEventListener('click', () => {
    if (!busy && !cropInProgress) closeEditor();
  });

  pickBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!busy && !cropInProgress) fileInput.click();
  });

  dropzone.addEventListener('click', (event) => {
    if (busy || cropInProgress) return;
    if (!(event.target as HTMLElement).closest('button')) fileInput.click();
  });

  dropzone.addEventListener('keydown', (event) => {
    if (busy || cropInProgress) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', () => {
    void addFiles(Array.from(fileInput.files ?? []));
    fileInput.value = '';
  });

  for (const eventName of ['dragenter', 'dragover']) {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      if (!busy && !cropInProgress) dropzone.classList.add('drag-over');
    });
  }
  for (const eventName of ['dragleave', 'dragend']) {
    dropzone.addEventListener(eventName, () => dropzone.classList.remove('drag-over'));
  }
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('drag-over');
    if (!busy && !cropInProgress) void addFiles(Array.from(event.dataTransfer?.files ?? []));
  });

  resizeBtn.addEventListener('click', () => void resizeStep2());
  zipBtn.addEventListener('click', () => void downloadZip());
  clearBtn.addEventListener('click', () => {
    if (busy || cropInProgress) return;
    disposeAll();
    updateUi();
  });
  nextBtn.addEventListener('click', () => {
    if (busy || cropInProgress) return;
    disposeAll();
    customerNameInput.value = '';
    updateUi();
  });

  const initial = parseRangeResizeInput(readRangeInput());
  lastRangeKey = initial.ok ? rangeKeyOf(initial.options) : null;
  syncModeChips();
  updateUi();
}
