export const ACCOUNT_UUID = 'test-account-uuid';

const LAST_UPDATE = Date.now() - 5 * 60 * 1000;

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString();
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const testAccount = {
    uuid: ACCOUNT_UUID,
    gitlabCE: false,
    token: 'test-token',
    address: 'https://gitlab.example.com',
    draftInToReviewTab: true,
    projectDirectoryPrefix: ''
};

const avatarUrl = (id: number, username: string) =>
    `https://gitlab.example.com/uploads/-/system/user/avatar/${id}/${username}.png`;

const ada = {
    id: 1,
    name: 'Ada Lovelace',
    username: 'ada',
    avatar_url: avatarUrl(1, 'ada'),
    state: 'active',
    web_url: 'https://gitlab.example.com/ada'
};

const grace = {
    id: 2,
    name: 'Grace Hopper',
    username: 'grace',
    avatar_url: avatarUrl(2, 'grace'),
    state: 'active',
    web_url: 'https://gitlab.example.com/grace'
};

const linus = {
    id: 3,
    name: 'Linus Torvalds',
    username: 'linus',
    avatar_url: avatarUrl(3, 'linus'),
    state: 'active',
    web_url: 'https://gitlab.example.com/linus'
};

const margaret = {
    id: 4,
    name: 'Margaret Hamilton',
    username: 'margaret',
    avatar_url: avatarUrl(4, 'margaret'),
    state: 'active',
    web_url: 'https://gitlab.example.com/margaret'
};

const pipeline = (id: number, status: string, ref: string) => ({
    id,
    iid: id,
    project_id: 1,
    sha: 'abc',
    ref,
    status,
    source: 'push',
    created_at: hoursAgo(3),
    updated_at: hoursAgo(1),
    web_url: `https://gitlab.example.com/pixelswap/git-notify/-/pipelines/${id}`
});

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
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/7',
    created_at: hoursAgo(3),
    source_branch: 'fix/timeout',
    work_in_progress: false,
    draft: false,
    merge_status: 'can_be_merged',
    user_notes_count: 3,
    blocking_discussions_resolved: true,
    references: { full: 'pixelswap/git-notify!7', relative: '!7', short: '!7' },
    author: ada,
    assignees: [ada],
    reviewers: [grace, linus],
    pipeline: pipeline(55, 'success', 'fix/timeout'),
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
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/8',
    created_at: daysAgo(1),
    source_branch: 'docs/polling',
    references: { full: 'pixelswap/git-notify!8', relative: '!8', short: '!8' },
    author: grace,
    assignees: [ada, grace],
    reviewers: [ada],
    user_notes_count: 2,
    blocking_discussions_resolved: true,
    pipeline: pipeline(56, 'success', 'docs/polling'),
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
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/9',
    created_at: daysAgo(2),
    source_branch: 'fix/token-storage',
    merge_status: 'cannot_be_merged',
    user_notes_count: 6,
    blocking_discussions_resolved: false,
    references: { full: 'pixelswap/git-notify!9', relative: '!9', short: '!9' },
    author: grace,
    assignees: [grace],
    reviewers: [ada, margaret],
    pipeline: pipeline(57, 'failed', 'fix/token-storage'),
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: []
    }
};

export const rateLimitMergeRequest = {
    ...unapprovedMergeRequest,
    id: 104,
    iid: 12,
    title: 'Retry GitLab 429s in the poller',
    description: 'Backoff when GitLab rate-limits the todo endpoint.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/12',
    created_at: minutesAgo(42),
    source_branch: 'fix/rate-limit',
    merge_status: 'can_be_merged',
    user_notes_count: 1,
    blocking_discussions_resolved: true,
    references: { full: 'pixelswap/git-notify!12', relative: '!12', short: '!12' },
    author: linus,
    assignees: [linus, ada],
    reviewers: [grace],
    pipeline: pipeline(58, 'running', 'fix/rate-limit'),
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: [{ user: grace }]
    }
};

