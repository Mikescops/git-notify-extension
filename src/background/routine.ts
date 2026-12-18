import { FailFetchSettings, GitLabNoAccount } from '../common/errors';
import { isRetryableGitLabError } from '../common/httpError';
import { formatBadgeText } from '../common/utils/formatBadgeText';
import { setBadge } from '../common/utils/setBadge';
import { getLatestDataFromGitLab, GetLatestDataFromGitLabResponse } from './endpoints/getLatestDataFromGitLab';
import {
    AccountData,
    getAccountData,
    getOrCreateAccountStorage,
    getConfiguration,
    serializeError,
    StoredError,
    updateConfiguration
} from '../common/storage/index.js';
import { ErrorKeys } from '../common/types';
import { logger } from '../common/logger';
import { createRoutineLock, RoutineLockParams } from './routineLock';
import { noteFetchOutcome } from './schedule';

type RoutineParams = RoutineLockParams;

interface RoutineResult {
    collectedErrors: {
        uuid: string;
        errors: Error[];
    }[];
    connectedByUuid: Record<string, boolean>;
}

const collectedErrorsFromData = (data: GetLatestDataFromGitLabResponse): Error[] => {
    const collectedErrors: Error[] = [];
    if (data.error) {
        collectedErrors.push(data.error);
    }
    if (data.mrReceivedDetails instanceof Error) {
        collectedErrors.push(data.mrReceivedDetails);
    }
    if (data.mrGivenDetailsNoDraft instanceof Error) {
        collectedErrors.push(data.mrGivenDetailsNoDraft);
    }
    if (data.myDrafts instanceof Error) {
        collectedErrors.push(data.myDrafts);
    }
    if (data.issues instanceof Error) {
        collectedErrors.push(data.issues);
    }
    if (data.todos instanceof Error) {
        collectedErrors.push(data.todos);
    }
    return collectedErrors;
};

const writeSlice = async <T>(
    accountStorage: LocalForage,
    key: string,
    value: T[] | Error,
    previous: T[],
    keepPrevious: boolean
): Promise<T[]> => {
    const next = keepPrevious || value instanceof Error ? previous : value;
    await accountStorage.setItem(key, next);
    return next;
};

const accountHasRetryableError = (data: GetLatestDataFromGitLabResponse): boolean =>
    collectedErrorsFromData(data).some((error) => isRetryableGitLabError(error));

const badgeFromStoredAccounts = (stored: AccountData[]) => {
    const mrToReview = stored.reduce((acc, data) => acc + data.mrToReview, 0);
    const mrReviewed = stored.reduce((acc, data) => acc + data.mrReviewed, 0);
    const issues = stored.flatMap((data) => data.issues);
    const todos = stored.flatMap((data) => data.todos);
    return { mrToReview, mrReviewed, issues, todos };
};

