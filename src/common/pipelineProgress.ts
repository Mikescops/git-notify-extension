import { AccountIdentity, MergeRequestsDetails, PipelineProgressRow, PipelineStage, PipelineStep } from './types';

export const PIPELINE_POLL_INTERVAL_MS = 15_000;
export const PIPELINE_JOBS_CONCURRENCY = 4;

export const PIPELINE_IN_PROGRESS_STATUSES = new Set([
    'created',
    'waiting_for_resource',
    'preparing',
    'pending',
    'running',
    'scheduled'
]);

export type PipelineStatusVariant = 'attention' | 'success' | 'danger' | 'secondary' | 'accent';

export interface PipelineSource {
    key: string;
    accountUuid: string;
    accountHost: string;
    mergeRequest: PipelineProgressRow['mergeRequest'];
    pipeline: PipelineProgressRow['pipeline'];
}

export const pipelineKey = (accountUuid: string, pipelineId: number): string =>
    `${accountUuid}:${pipelineId}`;

export const isPipelineInProgress = (status: string): boolean =>
    PIPELINE_IN_PROGRESS_STATUSES.has(status);

export const isPipelineAttentionStatus = (status: string): boolean =>
    status === 'failed' || isPipelineInProgress(status);

export const pipelineFromMergeRequest = (
    mr: Pick<MergeRequestsDetails, 'pipeline' | 'head_pipeline'>
): MergeRequestsDetails['pipeline'] | MergeRequestsDetails['head_pipeline'] => {
    if (mr.pipeline && typeof mr.pipeline.id === 'number') {
        return mr.pipeline;
    }
    if (mr.head_pipeline && typeof mr.head_pipeline.id === 'number') {
        return mr.head_pipeline;
    }
    return null;
};

export const mergeRequestReference = (mr: Pick<MergeRequestsDetails, 'iid' | 'references'>): string =>
    mr.references?.full ?? `!${mr.iid}`;

export const toPipelineSource = (
    accountUuid: string,
    accountHost: string,
    mr: MergeRequestsDetails
): PipelineSource | null => {
    const pipeline = pipelineFromMergeRequest(mr);
    if (!pipeline) {
        return null;
    }
    return {
        key: pipelineKey(accountUuid, pipeline.id),
        accountUuid,
        accountHost,
        mergeRequest: {
            iid: mr.iid,
            title: mr.title,
            webUrl: mr.web_url,
            reference: mergeRequestReference(mr)
        },
        pipeline: {
            id: pipeline.id,
            projectId: pipeline.project_id,
            status: pipeline.status,
            ref: pipeline.ref,
            webUrl: pipeline.web_url,
            updatedAt: pipeline.updated_at
        }
    };
};

export const pipelinePreviewFromMergeRequest = (
    mr: MergeRequestsDetails & Partial<AccountIdentity>
): PipelineProgressRow | null => {
    const source = toPipelineSource(mr.accountUuid ?? 'preview', mr.accountHost ?? '', mr);
    if (!source) {
        return null;
    }
    return {
        ...source,
        stages: []
    };
};

export const findPipelineRow = (
    rows: PipelineProgressRow[],
    pipelineId: number,
    projectId: number,
    accountUuid?: string
): PipelineProgressRow | undefined =>
    rows.find(
        (row) =>
            row.pipeline.id === pipelineId &&
            row.pipeline.projectId === projectId &&
            (accountUuid === undefined || row.accountUuid === accountUuid)
    );

export const dedupePipelineSources = (sources: PipelineSource[]): PipelineSource[] => {
    const seen = new Set<string>();
    const unique: PipelineSource[] = [];
    for (const source of sources) {
        if (seen.has(source.key)) {
            continue;
        }
        seen.add(source.key);
        unique.push(source);
    }
    return unique;
};

export const collectPipelineSources = (
    entries: Array<{
        accountUuid: string;
        accountHost: string;
        mergeRequests: MergeRequestsDetails[];
    }>
): PipelineSource[] => {
    const sources: PipelineSource[] = [];
    for (const entry of entries) {
        for (const mergeRequest of entry.mergeRequests) {
            const source = toPipelineSource(entry.accountUuid, entry.accountHost, mergeRequest);
            if (source) {
                sources.push(source);
            }
        }
    }
    return dedupePipelineSources(sources);
};

