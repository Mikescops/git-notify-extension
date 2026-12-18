import { describe, expect, it } from 'vitest';
import { testMergeRequest } from '../test/fixtures';
import {
    collectPipelineSources,
    countAttentionPipelines,
    displayPipelineRef,
    dedupePipelineSources,
    findPipelineRow,
    groupStepsByStage,
    pipelinePreviewFromMergeRequest,
    hasInProgressPipeline,
    humanizeCiName,
    mapBridgeToStep,
    mapJobToStep,
    pickStageStatus,
    pipelineKey,
    shouldRefreshPipelineJobs,
    sortPipelineRows,
    splitStageSteps,
    stageStatusVisual
} from './pipelineProgress';
import { MergeRequestsDetails, PipelineProgressRow, PipelineStep } from './types';

const step = (overrides: Partial<PipelineStep>): PipelineStep => ({
    id: 1,
    kind: 'job',
    stage: 'build',
    name: 'lint',
    status: 'success',
    webUrl: 'https://gitlab.example.com/job/1',
    duration: 12,
    allowFailure: false,
    failureReason: null,
    ...overrides
});

const row = (
    overrides: Partial<Omit<PipelineProgressRow, 'pipeline'>> & {
        pipeline?: Partial<PipelineProgressRow['pipeline']>;
    } = {}
): PipelineProgressRow => {
    const { pipeline, ...rest } = overrides;
    return {
        key: 'acc:1',
        accountUuid: 'acc',
        accountHost: 'gitlab.example.com',
        mergeRequest: {
            iid: 7,
            title: 'Fix the pipeline timeout',
            webUrl: 'https://gitlab.example.com/group/project/-/merge_requests/7',
            reference: 'group/project!7'
        },
        stages: [],
        ...rest,
        pipeline: {
            id: 1,
            projectId: 1,
            status: 'success',
            ref: 'main',
            webUrl: 'https://gitlab.example.com/group/project/-/pipelines/1',
            updatedAt: '2026-12-10T12:00:00Z',
            ...pipeline
        }
    };
};

describe('collectPipelineSources', () => {
    it('dedupes the same pipeline across merge request lists', () => {
        const duplicate = {
            ...testMergeRequest,
            title: 'Same pipeline, other list'
        } as MergeRequestsDetails;
        const other = {
            ...testMergeRequest,
            id: 202,
            iid: 8,
            title: 'Another MR',
            pipeline: { ...testMergeRequest.pipeline, id: 99, web_url: 'https://gitlab.example.com/p/99' }
        } as MergeRequestsDetails;

        const sources = collectPipelineSources([
            {
                accountUuid: 'acc-1',
                accountHost: 'gitlab.example.com',
                mergeRequests: [testMergeRequest, duplicate, other]
            }
        ]);

        expect(sources.map((source) => source.pipeline.id)).toEqual([55, 99]);
        expect(sources[0].mergeRequest.title).toBe('Fix the pipeline timeout');
        expect(sources[0].key).toBe(pipelineKey('acc-1', 55));
    });

    it('keeps pipelines from different accounts even with the same id', () => {
        const sources = collectPipelineSources([
            {
                accountUuid: 'acc-1',
                accountHost: 'gitlab.example.com',
                mergeRequests: [testMergeRequest]
            },
            {
                accountUuid: 'acc-2',
                accountHost: 'gitlab.company.com',
                mergeRequests: [testMergeRequest]
            }
        ]);

        expect(sources).toHaveLength(2);
        expect(sources.map((source) => source.accountUuid)).toEqual(['acc-1', 'acc-2']);
    });

    it('falls back to head_pipeline when pipeline is missing', () => {
        const mr = {
            ...testMergeRequest,
            pipeline: null,
            head_pipeline: testMergeRequest.pipeline
        } as MergeRequestsDetails;

        const sources = collectPipelineSources([
            { accountUuid: 'acc-1', accountHost: 'host', mergeRequests: [mr] }
        ]);
        expect(sources).toHaveLength(1);
    });
});

