import { useEffect, useState } from 'react';
import { getConfiguration } from '../../common/storage';
import { sendBackgroundMessage, type BackgroundRequest } from '../../common/messages';
import {
    getCurrentAccountUuids,
    peekGitlabQueryCache,
    readGitlabQueryCache,
    writeGitlabQueryCache
} from '../../common/storage/gitlabQueryCache';

interface UseGitlabQueryOptions<T> {
    cacheKey: string;
    message: BackgroundRequest;
    fallback: T;
    params?: Record<string, unknown>;
    refreshKey?: number | string;
}

interface UseGitlabQueryResult<T> {
    data: T;
    loading: boolean;
    hydrating: boolean;
    refreshing: boolean;
    error?: Error;
    dismissError: () => void;
}

export const useGitlabQuery = <T,>(options: UseGitlabQueryOptions<T>): UseGitlabQueryResult<T> => {
    const { cacheKey, message, fallback, params, refreshKey = 0 } = options;
    const accountUuids = getCurrentAccountUuids();
    const peeked =
        accountUuids !== null ? peekGitlabQueryCache<T>(cacheKey, { accountUuids, params }) : null;
    const [data, setData] = useState<T>(peeked ?? fallback);
    const [hydrating, setHydrating] = useState(peeked === null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(peeked !== null);
    const [error, setError] = useState<Error>();
    const messageKey = JSON.stringify(message);
    const paramsKey = JSON.stringify(params ?? null);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            const { accounts } = await getConfiguration(['accounts']);
            const nextAccountUuids = (accounts ?? []).map((account) => account.uuid);
            const scope = { accountUuids: nextAccountUuids, params };
            const cached = await readGitlabQueryCache<T>(cacheKey, scope);

            if (cancelled) {
                return;
            }

            if (cached !== null) {
                setData(cached);
                setHydrating(false);
                setLoading(false);
                setRefreshing(true);
            } else {
                setData(fallback);
                setHydrating(false);
                setLoading(true);
            }

            try {
                const response = (await sendBackgroundMessage(message)) as T | undefined;
                if (cancelled) {
                    return;
                }
                if (response !== undefined) {
                    setData(response);
                    void writeGitlabQueryCache(cacheKey, response, scope);
                }
                setError(undefined);
            } catch (caught) {
                if (!cancelled) {
                    setError(caught instanceof Error ? caught : new Error('Could not load GitLab data.'));
                }
            } finally {
                if (!cancelled) {
                    setHydrating(false);
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void load();
        return () => {
            cancelled = true;
        };
        // message and params are serialized so callers can pass inline objects
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cacheKey, messageKey, paramsKey, refreshKey]);

    return {
        data,
        loading,
        hydrating,
        refreshing,
        error,
        dismissError: () => setError(undefined)
    };
};
