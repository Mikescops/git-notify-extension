import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alarmsClear, alarmsCreate, resetBrowserMocks } from '../test/browser';
import { ensureFetchAlarm, FETCH_ALARM_NAME, noteFetchOutcome, resetFetchBackoff, toPeriodInMinutes } from './schedule';

describe('fetch alarm schedule', () => {
    beforeEach(() => {
        resetBrowserMocks();
        resetFetchBackoff();
        vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        resetBrowserMocks();
    });

    it('clamps intervals below 30 seconds to 30', () => {
        expect(toPeriodInMinutes(20)).toBe(0.5);
        expect(toPeriodInMinutes(30)).toBe(0.5);
        expect(toPeriodInMinutes(60)).toBe(1);
    });

    it('creates a missing alarm', async () => {
        await ensureFetchAlarm(60);

        expect(alarmsCreate).toHaveBeenCalledWith(FETCH_ALARM_NAME, {
            when: 1_001_000,
            periodInMinutes: 1
        });
    });

    it('keeps an existing alarm', async () => {
        await ensureFetchAlarm(60);
        alarmsCreate.mockClear();
        alarmsClear.mockClear();

        await ensureFetchAlarm(120);

        expect(alarmsClear).not.toHaveBeenCalled();
        expect(alarmsCreate).not.toHaveBeenCalled();
    });

    it('replaces the alarm when the rate changes', async () => {
        await ensureFetchAlarm(60);
        alarmsCreate.mockClear();
        alarmsClear.mockClear();

        await ensureFetchAlarm(120, true);

        expect(alarmsClear).toHaveBeenCalledWith(FETCH_ALARM_NAME);
        expect(alarmsCreate).toHaveBeenCalledWith(FETCH_ALARM_NAME, {
            when: 1_001_000,
            periodInMinutes: 2
        });
    });

    it('backs off after retryable failures and restores the configured rate', async () => {
        await noteFetchOutcome(true, 60);

        expect(alarmsCreate).toHaveBeenCalledWith(FETCH_ALARM_NAME, {
            when: 1_001_000,
            periodInMinutes: 2
        });

        alarmsCreate.mockClear();
        await noteFetchOutcome(false, 60);

        expect(alarmsCreate).toHaveBeenCalledWith(FETCH_ALARM_NAME, {
            when: 1_001_000,
            periodInMinutes: 1
        });
    });
});
