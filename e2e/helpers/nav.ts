import { expect, type Locator, type Page } from '@playwright/test';

export const NAV_TAB_LABELS = [
    'To Review',
    'Under Review',
    'Drafts',
    'Issues',
    'To-Dos',
    'Pipelines',
    'Projects',
    'Pick'
] as const;

export const NAV_COUNTER_COLORS = {
    'To Review': 'rgb(220, 53, 69)',
    'Under Review': 'rgb(40, 167, 69)',
    Drafts: 'rgb(72, 72, 72)',
    Pipelines: 'rgb(111, 66, 193)',
    Issues: 'rgb(253, 126, 20)',
    'To-Dos': 'rgb(31, 120, 209)'
} as const;

const DARK_NAV_COUNTER_COLORS = {
    ...NAV_COUNTER_COLORS,
    Drafts: 'rgb(108, 117, 125)'
} as const;

const NARROW_POPUP_CSS = '.container { width: 380px !important; }';

export const visibleNavItem = (page: Page, label: string): Locator => {
    const inBar = page.getByRole('link', { name: label, exact: true });
    const inMenu = page.getByRole('menuitem', { name: label });
    return inBar.or(inMenu);
};

export const visibleNavCounter = (page: Page, label: string): Locator =>
    visibleNavItem(page, label).locator('[data-component="CounterLabel"]');

const inBarNavItem = (page: Page, label: string): Locator =>
    page.getByRole('link', { name: label, exact: true });

export const navOverflowButton = (page: Page): Locator =>
    page.getByRole('button', { name: 'More items' });

export const openOverflowIfPresent = async (page: Page): Promise<void> => {
    const more = navOverflowButton(page);
    if (!(await more.isVisible().catch(() => false))) {
        return;
    }
    const menu = page.getByRole('menu', { name: 'More items' });
    if (await menu.isVisible().catch(() => false)) {
        return;
    }
    await more.click();
    await expect(menu).toBeVisible();
};

const waitForNav = async (page: Page): Promise<void> => {
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    let previous = '';
    await expect
        .poll(async () => {
            const moreVisible = await navOverflowButton(page).isVisible().catch(() => false);
            const pickVisible = await page
                .getByRole('link', { name: 'Pick', exact: true })
                .isVisible()
                .catch(() => false);
            const state = `${moreVisible}:${pickVisible}`;
            const settled = state === previous && (moreVisible || pickVisible);
            previous = state;
            return settled;
        })
        .toBe(true);
};

export const clickNavTab = async (page: Page, label: string): Promise<void> => {
    await waitForNav(page);
    const inBar = page.getByRole('link', { name: label, exact: true });
    try {
        await inBar.click({ timeout: 2000 });
        return;
    } catch {
        // Overflowed tabs stay in the tree but are not clickable.
    }

    await openOverflowIfPresent(page);
    await expect(page.getByRole('menuitem', { name: label })).toBeVisible();
    await page.getByRole('menuitem', { name: label }).click();
};

export const expectNavTabsVisible = async (page: Page): Promise<void> => {
    await waitForNav(page);
    await openOverflowIfPresent(page);
    for (const label of NAV_TAB_LABELS) {
        const inBar = page.getByRole('link', { name: label, exact: true });
        if (await inBar.isVisible().catch(() => false)) {
            continue;
        }
        await expect(page.getByRole('menuitem', { name: label })).toBeVisible();
    }
};

export const expectNavCounterColor = async (page: Page, label: keyof typeof NAV_COUNTER_COLORS): Promise<void> => {
    const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    const colors = dark ? DARK_NAV_COUNTER_COLORS : NAV_COUNTER_COLORS;
    const inBar = inBarNavItem(page, label);
    const box = (await inBar.count()) > 0 ? await inBar.boundingBox() : null;
    if (box && box.width > 1 && box.height > 1) {
        const counter = inBar.locator('[data-component="CounterLabel"]');
        await expect(counter).toHaveCSS('background-color', colors[label]);
        await expect(counter).toHaveCSS('color', 'rgb(255, 255, 255)');
        return;
    }

    await openOverflowIfPresent(page);
    await expect(page.getByRole('menuitem', { name: label })).toBeVisible();
};

export const openNavOverflowMenu = async (page: Page): Promise<void> => {
    await page.addStyleTag({ content: NARROW_POPUP_CSS });
    await expect(navOverflowButton(page)).toBeVisible();
    await openOverflowIfPresent(page);
    await expect(visibleNavItem(page, 'To-Dos')).toBeVisible();
};
