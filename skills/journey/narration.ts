import { test } from '@playwright/test';

import type { Locator, Page } from '@playwright/test';

const NARRATION_BAR_ID = 'e2e-narration-bar';
const CURSOR_ID = 'e2e-recording-cursor';
const SPOTLIGHT_ID = 'e2e-spotlight-overlay';
const SPOTLIGHT_OPACITY = 0.20;
const SPOTLIGHT_PADDING_PX = 12;
const SPOTLIGHT_RADIUS_PX = 8;
const READING_PAUSE_MS = 2_000;
const LOOK_PAUSE_MS = 600;
const CLOSING_PAUSE_MS = 2_500;
const CASE_RESULT_PAUSE_MS = 10_000;
const RECORDING_SLOW_MO_MS = 350;
const KEYSTROKE_DELAY_MS = 120;
const ACTION_BADGE_ID = 'e2e-action-badge';
const ACTION_BADGE_OPACITY = 0.55;
const ACTION_BADGE_DURATION_MS = 2_000;
const ACTION_BADGE_PRE_NAV_MS = 1_000;

const isRecording = (): boolean => Boolean(process.env.E2E_VIDEO);

export const recordingSlowMo = isRecording() ? RECORDING_SLOW_MO_MS : 0;

const narrationByPage = new WeakMap<Page, string>();

const drawNarrationBar = ({ id, text }: { id: string; text: string }): void => {
  const existing = document.getElementById(id);
  const bar = existing ?? document.createElement('div');
  if (!existing) {
    bar.id = id;
    bar.dir = 'ltr';
    bar.setAttribute('aria-hidden', 'true');
    Object.assign(bar.style, {
      position: 'fixed',
      insetInline: '0',
      insetBlockStart: '0',
      zIndex: '2147483647',
      pointerEvents: 'none',
      padding: '8px 12px',
      background: 'rgba(11, 31, 58, 0.75)',
      color: '#ffffff',
      font: '600 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif',
      textAlign: 'center',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    });
    document.documentElement.appendChild(bar);
  }
  bar.textContent = text;
};

const installCursor = ({ id }: { id: string }): void => {
  const glide = 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)';
  const mount = (): void => {
    if (document.getElementById(id)) return;
    const cursor = document.createElement('div');
    cursor.id = id;
    cursor.dir = 'ltr';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML =
      '<svg width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg"><path d="M5 3 L5 23 L10.4 17.9 L14 26 L17.4 24.5 L13.8 16.6 L21.2 16.6 Z" fill="#ffffff" stroke="#111111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(cursor.style, {
      position: 'fixed',
      insetInlineStart: '0',
      insetBlockStart: '0',
      zIndex: '2147483647',
      pointerEvents: 'none',
      transform: `translate(${Math.round(innerWidth / 2)}px, ${Math.round(innerHeight / 2)}px)`,
      transition: glide,
      filter: 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.4))'
    });
    document.documentElement.appendChild(cursor);

    const moveTo = (x: number, y: number, instant: boolean): void => {
      cursor.style.transition = instant ? 'none' : glide;
      cursor.style.transform = `translate(${Math.round(x - 5)}px, ${Math.round(y - 3)}px)`;
    };

    const ripple = (x: number, y: number): void => {
      const ring = document.createElement('div');
      ring.dir = 'ltr';
      ring.setAttribute('aria-hidden', 'true');
      Object.assign(ring.style, {
        position: 'fixed',
        insetInlineStart: `${Math.round(x - 20)}px`,
        insetBlockStart: `${Math.round(y - 20)}px`,
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        border: '3px solid rgba(255, 196, 0, 0.95)',
        background: 'rgba(255, 196, 0, 0.25)',
        zIndex: '2147483646',
        pointerEvents: 'none'
      });
      document.documentElement.appendChild(ring);
      const animation = ring.animate(
        [
          { transform: 'scale(0.4)', opacity: 1 },
          { transform: 'scale(1.7)', opacity: 0 }
        ],
        { duration: 650, easing: 'ease-out' }
      );
      animation.onfinish = () => ring.remove();
    };

    const centreOfTarget = (target: EventTarget | null): { x: number; y: number } | null => {
      if (!(target instanceof Element)) return null;
      const rect = target.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };

    const listen = { capture: true, passive: true };
    let pressed = false;
    addEventListener('pointermove', event => moveTo(event.clientX, event.clientY, pressed), listen);
    addEventListener(
      'pointerdown',
      event => {
        pressed = true;
        moveTo(event.clientX, event.clientY, false);
        ripple(event.clientX, event.clientY);
      },
      listen
    );
    addEventListener('pointerup', () => {
      pressed = false;
    }, listen);
    addEventListener(
      'touchstart',
      event => {
        const touch = event.touches[0];
        if (!touch) return;
        moveTo(touch.clientX, touch.clientY, false);
        ripple(touch.clientX, touch.clientY);
      },
      listen
    );
    addEventListener(
      'click',
      event => {
        if (event.detail !== 0) return;
        const point = centreOfTarget(event.target);
        if (!point) return;
        moveTo(point.x, point.y, false);
        ripple(point.x, point.y);
      },
      listen
    );
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
    return;
  }
  mount();
};

