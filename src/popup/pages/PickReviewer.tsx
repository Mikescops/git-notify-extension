import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Autocomplete, FormControl, Button, Text } from '@primer/react';
import { PeopleIcon, SyncIcon } from '@primer/octicons-react';
import { sendBackgroundMessage } from '../../common/messages';
import { AvatarWithTooltip } from '../components/AvatarWithTooltip';
import { hasMultipleHosts } from '../../common/gitlabHost';
import { GroupMember, PickReviewerGroup } from '../../common/types';

interface GroupOption {
    text: string;
    id: string;
}

const groupOptionId = (group: PickReviewerGroup): string => `${group.accountUuid}:${group.id}`;

const parseGroupOptionId = (id: string): { accountUuid: string; groupId: number } | null => {
    const separator = id.lastIndexOf(':');
    if (separator <= 0) {
        return null;
    }
    const accountUuid = id.slice(0, separator);
    const groupId = Number(id.slice(separator + 1));
    if (!accountUuid || Number.isNaN(groupId)) {
        return null;
    }
    return { accountUuid, groupId };
};

export const PickReviewer = () => {
    const [value, setValue] = React.useState('');
    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setValue(event.currentTarget.value);
    };
    const [loadingMembers, setLoadingMembers] = useState(false);
    const [groups, setGroupsList] = useState<PickReviewerGroup[]>([]);
    const [membersOfGroup, setMembersOfGroup] = useState<GroupMember[]>([]);
    const [selectedMember, setSelectedMember] = useState<GroupMember>();
    const [selectedOrigin, setSelectedOrigin] = useState<string>();

    useEffect(() => {
        sendBackgroundMessage({ type: 'getProjectsList' })
            .then((response) => {
                setGroupsList(response as PickReviewerGroup[]);
            })
            .catch((error) => console.error(error));
    }, []);

    const showHosts = hasMultipleHosts(groups);
    const groupOptions = useMemo(
        (): GroupOption[] =>
            groups.map((group) => ({
                id: groupOptionId(group),
                text: showHosts ? `${group.name} (${group.accountHost})` : group.name
            })),
        [groups, showHosts]
    );

    const getMembersOfGroup = useCallback((selected: GroupOption[] | GroupOption) => {
        const option = Array.isArray(selected) ? selected[0] : selected;
        if (!option) {
            return;
        }
        const parsed = parseGroupOptionId(String(option.id));
        if (!parsed) {
            return;
        }
        setLoadingMembers(true);
        const origin = groups.find((group) => group.accountUuid === parsed.accountUuid)?.accountOrigin;
        setSelectedOrigin(origin);
        sendBackgroundMessage({
            type: 'getMembersOfGroup',
            groupId: parsed.groupId,
            accountUuid: parsed.accountUuid
        })
            .then((response) => {
                const members = response as GroupMember[];
                setMembersOfGroup(members);
                pickSomeone(members);
                setValue(option.text);
                setLoadingMembers(false);
            })
            .catch((error) => {
                console.error(error);
                setLoadingMembers(false);
            });
    }, [groups]);

    const pickSomeone = (members: GroupMember[]) => {
        setSelectedMember(members[Math.floor(Math.random() * members.length)]);
    };

    return (
        <>
            <FormControl className="pickForm">
                <FormControl.Label>Select a group</FormControl.Label>
                <FormControl.Caption>
                    Choose a GitLab group to pick a reviewer from its members.
                </FormControl.Caption>
                <Autocomplete>
                    <div className="pickRow">
                        <Autocomplete.Input
                            block
                            value={value}
                            onChange={handleInputChange}
                            leadingVisual={PeopleIcon}
                            loading={loadingMembers}
                            autoFocus
                        />
                        {selectedMember ? (
                            <Button
                                icon={SyncIcon}
                                variant="invisible"
                                size="medium"
                                className="pickRepick"
                                onClick={() => pickSomeone(membersOfGroup)}
                            >
                                Repick
                            </Button>
                        ) : null}
                    </div>
                    <Autocomplete.Menu
                        items={groupOptions}
                        selectedItemIds={[]}
                        onSelectedChange={getMembersOfGroup as (items: GroupOption[] | GroupOption) => void}
                        loading={groups.length === 0}
                        aria-labelledby="autocomplete-label"
                    />
                </Autocomplete>
            </FormControl>

            {selectedMember ? (
                <div className="pickResult">
                    <AvatarWithTooltip
                        assignee={selectedMember}
                        origin={selectedOrigin}
                        direction="e"
                        size={60}
                    />{' '}
                    <div className="pickResultText">
                        <Text className="pickName">
                            <strong>{selectedMember.name}</strong> has been chosen
                        </Text>
                        <Text as="div">currently assigned to {selectedMember.mergeRequestsCount} opened PRs</Text>
                    </div>
                </div>
            ) : null}
        </>
    );
};
