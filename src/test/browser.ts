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
};