const setOverlaysVisible = ({ ids, visible }: { ids: string[]; visible: boolean }): void => {
  for (const id of ids) {
    const overlay = document.getElementById(id);
    if (overlay) overlay.style.visibility = visible ? 'visible' : 'hidden';
  }
};

const redraw = async (page: Page): Promise<void> => {
  await page
    .evaluate(drawNarrationBar, {
      id: NARRATION_BAR_ID,
      text: narrationByPage.get(page) ?? ''
    })
    .catch(() => undefined);
};

const cursorShownOn = new WeakSet<Page>();

export const showRecordingCursor = async (page: Page): Promise<void> => {
  if (!isRecording() || cursorShownOn.has(page)) return;
  cursorShownOn.add(page);
  await page.addInitScript(installCursor, { id: CURSOR_ID });
  await page.evaluate(installCursor, { id: CURSOR_ID }).catch(() => undefined);
};

const startRecordingOverlays = async (page: Page): Promise<void> => {
  page.on('domcontentloaded', () => {
    void redraw(page);
  });
  await showRecordingCursor(page);
};

export const narrate = async (page: Page, text: string): Promise<void> => {
  if (!isRecording()) return;
  if (!narrationByPage.has(page)) await startRecordingOverlays(page);
  narrationByPage.set(page, text);
  await redraw(page);
  await page.waitForTimeout(READING_PAUSE_MS);
};

export const lookAt = async (target: Locator): Promise<void> => {
  if (!isRecording()) return;
  await target.scrollIntoViewIfNeeded().catch(() => undefined);
  await target.hover({ force: true }).catch(() => undefined);
  await target.page().waitForTimeout(LOOK_PAUSE_MS);
};

export const typeLikeAPerson = async (
  field: Locator,
  text: string
): Promise<void> => {
  if (!isRecording()) {
    await field.fill(text);
    return;
  }
  await field.click();
  await field.pressSequentially(text, { delay: KEYSTROKE_DELAY_MS });
};

export const captureSlideBackdrop = async (page: Page): Promise<void> => {
  if (!isRecording()) return;
  const overlays = [NARRATION_BAR_ID, CURSOR_ID];
  const path = test.info().outputPath('backdrop.png');
  await page.evaluate(setOverlaysVisible, { ids: overlays, visible: false });
  await page.screenshot({ path });
  await page.evaluate(setOverlaysVisible, { ids: overlays, visible: true });
  await test.info().attach('backdrop', { path, contentType: 'image/png' });
};

export const holdLastFrame = async (page: Page): Promise<void> => {
  if (!isRecording()) return;
  await page.waitForTimeout(CLOSING_PAUSE_MS);
};

export const holdCaseResult = async (page: Page): Promise<void> => {
  if (!isRecording()) return;
  await page.waitForTimeout(CASE_RESULT_PAUSE_MS);
};