export const countAttentionPipelines = (
    mergeRequests: Array<MergeRequestsDetails & Partial<AccountIdentity>>
): number => {
    const seen = new Set<string>();
    let count = 0;
    for (const mergeRequest of mergeRequests) {
        const pipeline = pipelineFromMergeRequest(mergeRequest);
        if (!pipeline) {
            continue;
        }
        const key = `${mergeRequest.accountUuid ?? ''}:${pipeline.project_id}:${pipeline.id}`;
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        if (isPipelineAttentionStatus(pipeline.status)) {
            count += 1;
        }
    }
    return count;
};

export const groupStepsByStage = (steps: PipelineStep[]): PipelineStage[] => {
    const stageFirstId = new Map<string, number>();
    const byStage = new Map<string, PipelineStep[]>();
    const sorted = [...steps].sort((left, right) => left.id - right.id);

    for (const step of sorted) {
        if (!stageFirstId.has(step.stage)) {
            stageFirstId.set(step.stage, step.id);
            byStage.set(step.stage, []);
        }
        byStage.get(step.stage)?.push(step);
    }

    return [...byStage.entries()]
        .sort((left, right) => (stageFirstId.get(left[0]) ?? 0) - (stageFirstId.get(right[0]) ?? 0))
        .map(([name, stageSteps]) => ({ name, steps: stageSteps }));
};

export const pipelineSortRank = (status: string): number => {
    if (status === 'failed') {
        return 0;
    }
    if (isPipelineInProgress(status)) {
        return 1;
    }
    if (status === 'manual') {
        return 2;
    }
    if (status === 'canceled' || status === 'skipped') {
        return 3;
    }
    if (status === 'success') {
        return 4;
    }
    return 5;
};

export const sortPipelineRows = (rows: PipelineProgressRow[]): PipelineProgressRow[] =>
    [...rows].sort((left, right) => {
        const rankDiff = pipelineSortRank(left.pipeline.status) - pipelineSortRank(right.pipeline.status);
        if (rankDiff !== 0) {
            return rankDiff;
        }
        return new Date(right.pipeline.updatedAt).getTime() - new Date(left.pipeline.updatedAt).getTime();
    });

export const shouldRefreshPipelineJobs = (
    currentStatus: string,
    previous: PipelineProgressRow | undefined
): boolean => {
    if (!previous || previous.error) {
        return true;
    }
    if (isPipelineInProgress(previous.pipeline.status)) {
        return true;
    }
    return isPipelineInProgress(currentStatus) && currentStatus !== previous.pipeline.status;
};

export const hasInProgressPipeline = (rows: PipelineProgressRow[]): boolean =>
    rows.some((row) => isPipelineInProgress(row.pipeline.status));

export const pickStageStatus = (steps: PipelineStep[]): string => {
    if (steps.some((step) => step.status === 'failed' && !step.allowFailure)) {
        return 'failed';
    }
    const inProgress = steps.find((step) => isPipelineInProgress(step.status));
    if (inProgress) {
        return inProgress.status;
    }
    if (steps.some((step) => step.status === 'manual')) {
        return 'manual';
    }
    if (steps.some((step) => step.status === 'failed')) {
        return 'failed';
    }
    if (steps.some((step) => step.status === 'success')) {
        return 'success';
    }
    return steps[0]?.status ?? 'created';
};

export const pipelineStatusVisual = (
    status: string,
    subject = 'Pipeline'
): { variant: PipelineStatusVariant; title: string } => {
    if (status === 'success') {
        return { variant: 'success', title: `${subject} succeeded` };
    }
    if (status === 'failed') {
        return { variant: 'danger', title: `${subject} failed` };
    }
    if (status === 'canceled') {
        return { variant: 'secondary', title: `${subject} canceled` };
    }
    if (status === 'skipped') {
        return { variant: 'secondary', title: `${subject} skipped` };
    }
    if (status === 'manual') {
        return { variant: 'accent', title: `${subject} waiting for manual action` };
    }
    if (isPipelineInProgress(status)) {
        return { variant: 'attention', title: `${subject} is ${status.replaceAll('_', ' ')}` };
    }
    return { variant: 'attention', title: `${subject} is ${status}` };
};

