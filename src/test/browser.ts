import { vi } from 'vitest';

export const defaultSendMessage = async (message: { type?: string }) => {
    if (message?.type === 'ping') {
        return 'pong';
    }
    if (message?.type === 'getLatestDataFromGitLab') {
        return true;
    }
    if (message?.type === 'setTodoAsDone') {
        return true;
    }
    if (message?.type === 'updateRefreshRate') {
        return true;
    }
    if (message?.type === 'testAccount') {
        return true;
    }
    if (message?.type === 'getProjectsList') {
        return [];
    }
    return undefined;
};

export const sendMessage = vi.fn(defaultSendMessage);

export const openOptionsPage = vi.fn(async () => undefined);
export const createTab = vi.fn(async () => ({ id: 1 }));
export const setBadgeText = vi.fn(async () => undefined);
export const setBadgeBackgroundColor = vi.fn(async () => undefined);
export const setBadgeTextColor = vi.fn(async () => undefined);

const localStorageData: Record<string, unknown> = {};

const readLocalStorage = (keys?: string | string[] | Record<string, unknown> | null) => {
    if (keys == null) {
        return { ...localStorageData };
    }
    if (typeof keys === 'string') {
        return keys in localStorageData ? { [keys]: localStorageData[keys] } : {};
    }
    if (Array.isArray(keys)) {
        const result: Record<string, unknown> = {};
        for (const key of keys) {
            if (key in localStorageData) {
                result[key] = localStorageData[key];
            }
        }
        return result;
    }
    const result: Record<string, unknown> = { ...keys };
    for (const key of Object.keys(keys)) {
        if (key in localStorageData) {
            result[key] = localStorageData[key];
        }
    }
    return result;
};

export const storageLocalGet = vi.fn(async (keys?: string | string[] | Record<string, unknown> | null) => {
    return readLocalStorage(keys);
});

export const storageLocalSet = vi.fn(async (items: Record<string, unknown>) => {
    Object.assign(localStorageData, items);
});

export const storageLocalRemove = vi.fn(async (keys: string | string[]) => {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const key of list) {
        delete localStorageData[key];
    }
});

export const browserMock = {
    runtime: {
        sendMessage,
        openOptionsPage
    },
    tabs: {
        create: createTab
    },
    action: {
        setBadgeText,
        setBadgeBackgroundColor,
        setBadgeTextColor
    },
    browserAction: {
        setBadgeText,
        setBadgeBackgroundColor
    },
    storage: {
        local: {
            get: storageLocalGet,
            set: storageLocalSet,
            remove: storageLocalRemove
        }
    }
};

export const resetBrowserMocks = () => {
    sendMessage.mockReset();
    sendMessage.mockImplementation(defaultSendMessage);
    openOptionsPage.mockClear();
    createTab.mockClear();
    setBadgeText.mockClear();
    setBadgeBackgroundColor.mockClear();
    setBadgeTextColor.mockClear();
    storageLocalGet.mockClear();
    storageLocalSet.mockClear();
    storageLocalRemove.mockClear();
    for (const key of Object.keys(localStorageData)) {
        delete localStorageData[key];
    }
};
