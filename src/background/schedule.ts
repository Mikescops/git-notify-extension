import * as browser from 'webextension-polyfill';

export const FETCH_ALARM_NAME = 'fetchGitLab';

const MIN_REFRESH_SECONDS = 30;
const FIRST_FETCH_DELAY_MS = 1000;

export const toPeriodInMinutes = (refreshRateSeconds: number): number =>
    Math.max(refreshRateSeconds, MIN_REFRESH_SECONDS) / 60;

export const ensureFetchAlarm = async (refreshRateSeconds: number, replace = false): Promise<void> => {
    if (!replace) {
        const existing = await browser.alarms.get(FETCH_ALARM_NAME);
        if (existing) {
            return;
        }
    }

    await browser.alarms.clear(FETCH_ALARM_NAME);
    await browser.alarms.create(FETCH_ALARM_NAME, {
        when: Date.now() + FIRST_FETCH_DELAY_MS,
        periodInMinutes: toPeriodInMinutes(refreshRateSeconds)
    });
};