export const routine = async (params: RoutineParams): Promise<RoutineResult> => {
    logger('POLLING GITLAB API');

    const { accountUuids } = params;

    const settings = await getConfiguration(['accounts', 'alertBadgeCounters', 'sumAlertBadgeCounters', 'refreshRate']);

    if (!settings) {
        throw new FailFetchSettings();
    }

    if (!settings.accounts || settings.accounts.length === 0) {
        throw new GitLabNoAccount();
    }

    const result = await Promise.all(
        settings.accounts
            .filter((account) => !accountUuids || accountUuids.includes(account.uuid))
            .map(async (account) => {
                const data = await getLatestDataFromGitLab({ account });
                return { accountUuid: account.uuid, data };
            })
    );

    const lastUpdateDateUnix = new Date().getTime();

    await Promise.all(
        result.map(async ({ accountUuid, data }) => {
            const accountStorage = getOrCreateAccountStorage(accountUuid);
            const previous = await getAccountData(accountUuid);
            const keepAll = Boolean(data.error);
            const storedErrors: Partial<Record<ErrorKeys, StoredError>> = {};
            const assignError = (key: ErrorKeys, value: unknown) => {
                const serialized = serializeError(value);
                if (serialized) {
                    storedErrors[key] = serialized;
                }
            };
            assignError('general', data.error);
            assignError('mrReceived', data.mrReceivedDetails);
            assignError('mrGiven', data.mrGivenDetailsNoDraft);
            assignError('myDrafts', data.myDrafts);
            assignError('issues', data.issues);
            assignError('todos', data.todos);

            const receivedOk = !keepAll && !(data.mrReceivedDetails instanceof Error);
            const givenOk = !keepAll && !(data.mrGivenDetailsNoDraft instanceof Error);

            await accountStorage.setItem('mrReviewed', givenOk ? data.mrReviewed : previous.mrReviewed);
            await accountStorage.setItem('mrToReview', receivedOk ? data.mrToReview : previous.mrToReview);
            await writeSlice(accountStorage, 'mrReceived', data.mrReceivedDetails, previous.mrReceived, keepAll);
            await writeSlice(accountStorage, 'mrGiven', data.mrGivenDetailsNoDraft, previous.mrGiven, keepAll);
            await writeSlice(accountStorage, 'myDrafts', data.myDrafts, previous.myDrafts, keepAll);
            await writeSlice(accountStorage, 'issues', data.issues, previous.issues, keepAll);
            await writeSlice(accountStorage, 'todos', data.todos, previous.todos, keepAll);

            const sliceFailed =
                keepAll ||
                data.mrReceivedDetails instanceof Error ||
                data.mrGivenDetailsNoDraft instanceof Error ||
                data.myDrafts instanceof Error ||
                data.issues instanceof Error ||
                data.todos instanceof Error;
            if (!sliceFailed) {
                await accountStorage.setItem('lastUpdateDateUnix', lastUpdateDateUnix);
            } else {
                await accountStorage.setItem('lastUpdateDateUnix', previous.lastUpdateDateUnix);
            }
            await accountStorage.setItem('errors', storedErrors);
            await accountStorage.removeItem('error');
        })
    );

    const usernameByUuid = new Map(
        result
            .filter((entry) => entry.data.username)
            .map((entry) => [entry.accountUuid, entry.data.username as string])
    );
    if (usernameByUuid.size > 0) {
        let accountsChanged = false;
        const accounts = settings.accounts.map((account) => {
            const username = usernameByUuid.get(account.uuid);
            if (!username || account.username === username) {
                return account;
            }
            accountsChanged = true;
            return { ...account, username };
        });
        if (accountsChanged) {
            await updateConfiguration({ accounts });
        }
    }

    const stored = await Promise.all(settings.accounts.map((account) => getAccountData(account.uuid)));
    const { mrToReview, mrReviewed, issues, todos } = badgeFromStoredAccounts(stored);

    const alertBadgeCounters = (settings.alertBadgeCounters ?? []).map(Number);
    const badgeText: number[] = [];
    let badgeColor = '#000000';

    if (alertBadgeCounters.includes(0) && (mrToReview > 0 || alertBadgeCounters.length > 1)) {
        badgeText.push(mrToReview);
        badgeColor = '#dc3545';
    }
    if (alertBadgeCounters.includes(1) && (mrReviewed > 0 || alertBadgeCounters.length > 1)) {
        badgeText.push(mrReviewed);
        badgeColor = '#28a745';
    }
    if (alertBadgeCounters.includes(2) && (issues.length > 0 || alertBadgeCounters.length > 1)) {
        badgeText.push(issues.length);
        badgeColor = '#fd7e14';
    }
    if (alertBadgeCounters.includes(3) && (todos.length > 0 || alertBadgeCounters.length > 1)) {
        badgeText.push(todos.length);
        badgeColor = '#1f78d1';
    }

    await setBadge(formatBadgeText(badgeText, Boolean(settings.sumAlertBadgeCounters)), badgeColor);

    const collectedErrors = result
        .map((r) => {
            const errors = collectedErrorsFromData(r.data);
            if (errors.length === 0) {
                return null;
            }
            return {
                uuid: r.accountUuid,
                errors
            };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

    const hadRetryableFailure = result.some(({ data }) => accountHasRetryableError(data));
    await noteFetchOutcome(hadRetryableFailure, settings.refreshRate ?? 60);

    return {
        collectedErrors,
        connectedByUuid: Object.fromEntries(result.map(({ accountUuid, data }) => [accountUuid, !data.error]))
    };
};

const lock = createRoutineLock(routine);

export const runRoutine = (params: RoutineParams = {}): Promise<RoutineResult> => lock.enqueue(params);

export const resetRoutineLock = (): void => lock.reset();
