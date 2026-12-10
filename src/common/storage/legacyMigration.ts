import * as browser from 'webextension-polyfill';
import localforage from 'localforage';
import { Account, Configuration, TabId } from '../types';
import { logger } from '../logger';

const LEGACY_KEYS = [
    'gitlabToken',
    'gitlabAddress',
    'gitlabCE',
    'draftInToReviewTab',
    'projectDirectoryPrefix',
    'refreshRate',
    'defaultTab',
    'alertBadgeCounters'
] as const;

const configStorage = localforage.createInstance({
    name: 'AppConfig',
    storeName: 'configuration'
});

export const mapLegacyDefaultTab = (value: unknown): TabId | undefined => {
    if (typeof value === 'number') {
        const legacyMapping: { [key: number]: TabId } = {
            0: 'to_review',
            1: 'under_review',
            2: 'issues',
            3: 'todo_list'
        };
        return legacyMapping[value] ?? 'to_review';
    }
    if (
        value === 'to_review' ||
        value === 'under_review' ||
        value === 'issues' ||
        value === 'todo_list' ||
        value === 'pick' ||
        value === 'drafts' ||
        value === 'projects'
    ) {
        return value;
    }
    return undefined;
};

const hasExistingAccounts = (value: unknown): boolean => {
    if (Array.isArray(value)) {
        return value.length > 0;
    }
    if (typeof value === 'string' && value.trim() !== '') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) && parsed.length > 0;
        } catch {
            return false;
        }
    }
    return false;
};

const runMigration = async (): Promise<boolean> => {
    const existingAccounts = await configStorage.getItem('accounts');
    if (hasExistingAccounts(existingAccounts)) {
        return false;
    }

    const legacy = await browser.storage.local.get([...LEGACY_KEYS]);
    const token = typeof legacy.gitlabToken === 'string' ? legacy.gitlabToken : '';
    const address = typeof legacy.gitlabAddress === 'string' ? legacy.gitlabAddress : '';

    if (!token && !address) {
        return false;
    }

    const account: Account = {
        uuid: globalThis.crypto.randomUUID(),
        token,
        address,
        gitlabCE: Boolean(legacy.gitlabCE),
        draftInToReviewTab: legacy.draftInToReviewTab === undefined ? true : Boolean(legacy.draftInToReviewTab),
        projectDirectoryPrefix:
            typeof legacy.projectDirectoryPrefix === 'string' ? legacy.projectDirectoryPrefix : ''
    };

    const migrated: Partial<Configuration> = { accounts: [account] };

    if (typeof legacy.refreshRate === 'number') {
        migrated.refreshRate = legacy.refreshRate;
    }
    const defaultTab = mapLegacyDefaultTab(legacy.defaultTab);
    if (defaultTab) {
        migrated.defaultTab = defaultTab;
    }
    if (Array.isArray(legacy.alertBadgeCounters)) {
        migrated.alertBadgeCounters = legacy.alertBadgeCounters.map(Number);
    }

    for (const [key, value] of Object.entries(migrated)) {
        await configStorage.setItem(key, value);
    }
    await browser.storage.local.remove([...LEGACY_KEYS]);
    logger('Migrated 2.x settings into IndexedDB');
    return true;
};

let migration: Promise<boolean> | null = null;

export const migrateLegacySettings = async (): Promise<boolean> => {
    if (!migration) {
        migration = runMigration().catch((error) => {
            console.error('Error migrating 2.x settings:', error);
            migration = null;
            return false;
        });
    }
    return migration;
};

export const resetLegacyMigration = (): void => {
    migration = null;
};
