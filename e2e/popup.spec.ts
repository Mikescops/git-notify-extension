import {
    defaultConfiguration,
    emptyAccountData,
    populatedAccountData,
    tokenMissingError
} from './fixtures/data';
import { expect, test } from './fixtures/extension';
import { captureThemes } from './helpers/screenshot';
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
            await page.getByRole('link', { name: /under review/i }).click();
            await expect(
                page.locator('.mrApproved', { hasText: 'Document the polling interval' })
            ).toBeVisible();
            await expect(page.getByText('Clip popup screenshots to content')).toBeVisible();
        });

        await captureThemes(page, 'popup-mr-description', async () => {
            await page.getByRole('link', { name: /to review/i }).click();
            await expect(page.getByText('Fix the pipeline timeout')).toBeVisible();
            await page.getByRole('button', { name: 'Toggle description' }).first().click();
            await expect(page.locator('.markdownContent li', { hasText: 'Updated @types/node' })).toBeVisible();
            await expect(page.locator('.markdownContent blockquote')).toBeVisible();
            await expect(page.locator('.markdownContent table')).toBeVisible();
        });

        await captureThemes(page, 'popup-issues', async () => {
            await page.getByRole('link', { name: /issues/i }).click();
            await expect(page.getByText('Broken login form')).toBeVisible();
        });

        await captureThemes(page, 'popup-todos', async () => {
            await page.getByRole('link', { name: /to-do list/i }).click();
            await expect(page.getByText('Cannot be merged')).toBeVisible();
            await expect(page.getByText('Ada Lovelace assigned you').first()).toBeVisible();
        });

        await applyStorage(page, {
            configuration: defaultConfiguration,
            accountData: emptyAccountData,
            globalError: null
        });
        await captureThemes(page, 'popup-empty', async () => {
            await page.getByRole('link', { name: /to review/i }).click();
            await expect(page.getByText("You're all caught up")).toBeVisible();
            await expect(page.locator('img.emptyInbox')).toBeVisible();
        });

        await captureThemes(page, 'popup-pick', async () => {
            await page.getByRole('link', { name: /pick/i }).click();
            await expect(page.getByText('Select a group')).toBeVisible();
            await expect(page.getByText('Choose a GitLab group to pick a reviewer from its members.')).toBeVisible();
        });
    });
});
