import * as browser from 'webextension-polyfill';
import {
    getMembersOfGroup,
    getPipelineSteps,
    getProjectsList,
    getQuickProjects,
    setTodoAsDone
} from './endpoints/index.js';
import { getConfiguration, migrateLegacySettings, setGlobalError } from '../common/storage/index.js';
import { runRoutine } from './routine.js';
import { logger } from '../common/logger.js';
import { FailFetchSettings, GitLabNoAccount } from '../common/errors.js';
import { FETCH_ALARM_NAME, ensureFetchAlarm } from './schedule.js';
import {
    isBackgroundRequest,
    isGitlabDataUpdatedEvent,
    unknownBackgroundMessageError,
    type BackgroundRequest,
    type GitlabDataUpdatedEvent
} from '../common/messages.js';

logger('Background script loaded');

const REFRESH_COMMAND = 'refresh';

const notifyDataUpdated = () => {
    const message: GitlabDataUpdatedEvent = { type: 'gitlabDataUpdated' };
    void browser.runtime.sendMessage(message).catch(() => undefined);
};

const refreshGitLabData = async () => {
    try {
        await runRoutine({});
        await setGlobalError(null);
        notifyDataUpdated();
    } catch (error) {
        if (error instanceof Error) {
            await setGlobalError(error);
        }
    }
};

const handleBackgroundRequest = (message: BackgroundRequest): Promise<unknown> | unknown => {
    if (message.type === 'ping') {
        return Promise.resolve('pong');
    }

    if (message.type === 'getLatestDataFromGitLab') {
        return (async () => {
            try {
                const { collectedErrors } = await runRoutine({});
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
                const { connectedByUuid } = await runRoutine({ accountUuids: [message.accountUuid] });
                await setGlobalError(null);
                const settings = await getConfiguration(['accounts']);
                const account = settings.accounts?.find((item) => item.uuid === message.accountUuid);
                return {
                    ok: Boolean(connectedByUuid[message.accountUuid]),
                    username: account?.username
                };
            } catch (error) {
                if (error instanceof Error) {
                    await setGlobalError(error);
                }
                return { ok: false };
            }
        })();
    }

    if (message.type === 'setTodoAsDone') {
        return setTodoAsDone(message.accountUuid, message.todoId ?? undefined);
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

    return Promise.reject(unknownBackgroundMessageError(message));
};

browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== FETCH_ALARM_NAME) {
        return;
    }

    await refreshGitLabData();
});

browser.commands.onCommand.addListener((command) => {
    if (command === REFRESH_COMMAND) {
        void refreshGitLabData();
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

browser.runtime.onMessage.addListener((message: unknown) => {
    if (!isBackgroundRequest(message)) {
        if (isGitlabDataUpdatedEvent(message)) {
            return undefined;
        }
        return Promise.reject(unknownBackgroundMessageError(message));
    }

    return handleBackgroundRequest(message);
});
