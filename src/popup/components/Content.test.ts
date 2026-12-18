import { describe, expect, it } from 'vitest';
import { ACCOUNT_UUID, testAccount, testMergeRequest } from '../../test/fixtures';
import { MergeRequestWithAccount } from '../../common/types';
import { filterToReviewDrafts } from './Content';

const mr = (overrides: Partial<MergeRequestWithAccount>): MergeRequestWithAccount =>
    ({
        ...testMergeRequest,
        ...overrides
    }) as MergeRequestWithAccount;

describe('filterToReviewDrafts', () => {
    it('hides drafts only for accounts that opted out', () => {
        const otherAccount = {
            ...testAccount,
            uuid: 'other-account',
            draftInToReviewTab: false
        };
        const draftFromFirst = mr({
            id: 1,
            title: 'Draft from first',
            work_in_progress: true,
            accountUuid: ACCOUNT_UUID
        });
        const draftFromSecond = mr({
            id: 2,
            title: 'Draft from second',
            work_in_progress: true,
            accountUuid: 'other-account'
        });
        const ready = mr({
            id: 3,
            title: 'Ready MR',
            work_in_progress: false,
            accountUuid: 'other-account'
        });

        const visible = filterToReviewDrafts([draftFromFirst, draftFromSecond, ready], [testAccount, otherAccount]);

        expect(visible.map((item) => item.title)).toEqual(['Draft from first', 'Ready MR']);
    });
});
