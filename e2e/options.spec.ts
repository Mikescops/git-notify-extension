import { defaultConfiguration } from './fixtures/data';
import { expect, test } from './fixtures/extension';
import { captureThemes } from './helpers/screenshot';
import { applyStorage } from './helpers/storage';

test.describe('options', () => {
    test('seeded account and add account', async ({ openOptions }) => {
        const page = await openOptions();
        await expect(page.getByRole('heading', { name: 'General' })).toBeVisible();

        await applyStorage(page, {
            configuration: defaultConfiguration,
            globalError: null
        });

        await expect(page.locator('input[name="refreshRate"]')).toHaveValue('60');
        await expect(page.locator('.accountIdentity')).toHaveText('gitlab.example.com');
        await captureThemes(page, 'options-account', async () => {
            await expect(page.locator('input[name="refreshRate"]')).toHaveValue('60');
            await expect(page.locator('.accountIdentity')).toBeVisible();
        });

        await page.getByRole('button', { name: 'Add account' }).click();
        await expect(page.locator('.accountIdentity')).toHaveCount(2);
        await expect(page.getByText('New account')).toBeVisible();
        await captureThemes(page, 'options-add-account', async () => {
            await expect(page.locator('.accountIdentity')).toHaveCount(2);
        });
    });

    test('nickname, test connection, and confirm remove', async ({ openOptions }) => {
        const page = await openOptions();
        await applyStorage(page, {
            configuration: defaultConfiguration,
            globalError: null
        });

        await page.getByRole('textbox', { name: 'gitlab-nickname' }).fill('Work');
        await expect(page.locator('.accountIdentity')).toHaveText('Work · gitlab.example.com');

        await page.getByRole('button', { name: 'Test connection', exact: true }).click();
        await expect(page.getByText('Connected as @ada')).toBeVisible();

        await page.getByRole('button', { name: 'Remove this account' }).click();
        await expect(page.getByRole('alertdialog', { name: 'Remove this account?' })).toBeVisible();
        await page.getByRole('button', { name: 'Cancel' }).click();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(page.locator('.accountIdentity')).toHaveText('Work · gitlab.example.com');

        await page.getByRole('button', { name: 'Remove this account' }).click();
        await page.getByRole('button', { name: 'Remove', exact: true }).click();
        await expect(page.locator('.accountIdentity')).toHaveCount(0);
    });
});
