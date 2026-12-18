import * as browser from 'webextension-polyfill';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBrowserMocks } from '../../test/browser';
import { testAccount } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { Account } from '../types';
import { getConfiguration } from './configuration';

describe('getConfiguration', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
    });

    afterEach(async () => {
        await resetStorage();
        resetBrowserMocks();
    });

    it('migrates 2.x chrome.storage settings into one IndexedDB account', async () => {
        await browser.storage.local.set({
            gitlabToken: 'glpat-old',
            gitlabAddress: 'https://gitlab.example.com',
            gitlabCE: true,
            draftInToReviewTab: false,
            projectDirectoryPrefix: 'group/',
            refreshRate: 40,
            defaultTab: 1,
            alertBadgeCounters: [0, 2]
        });

        const settings = await getConfiguration([
            'accounts',
            'refreshRate',
            'defaultTab',
            'alertBadgeCounters'
        ]);

        expect(settings.accounts).toHaveLength(1);
        expect(settings.accounts[0]).toMatchObject({
            token: 'glpat-old',
            address: 'https://gitlab.example.com',
            gitlabCE: true,
            draftInToReviewTab: false,
            hideArchivedProjectMergeRequests: false,
            projectDirectoryPrefix: 'group/'
        });
        expect(settings.accounts[0].uuid).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        );
        expect(settings.refreshRate).toBe(40);
        expect(settings.defaultTab).toBe('under_review');
        expect(settings.alertBadgeCounters).toEqual([0, 2]);

        const again = await getConfiguration(['accounts']);
        expect(again.accounts).toHaveLength(1);
        expect(again.accounts[0].uuid).toBe(settings.accounts[0].uuid);
        expect(await browser.storage.local.get('gitlabToken')).toEqual({});
    });

    it('does not overwrite accounts already stored in IndexedDB', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        await browser.storage.local.set({
            gitlabToken: 'glpat-old',
            gitlabAddress: 'https://old.example'
        });

        const settings = await getConfiguration(['accounts']);
        expect(settings.accounts).toHaveLength(1);
        expect(settings.accounts[0].uuid).toBe(testAccount.uuid);
        expect(settings.accounts[0].token).toBe(testAccount.token);
    });

    it('backfills a missing account uuid and persists it', async () => {
        const accountWithoutUuid = {
            token: 'glpat-new',
            address: 'https://gitlab.example.com',
            gitlabCE: false,
            draftInToReviewTab: true,
            projectDirectoryPrefix: ''
        } as Account;
        await seedConfiguration({ accounts: [accountWithoutUuid] });

        const settings = await getConfiguration(['accounts']);
        expect(settings.accounts[0].uuid).toBeTruthy();
        expect(settings.accounts[0].token).toBe('glpat-new');

        const again = await getConfiguration(['accounts']);
        expect(again.accounts[0].uuid).toBe(settings.accounts[0].uuid);
    });

    it('drops an empty nickname', async () => {
        await seedConfiguration({
            accounts: [{ ...testAccount, nickname: '' }]
        });

        const settings = await getConfiguration(['accounts']);
        expect(settings.accounts[0].nickname).toBeUndefined();
    });

    it('keeps a nickname', async () => {
        await seedConfiguration({
            accounts: [{ ...testAccount, nickname: 'Work' }]
        });

        const settings = await getConfiguration(['accounts']);
        expect(settings.accounts[0].nickname).toBe('Work');
    });

    it('normalizes a missing archived MR filter to false', async () => {
        const accountWithoutFlag = {
            uuid: testAccount.uuid,
            token: 'glpat-new',
            address: 'https://gitlab.example.com',
            gitlabCE: false,
            draftInToReviewTab: true,
            projectDirectoryPrefix: ''
        } as Account;
        await seedConfiguration({ accounts: [accountWithoutFlag] });

        const settings = await getConfiguration(['accounts']);
        expect(settings.accounts[0].hideArchivedProjectMergeRequests).toBe(false);
    });
});
