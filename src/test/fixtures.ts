import { Account, IssueWithAccount, MergeRequestWithAccount, TodoWithAccount } from '../common/types';

export const ACCOUNT_UUID = 'test-account-uuid';

export const testAccount: Account = {
    uuid: ACCOUNT_UUID,
    gitlabCE: false,
    token: 'test-token',
    address: 'https://gitlab.example.com',
    draftInToReviewTab: true,
    hideArchivedProjectMergeRequests: false,
    projectDirectoryPrefix: ''
};

export const testUser = {
    id: 1,
    name: 'Ada Lovelace',
    username: 'ada',
    avatar_url: 'https://example.com/ada.png',
    state: 'active',
    web_url: 'https://gitlab.example.com/ada'
};

export const testMergeRequest = {
    id: 101,
    iid: 7,
    title: 'Fix the pipeline timeout',
    description: 'This **fixes** the timeout.',
    web_url: 'https://gitlab.example.com/group/project/-/merge_requests/7',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    source_branch: 'fix/timeout',
    work_in_progress: false,
    draft: false,
    merge_status: 'can_be_merged',
    detailed_merge_status: 'mergeable',
    user_notes_count: 3,
    blocking_discussions_resolved: true,
    labels: ['ci'],
    references: { full: 'group/project!7', relative: '!7', short: '!7' },
    author: testUser,
    assignees: [testUser],
    reviewers: [],
    pipeline: {
        id: 55,
        iid: 55,
        project_id: 1,
        sha: 'abc',
        ref: 'fix/timeout',
        status: 'success',
        source: 'push',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        web_url: 'https://gitlab.example.com/group/project/-/pipelines/55'
    },
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: []
    },
    accountUuid: ACCOUNT_UUID,
    accountHost: 'gitlab.example.com',
    accountOrigin: 'https://gitlab.example.com'
} as unknown as MergeRequestWithAccount;

export const testIssue = {
    id: 202,
    iid: 9,
    title: 'Broken login form',
    description: 'Users cannot sign in.',
    web_url: 'https://gitlab.example.com/group/project/-/issues/9',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user_notes_count: 2,
    labels: ['bug'],
    references: { full: 'group/project#9', relative: '#9', short: '#9' },
    author: testUser,
    assignees: [testUser],
    accountUuid: ACCOUNT_UUID,
    accountHost: 'gitlab.example.com',
    accountOrigin: 'https://gitlab.example.com'
} as unknown as IssueWithAccount;

export const testTodo = {
    id: 303,
    action_name: 'assigned',
    body: 'Please review the login fix',
    created_at: new Date().toISOString(),
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/7',
    author: testUser,
    target_type: 'MergeRequest',
    target: { iid: 7 },
    accountUuid: ACCOUNT_UUID,
    accountHost: 'gitlab.example.com',
    accountOrigin: 'https://gitlab.example.com'
} as unknown as TodoWithAccount;
