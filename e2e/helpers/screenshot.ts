import fs from 'node:fs';
import path from 'node:path';
import { expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots');

export interface CaptureOptions {
    /** Include portaled overlays such as the nav More menu. Skips blur so the menu stays open. */
    includeOverlay?: boolean;
}

export const capture = async (page: Page, name: string, options: CaptureOptions = {}): Promise<void> => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (!options.includeOverlay) {
        await page.mouse.move(0, 0);
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
        [...document.images].every((image) => image.complete && image.naturalWidth > 0)
    );
    const screenshotPath = path.join(SCREENSHOT_DIR, `${name}.png`);
    if (options.includeOverlay) {
        await page.screenshot({
            path: screenshotPath,
            animations: 'disabled'
        });
        return;
    }
    const content = page.locator('.container, .optionsPage').first();
    await content.waitFor({ state: 'visible' });
    await content.screenshot({
        path: screenshotPath,
        animations: 'disabled'
    });
};

export const captureThemes = async (
    page: Page,
    name: string,
    ready: () => Promise<void>,
    options: CaptureOptions = {}
): Promise<void> => {
    await page.emulateMedia({ colorScheme: 'light' });
    await ready();
    await capture(page, `${name}-light`, options);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await capture(page, `${name}-dark`, options);

    await page.emulateMedia({ colorScheme: 'light' });
};

const containerLuminance = async (page: Page): Promise<number> =>
    page.locator('.container, .optionsPage').first().evaluate((el) => {
        const [r, g, b] = getComputedStyle(el).backgroundColor.match(/\d+/g)!.map(Number);
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    });

export const expectPopupTheme = async (page: Page): Promise<void> => {
    const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    const luminance = await containerLuminance(page);
    if (dark) {
        expect(luminance).toBeLessThan(0.35);
        return;
    }
    expect(luminance).toBeGreaterThan(0.8);
};

export const expectListScrolls = async (page: Page): Promise<void> => {
    const list = page.locator('.mrList');
    await expect(list).toBeVisible();
    const { scrollHeight, clientHeight } = await list.evaluate((el) => ({
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight
    }));
    expect(scrollHeight).toBeGreaterThan(clientHeight);
};
