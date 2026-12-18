import * as browser from 'webextension-polyfill';

export const FETCH_ALARM_NAME = 'fetchGitLab';

const MIN_REFRESH_SECONDS = 30;
export const MAX_BACKOFF_SECONDS = 15 * 60;
const FIRST_FETCH_DELAY_MS = 1000;

let consecutiveRetryableFailures = 0;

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

export const resetFetchBackoff = (): void => {
    consecutiveRetryableFailures = 0;
};

export const noteFetchOutcome = async (
    hadRetryableFailure: boolean,
    configuredRateSeconds: number
): Promise<void> => {
    if (hadRetryableFailure) {
        consecutiveRetryableFailures += 1;
        const delay = Math.min(
            MAX_BACKOFF_SECONDS,
            Math.max(MIN_REFRESH_SECONDS, configuredRateSeconds) * 2 ** consecutiveRetryableFailures
        );
        await ensureFetchAlarm(delay, true);
        return;
    }

    if (consecutiveRetryableFailures > 0) {
        consecutiveRetryableFailures = 0;
        await ensureFetchAlarm(configuredRateSeconds, true);
    }
};