export const stageStatusVisual = (
    steps: PipelineStep[]
): { variant: PipelineStatusVariant; title: string; status: string } => {
    const status = pickStageStatus(steps);
    return { ...pipelineStatusVisual(status, 'Stage'), status };
};

export const formatDuration = (seconds: number | null): string | null => {
    if (seconds === null || seconds < 0 || Number.isNaN(seconds)) {
        return null;
    }
    const total = Math.round(seconds);
    if (total < 60) {
        return `${total}s`;
    }
    const minutes = Math.floor(total / 60);
    const remainingSeconds = total % 60;
    if (minutes < 60) {
        return remainingSeconds ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
};

const MERGE_REQUEST_PIPELINE_REF = /^refs\/merge-requests\/\d+\/(?:head|merge)$/;

export const displayPipelineRef = (ref: string): string => {
    if (MERGE_REQUEST_PIPELINE_REF.test(ref)) {
        return 'Pipeline';
    }
    if (ref.startsWith('refs/heads/')) {
        return ref.slice('refs/heads/'.length);
    }
    if (ref.startsWith('refs/tags/')) {
        return ref.slice('refs/tags/'.length);
    }
    return ref;
};

export const humanizeCiName = (name: string): string => name.replaceAll('_', ' ').toLowerCase();

export const isSkippedJobStatus = (status: string): boolean => status === 'skipped';

export const splitStageSteps = (
    steps: PipelineStep[]
): { featured: PipelineStep[]; skipped: PipelineStep[] } => {
    const featured: PipelineStep[] = [];
    const skipped: PipelineStep[] = [];
    for (const step of steps) {
        if (isSkippedJobStatus(step.status)) {
            skipped.push(step);
        } else {
            featured.push(step);
        }
    }
    return { featured, skipped };
};

export const stepTooltip = (step: PipelineStep): string => {
    const parts = [step.name, step.status.replaceAll('_', ' ')];
    if (step.kind === 'bridge') {
        parts.push('trigger job');
    }
    if (step.failureReason) {
        parts.push(step.failureReason.replaceAll('_', ' '));
    }
    const duration = formatDuration(step.duration);
    if (duration) {
        parts.push(duration);
    }
    if (step.allowFailure) {
        parts.push('allowed to fail');
    }
    return parts.join(' · ');
};

export const mapJobToStep = (job: {
    id: number;
    name: string;
    stage: string;
    status: string;
    web_url: string;
    duration?: number;
    allow_failure?: boolean;
    failure_reason?: string;
}): PipelineStep => ({
    id: job.id,
    kind: 'job',
    stage: job.stage,
    name: job.name,
    status: job.status,
    webUrl: job.web_url,
    duration: typeof job.duration === 'number' ? job.duration : null,
    allowFailure: Boolean(job.allow_failure),
    failureReason: job.failure_reason ?? null
});

export const mapBridgeToStep = (bridge: {
    id: number;
    name: string;
    stage: string;
    status: string;
    web_url: string;
    duration?: number;
    allow_failure?: boolean;
    downstream_pipeline?: { web_url?: string } | null;
}): PipelineStep => ({
    id: bridge.id,
    kind: 'bridge',
    stage: bridge.stage,
    name: bridge.name,
    status: bridge.status,
    webUrl: bridge.downstream_pipeline?.web_url || bridge.web_url,
    duration: typeof bridge.duration === 'number' ? bridge.duration : null,
    allowFailure: Boolean(bridge.allow_failure),
    failureReason: null
});

export const mapPool = async <T, R>(
    items: T[],
    limit: number,
    mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> => {
    if (items.length === 0) {
        return [];
    }
    const results = new Array<R>(items.length);
    let nextIndex = 0;
    const worker = async () => {
        while (nextIndex < items.length) {
            const index = nextIndex;
            nextIndex += 1;
            results[index] = await mapper(items[index], index);
        }
    };
    const workerCount = Math.min(Math.max(limit, 1), items.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return results;
};
