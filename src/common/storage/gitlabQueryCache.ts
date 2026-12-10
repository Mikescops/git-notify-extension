import localforage from 'localforage';

export const GITLAB_QUERY_CACHE_VERSION = 1;

const storage = localforage.createInstance({
    name: 'AppData',
    storeName: 'gitlabQueryCache'
});

const SYNC_PREFIX = 'gitlabQueryCache:';
const CURRENT_ACCOUNTS_KEY = `${SYNC_PREFIX}currentAccounts`;
const memoryCache = new Map<string, GitlabQueryCacheEntry<unknown>>();

export interface GitlabQueryScope {
    accountUuids: string[];
    params?: Record<string, unknown>;
}

interface GitlabQueryCacheEntry<T> {
    version: number;
    data: T;
    scope: string;
    updatedAt: number;
}

const stableParams = (params?: Record<string, unknown>): Record<string, unknown> | null => {
    if (!params) {
        return null;
    }
    return Object.fromEntries(Object.entries(params).sort(([left], [right]) => left.localeCompare(right)));
};

export const serializeGitlabQueryScope = (scope: GitlabQueryScope): string =>
    JSON.stringify({
        accountUuids: [...scope.accountUuids].sort(),
        params: stableParams(scope.params)
    });

export const gitlabQueryStorageKey = (key: string, scope: GitlabQueryScope): string =>
    `${key}:${serializeGitlabQueryScope(scope)}`;

const canUseLocalStorage = (): boolean => {
    try {
        return typeof localStorage !== 'undefined';
    } catch {
        return false;
    }
};

export const getCurrentAccountUuids = (): string[] | null => {
    if (!canUseLocalStorage()) {
        return null;
    }
    try {
        const raw = localStorage.getItem(CURRENT_ACCOUNTS_KEY);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed) || parsed.some((value) => typeof value !== 'string')) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
};

export const setCurrentAccountUuids = (accountUuids: string[]): void => {
    if (!canUseLocalStorage()) {
        return;
    }
    try {
        localStorage.setItem(CURRENT_ACCOUNTS_KEY, JSON.stringify([...accountUuids].sort()));
    } catch {
        return;
    }
};

const readSyncEntry = <T>(storageKey: string): GitlabQueryCacheEntry<T> | null => {
    const memory = memoryCache.get(storageKey) as GitlabQueryCacheEntry<T> | undefined;
    if (memory) {
        return memory.version === GITLAB_QUERY_CACHE_VERSION ? memory : null;
    }
    if (!canUseLocalStorage()) {
        return null;
    }
    try {
        const raw = localStorage.getItem(SYNC_PREFIX + storageKey);
        if (!raw) {
            return null;
        }
        const entry = JSON.parse(raw) as GitlabQueryCacheEntry<T>;
        if (entry.version !== GITLAB_QUERY_CACHE_VERSION) {
            return null;
        }
        memoryCache.set(storageKey, entry);
        return entry;
    } catch {
        return null;
    }
};

const writeSyncEntry = <T>(storageKey: string, entry: GitlabQueryCacheEntry<T>): void => {
    memoryCache.set(storageKey, entry);
    if (!canUseLocalStorage()) {
        return;
    }
    try {
        localStorage.setItem(SYNC_PREFIX + storageKey, JSON.stringify(entry));
    } catch {
        // Ignore quota or private-mode failures; IndexedDB remains the source of truth.
    }
};

const removeSyncEntry = (storageKey: string): void => {
    memoryCache.delete(storageKey);
    if (!canUseLocalStorage()) {
        return;
    }
    try {
        localStorage.removeItem(SYNC_PREFIX + storageKey);
    } catch {
        return;
    }
};

const isEntryForQuery = (storageKey: string, queryKey: string): boolean =>
    storageKey === queryKey || storageKey.startsWith(`${queryKey}:`);

export const peekGitlabQueryCache = <T>(key: string, scope?: GitlabQueryScope): T | null => {
    const resolvedScope =
        scope ??
        (() => {
            const accountUuids = getCurrentAccountUuids();
            return accountUuids ? { accountUuids } : null;
        })();
    if (!resolvedScope) {
        return null;
    }
    const entry = readSyncEntry<T>(gitlabQueryStorageKey(key, resolvedScope));
    if (!entry) {
        return null;
    }
    if (entry.scope !== serializeGitlabQueryScope(resolvedScope)) {
        return null;
    }
    return entry.data;
};

export const readGitlabQueryCache = async <T>(key: string, scope: GitlabQueryScope): Promise<T | null> => {
    const peeked = peekGitlabQueryCache<T>(key, scope);
    if (peeked !== null) {
        return peeked;
    }

    const storageKey = gitlabQueryStorageKey(key, scope);
    const entry = await storage.getItem<GitlabQueryCacheEntry<T>>(storageKey);
    if (!entry || entry.version !== GITLAB_QUERY_CACHE_VERSION) {
        return null;
    }
    writeSyncEntry(storageKey, entry);
    if (entry.scope !== serializeGitlabQueryScope(scope)) {
        return null;
    }
    return entry.data;
};

export const writeGitlabQueryCache = async <T>(
    key: string,
    data: T,
    scope: GitlabQueryScope
): Promise<void> => {
    const storageKey = gitlabQueryStorageKey(key, scope);
    const entry: GitlabQueryCacheEntry<T> = {
        version: GITLAB_QUERY_CACHE_VERSION,
        data,
        scope: serializeGitlabQueryScope(scope),
        updatedAt: Date.now()
    };
    writeSyncEntry(storageKey, entry);
    setCurrentAccountUuids(scope.accountUuids);
    await storage.setItem(storageKey, entry);
};

export const clearGitlabQueryCache = async (key?: string): Promise<void> => {
    if (key) {
        const keys = await storage.keys();
        for (const storageKey of keys) {
            if (isEntryForQuery(storageKey, key)) {
                removeSyncEntry(storageKey);
                await storage.removeItem(storageKey);
            }
        }
        if (canUseLocalStorage()) {
            const syncKeys: string[] = [];
            for (let index = 0; index < localStorage.length; index += 1) {
                const storageKey = localStorage.key(index);
                if (storageKey?.startsWith(SYNC_PREFIX) && isEntryForQuery(storageKey.slice(SYNC_PREFIX.length), key)) {
                    syncKeys.push(storageKey);
                }
            }
            for (const storageKey of syncKeys) {
                localStorage.removeItem(storageKey);
            }
        }
        for (const storageKey of [...memoryCache.keys()]) {
            if (isEntryForQuery(storageKey, key)) {
                memoryCache.delete(storageKey);
            }
        }
        return;
    }

    memoryCache.clear();
    if (canUseLocalStorage()) {
        const keysToRemove: string[] = [];
        for (let index = 0; index < localStorage.length; index += 1) {
            const storageKey = localStorage.key(index);
            if (storageKey?.startsWith(SYNC_PREFIX)) {
                keysToRemove.push(storageKey);
            }
        }
        for (const storageKey of keysToRemove) {
            localStorage.removeItem(storageKey);
        }
    }
    await storage.clear();
};

export const runGitlabQuery = async <T>(options: {
    key: string;
    accountUuids: string[];
    params?: Record<string, unknown>;
    query: () => Promise<T>;
    shouldCache?: (data: T) => boolean;
}): Promise<T> => {
    const { key, accountUuids, params, query, shouldCache = () => true } = options;
    const data = await query();
    if (shouldCache(data)) {
        await writeGitlabQueryCache(key, data, { accountUuids, params });
    }
    return data;
};
