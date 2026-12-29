import JSZip from 'jszip';
import { MAX_CUSTOM_IMAGES } from './config';
import {
  parseCustomResizeInput,
  type CustomResizeInput,
  type CustomResizeOptions,
  type ResizeContentMode,
} from './lib/customResize';
import { getUnsupportedFileMessage, prepareImageForCropper, type PreparedImage } from './lib/imageInput';
import { buildCustomFilename, buildCustomZipFilename, makeUniqueFilenames } from './lib/naming';
import { processCustomImage, type CustomProcessedAsset } from './lib/processImage';
import { CUSTOM_QUICK_PRESETS } from './profiles';

interface CustomItemRefs {
  badge: HTMLElement;
  thumb: HTMLImageElement;
  metaOut: HTMLElement;
  metaSub: HTMLElement;
  error: HTMLElement;
  download: HTMLButtonElement;
  remove: HTMLButtonElement;
}

interface CustomItem {
  id: number;
  file: File;
  prepared: PreparedImage;
  image: HTMLImageElement;
  result: CustomProcessedAsset | null;
  error: string | null;
  processing: boolean;
  el: HTMLElement;
  refs: CustomItemRefs;
}

type Tone = 'neutral' | 'good' | 'bad' | 'warn';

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

function formatKbBytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB (${bytes.toLocaleString('en-IN')} bytes)`;
}

function formatCompactSize(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(2)} MB` : `${(bytes / 1000).toFixed(1)} KB`;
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

