import { initGitlabApi } from '../utils/initGitlabApi';
import { removeDuplicateObjectFromArray } from '../../common/dedup';
import { ExpandedMergeRequestSchema, MemberSchema } from '@gitbeaker/rest';
import { getConfiguration } from '../../common/storage';
import { GroupMember } from '../../common/types';

export const getMembersOfGroup = async (groupId: number, accountUuid?: string): Promise<GroupMember[]> => {
    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];
    const account = accountUuid
        ? accounts.find((item) => item.uuid === accountUuid)
        : undefined;

    if (!account) {
        throw new Error('Could not find the GitLab account for this group.');
    }

    const gitlabApi = initGitlabApi({ account });
    const groupMembers = (await gitlabApi.GroupMembers.all(groupId, {
        perPage: 100,
        maxPages: 5,
        pagination: 'offset'
    })) as MemberSchema[];
    const groupMembersWithCount = groupMembers.map((member) => {
        return { ...member, mergeRequestsCount: 0 };
    });
    const groupMergeRequests = (await gitlabApi.MergeRequests.all({
        groupId,
        state: 'opened',
        perPage: 100,
        maxPages: 5,
        pagination: 'offset',
        ...(account.hideArchivedProjectMergeRequests ? { nonArchived: true } : {})
    })) as ExpandedMergeRequestSchema[];

    groupMergeRequests.forEach((mr) => {
        removeDuplicateObjectFromArray([...(mr.assignees ?? []), ...(mr.reviewers ?? [])], 'id').forEach((assignee) => {
            const userIndex = groupMembersWithCount.findIndex((user) => user.id === assignee.id);
            if (userIndex !== -1 && assignee.id !== mr.author.id) {
                groupMembersWithCount[userIndex].mergeRequestsCount += 1;
            }
        });
    });

    return groupMembersWithCount;
};
