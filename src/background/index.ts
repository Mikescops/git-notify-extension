import * as browser from 'webextension-polyfill';
import {
    getMembersOfGroup,
    getPipelineSteps,
    getProjectsList,
    getQuickProjects,
    setTodoAsDone
} from './endpoints/index.js';
import { getConfiguration, migrateLegacySettings, setGlobalError } from '../common/storage/index.js';
import { routine } from './routine.js';
import { logger } from '../common/logger.js';
import { FailFetchSettings, GitLabNoAccount } from '../common/errors.js';
import { FETCH_ALARM_NAME, ensureFetchAlarm } from './schedule.js';

logger('Background script loaded');

const notifyDataUpdated = () => {
    void browser.runtime.sendMessage({ type: 'gitlabDataUpdated' }).catch(() => undefined);
};

browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== FETCH_ALARM_NAME) {
        return;
    }

    try {
        await routine({});
        await setGlobalError(null);
        notifyDataUpdated();
    } catch (error) {
        if (error instanceof Error) {
            await setGlobalError(error);
        }
    }
});

migrateLegacySettings()
    .then(() => getConfiguration(['accounts', 'refreshRate']))
    .then(async (settings) => {
        if (!settings) {
            await setGlobalError(new FailFetchSettings());
        }

        if (!settings.accounts || settings.accounts.length === 0) {
            await setGlobalError(new GitLabNoAccount());
        }

        await ensureFetchAlarm(settings.refreshRate);
    });

browser.runtime.onMessage.addListener((message: any) => {
    if (message.type === 'ping') {
        return Promise.resolve('pong');
    }

    if (message.type === 'getLatestDataFromGitLab') {
        return (async () => {
            try {
                const { collectedErrors } = await routine({});
                await setGlobalError(null);
                return collectedErrors.length === 0;
            } catch (error) {
                if (error instanceof Error) {
                    await setGlobalError(error);
                }
                return false;
            }
        })();
    }

    if (message.type === 'testAccount') {
        return (async () => {
            try {
                const { collectedErrors } = await routine({ accountUuids: [message.accountUuid] });
                await setGlobalError(null);
                return collectedErrors.length === 0;
            } catch (error) {
                if (error instanceof Error) {
                    await setGlobalError(error);
                }
                return false;
            }
        })();
    }

    if (message.type === 'setTodoAsDone') {
        return setTodoAsDone(message.accountUuid, message.todoId);
    }

    if (message.type === 'getProjectsList') {
        return getProjectsList();
    }

    if (message.type === 'getQuickProjects') {
        return getQuickProjects();
    }

    if (message.type === 'getPipelineSteps') {
        return getPipelineSteps();
    }

    if (message.type === 'getMembersOfGroup') {
        return getMembersOfGroup(message.groupId, message.accountUuid);
    }

    if (message.type === 'updateRefreshRate') {
        return ensureFetchAlarm(message.interval, true);
    }
});
