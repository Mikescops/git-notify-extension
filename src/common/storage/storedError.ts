export type StoredError = {
    name?: string;
    message: string;
    stack?: string;
};

export const isStoredError = (value: unknown): value is Error | StoredError => {
    if (value instanceof Error) {
        return true;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.message !== 'string') {
        return false;
    }
    // GitLab entities have an id; serialized Error objects do not.
    if ('id' in record) {
        return false;
    }
    return true;
};

export const toError = (value: Error | StoredError): Error => {
    if (value instanceof Error) {
        return value;
    }
    const error = new Error(value.message);
    if (value.name) {
        error.name = value.name;
    }
    if (value.stack) {
        error.stack = value.stack;
    }
    return error;
};

export const serializeError = (value: unknown): StoredError | null => {
    if (!isStoredError(value)) {
        return null;
    }
    const error = toError(value);
    return {
        name: error.name,
        message: error.message,
        ...(error.stack ? { stack: error.stack } : {})
    };
};
