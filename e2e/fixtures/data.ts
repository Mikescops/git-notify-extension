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
    hideArchivedProjectMergeRequests: false,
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
    avatar_url: '/uploads/-/system/user/avatar/4/margaret.png',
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
    description: `CI jobs on \`test\` started hitting the 60s timeout after the runner image bump.

> \`pnpm install\` now sits idle until GitLab kills the job.

## Changes

- Raise the \`test\` job timeout from 60s to 15m in \`.gitlab-ci.yml\`
- Cache \`node_modules\` on \`main\` and \`release/*\`
- Nested fallback:
  - Restore the previous cache key if the lockfile is unchanged

1. Confirm the cache key matches \`pnpm-lock.yaml\`
2. Watch the next nightly pipeline on \`pixelswap/git-notify\`

| Job | Before | After |
| --- | --- | --- |
| test | timeout at 60s | ~2m |
| lint | 48s | 51s |

- [x] Reproduced on \`main\`
- [ ] Open a follow-up for the runner image

\`\`\`yaml
test:
  timeout: 15 minutes
\`\`\`

Run \`pnpm test\` locally before merging.`,
    web_url: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/7',
    created_at: hoursAgo(3),
    updated_at: hoursAgo(2),
    source_branch: 'fix/timeout',
    work_in_progress: false,
    draft: false,
    merge_status: 'can_be_merged',
    detailed_merge_status: 'mergeable',
    user_notes_count: 3,
    blocking_discussions_resolved: true,
    labels: ['ci'],
    references: { full: 'pixelswap/git-notify!7', relative: '!7', short: '!7' },
    author: ada,
    assignees: [ada],
    reviewers: [grace, linus],
    pipeline: pipeline(55, 'success', 'fix/timeout'),
    approvals: {
        user_has_approved: false,
        approved: false,
        approved_by: [] as Array<{ user: typeof ada }>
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
    updated_at: daysAgo(1),
    source_branch: 'fix/token-storage',
    merge_status: 'cannot_be_merged',
    detailed_merge_status: 'conflict',
    user_notes_count: 6,
    blocking_discussions_resolved: false,
    labels: ['security'],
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
    updated_at: hoursAgo(10),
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

const gitlabJob = (
    id: number,
    stage: string,
    name: string,
    status: string,
    duration: number | null = null,
    extra: { allowFailure?: boolean; failureReason?: string } = {}
) => ({
    id,
    name,
    stage,
    status,
    web_url: `https://gitlab.example.com/pixelswap/git-notify/-/jobs/${id}`,
    duration,
    allow_failure: extra.allowFailure ?? false,
    failure_reason: extra.failureReason
});

const gitlabBridge = (id: number, stage: string, name: string, status: string, downstreamId: number) => ({
    id,
    name,
    stage,
    status,
    web_url: `https://gitlab.example.com/pixelswap/git-notify/-/jobs/${id}`,
    downstream_pipeline: {
        web_url: `https://gitlab.example.com/pixelswap/docs/-/pipelines/${downstreamId}`
    }
});

export const gitlabPipelineJobs: Record<
    number,
    { status: string; jobs: ReturnType<typeof gitlabJob>[]; bridges: ReturnType<typeof gitlabBridge>[] }
> = {
    55: {
        status: 'success',
        jobs: [
            gitlabJob(501, 'test', 'lint', 'success', 12),
            gitlabJob(502, 'test', 'unit', 'success', 64),
            gitlabJob(503, 'deploy', 'pages', 'success', 22)
        ],
        bridges: []
    },
    57: {
        status: 'failed',
        jobs: [
            gitlabJob(571, 'build', 'compile', 'success', 48),
            gitlabJob(572, 'test', 'lint', 'success', 14),
            gitlabJob(573, 'test', 'unit', 'failed', 31, { failureReason: 'script_failure' }),
            gitlabJob(574, 'deploy', 'pages', 'skipped'),
            gitlabJob(575, 'deploy', 'staging', 'skipped')
        ],
        bridges: []
    },
    58: {
        status: 'running',
        jobs: [
            gitlabJob(581, '.pre', 'install', 'success', 72),
            gitlabJob(582, 'test', 'lint', 'success', 18),
            gitlabJob(583, 'test', 'unit', 'running'),
            gitlabJob(584, 'deploy', 'staging', 'skipped')
        ],
        bridges: [gitlabBridge(585, 'deploy', 'docs', 'created', 9)]
    }
};

export const pipelineScreenshotAccountData = {
    ...populatedAccountData,
    mrReceived: [unapprovedMergeRequest, failedPipelineMergeRequest, rateLimitMergeRequest],
    mrGiven: [],
    myDrafts: []
};

export const populatedPipelineSteps = [unapprovedMergeRequest, failedPipelineMergeRequest, rateLimitMergeRequest].map(
    (mergeRequest) => {
        const pipelineId = mergeRequest.pipeline.id;
        const fixture = gitlabPipelineJobs[pipelineId];
        const jobs = fixture?.jobs ?? [];
        const bridges = fixture?.bridges ?? [];
        return {
            key: `${ACCOUNT_UUID}:${pipelineId}`,
            accountUuid: ACCOUNT_UUID,
            accountHost: 'gitlab.example.com',
            mergeRequest: {
                iid: mergeRequest.iid,
                title: mergeRequest.title,
                webUrl: mergeRequest.web_url,
                reference: mergeRequest.references.full
            },
            pipeline: {
                id: pipelineId,
                projectId: mergeRequest.pipeline.project_id,
                status: fixture?.status ?? mergeRequest.pipeline.status,
                ref: mergeRequest.pipeline.ref,
                webUrl: mergeRequest.pipeline.web_url,
                updatedAt: mergeRequest.pipeline.updated_at
            },
            stages: (() => {
                const steps = [
                    ...jobs.map((job) => ({
                        id: job.id,
                        kind: 'job' as const,
                        stage: job.stage,
                        name: job.name,
                        status: job.status,
                        webUrl: job.web_url,
                        duration: job.duration,
                        allowFailure: job.allow_failure,
                        failureReason: job.failure_reason ?? null
                    })),
                    ...bridges.map((bridge) => ({
                        id: bridge.id,
                        kind: 'bridge' as const,
                        stage: bridge.stage,
                        name: bridge.name,
                        status: bridge.status,
                        webUrl: bridge.downstream_pipeline.web_url,
                        duration: null,
                        allowFailure: false,
                        failureReason: null
                    }))
                ].sort((left, right) => left.id - right.id);
                const byStage = new Map<string, typeof steps>();
                for (const step of steps) {
                    const existing = byStage.get(step.stage);
                    if (existing) {
                        existing.push(step);
                    } else {
                        byStage.set(step.stage, [step]);
                    }
                }
                return [...byStage.entries()].map(([name, stageSteps]) => ({ name, steps: stageSteps }));
            })()
        };
    }
);

export const gitlabPipelineRoutePayload = (pathname: string): unknown | null => {
    const jobsMatch = pathname.match(/\/api\/v4\/projects\/\d+\/pipelines\/(\d+)\/jobs$/);
    if (jobsMatch) {
        return gitlabPipelineJobs[Number(jobsMatch[1])]?.jobs ?? [];
    }
    const bridgesMatch = pathname.match(/\/api\/v4\/projects\/\d+\/pipelines\/(\d+)\/bridges$/);
    if (bridgesMatch) {
        return gitlabPipelineJobs[Number(bridgesMatch[1])]?.bridges ?? [];
    }
    const showMatch = pathname.match(/\/api\/v4\/projects\/\d+\/pipelines\/(\d+)$/);
    if (showMatch) {
        const id = Number(showMatch[1]);
        const fixture = gitlabPipelineJobs[id];
        if (!fixture) {
            return {};
        }
        return {
            id,
            status: fixture.status,
            updated_at: hoursAgo(1),
            web_url: `https://gitlab.example.com/pixelswap/git-notify/-/pipelines/${id}`
        };
    }
    return null;
};

const people = [ada, grace, linus, margaret];
const pipelineStatuses = ['success', 'failed', 'running', 'success'] as const;

const denseMergeRequest = (
    index: number,
    title: string,
    extras: Partial<typeof unapprovedMergeRequest> = {}
): typeof unapprovedMergeRequest => {
    const id = 1100 + index;
    const author = people[index % people.length];
    const assignee = people[(index + 1) % people.length];
    const reviewer = people[(index + 2) % people.length];
    const status = pipelineStatuses[index % pipelineStatuses.length];
    const branch = extras.source_branch ?? `feat/dense-${index}`;
    const projectPath = index % 4 === 3 ? 'gitlab-org/gitlab' : 'pixelswap/git-notify';
    return {
        ...unapprovedMergeRequest,
        id,
        iid: id,
        title,
        description: extras.description ?? `Notes for ${title}.`,
        web_url: `https://gitlab.example.com/${projectPath}/-/merge_requests/${id}`,
        created_at: hoursAgo((index % 40) + 1),
        updated_at: hoursAgo((index % 20) + 1),
        source_branch: branch,
        labels: index % 2 === 0 ? ['ci'] : ['ux'],
        references: { full: `${projectPath}!${id}`, relative: `!${id}`, short: `!${id}` },
        author,
        assignees: [assignee, author],
        reviewers: [reviewer],
        user_notes_count: (index % 9) + 1,
        blocking_discussions_resolved: index % 3 !== 0,
        pipeline: pipeline(2100 + index, status, branch),
        approvals: {
            user_has_approved: index % 5 === 0,
            approved: index % 5 === 0,
            approved_by: index % 5 === 0 ? [{ user: ada }] : ([] as Array<{ user: typeof ada }>)
        },
        ...extras
    };
};

const denseIssue = (index: number, title: string, labels: string[]): typeof testIssue => {
    const id = 2200 + index;
    const author = people[index % people.length];
    const projectPath = index % 3 === 2 ? 'pixelswap/web' : 'pixelswap/git-notify';
    return {
        ...testIssue,
        id,
        iid: id,
        title,
        description: `${title} on the dense inbox.`,
        web_url: `https://gitlab.example.com/${projectPath}/-/issues/${id}`,
        created_at: daysAgo((index % 14) + 1),
        updated_at: daysAgo((index % 7) + 1),
        user_notes_count: (index % 7) + 1,
        labels,
        references: { full: `${projectPath}#${id}`, relative: `#${id}`, short: `#${id}` },
        author,
        assignees: [author, people[(index + 1) % people.length]]
    };
};

const denseTodo = (
    index: number,
    actionName: string,
    body: string,
    targetType: 'MergeRequest' | 'Issue' | 'Namespace' = 'MergeRequest'
) => {
    const id = 3300 + index;
    const author = people[index % people.length];
    const iid = 4000 + index;
    return {
        id,
        action_name: actionName,
        body,
        created_at: hoursAgo((index % 72) + 1),
        target_url:
            targetType === 'Namespace'
                ? 'https://gitlab.example.com/'
                : `https://gitlab.example.com/pixelswap/git-notify/-/${targetType === 'Issue' ? 'issues' : 'merge_requests'}/${iid}`,
        author,
        target_type: targetType,
        target: targetType === 'Namespace' ? {} : { iid }
    };
};

const REVIEW_TITLES = [
    'Fix the pipeline timeout',
    'Harden token storage',
    'Retry GitLab 429s in the poller',
    'Restore relative avatar URLs',
    'Cache merge request extra info',
    'Show draft badge in the under-review tab',
    'Handle empty todo lists',
    'Add keyboard shortcut for refresh',
    'Persist last opened tab',
    'Collapse long markdown descriptions',
    'Respect GitLab CE missing approvals API',
    'Throttle badge updates',
    'Fix avatar fallback for relative URLs',
    'Surface unresolved threads in the list',
    'Align pipeline badge colors',
    'Remember collapsed description state'
];

const UNDER_REVIEW_TITLES = [
    'Document the polling interval',
    'Clip popup screenshots to content',
    'Polish the options layout',
    'Add a pick-reviewer empty state',
    'Group projects by host',
    'Hide unused nav tabs',
    'Support multiple GitLab accounts',
    'Refresh starred projects on demand',
    'Show last activity on projects',
    'Fix tooltip overflow on narrow popup'
];

const DRAFT_TITLES = [
    'Experiment with a denser empty state',
    'Draft: rewrite the poller in workers',
    'Draft: primer dark theme audit',
    'Draft: split account storage',
    'Draft: add issue labels filter',
    'Draft: keyboard nav for the list',
    'Draft: firefox options clip',
    'Draft: store listing collage'
];

const ISSUE_TITLES: Array<[string, string[]]> = [
    ['Broken login form', ['bug', 'frontend']],
    ['Safari clips the options checkbox group', ['bug', 'safari']],
    ['Badge color ignores dark mode', ['ux']],
    ['Document the 2.x settings migration', ['docs']],
    ['Popup flashes white in dark mode', ['bug', 'ux']],
    ['Nav counters wrap on Edge', ['bug']],
    ['Empty inbox ghost is too large', ['ux']],
    ['Markdown tables overflow the list', ['bug']],
    ['Token field is not masked', ['security']],
    ['Projects search is case sensitive', ['ux']],
    ['To-do mark as done is slow', ['perf']],
    ['Onboarding copy mentions Chrome only', ['docs']]
];

const TODO_ROWS: Array<[string, string, 'MergeRequest' | 'Issue' | 'Namespace']> = [
    ['unmergeable', 'chore(deps): update package dependencies across multiple apps', 'MergeRequest'],
    ['build_failed', 'Harden token storage', 'MergeRequest'],
    ['assigned', 'Please review the login fix', 'MergeRequest'],
    ['mentioned', 'Can you take a look at the CI job?', 'MergeRequest'],
    ['assigned', 'Update existing free account to make them expire sooner', 'Issue'],
    ['merge_train_removed', 'fix: update InboxDetail and Sign components', 'MergeRequest'],
    ['approval_required', 'Cache merge request extra info', 'MergeRequest'],
    ['build_failed', 'Retry GitLab 429s in the poller', 'MergeRequest'],
    ['assigned', 'Broken login form', 'Issue'],
    ['mentioned', 'Surface unresolved threads in the list', 'MergeRequest'],
    ['unmergeable', 'Align pipeline badge colors', 'MergeRequest'],
    ['marked', 'Persist last opened tab', 'MergeRequest'],
    ['assigned', 'Safari clips the options checkbox group', 'Issue'],
    ['build_failed', 'Throttle badge updates', 'MergeRequest'],
    ['approval_required', 'Group projects by host', 'MergeRequest'],
    ['mentioned', 'Document the 2.x settings migration', 'Issue'],
    ['unmergeable', 'Fix tooltip overflow on narrow popup', 'MergeRequest'],
    ['access_granted', 'You now have access to AI-native features', 'Namespace']
];

const FAVORITE_PROJECTS = [
    'git-notify',
    'design-system',
    'handbook',
    'web',
    'mobile',
    'api-gateway',
    'auth',
    'billing',
    'docs',
    'cli'
];

const WORKED_ON_PROJECTS = [
    'website',
    'billing-api',
    'infra',
    'observability',
    'ci-templates',
    'terraform',
    'design-tokens',
    'status-page',
    'sdk',
    'playground'
];

export const denseAccountData = {
    mrReviewed: 10,
    mrToReview: REVIEW_TITLES.length,
    mrReceived: REVIEW_TITLES.map((title, index) => denseMergeRequest(index, title)),
    mrGiven: UNDER_REVIEW_TITLES.map((title, index) =>
        denseMergeRequest(100 + index, title, {
            approvals: {
                user_has_approved: true,
                approved: index < 6,
                approved_by: [{ user: ada }]
            }
        })
    ),
    myDrafts: DRAFT_TITLES.map((title, index) =>
        denseMergeRequest(200 + index, title, {
            draft: true,
            work_in_progress: true,
            source_branch: `wip/dense-${index}`
        })
    ),
    issues: ISSUE_TITLES.map(([title, labels], index) => denseIssue(index, title, labels)),
    todos: TODO_ROWS.map(([action, body, targetType], index) => denseTodo(index, action, body, targetType)),
    lastUpdateDateUnix: LAST_UPDATE,
    errors: {}
};

export const denseQuickProjects = {
    favorites: FAVORITE_PROJECTS.map((name, index) =>
        screenshotProject(110 + index, name, `pixelswap/${name}`, hoursAgo(index + 1), true)
    ),
    workedOn: WORKED_ON_PROJECTS.map((name, index) =>
        screenshotProject(210 + index, name, index === 2 ? `ops/${name}` : `pixelswap/${name}`, daysAgo(index + 1), false)
    )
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
    sumAlertBadgeCounters: false,
    refreshRate: 60,
    hiddenTabs: []
};

export const tokenMissingError = {
    name: 'GitLabTokenNotSet',
    message: 'No GitLab token set, visit options.',
    stack: ''
};