describe('pipelinePreviewFromMergeRequest', () => {
    it('builds a job-less row from the merge request pipeline', () => {
        const preview = pipelinePreviewFromMergeRequest(testMergeRequest);
        expect(preview?.pipeline.id).toBe(55);
        expect(preview?.accountUuid).toBe(testMergeRequest.accountUuid);
        expect(preview?.mergeRequest.title).toBe('Fix the pipeline timeout');
        expect(preview?.stages).toEqual([]);
        expect(preview && findPipelineRow([preview], 55, 1)).toBe(preview);
        expect(preview && findPipelineRow([preview], 55, 2)).toBeUndefined();
    });
});

describe('findPipelineRow', () => {
    it('distinguishes pipelines with the same id on different accounts', () => {
        const first = row({
            accountUuid: 'acc-1',
            pipeline: { id: 55, projectId: 1 }
        });
        const second = row({
            accountUuid: 'acc-2',
            accountHost: 'gitlab.company.com',
            pipeline: { id: 55, projectId: 1 }
        });

        expect(findPipelineRow([first, second], 55, 1, 'acc-2')).toBe(second);
        expect(findPipelineRow([first, second], 55, 1, 'acc-1')).toBe(first);
        expect(findPipelineRow([first, second], 55, 1)).toBe(first);
    });
});

describe('dedupePipelineSources', () => {
    it('keeps the first occurrence of a key', () => {
        const first = collectPipelineSources([
            { accountUuid: 'acc-1', accountHost: 'host', mergeRequests: [testMergeRequest] }
        ])[0];
        const second = { ...first, mergeRequest: { ...first.mergeRequest, title: 'Later copy' } };

        expect(dedupePipelineSources([first, second])).toEqual([first]);
    });
});

describe('groupStepsByStage', () => {
    it('orders stages by the earliest job id', () => {
        const stages = groupStepsByStage([
            step({ id: 30, stage: 'deploy', name: 'prod' }),
            step({ id: 10, stage: 'test', name: 'unit' }),
            step({ id: 11, stage: 'test', name: 'e2e' }),
            step({ id: 5, stage: 'build', name: 'compile' })
        ]);

        expect(stages.map((stage) => stage.name)).toEqual(['build', 'test', 'deploy']);
        expect(stages[1].steps.map((item) => item.name)).toEqual(['unit', 'e2e']);
    });
});

describe('sortPipelineRows', () => {
    it('sorts failed and running pipelines above successful ones', () => {
        const success = row({ key: 's', pipeline: { id: 1, status: 'success', updatedAt: '2026-12-10T13:00:00Z' } });
        const running = row({ key: 'r', pipeline: { id: 2, status: 'running', updatedAt: '2026-12-10T11:00:00Z' } });
        const failed = row({ key: 'f', pipeline: { id: 3, status: 'failed', updatedAt: '2026-12-10T10:00:00Z' } });
        const olderFailed = row({
            key: 'f2',
            pipeline: { id: 4, status: 'failed', updatedAt: '2026-12-09T10:00:00Z' }
        });

        expect(sortPipelineRows([success, running, olderFailed, failed]).map((item) => item.key)).toEqual([
            'f',
            'f2',
            'r',
            's'
        ]);
    });
});

describe('shouldRefreshPipelineJobs', () => {
    it('refetches in-progress pipelines and skips unchanged finished ones', () => {
        const previous = row({ key: 'p', pipeline: { id: 1, status: 'success' } });
        expect(shouldRefreshPipelineJobs('success', undefined)).toBe(true);
        expect(shouldRefreshPipelineJobs('success', previous)).toBe(false);
        const running = { ...previous, pipeline: { ...previous.pipeline, status: 'running' } };
        expect(shouldRefreshPipelineJobs('running', running)).toBe(true);
        expect(shouldRefreshPipelineJobs('running', previous)).toBe(true);
        expect(shouldRefreshPipelineJobs('success', { ...previous, error: 'nope' })).toBe(true);
    });
});

