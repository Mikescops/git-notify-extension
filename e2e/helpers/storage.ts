import { Page } from '@playwright/test';
import {
    GITLAB_QUERY_CACHE_VERSION,
    gitlabQueryStorageKey,
    serializeGitlabQueryScope
} from '../../src/common/storage/gitlabQueryCache';
import { ACCOUNT_UUID } from '../fixtures/data';

type StoreEntries = Record<string, unknown>;

const putInStore = async (page: Page, dbName: string, storeName: string, entries: StoreEntries): Promise<void> => {
    await page.evaluate(
        async ({ dbName, storeName, entries }) => {
            const openDb = (): Promise<IDBDatabase> =>
                new Promise((resolve, reject) => {
                    const request = indexedDB.open(dbName);
                    request.onupgradeneeded = () => {
                        const db = request.result;
                        if (!db.objectStoreNames.contains(storeName)) {
                            db.createObjectStore(storeName);
                        }
                    };
                    request.onsuccess = () => {
                        const db = request.result;
                        if (db.objectStoreNames.contains(storeName)) {
                            resolve(db);
                            return;
                        }
                        const nextVersion = db.version + 1;
                        db.close();
                        const upgrade = indexedDB.open(dbName, nextVersion);
                        upgrade.onupgradeneeded = () => {
                            if (!upgrade.result.objectStoreNames.contains(storeName)) {
                                upgrade.result.createObjectStore(storeName);
                            }
                        };
                        upgrade.onsuccess = () => resolve(upgrade.result);
                        upgrade.onerror = () => reject(upgrade.error);
                    };
                    request.onerror = () => reject(request.error);
                });

            const db = await openDb();
            await new Promise<void>((resolve, reject) => {
                const tx = db.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                for (const [key, value] of Object.entries(entries)) {
                    store.put(value, key);
                }
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
            db.close();
        },
        { dbName, storeName, entries }
    );
};

const clearStore = async (page: Page, dbName: string, storeName: string): Promise<void> => {
    await page.evaluate(
        async ({ dbName, storeName }) => {
            await new Promise<void>((resolve, reject) => {
                const request = indexedDB.open(dbName);
                request.onsuccess = () => {
                    const db = request.result;
                    if (!db.objectStoreNames.contains(storeName)) {
                        db.close();
                        resolve();
                        return;
                    }
                    const tx = db.transaction(storeName, 'readwrite');
                    tx.objectStore(storeName).clear();
                    tx.oncomplete = () => {
                        db.close();
                        resolve();
                    };
                    tx.onerror = () => {
                        db.close();
                        reject(tx.error);
                    };
                };
                request.onerror = () => reject(request.error);
            });
        },
        { dbName, storeName }
    );
};

export const seedConfiguration = async (page: Page, configuration: StoreEntries): Promise<void> => {
    await putInStore(page, 'AppConfig', 'configuration', configuration);
};

export const seedAccountData = async (
    page: Page,
    data: StoreEntries,
    accountUuid = ACCOUNT_UUID
): Promise<void> => {
    await putInStore(page, 'AccountData', `account_${accountUuid}`, data);
};

export const seedGlobalError = async (
    page: Page,
    error: { name: string; message: string; stack: string } | null
): Promise<void> => {
    if (!error) {
        await clearStore(page, 'AppData', 'globalError');
        return;
    }
    await putInStore(page, 'AppData', 'globalError', { globalError: error });
};

export const clearGitLabAlarms = async (page: Page): Promise<void> => {
    await page.evaluate(async () => {
        const alarms = (globalThis as { chrome?: { alarms?: { clearAll?: () => Promise<boolean> } } }).chrome?.alarms;
        if (alarms?.clearAll) {
            await alarms.clearAll();
        }
    });
};

export const seedGitlabQueryCache = async (
    page: Page,
    key: string,
    data: unknown,
    accountUuids: string[] = [ACCOUNT_UUID]
): Promise<void> => {
    const scope = { accountUuids };
    const storageKey = gitlabQueryStorageKey(key, scope);
    const entry = {
        version: GITLAB_QUERY_CACHE_VERSION,
        data,
        scope: serializeGitlabQueryScope(scope),
        updatedAt: Date.now()
    };
    await putInStore(page, 'AppData', 'gitlabQueryCache', { [storageKey]: entry });
    await page.evaluate(
        ({ storageKey, entry, accountUuids }) => {
            localStorage.setItem(`gitlabQueryCache:${storageKey}`, JSON.stringify(entry));
            localStorage.setItem('gitlabQueryCache:currentAccounts', JSON.stringify([...accountUuids].sort()));
        },
        { storageKey, entry, accountUuids }
    );
};

export const applyStorage = async (
    page: Page,
    options: {
        configuration?: StoreEntries;
        accountData?: StoreEntries;
        globalError?: { name: string; message: string; stack: string } | null;
        gitlabQueryCache?: { key: string; data: unknown; accountUuids?: string[] };
    }
): Promise<void> => {
    if (options.configuration) {
        await seedConfiguration(page, options.configuration);
    }
    if (options.accountData) {
        await seedAccountData(page, options.accountData);
    }
    if (options.globalError !== undefined) {
        await seedGlobalError(page, options.globalError);
    }
    if (options.gitlabQueryCache) {
        await seedGitlabQueryCache(
            page,
            options.gitlabQueryCache.key,
            options.gitlabQueryCache.data,
            options.gitlabQueryCache.accountUuids
        );
    }
    await clearGitLabAlarms(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
};