export function initCustomResizeUI(): void {
  const targetKbInput = requireEl<HTMLInputElement>('custom-target-kb');
  const desiredWidthInput = requireEl<HTMLInputElement>('custom-desired-width');
  const desiredHeightInput = requireEl<HTMLInputElement>('custom-desired-height');
  const autoShrinkInput = requireEl<HTMLInputElement>('custom-auto-shrink');
  const dropzone = requireEl<HTMLElement>('custom-dropzone');
  const pickBtn = requireEl<HTMLButtonElement>('custom-pick-btn');
  const fileInput = requireEl<HTMLInputElement>('custom-file-input');
  const messageEl = requireEl<HTMLElement>('custom-message');
  const warningEl = requireEl<HTMLElement>('custom-warning');
  const listSection = requireEl<HTMLElement>('custom-list-section');
  const countEl = requireEl<HTMLElement>('custom-count');
  const grid = requireEl<HTMLElement>('custom-grid');
  const clearBtn = requireEl<HTMLButtonElement>('custom-clear-btn');
  const processBtn = requireEl<HTMLButtonElement>('custom-process-btn');
  const hintEl = requireEl<HTMLElement>('custom-hint');
  const zipBtn = requireEl<HTMLButtonElement>('custom-zip-btn');
  const chips = Array.from(document.querySelectorAll<HTMLButtonElement>('.chip[data-kb]'));
  const modeChips = Array.from(document.querySelectorAll<HTMLButtonElement>('.chip[data-resize-mode]'));
  const modeHintEl = requireEl<HTMLElement>('custom-mode-hint');
  const autoShrinkNoteEl = requireEl<HTMLElement>('custom-auto-shrink-note');
  const quickPresetSelect = requireEl<HTMLSelectElement>('custom-doc-preset');
  const sizeSummaryEl = requireEl<HTMLElement>('custom-size-summary');
  const advancedDetails = requireEl<HTMLDetailsElement>('custom-advanced-details');

  for (const preset of CUSTOM_QUICK_PRESETS) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.label;
    quickPresetSelect.append(option);
  }

  let items: CustomItem[] = [];
  let nextId = 1;
  let busy = false;
  let busyHint: string | null = null;
  let lastRunSignature: string | null = null;
  let resizeMode: ResizeContentMode = 'general';

  const showMessage = (text: string | null) => {
    messageEl.textContent = text ?? '';
    messageEl.hidden = !text;
  };

  const showWarning = (text: string | null) => {
    warningEl.textContent = text ?? '';
    warningEl.hidden = !text;
  };

  const readInput = (): CustomResizeInput => ({
    targetKb: targetKbInput.value,
    desiredWidth: desiredWidthInput.value,
    desiredHeight: desiredHeightInput.value,
    autoShrink: autoShrinkInput.checked,
    mode: resizeMode,
  });

  const describeTarget = (options: CustomResizeOptions | null): string => {
    if (!options) return 'Check target settings';
    const parts: string[] = [];
    if (options.targetKB !== null) parts.push(`${options.targetKB} KB`);
    if (options.maxWidth !== null || options.maxHeight !== null) {
      parts.push(`${options.maxWidth ?? 'auto'} × ${options.maxHeight ?? 'auto'} px max`);
    }
    return parts.join(' · ');
  };

  const syncChips = () => {
    const current = targetKbInput.value.trim();
    for (const chip of chips) {
      chip.classList.toggle('active', chip.dataset.kb === current);
    }
  };

  const syncModeChips = () => {
    for (const chip of modeChips) {
      chip.classList.toggle('active', chip.dataset.resizeMode === resizeMode);
      chip.disabled = busy;
    }
    if (resizeMode === 'signature') {
      modeHintEl.textContent =
        'Signature mode cleans grey/shadowed paper to white, darkens ink, keeps JPG quality at 78% or higher, and never auto-shrinks below 400 px. Typical signature targets: 20–100 KB (IBPS: 10–20 KB).';
      autoShrinkNoteEl.textContent =
        'Only shrinks pixels when 78%+ quality cannot fit the target KB — never below 400 px on the longest side.';
    } else {
      modeHintEl.textContent =
        'Photo mode keeps JPG quality at 45% or higher and never auto-shrinks below 200 px on the longest side.';
      autoShrinkNoteEl.textContent =
        'Shrinks pixels proportionally within a readable limit (never below 200 px longest side for photos, 400 px for signatures).';
    }
  };

  const currentSignature = (): string | null => {
    const parsed = parseCustomResizeInput(readInput());
    return parsed.ok ? JSON.stringify(parsed.options) : null;
  };

  const renderItem = (item: CustomItem) => {
    const { refs } = item;
    const desiredSrc = item.result ? item.result.previewUrl : item.prepared.src;
    if (refs.thumb.getAttribute('src') !== desiredSrc) refs.thumb.src = desiredSrc;

    if (item.processing) {
      setBadge(refs.badge, 'Resizing…', 'warn');
      refs.metaOut.textContent = 'Resizing image…';
      refs.metaSub.textContent = 'Finding the best JPG quality';
    } else if (item.error || (item.result && !item.result.validation.pass)) {
      setBadge(refs.badge, 'Failed', 'bad');
      refs.metaOut.textContent = 'Could not meet target';
      refs.metaSub.textContent = 'Adjust target size and try again';
    } else if (item.result) {
      setBadge(refs.badge, 'Done', 'good');
      refs.metaOut.textContent = `${item.result.width} × ${item.result.height} px · ${formatKbBytes(item.result.bytes.length)}`;
      const details: string[] = [`JPG quality ${Math.round(item.result.quality * 100)}%`];
      if (item.result.autoShrunk) details.push('dimensions adjusted to fit');
      refs.metaSub.textContent = details.join(' · ');
    } else {
      setBadge(refs.badge, 'Ready', 'neutral');
      refs.metaOut.textContent = 'Not resized yet';
      const parsed = parseCustomResizeInput(readInput());
      refs.metaSub.textContent = `Target: ${describeTarget(parsed.ok ? parsed.options : null)}`;
    }

    const reason = item.error ?? item.result?.validation.reason ?? null;
    refs.error.textContent = reason ?? '';
    refs.error.hidden = !reason || item.processing;

    const canDownload = Boolean(item.result?.validation.pass && !item.processing && !busy);
    refs.download.hidden = !canDownload;
    refs.download.disabled = !canDownload;
    refs.remove.disabled = item.processing || busy;
  };

  const updateUi = () => {
    const count = items.length;
    listSection.hidden = count === 0;
    countEl.textContent = `${count} of ${MAX_CUSTOM_IMAGES} images added`;
    pickBtn.disabled = busy;
    fileInput.disabled = busy;
    clearBtn.disabled = busy;
    dropzone.setAttribute('aria-disabled', busy ? 'true' : 'false');

    const parsed = parseCustomResizeInput(readInput());
    processBtn.disabled = busy || count === 0 || !parsed.ok;

    const modeLabel = resizeMode === 'signature' ? 'Signature mode (clean paper, dark ink)' : 'Photo / general mode';
    const shrinkLabel = autoShrinkInput.checked ? 'auto-shrink on' : 'keep exact pixels (no auto-shrink)';
    sizeSummaryEl.textContent = parsed.ok
      ? `Target: ${describeTarget(parsed.options)} · ${modeLabel} · ${shrinkLabel}`
      : `Check settings: ${parsed.error}`;
    sizeSummaryEl.style.color = parsed.ok ? '' : '#b42318';

    const readyItems = items.filter((item) => item.result?.validation.pass && !item.processing);
    zipBtn.disabled = busy || readyItems.length === 0;
    zipBtn.textContent = readyItems.length > 0 ? `Download ZIP (${readyItems.length})` : 'Download ZIP';

    for (const item of items) renderItem(item);

    for (const chip of modeChips) chip.disabled = busy;
    quickPresetSelect.disabled = busy;

    if (busy) {
      hintEl.textContent = busyHint ?? 'Working…';
      hintEl.style.color = '';
      return;
    }

    if (count === 0) {
      hintEl.textContent = 'Add images in Step 1 above to continue.';
      hintEl.style.color = '';
    } else if (!parsed.ok) {
      hintEl.textContent = parsed.error;
      hintEl.style.color = '#b42318';
    } else {
      const signature = currentSignature();
      const anyProcessed = items.some((item) => item.result !== null);
      const isDirty = anyProcessed && lastRunSignature !== null && signature !== lastRunSignature;
      const failedCount = items.filter((item) => item.error || (item.result && !item.result.validation.pass)).length;

      if (isDirty) {
        hintEl.textContent = 'Settings changed — click Resize Images to apply the new size to all images.';
        hintEl.style.color = '#b45309';
      } else if (failedCount > 0 && anyProcessed) {
        hintEl.textContent = `${readyItems.length} of ${count} images met the target. Check the failed cards for reasons.`;
        hintEl.style.color = readyItems.length === 0 ? '#b42318' : '#b45309';
      } else if (readyItems.length === count) {
        hintEl.textContent = 'All images resized and verified. Download individually or as a ZIP.';
        hintEl.style.color = '#15803d';
      } else {
        hintEl.textContent = `Target: ${describeTarget(parsed.options)}. Click Resize Images to process.`;
        hintEl.style.color = '';
      }
    }
  };

  const disposeItem = (item: CustomItem) => {
    if (item.result) URL.revokeObjectURL(item.result.previewUrl);
    item.prepared.cleanup();
    item.el.remove();
  };

  const buildItemCard = (
    id: number,
    file: File,
    prepared: PreparedImage,
    image: HTMLImageElement,
  ): CustomItem => {
    const el = createEl('article', 'custom-item');
    const head = createEl('div', 'custom-item-head');
    const name = createEl('h3', 'custom-item-name', file.name);
    name.dataset.noTranslate = 'true';
    name.title = file.name;
    const badge = createEl('span', 'badge badge-neutral', 'Ready');
    head.append(name, badge);

    const thumbWrap = createEl('div', 'custom-thumb-wrap');
    const thumb = createEl('img', 'custom-thumb');
    thumb.alt = `Preview of ${file.name}`;
    thumb.src = prepared.src;
    thumbWrap.append(thumb);

    const meta = createEl('div', 'custom-meta');
    const metaOriginal = createEl(
      'p',
      'custom-meta-line',
      `Original: ${prepared.width} × ${prepared.height} px · ${formatCompactSize(file.size)}`,
    );
    const metaOut = createEl('p', 'custom-meta-out', 'Not resized yet');
    const metaSub = createEl('p', 'custom-meta-sub');
    meta.append(metaOriginal, metaOut, metaSub);

    const error = createEl('p', 'error');
    error.hidden = true;

    const actions = createEl('div', 'custom-item-actions');
    const download = createEl('button', 'btn btn-primary btn-small', 'Download JPG');
    download.type = 'button';
    download.dataset.downloadId = String(id);
    download.hidden = true;
    const remove = createEl('button', 'btn btn-secondary btn-small', 'Remove');
    remove.type = 'button';
    remove.dataset.removeId = String(id);
    remove.setAttribute('aria-label', `Remove ${file.name}`);
    actions.append(download, remove);

    el.append(head, thumbWrap, meta, error, actions);

    return {
      id,
      file,
      prepared,
      image,
      result: null,
      error: null,
      processing: false,
      el,
      refs: { badge, thumb, metaOut, metaSub, error, download, remove },
    };
  };

  const addFiles = async (incoming: File[]) => {
    if (busy || incoming.length === 0) return;
    showMessage(null);
    showWarning(null);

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
        const image = await loadDrawableImage(prepared.src);
        const item = buildItemCard(nextId++, file, prepared, image);
        items.push(item);
        grid.append(item.el);
      } catch (error) {
        failedToLoad += 1;
        prepared?.cleanup();
      }
      updateUi();
    }

    if (failedToLoad > 0) {
      warnings.push(`${failedToLoad} image${failedToLoad === 1 ? '' : 's'} could not be opened and ${failedToLoad === 1 ? 'was' : 'were'} skipped.`);
    }
    if (items.length > 0 && items.every((item) => item.result !== null)) {
      lastRunSignature = null;
    }

    busy = false;
    busyHint = null;
    showWarning(warnings.length > 0 ? warnings.join(' ') : null);
    updateUi();
  };

  const removeItem = (id: number) => {
    if (busy) return;
    const index = items.findIndex((item) => item.id === id);
    if (index === -1 || items[index].processing) return;
    disposeItem(items[index]);
    items.splice(index, 1);
    updateUi();
  };

  const clearAll = () => {
    if (busy) return;
    for (const item of items) disposeItem(item);
    items = [];
    grid.replaceChildren();
    lastRunSignature = null;
    showMessage(null);
    showWarning(null);
    updateUi();
  };

  const processAll = async () => {
    if (busy || items.length === 0) return;
    const parsed = parseCustomResizeInput(readInput());
    if (!parsed.ok) {
      showMessage(parsed.error);
      updateUi();
      return;
    }

    showMessage(null);
    busy = true;
    const options = parsed.options;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      item.processing = true;
      item.error = null;
      busyHint = `Resizing image ${i + 1} of ${items.length}…`;
      updateUi();

      try {
        const processed = await processCustomImage(
          item.image,
          item.prepared.width,
          item.prepared.height,
          options,
        );
        if (item.result) URL.revokeObjectURL(item.result.previewUrl);
        item.result = processed;
        item.error = processed.validation.pass ? null : processed.validation.reason;
      } catch (error) {
        if (item.result) URL.revokeObjectURL(item.result.previewUrl);
        item.result = null;
        item.error = error instanceof Error ? error.message : 'Could not resize this image.';
      } finally {
        item.processing = false;
        updateUi();
      }
    }

    lastRunSignature = JSON.stringify(options);
    busy = false;
    busyHint = null;
    updateUi();
  };

  const downloadZip = async () => {
    if (busy) return;
    const ready = items.filter((item) => item.result?.validation.pass && !item.processing);
    if (ready.length === 0) return;

    zipBtn.disabled = true;
    try {
      const zip = new JSZip();
      const names = makeUniqueFilenames(ready.map((item) => buildCustomFilename(item.file.name)));
      ready.forEach((item, index) => {
        zip.file(names[index], item.result!.bytes, { compression: 'STORE' });
      });
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      const zipName = buildCustomZipFilename(ready.length === 1 ? ready[0].file.name : undefined);
      triggerBlobDownload(blob, zipName);
    } finally {
      updateUi();
    }
  };

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      if (busy) return;
      targetKbInput.value = chip.dataset.kb ?? '';
      syncChips();
      showMessage(null);
      updateUi();
    });
  }

  for (const chip of modeChips) {
    chip.addEventListener('click', () => {
      if (busy) return;
      resizeMode = chip.dataset.resizeMode === 'signature' ? 'signature' : 'general';
      syncModeChips();
      showMessage(null);
      updateUi();
    });
  }

  for (const control of [targetKbInput, desiredWidthInput, desiredHeightInput, autoShrinkInput]) {
    const onChange = () => {
      syncChips();
      showMessage(null);
      updateUi();
    };
    control.addEventListener('input', onChange);
    control.addEventListener('change', onChange);
  }

  pickBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!busy) fileInput.click();
  });

  dropzone.addEventListener('click', (event) => {
    if (busy) return;
    if (!(event.target as HTMLElement).closest('button')) fileInput.click();
  });

  dropzone.addEventListener('keydown', (event) => {
    if (busy) return;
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
      if (!busy) dropzone.classList.add('drag-over');
    });
  }
  for (const eventName of ['dragleave', 'dragend']) {
    dropzone.addEventListener(eventName, () => dropzone.classList.remove('drag-over'));
  }
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('drag-over');
    if (busy) return;
    void addFiles(Array.from(event.dataTransfer?.files ?? []));
  });

  grid.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!target) return;
    if (target.dataset.removeId) {
      removeItem(Number(target.dataset.removeId));
      return;
    }
    if (target.dataset.downloadId) {
      const id = Number(target.dataset.downloadId);
      const item = items.find((entry) => entry.id === id);
      if (item?.result?.validation.pass) {
        triggerBlobDownload(item.result.blob, buildCustomFilename(item.file.name));
      }
    }
  });

  quickPresetSelect.addEventListener('change', () => {
    const preset = CUSTOM_QUICK_PRESETS.find((entry) => entry.id === quickPresetSelect.value);
    quickPresetSelect.value = '';
    if (!preset || busy) return;
    targetKbInput.value = preset.targetKb;
    desiredWidthInput.value = preset.maxWidth;
    desiredHeightInput.value = preset.maxHeight;
    autoShrinkInput.checked = true;
    resizeMode = preset.mode;
    if (preset.maxWidth || preset.maxHeight) advancedDetails.open = true;
    syncModeChips();
    syncChips();
    showMessage(null);
    updateUi();
  });

  processBtn.addEventListener('click', () => void processAll());
  zipBtn.addEventListener('click', () => void downloadZip());
  clearBtn.addEventListener('click', clearAll);

  syncChips();
  syncModeChips();
  updateUi();
}
