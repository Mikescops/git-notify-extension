export interface RoutineLockParams {
    accountUuids?: string[];
}

export const mergeRoutineParams = (
    current: RoutineLockParams | null,
    next: RoutineLockParams
): RoutineLockParams => {
    if (!current) {
        return next;
    }
    if (!current.accountUuids || !next.accountUuids) {
        return {};
    }
    return { accountUuids: [...new Set([...current.accountUuids, ...next.accountUuids])] };
};

export const createRoutineLock = <T>(run: (params: RoutineLockParams) => Promise<T>) => {
    let inFlight: Promise<T> | null = null;
    let pending: RoutineLockParams | null = null;
    let pendingWaiters: Array<{
        resolve: (value: T) => void;
        reject: (reason: unknown) => void;
    }> = [];

    const start = (params: RoutineLockParams): Promise<T> => {
        const runOnce = async (): Promise<T> => {
            try {
                const result = await run(params);
                const waiters = pendingWaiters;
                const nextParams = pending;
                pending = null;
                pendingWaiters = [];
                inFlight = null;
                if (nextParams) {
                    const next = start(nextParams);
                    for (const waiter of waiters) {
                        next.then(waiter.resolve, waiter.reject);
                    }
                } else {
                    for (const waiter of waiters) {
                        waiter.resolve(result);
                    }
                }
                return result;
            } catch (error) {
                const waiters = pendingWaiters;
                const nextParams = pending;
                pending = null;
                pendingWaiters = [];
                inFlight = null;
                if (nextParams) {
                    const next = start(nextParams);
                    for (const waiter of waiters) {
                        next.then(waiter.resolve, waiter.reject);
                    }
                } else {
                    for (const waiter of waiters) {
                        waiter.reject(error);
                    }
                }
                throw error;
            }
        };

        inFlight = runOnce();
        return inFlight;
    };

    const enqueue = (params: RoutineLockParams = {}): Promise<T> => {
        if (inFlight) {
            pending = mergeRoutineParams(pending, params);
            return new Promise((resolve, reject) => {
                pendingWaiters.push({ resolve, reject });
            });
        }
        return start(params);
    };

    const reset = () => {
        inFlight = null;
        pending = null;
        pendingWaiters = [];
    };

    return { enqueue, reset };
};
