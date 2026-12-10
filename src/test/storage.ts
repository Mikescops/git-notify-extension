import localforage from 'localforage';
import { AccountData } from '../common/storage/accountData';
import { resetLegacyMigration } from '../common/storage/legacyMigration';
import { clearGitlabQueryCache } from '../common/storage/gitlabQueryCache';
import { Configuration } from '../common/types';
import { testAccount } from './fixtures';

const defaultConfiguration: Configuration = {
    mode: 'development',
    defaultTab: 'to_review',
    accounts: [testAccount],
    alertBadgeCounters: [0],
    sumAlertBadgeCounters: false,
    refreshRate: 60,
    hiddenTabs: []
};

export const seedConfiguration = async (partial: Partial<Configuration> = {}): Promise<void> => {
    const store = localforage.createInstance({
        name: 'AppConfig',
        storeName: 'configuration'
    });
    const configuration = { ...defaultConfiguration, ...partial };
    for (const [key, value] of Object.entries(configuration)) {
        await store.setItem(key, value);
    }
};

export const seedAccountData = async (accountUuid: string, data: Partial<AccountData>): Promise<void> => {
    const store = localforage.createInstance({
        name: 'AccountData',
        storeName: `account_${accountUuid}`
    });
    const payload: AccountData = {
        mrReviewed: 0,
        mrToReview: 0,
        mrReceived: [],
        mrGiven: [],
        myDrafts: [],
        issues: [],
        todos: [],
        lastUpdateDateUnix: Date.now(),
        errors: {},
        ...data
    };
    for (const [key, value] of Object.entries(payload)) {
        await store.setItem(key, value);
    }
};

export const seedGlobalError = async (error: Error | null): Promise<void> => {
    const store = localforage.createInstance({
        name: 'AppData',
        storeName: 'globalError'
    });
    if (!error) {
        await store.removeItem('globalError');
        return;
    }
    await store.setItem('globalError', {
        name: error.name,
        message: error.message,
        stack: error.stack || ''
    });
};

export const resetStorage = async (): Promise<void> => {
    const configStore = localforage.createInstance({
        name: 'AppConfig',
        storeName: 'configuration'
    });
    const errorStore = localforage.createInstance({
        name: 'AppData',
        storeName: 'globalError'
    });
    const accountStore = localforage.createInstance({
        name: 'AccountData',
        storeName: `account_${testAccount.uuid}`
    });
    await configStore.clear();
    await errorStore.clear();
    await accountStore.clear();
    await clearGitlabQueryCache();
    try {
        localStorage.removeItem('gitNotify:defaultTab');
    } catch {
        // jsdom always has localStorage; ignore if a test environment does not.
    }
    resetLegacyMigration();
};
