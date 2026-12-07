import localforage from 'localforage';
import { IssueSchema, TodoSchema } from '@gitbeaker/rest';
import { ErrorKeys, MergeRequestsDetails } from '../types';
import { isStoredError, StoredError, toError } from './storedError';

const accountStorageInstances = new Map<string, LocalForage>();

export interface AccountData {
    mrReviewed: number;
    mrToReview: number;
    mrReceived: MergeRequestsDetails[];
    mrGiven: MergeRequestsDetails[];
    myDrafts: MergeRequestsDetails[];
    issues: IssueSchema[];
    todos: TodoSchema[];
    lastUpdateDateUnix: number;
    errors: Partial<Record<ErrorKeys, Error>>;
}

/**
 * Create a localforage instance for an account and cache it.
 */
const createAccountStorage = (accountUuid: string): LocalForage => {
    const instance = localforage.createInstance({
        name: 'AccountData',
        storeName: `account_${accountUuid}`
    });
    accountStorageInstances.set(accountUuid, instance);
    return instance;
};

/**
 * Get or create a localforage instance for an account.
 */
export const getOrCreateAccountStorage = (accountUuid: string): LocalForage => {
    if (!accountStorageInstances.has(accountUuid)) {
        return createAccountStorage(accountUuid);
    }
    const currentInstance = accountStorageInstances.get(accountUuid);
    if (!currentInstance) {
        throw new Error('Account storage instance not found');
    }
    return currentInstance;
};

export const clearAccountStorage = async (accountUuid: string) => {
    accountStorageInstances.delete(accountUuid);
    await localforage.dropInstance({
        name: 'AccountData',
        storeName: `account_${accountUuid}`
    });
};

const readList = <T>(value: unknown, onError: (error: Error) => void): T[] => {
    if (Array.isArray(value)) {
        return value as T[];
    }
    if (isStoredError(value)) {
        onError(toError(value));
    }
    return [];
};

const mergeStoredErrors = (
    stored: Partial<Record<ErrorKeys, StoredError | Error>> | null,
    generalError: unknown
): Partial<Record<ErrorKeys, Error>> => {
    const errors: Partial<Record<ErrorKeys, Error>> = {};
    if (stored) {
        for (const [key, value] of Object.entries(stored) as [ErrorKeys, StoredError | Error][]) {
            if (isStoredError(value)) {
                errors[key] = toError(value);
            }
        }
    }
    if (isStoredError(generalError)) {
        errors.general = toError(generalError);
    }
    return errors;
};

/**
 * Retrieve all data for a specific account.
 */
export const getAccountData = async (accountUuid: string): Promise<AccountData> => {
    const accountStorage = getOrCreateAccountStorage(accountUuid);
    const errors: Partial<Record<ErrorKeys, Error>> = {};

    const safeFetch = async <T>(key: string): Promise<T | null> => {
        try {
            return await accountStorage.getItem<T>(key);
        } catch (error) {
            console.error(`Failed to fetch data for key "${key}" in account ${accountUuid}:`, error);
            errors[key as ErrorKeys] = error instanceof Error ? error : new Error(`Unknown error for key "${key}"`);
            return null;
        }
    };

    const [
        mrReviewed,
        mrToReview,
        mrReceived,
        mrGiven,
        myDrafts,
        issues,
        todos,
        lastUpdateDateUnix,
        generalError,
        storedErrors
    ] = await Promise.all([
        safeFetch<number>('mrReviewed'),
        safeFetch<number>('mrToReview'),
        safeFetch<unknown>('mrReceived'),
        safeFetch<unknown>('mrGiven'),
        safeFetch<unknown>('myDrafts'),
        safeFetch<unknown>('issues'),
        safeFetch<unknown>('todos'),
        safeFetch<number>('lastUpdateDateUnix'),
        safeFetch<unknown>('error'),
        safeFetch<Partial<Record<ErrorKeys, StoredError | Error>>>('errors')
    ]);

    const fieldErrors = mergeStoredErrors(storedErrors, generalError);

    return {
        mrReviewed: mrReviewed || 0,
        mrToReview: mrToReview || 0,
        mrReceived: readList<MergeRequestsDetails>(mrReceived, (error) => {
            fieldErrors.mrReceived = error;
        }),
        mrGiven: readList<MergeRequestsDetails>(mrGiven, (error) => {
            fieldErrors.mrGiven = error;
        }),
        myDrafts: readList<MergeRequestsDetails>(myDrafts, (error) => {
            fieldErrors.myDrafts = error;
        }),
        issues: readList<IssueSchema>(issues, (error) => {
            fieldErrors.issues = error;
        }),
        todos: readList<TodoSchema>(todos, (error) => {
            fieldErrors.todos = error;
        }),
        lastUpdateDateUnix: lastUpdateDateUnix || 0,
        errors: {
            ...fieldErrors,
            ...errors
        }
    };
};
