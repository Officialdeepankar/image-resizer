import { onLangChange, t } from './i18n';

export type TextScaleAction = 'down' | 'reset' | 'up';

export const TEXT_SCALE_STEPS = [0.9, 1, 1.1, 1.2, 1.3];
export const DEFAULT_TEXT_SCALE_INDEX = 1;

const SCALE_STORAGE_KEY = 'image-resizer:text-scale-index';
const TEXT_SIZE_SELECTOR = 'h1, h2, h3, h4, p, span, strong, em, small, label, button, a, li, th, td, summary, div, input, select, textarea';
const EXCLUDE_SCALE_SELECTOR = [
  '#topbar-controls',
  '.cropper-container',
  'canvas',
  'script',
  'style',
  'noscript',
  'option',
  'optgroup',
  '.mode-tab-icon',
  '.step-num',
].join(', ');
const STRUCTURAL_CHILD_SELECTOR = 'p, div, h1, h2, h3, h4, ul, ol, table, button, label, input, select, textarea, li';

export function clampTextScaleIndex(index: number): number {
  if (!Number.isFinite(index)) return DEFAULT_TEXT_SCALE_INDEX;
  return Math.min(TEXT_SCALE_STEPS.length - 1, Math.max(0, Math.round(index)));
}

export function stepTextScaleIndex(currentIndex: number, action: TextScaleAction): number {
  const index = clampTextScaleIndex(currentIndex);
  if (action === 'reset') return DEFAULT_TEXT_SCALE_INDEX;
  if (action === 'down') return clampTextScaleIndex(index - 1);
  return clampTextScaleIndex(index + 1);
}

export function getTextScaleForIndex(index: number): number {
  return TEXT_SCALE_STEPS[clampTextScaleIndex(index)];
}

export function scaleFontSizePx(basePx: number, scale: number): number {
  return Math.round(basePx * scale * 100) / 100;
}

function storageGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

let scaleIndex = -1;
let observer: MutationObserver | null = null;
let rafId: number | null = null;
const originalInlineFont = new Map<HTMLElement, string>();

function isScalableElement(el: HTMLElement): boolean {
  if (el.closest(EXCLUDE_SCALE_SELECTOR)) return false;
  if (el.tagName === 'INPUT') {
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'checkbox' || type === 'radio' || type === 'hidden' || type === 'file') return false;
  }
  const tag = el.tagName;
  if (tag === 'DIV' || tag === 'P' || tag === 'SPAN' || tag === 'LI' || tag === 'TD' || tag === 'TH' || tag === 'LABEL') {
    if (el.querySelector(STRUCTURAL_CHILD_SELECTOR)) return false;
  }
  if (!el.textContent || !el.textContent.trim()) {
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  }
  return true;
}

function restoreAll(): void {
  for (const [el, original] of originalInlineFont) {
    if (original) el.style.fontSize = original;
    else el.style.removeProperty('font-size');
  }
  originalInlineFont.clear();
}

function collectTargets(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const main = document.querySelector('main.app');
  if (!main) return [];
  const list: HTMLElement[] = [];
  main.querySelectorAll<HTMLElement>(TEXT_SIZE_SELECTOR).forEach((el) => {
    if (isScalableElement(el)) list.push(el);
  });
  return list;
}

function restoreTrackedUnscaled(): void {
  for (const [el, original] of originalInlineFont) {
    if (!el.isConnected) {
      originalInlineFont.delete(el);
      continue;
    }
    if (original) el.style.fontSize = original;
    else el.style.removeProperty('font-size');
  }
}

export function applyCurrentTextScale(): void {
  if (typeof document === 'undefined' || scaleIndex < 0) return;
  const scale = getTextScaleForIndex(scaleIndex);
  restoreTrackedUnscaled();
  if (scale === 1) {
    originalInlineFont.clear();
    return;
  }
  const targets = collectTargets();
  for (const el of targets) {
    if (!originalInlineFont.has(el)) originalInlineFont.set(el, el.style.fontSize);
  }
  const computed = targets.map((el) => parseFloat(window.getComputedStyle(el).fontSize));
  targets.forEach((el, i) => {
    const base = computed[i];
    if (Number.isFinite(base) && base > 0) {
      el.style.fontSize = `${scaleFontSizePx(base, scale)}px`;
    }
  });
}

function scheduleScale(): void {
  if (typeof window === 'undefined') return;
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    applyCurrentTextScale();
  });
}

function syncScaleObserver(): void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  const scale = getTextScaleForIndex(scaleIndex);
  if (scale === 1) {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    return;
  }
  if (!observer) {
    observer = new MutationObserver((mutations) => {
      if (mutations.some((m) => m.addedNodes.length > 0)) scheduleScale();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

function setScaleIndex(next: number): void {
  scaleIndex = clampTextScaleIndex(next);
  storageSet(SCALE_STORAGE_KEY, String(scaleIndex));
  applyCurrentTextScale();
  syncScaleObserver();
  syncTextSizeButtons();
}

function syncTextSizeButtons(): void {
  if (typeof document === 'undefined') return;
  const group = document.getElementById('text-size-group');
  if (group) {
    group.setAttribute('aria-label', t('Text size'));
    group.setAttribute('title', t('Text size'));
  }
  const labels: Record<TextScaleAction, string> = {
    down: t('Decrease text size'),
    reset: t('Reset text size'),
    up: t('Increase text size'),
  };
  document.querySelectorAll<HTMLButtonElement>('#text-size-group [data-text-scale]').forEach((btn) => {
    const action = btn.dataset.textScale as TextScaleAction;
    if (action !== 'down' && action !== 'reset' && action !== 'up') return;
    btn.title = labels[action];
    btn.setAttribute('aria-label', labels[action]);
    if (action === 'down') btn.disabled = scaleIndex <= 0;
    if (action === 'up') btn.disabled = scaleIndex >= TEXT_SCALE_STEPS.length - 1;
  });
}

let textSizeBound = false;

export function initTextSizeControls(): void {
  if (typeof document === 'undefined') return;
  if (scaleIndex < 0) {
    const stored = storageGet(SCALE_STORAGE_KEY);
    const parsed = stored === null ? NaN : Number.parseInt(stored, 10);
    scaleIndex = Number.isFinite(parsed) ? clampTextScaleIndex(parsed) : DEFAULT_TEXT_SCALE_INDEX;
  }
  applyCurrentTextScale();
  syncScaleObserver();
  syncTextSizeButtons();

  if (!textSizeBound) {
    textSizeBound = true;
    document.querySelectorAll<HTMLButtonElement>('#text-size-group [data-text-scale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.textScale as TextScaleAction;
        if (action !== 'down' && action !== 'reset' && action !== 'up') return;
        setScaleIndex(stepTextScaleIndex(scaleIndex, action));
      });
    });
    onLangChange(() => {
      applyCurrentTextScale();
      syncTextSizeButtons();
    });
  }
}

export function getTextScaleIndex(): number {
  if (scaleIndex < 0) {
    const stored = storageGet(SCALE_STORAGE_KEY);
    const parsed = stored === null ? NaN : Number.parseInt(stored, 10);
    return Number.isFinite(parsed) ? clampTextScaleIndex(parsed) : DEFAULT_TEXT_SCALE_INDEX;
  }
  return scaleIndex;
}

export function destroyTextSizeForTests(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  restoreAll();
  scaleIndex = -1;
  textSizeBound = false;
}
