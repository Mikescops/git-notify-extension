import * as browser from 'webextension-polyfill';

export const BACKGROUND_REQUEST_TYPES = [
    'ping',
    'getLatestDataFromGitLab',
    'testAccount',
    'setTodoAsDone',
    'getProjectsList',
    'getQuickProjects',
    'getPipelineSteps',
    'getMembersOfGroup',
    'updateRefreshRate'
] as const;

export type BackgroundRequestType = (typeof BACKGROUND_REQUEST_TYPES)[number];

export type PingRequest = { type: 'ping' };
export type GetLatestDataFromGitLabRequest = { type: 'getLatestDataFromGitLab' };
export type TestAccountRequest = { type: 'testAccount'; accountUuid: string };
export type SetTodoAsDoneRequest = {
    type: 'setTodoAsDone';
    accountUuid?: string;
    todoId?: number | null;
};
export type GetProjectsListRequest = { type: 'getProjectsList' };
export type GetQuickProjectsRequest = { type: 'getQuickProjects' };
export type GetPipelineStepsRequest = { type: 'getPipelineSteps' };
export type GetMembersOfGroupRequest = {
    type: 'getMembersOfGroup';
    groupId: number;
    accountUuid?: string;
};
export type UpdateRefreshRateRequest = { type: 'updateRefreshRate'; interval: number };

export type BackgroundRequest =
    | PingRequest
    | GetLatestDataFromGitLabRequest
    | TestAccountRequest
    | SetTodoAsDoneRequest
    | GetProjectsListRequest
    | GetQuickProjectsRequest
    | GetPipelineStepsRequest
    | GetMembersOfGroupRequest
    | UpdateRefreshRateRequest;

export type GitlabDataUpdatedEvent = { type: 'gitlabDataUpdated' };

export type BackgroundMessage = BackgroundRequest | GitlabDataUpdatedEvent;

export const isBackgroundRequest = (message: unknown): message is BackgroundRequest => {
    if (!message || typeof message !== 'object' || !('type' in message)) {
        return false;
    }
    const type = (message as { type: unknown }).type;
    return typeof type === 'string' && (BACKGROUND_REQUEST_TYPES as readonly string[]).includes(type);
};

export const unknownBackgroundMessageError = (message: unknown): Error => {
    const type =
        message && typeof message === 'object' && 'type' in message
            ? String((message as { type: unknown }).type)
            : typeof message;
    return new Error(`Unknown background message: ${type}`);
};

export const isGitlabDataUpdatedEvent = (message: unknown): message is GitlabDataUpdatedEvent =>
    Boolean(
        message &&
            typeof message === 'object' &&
            'type' in message &&
            (message as { type: unknown }).type === 'gitlabDataUpdated'
    );

export const sendBackgroundMessage = (message: BackgroundRequest): Promise<unknown> =>
    browser.runtime.sendMessage(message);
