import {
    Gitlab,
    ExpandedMergeRequestSchema,
    IssueSchema,
    MergeRequestLevelMergeRequestApprovalSchema,
    MergeRequestReviewerSchema,
    ApprovedByEntitySchema,
    MemberSchema,
    TodoSchema
} from '@gitbeaker/rest';

export type GitlabAPI = InstanceType<typeof Gitlab>;

export type ErrorKeys = 'mrReceived' | 'mrGiven' | 'myDrafts' | 'issues' | 'todos' | 'general';

export interface MergeRequestsDetails extends ExpandedMergeRequestSchema {
    approvals: Approvals | MergeRequestLevelMergeRequestApprovalSchema;
    reviewerStates?: MergeRequestReviewerSchema[];
}

export interface Approvals {
    user_has_approved: boolean;
    approved: boolean;
    approved_by: ApprovedByEntitySchema[];
    // missing types here
}

export interface GetSettingsResponse {
    accounts: Account[];
    alertBadgeCounters: number[];
}

export interface GroupMember extends MemberSchema {
    mergeRequestsCount: number;
}

export type TabId =
    | 'to_review'
    | 'under_review'
    | 'issues'
    | 'todo_list'
    | 'pick'
    | 'drafts'
    | 'pipelines'
    | 'projects';

export type PipelineStepKind = 'job' | 'bridge';

export interface PipelineStep {
    id: number;
    kind: PipelineStepKind;
    stage: string;
    name: string;
    status: string;
    webUrl: string;
    duration: number | null;
    allowFailure: boolean;
    failureReason: string | null;
}

export interface PipelineStage {
    name: string;
    steps: PipelineStep[];
}

export interface PipelineProgressRow {
    key: string;
    accountUuid: string;
    accountHost: string;
    mergeRequest: {
        iid: number;
        title: string;
        webUrl: string;
        reference: string;
    };
    pipeline: {
        id: number;
        projectId: number;
        status: string;
        ref: string;
        webUrl: string;
        updatedAt: string;
    };
    stages: PipelineStage[];
    error?: string;
}

export interface QuickProject {
    id: number;
    name: string;
    pathWithNamespace: string;
    webUrl: string;
    lastActivityAt: string;
    starred: boolean;
    accountUuid: string;
    accountHost: string;
}

export interface QuickProjectsList {
    favorites: QuickProject[];
    workedOn: QuickProject[];
}

export interface Configuration {
    mode: 'production' | 'development';
    defaultTab: TabId;
    accounts: Account[];
    alertBadgeCounters: number[];
    sumAlertBadgeCounters: boolean;
    refreshRate: number;
    hiddenTabs: TabId[];
}

export interface Account {
    uuid: string;
    gitlabCE: boolean;
    token: string;
    address: string;
    username?: string;
    nickname?: string;
    draftInToReviewTab: boolean;
    hideArchivedProjectMergeRequests: boolean;
    projectDirectoryPrefix: string;
}

export interface AccountIdentity {
    accountUuid: string;
    accountHost: string;
    accountOrigin?: string;
}

export interface MergeRequestWithAccount extends MergeRequestsDetails, AccountIdentity {}

export interface IssueWithAccount extends IssueSchema, AccountIdentity {}

export interface TodoWithAccount extends TodoSchema, AccountIdentity {}

export interface PickReviewerGroup {
    id: number;
    name: string;
    accountUuid: string;
    accountHost: string;
    accountOrigin?: string;
}
