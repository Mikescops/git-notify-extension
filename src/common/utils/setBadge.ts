import * as browser from 'webextension-polyfill';

type BadgeAction = {
    setBadgeText: (details: { text: string }) => Promise<void> | void;
    setBadgeBackgroundColor: (details: { color: string }) => Promise<void> | void;
    setBadgeTextColor?: (details: { color: string }) => Promise<void> | void;
};

const getAction = (): BadgeAction | undefined => {
    const chromeAction = (globalThis as { chrome?: { action?: BadgeAction } }).chrome?.action;
    return chromeAction ?? browser.action ?? browser.browserAction;
};

export const setBadge = async (text: string, color: string) => {
    const action = getAction();
    if (!action?.setBadgeText) {
        console.error('Extension action badge API is unavailable');
        return;
    }

    await action.setBadgeText({ text });
    await action.setBadgeBackgroundColor({ color });
    if (typeof action.setBadgeTextColor === 'function') {
        await action.setBadgeTextColor({ color: '#ffffff' });
    }
};
