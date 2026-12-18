import localforage from 'localforage';
import { Account, Configuration } from '../types';
import { config } from '../../config/config';
import { logger } from '../logger';
import { mapLegacyDefaultTab, migrateLegacySettings } from './legacyMigration';

const configStorage = localforage.createInstance({
    name: 'AppConfig',
    storeName: 'configuration'
});

const normalizeAccount = (account: Partial<Account>): Account => ({
    uuid: account.uuid ? account.uuid : globalThis.crypto.randomUUID(),
    token: account.token ?? '',
    address: account.address ?? '',
    username: typeof account.username === 'string' && account.username ? account.username : undefined,
    nickname: typeof account.nickname === 'string' && account.nickname ? account.nickname : undefined,
    gitlabCE: Boolean(account.gitlabCE),
    draftInToReviewTab: Boolean(account.draftInToReviewTab),
    hideArchivedProjectMergeRequests: Boolean(account.hideArchivedProjectMergeRequests),
    projectDirectoryPrefix: account.projectDirectoryPrefix ?? ''
});

const parseAccounts = (value: unknown): { accounts: Account[]; changed: boolean } => {
    if (typeof value === 'string') {
        const parsed = JSON.parse(value) as Partial<Account>[];
        return {
            accounts: parsed.map((account) => normalizeAccount(account)),
            changed: true
        };
    }
    if (!Array.isArray(value)) {
        return { accounts: [], changed: false };
    }

    let changed = false;
    const accounts = value.map((account: Partial<Account>) => {
        const normalized = normalizeAccount(account);
        if (!account.uuid) {
            changed = true;
        }
        return normalized;
    });
    return { accounts, changed };
};

// Update configuration
export const updateConfiguration = async (objectToStore: Partial<Configuration>): Promise<void> => {
    try {
        for (const [key, value] of Object.entries(objectToStore)) {
            await configStorage.setItem(key, value);
        }
        logger('Configuration Updated');
    } catch (error) {
        console.error('Error updating configuration:', error);
    }
};

// Update specific account configuration
export const updateAccountConfiguration = async (
    accountIndex: number,
    objectToStore: Partial<Account>
): Promise<void> => {
    const settings = await getConfiguration(['accounts']);
    if (!Array.isArray(settings.accounts)) {
        settings.accounts = [];
    }
    settings.accounts[accountIndex] = { ...settings.accounts[accountIndex], ...objectToStore };
    await updateConfiguration({ accounts: settings.accounts });
};

// Read configuration
export const getConfiguration = async <T extends keyof Configuration>(keys: T[]): Promise<Pick<Configuration, T>> => {
    await migrateLegacySettings();
    const settings: Partial<Configuration> = {};

    try {
        for (const key of keys) {
            const value = await configStorage.getItem<Configuration[T]>(key as string);
            settings[key] = value !== null ? value : (config as Configuration)[key];
        }

        if ('defaultTab' in settings) {
            const mapped = mapLegacyDefaultTab(settings.defaultTab);
            if (mapped) {
                settings.defaultTab = mapped as Configuration['defaultTab'];
            }
        }

        if ('accounts' in settings) {
            const { accounts, changed } = parseAccounts(settings.accounts);
            settings.accounts = accounts as Configuration['accounts'];
            if (changed) {
                await updateConfiguration({ accounts });
            }
        }

        return settings as Pick<Configuration, T>;
    } catch (error) {
        console.error('Error reading configuration:', error);
        throw error;
    }
};

// Default empty account
export const defaultEmptyAccount: () => Account = () => ({
    uuid: globalThis.crypto.randomUUID(),
    token: '',
    address: '',
    gitlabCE: false,
    draftInToReviewTab: false,
    hideArchivedProjectMergeRequests: false,
    projectDirectoryPrefix: ''
});
