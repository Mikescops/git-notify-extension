import { BridgeSchema, JobSchema } from '@gitbeaker/rest';
import { GITLAB_QUERY_PIPELINE_STEPS } from '../../common/gitlabQueries';
import {
    PIPELINE_JOBS_CONCURRENCY,
    collectPipelineSources,
    groupStepsByStage,
    isPipelineInProgress,
    mapBridgeToStep,
    mapJobToStep,
    mapPool,
    shouldRefreshPipelineJobs,
    sortPipelineRows,
    type PipelineSource
} from '../../common/pipelineProgress';
import { getAccountData, getConfiguration } from '../../common/storage';
import { readGitlabQueryCache, runGitlabQuery } from '../../common/storage/gitlabQueryCache';
import { Account, PipelineProgressRow } from '../../common/types';
import { initGitlabApi } from '../utils/initGitlabApi';
import { hostFromAddress } from '../../common/gitlabHost';

const mergeRequestsForAccount = async (accountUuid: string) => {
    const data = await getAccountData(accountUuid);
    return [...data.mrReceived, ...data.mrGiven, ...data.myDrafts];
};

const fetchPipelineRow = async (
    accountByUuid: Map<string, Account>,
    source: PipelineSource,
    previous: PipelineProgressRow | undefined
): Promise<PipelineProgressRow> => {
    const base: PipelineProgressRow = {
        key: source.key,
        accountUuid: source.accountUuid,
        accountHost: source.accountHost,
        mergeRequest: source.mergeRequest,
        pipeline: source.pipeline,
        stages: previous?.stages ?? []
    };

    if (!shouldRefreshPipelineJobs(source.pipeline.status, previous)) {
        return {
            ...base,
            pipeline: {
                ...source.pipeline,
                status: previous?.pipeline.status ?? source.pipeline.status
            },
            stages: previous?.stages ?? [],
            error: undefined
        };
    }

    const account = accountByUuid.get(source.accountUuid);
    if (!account) {
        return { ...base, error: 'Account not found' };
    }

    try {
        const gitlabApi = initGitlabApi({ account });
        const projectId = source.pipeline.projectId;
        const pipelineId = source.pipeline.id;
        const [jobs, bridges, details] = await Promise.all([
            gitlabApi.Jobs.all(projectId, {
                pipelineId,
                includeRetried: false,
                perPage: 100,
                maxPages: 5,
                pagination: 'offset'
            }) as Promise<JobSchema[]>,
            gitlabApi.Jobs.allPipelineBridges(projectId, pipelineId) as Promise<BridgeSchema[]>,
            isPipelineInProgress(source.pipeline.status) || isPipelineInProgress(previous?.pipeline.status ?? '')
                ? gitlabApi.Pipelines.show(projectId, pipelineId)
                : Promise.resolve(null)
        ]);

        const steps = [
            ...(jobs ?? []).map((job) => mapJobToStep(job)),
            ...(bridges ?? []).map((bridge) => mapBridgeToStep(bridge))
        ];

        return {
            ...base,
            pipeline: {
                ...source.pipeline,
                status: typeof details?.status === 'string' ? details.status : source.pipeline.status,
                updatedAt:
                    typeof details?.updated_at === 'string' ? details.updated_at : source.pipeline.updatedAt,
                webUrl: typeof details?.web_url === 'string' ? details.web_url : source.pipeline.webUrl
            },
            stages: groupStepsByStage(steps),
            error: undefined
        };
    } catch (error) {
        return {
            ...base,
            error: error instanceof Error ? error.message : 'Failed to load pipeline jobs'
        };
    }
};

export const getPipelineSteps = async (): Promise<PipelineProgressRow[]> => {
    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];
    const accountUuids = accounts.map((account) => account.uuid);
    const previous =
        (await readGitlabQueryCache<PipelineProgressRow[]>(GITLAB_QUERY_PIPELINE_STEPS, { accountUuids })) ?? [];
    const previousByKey = new Map(previous.map((row) => [row.key, row]));
    const accountByUuid = new Map(accounts.map((account) => [account.uuid, account]));

    return runGitlabQuery({
        key: GITLAB_QUERY_PIPELINE_STEPS,
        accountUuids,
        query: async () => {
            const entries = await Promise.all(
                accounts.map(async (account) => ({
                    accountUuid: account.uuid,
                    accountHost: hostFromAddress(account.address),
                    mergeRequests: await mergeRequestsForAccount(account.uuid)
                }))
            );
            const sources = collectPipelineSources(entries);
            const rows = await mapPool(sources, PIPELINE_JOBS_CONCURRENCY, (source) =>
                fetchPipelineRow(accountByUuid, source, previousByKey.get(source.key))
            );
            return sortPipelineRows(rows);
        }
    });
};
