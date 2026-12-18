import { GitLabHostPermissionDenied } from './errors';
import { hasGitlabHostPermission } from './hostPermission';

export const httpStatusFromError = (error: unknown): number | undefined => {
    if (!error || typeof error !== 'object') {
        return undefined;
    }

    const record = error as Record<string, unknown>;
    if (typeof record.status === 'number') {
        return record.status;
    }

    const nested = [record.cause, record.response, record.error];
    for (const value of nested) {
        if (value && typeof value === 'object') {
            const nestedRecord = value as Record<string, unknown>;
            if (typeof nestedRecord.status === 'number') {
                return nestedRecord.status;
            }
            if (nestedRecord.response && typeof nestedRecord.response === 'object') {
                const status = (nestedRecord.response as { status?: number }).status;
                if (typeof status === 'number') {
                    return status;
                }
            }
        }
    }

    if (typeof record.message === 'string') {
        const match = record.message.match(/\b(429|5\d{2})\b/);
        if (match) {
            return Number(match[1]);
        }
    }

    return undefined;
};

export const isRetryableGitLabError = (error: unknown): boolean => {
    const status = httpStatusFromError(error);
    return status === 429 || (status !== undefined && status >= 500);
};

export const isLikelyHostPermissionError = (error: unknown): boolean => {
    const message = error instanceof Error ? error.message : String(error ?? '');
    return /failed to fetch|networkerror|load failed|access-control-allow-origin/i.test(message);
};

export const wrapGitlabFetchError = async (
    error: unknown,
    fallback: Error,
    address?: string
): Promise<Error> => {
    if (address && isLikelyHostPermissionError(error) && !(await hasGitlabHostPermission(address))) {
        return new GitLabHostPermissionDenied();
    }
    if (error instanceof Error) {
        return error;
    }
    return fallback;
};