export const avatarUrlMergeRequest = {
    ...unapprovedMergeRequest,
    id: 105,
    iid: 14,
    title: 'Restore relative avatar URLs',
    description: 'Self-hosted GitLab serves avatars without a host.',
    web_url: 'https://gitlab.example.com/gitlab-org/gitlab/-/merge_requests/14',
    created_at: daysAgo(5),
    source_branch: 'fix/relative-avatars',
    merge_status: 'can_be_merged',
    user_notes_count: 11,
    blocking_discussions_resolved: true,
    references: { full: 'gitlab-org/gitlab!14', relative: '!14', short: '!14' },
    author: margaret,
    assignees: [margaret, ada, grace, linus],
    reviewers: [linus],
    pipeline: pipeline(59, 'success', 'fix/relative-avatars'),
    approvals: {
        user_has_approved: true,
        approved: true,
        approved_by: [{ user: ada }, { user: linus }]
    }
};

export const screenshotClipMergeRequest = {
    ...unapprovedMergeRequest,
    id: 106,
    iid: 18,
    title: 'Clip popup screenshots to content',
    description: 'Stop capturing the empty band below the last list item.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/18',
    created_at: hoursAgo(8),
    source_branch: 'test/clip-screenshots',
    references: { full: 'pixelswap/git-notify!18', relative: '!18', short: '!18' },
    author: ada,
    assignees: [ada, linus],
    reviewers: [grace, margaret],
    user_notes_count: 4,
    blocking_discussions_resolved: true,
    pipeline: pipeline(60, 'success', 'test/clip-screenshots'),
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: []
    }
};

export const draftEmptyStateMergeRequest = {
    ...unapprovedMergeRequest,
    id: 107,
    iid: 21,
    title: 'Experiment with a denser empty state',
    description: 'WIP: try a shorter empty inbox message.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/21',
    created_at: hoursAgo(1),
    source_branch: 'wip/empty-state',
    work_in_progress: true,
    draft: true,
    merge_status: 'can_be_merged',
    user_notes_count: 0,
    blocking_discussions_resolved: true,
    references: { full: 'pixelswap/git-notify!21', relative: '!21', short: '!21' },
    author: linus,
    assignees: [linus],
    reviewers: [],
    pipeline: pipeline(61, 'running', 'wip/empty-state'),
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
    web_url: 'https://gitlab.example.com/pixelswap/web/-/issues/9',
    created_at: daysAgo(2),
    user_notes_count: 2,
    labels: ['bug', 'frontend'],
    references: { full: 'pixelswap/web#9', relative: '#9', short: '#9' },
    author: ada,
    assignees: [ada, grace]
};

export const safariClipIssue = {
    id: 203,
    iid: 18,
    title: 'Safari clips the options checkbox group',
    description: 'The last alert-badge option is cut off on Safari 18.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/issues/18',
    created_at: hoursAgo(6),
    user_notes_count: 8,
    labels: ['bug', 'safari'],
    references: { full: 'pixelswap/git-notify#18', relative: '#18', short: '#18' },
    author: margaret,
    assignees: [margaret, linus]
};

export const badgeDarkModeIssue = {
    id: 204,
    iid: 22,
    title: 'Badge color ignores dark mode',
    description: 'Toolbar badge stays black-on-white in dark Chrome.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/issues/22',
    created_at: daysAgo(1),
    user_notes_count: 0,
    labels: ['ux'],
    references: { full: 'pixelswap/git-notify#22', relative: '#22', short: '#22' },
    author: linus,
    assignees: [ada]
};

export const migrationDocsIssue = {
    id: 205,
    iid: 31,
    title: 'Document the 2.x settings migration',
    description: 'People upgrading from 2.3.0 need a note about IndexedDB.',
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/issues/31',
    created_at: daysAgo(12),
    user_notes_count: 4,
    labels: ['docs'],
    references: { full: 'pixelswap/git-notify#31', relative: '#31', short: '#31' },
    author: grace,
    assignees: [ada, grace, margaret]
};

