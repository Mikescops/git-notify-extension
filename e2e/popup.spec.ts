import {
    defaultConfiguration,
    denseAccountData,
    denseQuickProjects,
    emptyAccountData,
    populatedAccountData,
    populatedQuickProjects,
    tokenMissingError
} from './fixtures/data';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures/extension';
import {
    clickNavTab,
    expectNavCounterColor,
    expectNavTabsVisible,
    openNavOverflowMenu,
    openOverflowIfPresent,
    visibleNavItem
} from './helpers/nav';
import { captureThemes, expectListScrolls, expectPopupTheme } from './helpers/screenshot';
import { applyStorage } from './helpers/storage';

test.describe('popup', () => {
    test('onboarding', async ({ openPopup }) => {
        const page = await openPopup();
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

        await applyStorage(page, {
            configuration: defaultConfiguration,
            globalError: tokenMissingError
        });

        const ready = async () => {
            await expect(page.getByText('Welcome to Git Notify for GitLab!')).toBeVisible();
            await expect(page.getByText('Go to the options to configure the extension')).toBeVisible();
        };

        await captureThemes(page, 'popup-onboarding', ready);
    });

    test('to review, issues, to-do, empty inbox, and pick', async ({ openPopup }) => {
        test.setTimeout(90_000);
        const page = await openPopup();
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: populatedAccountData,
            globalError: null
        });

        await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
        await expect(page.getByText('Harden token storage')).toBeVisible();
        await captureThemes(page, 'popup-to-review', async () => {
            await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
            await expect(
                page.locator('.mrApproved', { hasText: 'Restore relative avatar URLs' })
            ).toBeVisible();
        });

        await captureThemes(page, 'popup-under-review', async () => {
            await clickNavTab(page, 'Under Review');
            await expect(
                page.locator('.mrApproved', { hasText: 'Document the polling interval' })
            ).toBeVisible();
            await expect(page.getByText('Clip popup screenshots to content')).toBeVisible();
        });

        await captureThemes(page, 'popup-mr-description', async () => {
            await clickNavTab(page, 'To Review');
            await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
            await page.getByRole('button', { name: 'Toggle description' }).first().click();
            await expect(page.locator('.markdownContent li', { hasText: 'Cache node_modules' })).toBeVisible();
            await expect(page.locator('.markdownContent blockquote')).toBeVisible();
            await expect(page.locator('.markdownContent table')).toBeVisible();
        });

        await captureThemes(page, 'popup-issues', async () => {
            await clickNavTab(page, 'Issues');
            await expect(page.getByText('Broken login form')).toBeVisible();
        });

        await captureThemes(page, 'popup-todos', async () => {
            await clickNavTab(page, 'To-Dos');
            await expect(page.getByText('Cannot be merged')).toBeVisible();
            await expect(page.getByText('Ada Lovelace assigned you').first()).toBeVisible();
        });

        await clickNavTab(page, 'Pipelines');
        await expect(page.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeVisible();
        await expect(page.getByRole('button', { name: /open in tab/i })).toBeVisible();

        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: emptyAccountData,
            globalError: null
        });
        await captureThemes(page, 'popup-empty', async () => {
            await clickNavTab(page, 'To Review');
            await expect(page.getByText("You're all caught up")).toBeVisible();
            await expect(page.locator('img.emptyInbox')).toBeVisible();
        });

        await captureThemes(page, 'popup-pick', async () => {
            await clickNavTab(page, 'Pick');
            await expect(page.getByText('Select a group')).toBeVisible();
            await expect(page.getByText('Choose a GitLab group to pick a reviewer from its members.')).toBeVisible();
        });

        await applyStorage(page, {
            configuration: { ...defaultConfiguration, defaultTab: 'projects' },
            accountData: populatedAccountData,
            globalError: null,
            gitlabQueryCache: { key: 'quickProjects', data: populatedQuickProjects }
        });
        await captureThemes(page, 'popup-projects', async () => {
            await expect(page.getByRole('link', { name: /git-notify/i })).toBeVisible();
            await expect(page.getByRole('link', { name: /website/i })).toBeVisible();
            await expect(page.getByText('Favorites')).toBeVisible();
            await expect(page.getByText('Worked on')).toBeVisible();
        });
    });

    test('opens a pipeline from the merge request badge', async ({ openPopup }) => {
        const page = await openPopup();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: populatedAccountData,
            globalError: null
        });
        await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();

        await page.getByTitle('Pipeline succeeded').first().click();
        await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
        await expect(page.getByRole('button', { name: /open in tab/i })).toBeHidden();

        await page.getByRole('button', { name: 'Back' }).click();
        await expect(page.getByRole('button', { name: 'Back' })).toBeHidden();
        await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
    });

    test('shows every nav tab with colored counters at the default width', async ({ openPopup }) => {
        const page = await openPopup();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: populatedAccountData,
            globalError: null
        });
        await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
        await expectNavTabsVisible(page);
        await expectNavCounterColor(page, 'To Review');
        await expectNavCounterColor(page, 'Under Review');
        await expectNavCounterColor(page, 'Drafts');
        await expectNavCounterColor(page, 'Pipelines');
        await expectNavCounterColor(page, 'Issues');
        await expectNavCounterColor(page, 'To-Dos');
        await captureThemes(page, 'popup-nav-tabs', async () => {
            await expectNavTabsVisible(page);
            await expectNavCounterColor(page, 'To-Dos');
            await expectNavCounterColor(page, 'Drafts');
        });
    });

    test('keeps colored counters in the nav overflow menu', async ({ openPopup }) => {
        const page = await openPopup();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: populatedAccountData,
            globalError: null
        });
        await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();

        await captureThemes(
            page,
            'popup-nav-overflow',
            async () => {
                await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
                await openNavOverflowMenu(page);
                await expectNavCounterColor(page, 'To-Dos');
                await expectNavCounterColor(page, 'Issues');
                await expectNavCounterColor(page, 'Drafts');
                await expect(visibleNavItem(page, 'Projects')).toBeVisible();
                await expect(visibleNavItem(page, 'Pipelines')).toBeVisible();
                await expect(visibleNavItem(page, 'Pick')).toBeVisible();
            },
            { includeOverlay: true }
        );
    });

    test('dense inbox scrolls in light and dark', async ({ openPopup }) => {
        const page = await openPopup();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: denseAccountData,
            globalError: null,
            gitlabQueryCache: { key: 'quickProjects', data: denseQuickProjects }
        });

        const navCounter = (label: string) =>
            visibleNavItem(page, label).locator('[data-component="counter"]');

        const expectDenseCounts = async () => {
            await openOverflowIfPresent(page);
            await expect(navCounter('To Review')).toContainText('16');
            await expect(navCounter('Under Review')).toContainText('10 / 10');
            await expect(navCounter('Drafts')).toContainText('8');
            await expect(navCounter('Issues')).toContainText('12');
            await expect(navCounter('To-Dos')).toContainText('18');
        };

        await expect(page.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeVisible();
        await expectDenseCounts();

        await captureThemes(page, 'popup-dense-reviews', async () => {
            await expect(page.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeVisible();
            await expect(page.locator('.mrItem')).toHaveCount(16);
            await expectDenseCounts();
            await expectPopupTheme(page);
            await expectListScrolls(page);
        });

        await captureThemes(page, 'popup-dense-issues', async () => {
            await clickNavTab(page, 'Issues');
            await expect(page.getByRole('link', { name: 'Broken login form' })).toBeVisible();
            await expect(page.locator('.mrItem')).toHaveCount(12);
            await expectPopupTheme(page);
            await expectListScrolls(page);
        });

        await captureThemes(page, 'popup-dense-todos', async () => {
            await clickNavTab(page, 'To-Dos');
            await expect(page.getByText('Cannot be merged').first()).toBeVisible();
            await expect(page.locator('.todoItem')).toHaveCount(18);
            await expectPopupTheme(page);
            await expectListScrolls(page);
        });

        await applyStorage(page, {
            configuration: { ...defaultConfiguration, defaultTab: 'projects' },
            accountData: denseAccountData,
            globalError: null,
            gitlabQueryCache: { key: 'quickProjects', data: denseQuickProjects }
        });
        await captureThemes(page, 'popup-dense-projects', async () => {
            await expect(page.getByRole('link', { name: /git-notify/i })).toBeVisible();
            await expect(page.getByRole('link', { name: /playground/i })).toBeVisible();
            await expect(page.locator('.mrItem')).toHaveCount(20);
            await expect(page.getByText('Favorites')).toBeVisible();
            await expect(page.getByText('Worked on')).toBeVisible();
            await expectPopupTheme(page);
            await expectListScrolls(page);
        });
    });

    test('search, filter, and sort merge requests and issues', async ({ openPopup }) => {
        const page = await openPopup();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: denseAccountData,
            globalError: null
        });

        const navCounter = (label: string) =>
            visibleNavItem(page, label).locator('[data-component="counter"]');

        await expect(page.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeVisible();
        await expect(page.getByRole('textbox', { name: /search merge requests/i })).toBeVisible();
        await expect(page.locator('.mrItem')).toHaveCount(16);
        await expect(navCounter('To Review')).toContainText('16');

        await page.getByRole('textbox', { name: /search merge requests/i }).fill('pipeline timeout');
        await expect(page.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeVisible();
        await expect(page.locator('.mrItem')).toHaveCount(1);
        await expect(navCounter('To Review')).toContainText('16');

        await page.getByRole('button', { name: 'Clear' }).click();
        await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0);
        await expect(page.locator('.mrItem')).toHaveCount(16);

        await page.getByRole('button', { name: 'Filter' }).click();
        await chooseMenuItem(page, 'menuitemcheckbox', 'Failed pipeline');
        await page.keyboard.press('Escape');
        await expect(page.locator('.mrItem')).toHaveCount(4);
        await expect(navCounter('To Review')).toContainText('16');

        await page.getByRole('button', { name: 'Clear' }).click();
        await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0);
        await expect(page.locator('.mrItem')).toHaveCount(16);
        await page.getByRole('button', { name: 'Sort' }).click();
        await chooseMenuItem(page, 'menuitemradio', 'Pipeline status');
        await expect(page.getByRole('menuitemradio', { name: 'Pipeline status' })).toHaveCount(0);
        await expect(page.locator('.mrItem')).toHaveCount(16);
        await expectListScrolls(page);

        await clickNavTab(page, 'Under Review');
        await expect(page.getByRole('link', { name: 'Under Review', exact: true })).toHaveAttribute(
            'aria-current',
            'page'
        );
        await expect(page.getByRole('textbox', { name: /search merge requests/i })).toBeVisible();

        await clickNavTab(page, 'Drafts');
        await expect(page.getByRole('link', { name: 'Drafts', exact: true })).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('textbox', { name: /search merge requests/i })).toBeVisible();
        await page.getByRole('button', { name: 'Filter' }).click();
        await expect(page.getByRole('menuitemcheckbox', { name: 'Draft' })).toHaveCount(0);
        await expect(page.getByRole('menuitemcheckbox', { name: 'Failed pipeline' })).toBeVisible();
        await page.keyboard.press('Escape');

        await clickNavTab(page, 'Issues');
        await expect(page.getByRole('link', { name: 'Issues', exact: true })).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('textbox', { name: /search issues/i })).toBeVisible();
        await expect(page.locator('.mrItem')).toHaveCount(12);
        await expect(navCounter('Issues')).toContainText('12');

        await page.getByRole('textbox', { name: /search issues/i }).fill('login form');
        await expect(page.getByRole('link', { name: 'Broken login form' })).toBeVisible();
        await expect(page.locator('.mrItem')).toHaveCount(1);
        await expect(navCounter('Issues')).toContainText('12');
    });
});

const chooseMenuItem = async (
    page: Page,
    role: 'menuitemcheckbox' | 'menuitemradio',
    name: string
): Promise<void> => {
    const item = page.getByRole(role, { name });
    await expect(item).toBeVisible();
    await item.click();
};