describe('countAttentionPipelines', () => {
    it('counts unique running and failed pipelines', () => {
        const running = {
            ...testMergeRequest,
            pipeline: { ...testMergeRequest.pipeline, id: 1, status: 'running', project_id: 1 }
        } as MergeRequestsDetails;
        const failed = {
            ...testMergeRequest,
            pipeline: { ...testMergeRequest.pipeline, id: 2, status: 'failed', project_id: 1 }
        } as MergeRequestsDetails;
        const success = {
            ...testMergeRequest,
            pipeline: { ...testMergeRequest.pipeline, id: 3, status: 'success', project_id: 1 }
        } as MergeRequestsDetails;
        const duplicateRunning = running;

        expect(countAttentionPipelines([running, failed, success, duplicateRunning])).toBe(2);
    });
});

describe('job mapping', () => {
    it('uses the downstream pipeline URL for trigger jobs when present', () => {
        const job = mapJobToStep({
            id: 8,
            name: 'lint',
            stage: 'test',
            status: 'failed',
            web_url: 'https://gitlab.example.com/jobs/8',
            duration: 9,
            allow_failure: true,
            failure_reason: 'script_failure'
        });
        const bridge = mapBridgeToStep({
            id: 9,
            name: 'trigger-docs',
            stage: 'deploy',
            status: 'success',
            web_url: 'https://gitlab.example.com/jobs/9',
            downstream_pipeline: { web_url: 'https://gitlab.example.com/child/-/pipelines/44' }
        });
        const fallback = mapBridgeToStep({
            id: 10,
            name: 'trigger-pending',
            stage: 'deploy',
            status: 'running',
            web_url: 'https://gitlab.example.com/jobs/10',
            downstream_pipeline: null
        });

        expect(job.allowFailure).toBe(true);
        expect(job.failureReason).toBe('script_failure');
        expect(bridge.kind).toBe('bridge');
        expect(bridge.webUrl).toBe('https://gitlab.example.com/child/-/pipelines/44');
        expect(fallback.webUrl).toBe('https://gitlab.example.com/jobs/10');
    });
});

describe('displayPipelineRef', () => {
    it('hides GitLab merge request pipeline refs', () => {
        expect(displayPipelineRef('refs/merge-requests/2945/head')).toBe('Pipeline');
        expect(displayPipelineRef('refs/heads/fix/timeout')).toBe('fix/timeout');
        expect(displayPipelineRef('main')).toBe('main');
    });
});

describe('humanizeCiName', () => {
    it('turns underscored stage names into words', () => {
        expect(humanizeCiName('E2E_TEST')).toBe('e2e test');
        expect(humanizeCiName('stop_review')).toBe('stop review');
    });
});

describe('pickStageStatus', () => {
    it('prefers failed, then running, then success', () => {
        expect(
            pickStageStatus([
                step({ id: 1, status: 'success' }),
                step({ id: 2, status: 'failed' }),
                step({ id: 3, status: 'running' })
            ])
        ).toBe('failed');
        expect(
            pickStageStatus([step({ id: 1, status: 'success' }), step({ id: 2, status: 'running' })])
        ).toBe('running');
        expect(pickStageStatus([step({ id: 1, status: 'skipped' }), step({ id: 2, status: 'success' })])).toBe(
            'success'
        );
        expect(stageStatusVisual([step({ id: 1, status: 'failed' })]).variant).toBe('danger');
    });
});

describe('splitStageSteps', () => {
    it('keeps failed and running jobs and groups skipped ones', () => {
        const { featured, skipped } = splitStageSteps([
            step({ id: 1, name: 'lint', status: 'success' }),
            step({ id: 2, name: 'build', status: 'failed' }),
            step({ id: 3, name: 'deploy webapp', status: 'skipped' }),
            step({ id: 4, name: 'deploy api', status: 'skipped' }),
            step({ id: 5, name: 'docs', status: 'created' })
        ]);
        expect(featured.map((item) => item.name)).toEqual(['lint', 'build', 'docs']);
        expect(skipped.map((item) => item.name)).toEqual(['deploy webapp', 'deploy api']);
    });
});

describe('hasInProgressPipeline', () => {
    it('is true when any row is still running', () => {
        expect(hasInProgressPipeline([row({ pipeline: { id: 1, status: 'success' } })])).toBe(false);
        expect(hasInProgressPipeline([row({ pipeline: { id: 1, status: 'pending' } })])).toBe(true);
    });
});
