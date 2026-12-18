import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACCOUNT_UUID, testAccount, testIssue, testMergeRequest, testTodo } from '../../test/fixtures';
import { resetBrowserMocks } from '../../test/browser';
import { resetStorage, seedAccountData, seedConfiguration } from '../../test/storage';
import { getMergeRequestList } from './mergeRequestDownloader';

const OTHER_UUID = 'other-account-uuid';

describe('getMergeRequestList', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
    });

    afterEach(async () => {
        await resetStorage();
        resetBrowserMocks();
    });

    it('tags merged rows with the owning account uuid and host', async () => {
        const otherAccount = {
            ...testAccount,
            uuid: OTHER_UUID,
            address: 'https://gitlab.company.com'
        };
        await seedConfiguration({ accounts: [testAccount, otherAccount] });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [testMergeRequest],
            issues: [testIssue],
            todos: [testTodo]
        });
        await seedAccountData(OTHER_UUID, {
            mrReceived: [{ ...testMergeRequest, id: 202, title: 'Company MR' }],
            issues: [{ ...testIssue, id: 303, title: 'Company issue' }]
        });

        const merged = await getMergeRequestList();

        expect(merged.mrReceived).toHaveLength(2);
        expect(merged.mrReceived[0]).toMatchObject({
            title: 'Fix the pipeline timeout',
            accountUuid: ACCOUNT_UUID,
            accountHost: 'gitlab.example.com'
        });
        expect(merged.mrReceived[1]).toMatchObject({
            title: 'Company MR',
            accountUuid: OTHER_UUID,
            accountHost: 'gitlab.company.com'
        });
        expect(merged.issues[1]).toMatchObject({
            title: 'Company issue',
            accountUuid: OTHER_UUID,
            accountHost: 'gitlab.company.com'
        });
        expect(merged.todos[0]).toMatchObject({
            accountUuid: ACCOUNT_UUID,
            accountHost: 'gitlab.example.com'
        });
    });
});
