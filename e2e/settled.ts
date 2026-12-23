import type { Page } from '@playwright/test';

/** Waits for the finite animations of the page: a colour read in the middle of a fade fails the contrast rule. */
export async function animationsSettled(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity)
  );
}
