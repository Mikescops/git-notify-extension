import fs from 'node:fs';
import path from 'node:path';
import { Page } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots');

export const capture = async (page: Page, name: string): Promise<void> => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
        [...document.images].every((image) => image.complete && image.naturalWidth > 0)
    );
    const content = page.locator('.container, .optionsPage').first();
    await content.waitFor({ state: 'visible' });
    await content.screenshot({
        path: path.join(SCREENSHOT_DIR, `${name}.png`),
        animations: 'disabled'
    });
};

export const captureThemes = async (
    page: Page,
    name: string,
    ready: () => Promise<void>
): Promise<void> => {
    await page.emulateMedia({ colorScheme: 'light' });
    await ready();
    await capture(page, `${name}-light`);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await capture(page, `${name}-dark`);

    await page.emulateMedia({ colorScheme: 'light' });
};
