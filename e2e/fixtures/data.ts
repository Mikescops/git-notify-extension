export const ACCOUNT_UUID = 'test-account-uuid';

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
const LAST_UPDATE = Date.now() - 5 * 60 * 1000;

export const testAccount = {
    uuid: ACCOUNT_UUID,
    gitlabCE: false,
    token: 'test-token',
    address: 'https://gitlab.example.com',
    draftInToReviewTab: true,
    projectDirectoryPrefix: ''
};

const ada = {
    id: 1,
    name: 'Ada Lovelace',
    username: 'ada',
    avatar_url: 'https://example.com/ada.png',
    state: 'active',
    web_url: 'https://gitlab.example.com/ada'
};

const grace = {
    id: 2,
    name: 'Grace Hopper',
    username: 'grace',
    avatar_url: 'https://example.com/grace.png',
    state: 'active',
    web_url: 'https://gitlab.example.com/grace'
};

export const unapprovedMergeRequest = {
    id: 101,
    iid: 7,
    title: 'Fix the pipeline timeout',
    description: `# Something

> block quote

- Updated @types/node to version 26.6.6 in various packages.
- Upgraded @types/chrome to version 0.3.7 in apps/code-verify.
- Nested:
  - inner item

1. First numbered step
2. Second numbered step

Changelog: synchronized dependency versions for consistency.

| header | header |
| --- | --- |
| y | y |
| y | y |

---

- [ ] open task
- [x] done task

Use \`pnpm test\` or ~~skip~~ this.

\`\`\`ts
const ready = true;
\`\`\`

yes`,
    web_url: 'https://gitlab.example.com/group/project/-/merge_requests/7',
    created_at: TWO_DAYS_AGO,
    source_branch: 'fix/timeout',
    work_in_progress: false,
    draft: false,
    merge_status: 'can_be_merged',
    user_notes_count: 3,
    blocking_discussions_resolved: true,
    references: { full: 'group/project!7', relative: '!7', short: '!7' },
    author: ada,
    assignees: [ada],
    reviewers: [grace],
    pipeline: {
        id: 55,
        iid: 55,
        project_id: 1,
        sha: 'abc',
        ref: 'fix/timeout',
        status: 'success',
        source: 'push',
        created_at: TWO_DAYS_AGO,
        updated_at: TWO_DAYS_AGO,
        web_url: 'https://gitlab.example.com/group/project/-/pipelines/55'
    },
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: []
    }
};

export const approvedMergeRequest = {
    ...unapprovedMergeRequest,
    id: 102,
    iid: 8,
    title: 'Document the polling interval',
    description: 'Adds a note about the 60s default.',
    web_url: 'https://gitlab.example.com/group/project/-/merge_requests/8',
    source_branch: 'docs/polling',
    references: { full: 'group/project!8', relative: '!8', short: '!8' },
    author: grace,
    assignees: [ada, grace],
    reviewers: [ada],
    user_notes_count: 0,
    blocking_discussions_resolved: true,
    pipeline: {
        ...unapprovedMergeRequest.pipeline,
        id: 56,
        iid: 56,
        status: 'success',
        web_url: 'https://gitlab.example.com/group/project/-/pipelines/56'
    },
    approvals: {
        user_has_approved: true,
        approved: true,
        approved_by: [{ user: ada }]
    }
};

export const failedPipelineMergeRequest = {
    ...unapprovedMergeRequest,
    id: 103,
    iid: 9,
    title: 'Harden token storage',
    description: 'CI is still red on the new job.',
    web_url: 'https://gitlab.example.com/group/project/-/merge_requests/9',
    source_branch: 'fix/token-storage',
    merge_status: 'cannot_be_merged',
    user_notes_count: 6,
    blocking_discussions_resolved: false,
    references: { full: 'group/project!9', relative: '!9', short: '!9' },
    author: grace,
    assignees: [grace],
    reviewers: [ada],
    pipeline: {
        ...unapprovedMergeRequest.pipeline,
        id: 57,
        iid: 57,
        status: 'failed',
        web_url: 'https://gitlab.example.com/group/project/-/pipelines/57'
    },
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: []
    }
};

export const testIssue = {
    id: 202,
    iid: 9,
    title: 'Broken login form',
    description: 'Users cannot sign in.',
    web_url: 'https://gitlab.example.com/group/project/-/issues/9',
    created_at: TWO_DAYS_AGO,
    user_notes_count: 2,
    labels: ['bug', 'frontend'],
    references: { full: 'group/project#9', relative: '#9', short: '#9' },
    author: ada,
    assignees: [ada, grace]
};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString();
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const assignedTodo = {
    id: 303,
    action_name: 'assigned',
    body: 'Please review the login fix',
    created_at: TWO_DAYS_AGO,
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/7',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 7 }
};

export const mentionedTodo = {
    id: 304,
    action_name: 'mentioned',
    body: 'Can you take a look at the CI job?',
    created_at: TWO_DAYS_AGO,
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/9',
    author: grace,
    target_type: 'MergeRequest',
    target: { iid: 9 }
};

export const unmergeableTodo = {
    id: 305,
    action_name: 'unmergeable',
    body: 'chore(deps): update package dependencies across multiple apps and libraries',
    created_at: minutesAgo(11),
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/2945',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 2945 }
};

export const buildFailedTodo = {
    id: 306,
    action_name: 'build_failed',
    body: 'chore(deps): update package dependencies across multiple apps and libraries',
    created_at: daysAgo(38),
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/2945',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 2945 }
};

export const accessNoticeTodo = {
    id: 307,
    action_name: 'access_granted',
    body: 'You now have access to AI-native features. Learn how to set up Code Suggestions and Chat in your IDE',
    created_at: daysAgo(270),
    target_url: 'https://gitlab.example.com/',
    author: grace,
    target_type: 'Namespace',
    target: {}
};

export const mergeTrainTodo = {
    id: 308,
    action_name: 'merge_train_removed',
    body: 'fix: update InboxDetail and Sign components to conditionally display...',
    created_at: daysAgo(277),
    target_url: 'https://gitlab.example.com/group/project/-/merge_requests/2295',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 2295 }
};

export const assignedIssueTodo = {
    id: 309,
    action_name: 'assigned',
    body: 'Update existing free account to make them expire sooner',
    created_at: daysAgo(306),
    target_url: 'https://gitlab.example.com/group/project/-/issues/268',
    author: ada,
    target_type: 'Issue',
    target: { iid: 268 }
};

export const populatedAccountData = {
    mrReviewed: 1,
    mrToReview: 2,
    mrReceived: [unapprovedMergeRequest, failedPipelineMergeRequest],
    mrGiven: [approvedMergeRequest],
    myDrafts: [],
    issues: [testIssue],
    todos: [
        unmergeableTodo,
        buildFailedTodo,
        accessNoticeTodo,
        mergeTrainTodo,
        assignedIssueTodo,
        assignedTodo,
        mentionedTodo
    ],
    lastUpdateDateUnix: LAST_UPDATE,
    errors: {}
};

export const emptyAccountData = {
    mrReviewed: 0,
    mrToReview: 0,
    mrReceived: [],
    mrGiven: [],
    myDrafts: [],
    issues: [],
    todos: [],
    lastUpdateDateUnix: LAST_UPDATE,
    errors: {}
};

export const defaultConfiguration = {
    mode: 'development',
    defaultTab: 'to_review',
    accounts: [testAccount],
    alertBadgeCounters: [0],
    refreshRate: 60
};

export const tokenMissingError = {
    name: 'GitLabTokenNotSet',
    message: 'No GitLab token set, visit options.',
    stack: ''
};
