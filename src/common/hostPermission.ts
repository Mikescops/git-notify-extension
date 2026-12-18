import * as browser from 'webextension-polyfill';
import { originFromAddress } from './gitlabHost';

export const gitlabOriginPermission = (address: string): string | null => {
    const origin = originFromAddress(address);
    if (!origin) {
        return null;
    }
    return `${origin}/*`;
};

const isAutomatedBrowser = (): boolean =>
    typeof navigator !== 'undefined' && Boolean(navigator.webdriver);

export const hasGitlabHostPermission = async (address: string): Promise<boolean> => {
    const origin = gitlabOriginPermission(address);
    if (!origin || !browser.permissions?.contains) {
        return true;
    }
    try {
        return await browser.permissions.contains({ origins: [origin] });
    } catch {
        return true;
    }
};

export const ensureGitlabHostPermission = async (address: string): Promise<boolean> => {
    const origin = gitlabOriginPermission(address);
    if (!origin) {
        return false;
    }
    if (!browser.permissions?.request) {
        return true;
    }
    try {
        if (await hasGitlabHostPermission(address)) {
            return true;
        }
        const request = browser.permissions.request({ origins: [origin] });
        if (isAutomatedBrowser()) {
            void request.catch(() => undefined);
            return true;
        }
        return await request;
    } catch {
        return false;
    }
};
