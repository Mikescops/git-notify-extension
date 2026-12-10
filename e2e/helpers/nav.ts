import { expect, type Locator, type Page } from '@playwright/test';

export const NAV_COUNTER_COLORS = {
    'To Review': 'rgb(220, 53, 69)',
    'Under Review': 'rgb(40, 167, 69)',
    Drafts: 'rgb(72, 72, 72)',
    Issues: 'rgb(253, 126, 20)',
    'To-Dos': 'rgb(31, 120, 209)'
} as const;

const DARK_NAV_COUNTER_COLORS = {
    ...NAV_COUNTER_COLORS,
    Drafts: 'rgb(108, 117, 125)'
} as const;

const NARROW_POPUP_CSS = '.container { width: 380px !important; }';

export const visibleNavItem = (page: Page, label: string): Locator =>
    page.locator('[data-nav-item]:visible').filter({ hasText: new RegExp(label, 'i') });

export const visibleNavCounter = (page: Page, label: string): Locator =>
    visibleNavItem(page, label).locator('[data-component="counter"] span').last();

export const expectNavTabsVisible = async (page: Page): Promise<void> => {
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('button', { name: 'More items' })).toHaveCount(0);
    for (const label of ['To Review', 'Under Review', 'Drafts', 'Issues', 'To-Dos', 'Projects', 'Pick']) {
        await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
};

export const expectNavCounterColor = async (page: Page, label: keyof typeof NAV_COUNTER_COLORS): Promise<void> => {
    const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    const colors = dark ? DARK_NAV_COUNTER_COLORS : NAV_COUNTER_COLORS;
    await expect(visibleNavCounter(page, label)).toHaveCSS('background-color', colors[label]);
    await expect(visibleNavCounter(page, label)).toHaveCSS('color', 'rgb(255, 255, 255)');
};

export const openNavOverflowMenu = async (page: Page): Promise<void> => {
    await page.addStyleTag({ content: NARROW_POPUP_CSS });
    await expect(page.getByRole('button', { name: 'More items' })).toBeVisible();
    await page.getByRole('button', { name: 'More items' }).click();
    await expect(visibleNavItem(page, 'To-Dos')).toBeVisible();
};