const drawSpotlight = (
  { id, rect, opacity, padding, radius }:
  { id: string; rect: { x: number; y: number; width: number; height: number } | null; opacity: number; padding: number; radius: number }
): void => {
  let overlay = document.getElementById(id);
  if (!rect) {
    overlay?.remove();
    return;
  }
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = id;
    overlay.setAttribute('aria-hidden', 'true');
    Object.assign(overlay.style, {
      position: 'fixed',
      insetInlineStart: '0',
      insetBlockStart: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '2147483646',
      pointerEvents: 'none',
      transition: 'clip-path 400ms ease-out'
    });
    document.documentElement.appendChild(overlay);
  }
  overlay.style.background = `rgba(0, 0, 0, ${opacity})`;
  const x = rect.x - padding;
  const y = rect.y - padding;
  const w = rect.width + padding * 2;
  const h = rect.height + padding * 2;
  const r = radius;
  overlay.style.clipPath = [
    `polygon(evenodd,`,
    `0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,`,
    `${x + r}px ${y}px,`,
    `${x}px ${y + r}px,`,
    `${x}px ${y + h - r}px,`,
    `${x + r}px ${y + h}px,`,
    `${x + w - r}px ${y + h}px,`,
    `${x + w}px ${y + h - r}px,`,
    `${x + w}px ${y + r}px,`,
    `${x + w - r}px ${y}px,`,
    `${x + r}px ${y}px)`
  ].join(' ');
};

export const spotlight = async (target: Locator): Promise<void> => {
  if (!isRecording()) return;
  const page = target.page();
  await target.scrollIntoViewIfNeeded().catch(() => undefined);
  const box = await target.boundingBox();
  await page.evaluate(drawSpotlight, {
    id: SPOTLIGHT_ID,
    rect: box,
    opacity: SPOTLIGHT_OPACITY,
    padding: SPOTLIGHT_PADDING_PX,
    radius: SPOTLIGHT_RADIUS_PX
  });
};

export const clearSpotlight = async (page: Page): Promise<void> => {
  if (!isRecording()) return;
  await page.evaluate(drawSpotlight, {
    id: SPOTLIGHT_ID,
    rect: null,
    opacity: 0,
    padding: 0,
    radius: 0
  });
};

const drawActionBadge = (
  { id, label, opacity, durationMs }:
  { id: string; label: string; opacity: number; durationMs: number }
): void => {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
  const badge = document.createElement('div');
  badge.id = id;
  badge.dir = 'ltr';
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = label;
  Object.assign(badge.style, {
    position: 'fixed',
    insetBlockEnd: '24px',
    insetInlineStart: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147483647',
    pointerEvents: 'none',
    padding: '6px 16px',
    borderRadius: '20px',
    background: `rgba(11, 31, 58, ${opacity})`,
    color: '#ffffff',
    font: '600 13px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif',
    whiteSpace: 'nowrap'
  });
  document.documentElement.appendChild(badge);
  badge.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'forwards' });
  setTimeout(() => {
    const anim = badge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    anim.onfinish = () => badge.remove();
  }, durationMs);
};

export const showActionBadge = async (page: Page, label: string): Promise<void> => {
  if (!isRecording()) return;
  await page.evaluate(drawActionBadge, {
    id: ACTION_BADGE_ID,
    label,
    opacity: ACTION_BADGE_OPACITY,
    durationMs: ACTION_BADGE_DURATION_MS
  });
};

export const pressBack = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Back');
  await page.waitForTimeout(ACTION_BADGE_PRE_NAV_MS);
  await page.goBack();
};

export const pressForward = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Forward');
  await page.waitForTimeout(ACTION_BADGE_PRE_NAV_MS);
  await page.goForward();
};

export const pressReload = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Reload');
  await page.waitForTimeout(ACTION_BADGE_PRE_NAV_MS);
  await page.reload();
};

export const goOffline = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Offline');
  await page.context().setOffline(true);
};

export const goOnline = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Online');
  await page.context().setOffline(false);
};

export const closeTab = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Close tab');
  await page.waitForTimeout(ACTION_BADGE_DURATION_MS);
  await page.close();
};

export const rotateDevice = async (
  page: Page,
  viewport: { width: number; height: number }
): Promise<void> => {
  await showActionBadge(page, 'Rotate');
  await page.setViewportSize(viewport);
};

export const clearStorage = async (page: Page): Promise<void> => {
  await showActionBadge(page, 'Clear data');
  await page.context().clearCookies();
  await page.evaluate(() => {
    try { localStorage.clear(); } catch {}
    try { sessionStorage.clear(); } catch {}
  });
};
