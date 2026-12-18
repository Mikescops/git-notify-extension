import { hostFromAddress } from '../../common/gitlabHost';
import { getAccountData, getConfiguration } from '../../common/storage';
import {
    Account,
    AccountIdentity,
    ErrorKeys,
    IssueWithAccount,
    MergeRequestWithAccount,
    TodoWithAccount
} from '../../common/types';

export interface MergeRequestSendMessageReply {
    mrReceived: MergeRequestWithAccount[];
    mrToReview: number;
    mrGiven: MergeRequestWithAccount[];
    mrReviewed: number;
    myDrafts: MergeRequestWithAccount[];
    issues: IssueWithAccount[];
    todos: TodoWithAccount[];
    lastUpdateDateUnix: number;
    errors: {
        uuid: string;
        errors: Partial<Record<ErrorKeys, Error>>;
    }[];
}

const withAccount = <T>(item: T, account: Account): T & AccountIdentity => ({
    ...item,
    accountUuid: account.uuid,
    accountHost: hostFromAddress(account.address)
});

// Function to fetch and merge data from all accounts
export const getMergeRequestList = async (): Promise<MergeRequestSendMessageReply> => {
    try {
        const { accounts } = await getConfiguration(['accounts']);

        if (!accounts || accounts.length === 0) {
            throw new Error('No accounts configured');
        }

        const mergedData: MergeRequestSendMessageReply = {
            mrReceived: [],
            mrToReview: 0,
            mrGiven: [],
            mrReviewed: 0,
            myDrafts: [],
            issues: [],
            todos: [],
            lastUpdateDateUnix: 0,
            errors: []
        };

        // Fetch data from each account's storage and merge
        for (const account of accounts) {
            const data = await getAccountData(account.uuid);

            if (data) {
                mergedData.mrReceived.push(...data.mrReceived.map((mr) => withAccount(mr, account)));
                mergedData.mrToReview += data.mrToReview;
                mergedData.mrGiven.push(...data.mrGiven.map((mr) => withAccount(mr, account)));
                mergedData.mrReviewed += data.mrReviewed;
                mergedData.myDrafts.push(...data.myDrafts.map((mr) => withAccount(mr, account)));
                mergedData.issues.push(...data.issues.map((issue) => withAccount(issue, account)));
                mergedData.todos.push(...data.todos.map((todo) => withAccount(todo, account)));
                mergedData.lastUpdateDateUnix = Math.max(mergedData.lastUpdateDateUnix, data.lastUpdateDateUnix);
                if (Object.keys(data.errors).length > 0) {
                    mergedData.errors.push({ uuid: account.uuid, errors: data.errors });
                }
            }
        }

        return mergedData;
    } catch (error) {
        console.error('Failed to fetch merge request list:', error);
        return {
            mrReceived: [],
            mrToReview: 0,
            mrGiven: [],
            mrReviewed: 0,
            myDrafts: [],
            issues: [],
            todos: [],
            lastUpdateDateUnix: Date.now(),
            errors: []
        };
    }
};
