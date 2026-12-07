import React, { useCallback, useEffect, useState } from 'react';
import { Autocomplete, FormControl, Button, Text } from '@primer/react';
import { PeopleIcon, SyncIcon } from '@primer/octicons-react';
import * as browser from 'webextension-polyfill';
import { AvatarWithTooltip } from '../components/AvatarWithTooltip';
import { GroupSchema } from '@gitbeaker/rest';
import { GroupMember } from '../../common/types';

export const PickReviewer = () => {
    interface Group {
        text: string;
        id: number;
    }
    const [value, setValue] = React.useState('');
    const handleInputChange = (event: any) => {
        setValue(event.currentTarget.value);
    };
    const [loadingMembers, setLoadingMembers] = useState(false);
    const [groups, setGroupsList] = useState<Group[]>([]);
    const [membersOfGroup, setMembersOfGroup] = useState<GroupMember[]>([]);
    const [selectedMember, setSelectedMember] = useState<GroupMember>();

    useEffect(() => {
        browser.runtime
            .sendMessage({ type: 'getProjectsList' })
            .then((response) => {
                const groups = (response as GroupSchema[]).map((project) => {
                    return { text: project.name, id: project.id };
                });
                setGroupsList(groups);
            })
            .catch((error) => console.error(error));
    }, []);

    const getMembersOfGroup = useCallback((groupIds: Group[]) => {
        setLoadingMembers(true);
        const selectedGroup = groupIds[0].id;
        browser.runtime
            .sendMessage({ type: 'getMembersOfGroup', groupId: selectedGroup })
            .then((response) => {
                const members = response as GroupMember[];
                setMembersOfGroup(members);
                pickSomeone(members);
                setValue(groupIds[0].text);
                setLoadingMembers(false);
            })
            .catch((error) => console.error(error));
    }, []);

    const pickSomeone = (membersOfGroup: GroupMember[]) => {
        setSelectedMember(membersOfGroup[Math.floor(Math.random() * membersOfGroup.length)]);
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
                        items={groups as any}
                        selectedItemIds={[]}
                        onSelectedChange={getMembersOfGroup as any}
                        loading={groups.length === 0}
                        aria-labelledby="autocomplete-label"
                    />
                </Autocomplete>
            </FormControl>

            {selectedMember ? (
                <div className="pickResult">
                    <AvatarWithTooltip assignee={selectedMember} direction="e" size={60} />{' '}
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
