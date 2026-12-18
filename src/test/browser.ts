import { vi } from 'vitest';
import { GroupMember, PickReviewerGroup, PipelineProgressRow, QuickProjectsList } from '../common/types';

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
        return { ok: true, username: 'ada' };
    }
    if (message?.type === 'getProjectsList') {
        const emptyGroups: PickReviewerGroup[] = [];
        return emptyGroups;
    }
    if (message?.type === 'getMembersOfGroup') {
        const emptyMembers: GroupMember[] = [];
        return emptyMembers;
    }
    if (message?.type === 'getQuickProjects') {
        const emptyProjects: QuickProjectsList = { favorites: [], workedOn: [] };
        return emptyProjects;
    }
    if (message?.type === 'getPipelineSteps') {
        const emptyPipelines: PipelineProgressRow[] = [];
        return emptyPipelines;
    }
    return undefined;
};

export const sendMessage = vi.fn(defaultSendMessage);

type RuntimeMessageListener = (message: unknown) => unknown;

const runtimeMessageListeners: RuntimeMessageListener[] = [];

export const addRuntimeMessageListener = vi.fn((listener: RuntimeMessageListener) => {
    runtimeMessageListeners.push(listener);
});

export const removeRuntimeMessageListener = vi.fn((listener: RuntimeMessageListener) => {
    const index = runtimeMessageListeners.indexOf(listener);
    if (index >= 0) {
        runtimeMessageListeners.splice(index, 1);
    }
});

export const emitRuntimeMessage = (message: unknown) => {
    for (const listener of [...runtimeMessageListeners]) {
        listener(message);
    }
};

export const openOptionsPage = vi.fn(async () => undefined);
export const getManifest = vi.fn(() => ({
    action: { default_popup: 'popup/popup.html' }
}));
export const getURL = vi.fn((path: string) => `chrome-extension://test-extension/${path}`);
export const createTab = vi.fn(async () => ({ id: 1 }));
export const setBadgeText = vi.fn(async () => undefined);
export const setBadgeBackgroundColor = vi.fn(async () => undefined);
export const setBadgeTextColor = vi.fn(async () => undefined);

type MockAlarm = {
    name: string;
    scheduledTime: number;
    periodInMinutes?: number;
};

const alarmStore = new Map<string, MockAlarm>();

export const alarmsGet = vi.fn(async (name: string): Promise<MockAlarm | undefined> => alarmStore.get(name));

export const alarmsCreate = vi.fn(
    async (name: string, alarmInfo: { when?: number; delayInMinutes?: number; periodInMinutes?: number }) => {
        alarmStore.set(name, {
            name,
            scheduledTime: alarmInfo.when ?? Date.now(),
            periodInMinutes: alarmInfo.periodInMinutes
        });
    }
);

export const alarmsClear = vi.fn(async (name: string) => alarmStore.delete(name));

export const alarmsOnAlarmAddListener = vi.fn();
export const commandsOnCommandAddListener = vi.fn();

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

const grantedOrigins = new Set<string>();

export const permissionsContains = vi.fn(async (permissions: { origins?: string[] }) => {
    const origins = permissions.origins ?? [];
    return origins.every((origin) => grantedOrigins.has(origin));
});

export const permissionsRequest = vi.fn(async (permissions: { origins?: string[] }) => {
    const origins = permissions.origins ?? [];
    for (const origin of origins) {
        grantedOrigins.add(origin);
    }
    return true;
});

export const browserMock = {
    runtime: {
        sendMessage,
        openOptionsPage,
        getManifest,
        getURL,
        onMessage: {
            addListener: addRuntimeMessageListener,
            removeListener: removeRuntimeMessageListener
        }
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
    alarms: {
        get: alarmsGet,
        create: alarmsCreate,
        clear: alarmsClear,
        onAlarm: {
            addListener: alarmsOnAlarmAddListener
        }
    },
    commands: {
        onCommand: {
            addListener: commandsOnCommandAddListener
        }
    },
    storage: {
        local: {
            get: storageLocalGet,
            set: storageLocalSet,
            remove: storageLocalRemove
        }
    },
    permissions: {
        contains: permissionsContains,
        request: permissionsRequest
    }
};

export const resetBrowserMocks = () => {
    sendMessage.mockReset();
    sendMessage.mockImplementation(defaultSendMessage);
    addRuntimeMessageListener.mockClear();
    removeRuntimeMessageListener.mockClear();
    runtimeMessageListeners.length = 0;
    openOptionsPage.mockClear();
    getManifest.mockClear();
    getManifest.mockImplementation(() => ({
        action: { default_popup: 'popup/popup.html' }
    }));
    getURL.mockClear();
    getURL.mockImplementation((path: string) => `chrome-extension://test-extension/${path}`);
    createTab.mockClear();
    setBadgeText.mockClear();
    setBadgeBackgroundColor.mockClear();
    setBadgeTextColor.mockClear();
    alarmsGet.mockClear();
    alarmsCreate.mockClear();
    alarmsClear.mockClear();
    alarmsOnAlarmAddListener.mockClear();
    commandsOnCommandAddListener.mockClear();
    alarmStore.clear();
    storageLocalGet.mockClear();
    storageLocalSet.mockClear();
    storageLocalRemove.mockClear();
    permissionsContains.mockClear();
    permissionsContains.mockImplementation(async (permissions: { origins?: string[] }) => {
        const origins = permissions.origins ?? [];
        return origins.every((origin) => grantedOrigins.has(origin));
    });
    permissionsRequest.mockClear();
    permissionsRequest.mockImplementation(async (permissions: { origins?: string[] }) => {
        const origins = permissions.origins ?? [];
        for (const origin of origins) {
            grantedOrigins.add(origin);
        }
        return true;
    });
    grantedOrigins.clear();
    for (const key of Object.keys(localStorageData)) {
        delete localStorageData[key];
    }
};