export const assignedTodo = {
    id: 303,
    action_name: 'assigned',
    body: 'Please review the login fix',
    created_at: hoursAgo(3),
    target_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/7',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 7 }
};

export const mentionedTodo = {
    id: 304,
    action_name: 'mentioned',
    body: 'Can you take a look at the CI job?',
    created_at: hoursAgo(5),
    target_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/9',
    author: grace,
    target_type: 'MergeRequest',
    target: { iid: 9 }
};

export const unmergeableTodo = {
    id: 305,
    action_name: 'unmergeable',
    body: 'chore(deps): update package dependencies across multiple apps and libraries',
    created_at: minutesAgo(11),
    target_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/2945',
    author: linus,
    target_type: 'MergeRequest',
    target: { iid: 2945 }
};

export const buildFailedTodo = {
    id: 306,
    action_name: 'build_failed',
    body: 'chore(deps): update package dependencies across multiple apps and libraries',
    created_at: daysAgo(38),
    target_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/2945',
    author: margaret,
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
    target_url: 'https://gitlab.example.com/pixelswap/web/-/merge_requests/2295',
    author: ada,
    target_type: 'MergeRequest',
    target: { iid: 2295 }
};

export const assignedIssueTodo = {
    id: 309,
    action_name: 'assigned',
    body: 'Update existing free account to make them expire sooner',
    created_at: daysAgo(306),
    target_url: 'https://gitlab.example.com/pixelswap/web/-/issues/268',
    author: margaret,
    target_type: 'Issue',
    target: { iid: 268 }
};

export const populatedAccountData = {
    mrReviewed: 1,
    mrToReview: 3,
    mrReceived: [
        unapprovedMergeRequest,
        failedPipelineMergeRequest,
        rateLimitMergeRequest,
        avatarUrlMergeRequest
    ],
    mrGiven: [approvedMergeRequest, screenshotClipMergeRequest],
    myDrafts: [draftEmptyStateMergeRequest],
    issues: [testIssue, safariClipIssue, badgeDarkModeIssue, migrationDocsIssue],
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

const screenshotProject = (
    id: number,
    name: string,
    pathWithNamespace: string,
    lastActivityAt: string,
    starred: boolean
) => ({
    id,
    name,
    pathWithNamespace,
    webUrl: `https://gitlab.example.com/${pathWithNamespace}`,
    lastActivityAt,
    starred,
    accountUuid: ACCOUNT_UUID,
    accountHost: 'gitlab.example.com'
});

export const populatedQuickProjects = {
    favorites: [
        screenshotProject(11, 'git-notify', 'pixelswap/git-notify', hoursAgo(2), true),
        screenshotProject(12, 'design-system', 'pixelswap/design-system', daysAgo(1), true),
        screenshotProject(13, 'handbook', 'pixelswap/handbook', daysAgo(3), true)
    ],
    workedOn: [
        screenshotProject(21, 'website', 'pixelswap/website', hoursAgo(5), false),
        screenshotProject(22, 'billing-api', 'pixelswap/billing-api', daysAgo(2), false),
        screenshotProject(23, 'infra', 'ops/infra', daysAgo(6), false)
    ]
};

export const gitlabProjectApiPayload = (project: (typeof populatedQuickProjects.favorites)[number]) => ({
    id: project.id,
    name: project.name,
    path_with_namespace: project.pathWithNamespace,
    web_url: project.webUrl,
    last_activity_at: project.lastActivityAt
});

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
    sumAlertBadgeCounters: false,
    refreshRate: 60,
    hiddenTabs: []
};

export const tokenMissingError = {
    name: 'GitLabTokenNotSet',
    message: 'No GitLab token set, visit options.',
    stack: ''
};
