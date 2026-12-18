import type { JSX, KeyboardEvent, MouseEvent } from 'react';
import { ActionList, ActionMenu, Button, IconButton, TextInput, Token } from '@primer/react';
import { FilterIcon, SearchIcon, SortDescIcon } from '@primer/octicons-react';
import {
    LIST_SORT_OPTIONS,
    createEmptyListQuery,
    hasActiveFilters,
    isListQueryActive,
    type ListQuery,
    type ListQueryKind,
    type ListSort
} from '../listQuery';

interface Props {
    query: ListQuery;
    onChange: (next: ListQuery) => void;
    kind: ListQueryKind;
    searchPlaceholder: string;
    searchAriaLabel: string;
    projects: string[];
    labels: string[];
    showDraftFilter?: boolean;
    showApprovedFilter?: boolean;
}

const toggleValue = (values: string[], value: string): string[] =>
    values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

export const ListToolbar = ({
    query,
    onChange,
    kind,
    searchPlaceholder,
    searchAriaLabel,
    projects,
    labels,
    showDraftFilter = kind === 'mergeRequest',
    showApprovedFilter = kind === 'mergeRequest'
}: Props): JSX.Element => {
    const mergeRequestFilters = kind === 'mergeRequest';
    const sortOptions = LIST_SORT_OPTIONS.filter((option) => !option.mergeRequestsOnly || mergeRequestFilters);
    const filterActive = hasActiveFilters(query);
    const queryActive = isListQueryActive(query);

    const tokens: { key: string; text: string; onRemove: () => void }[] = [
        ...query.projects.map((project) => ({
            key: `project:${project}`,
            text: project,
            onRemove: () => onChange({ ...query, projects: query.projects.filter((item) => item !== project) })
        })),
        ...query.labels.map((label) => ({
            key: `label:${label}`,
            text: label,
            onRemove: () => onChange({ ...query, labels: query.labels.filter((item) => item !== label) })
        }))
    ];

    if (mergeRequestFilters && showDraftFilter && query.draft === 'draft') {
        tokens.push({ key: 'draft', text: 'Draft', onRemove: () => onChange({ ...query, draft: 'any' }) });
    }
    if (mergeRequestFilters && showDraftFilter && query.draft === 'not_draft') {
        tokens.push({ key: 'ready', text: 'Ready', onRemove: () => onChange({ ...query, draft: 'any' }) });
    }
    if (mergeRequestFilters && showApprovedFilter && query.approved === 'approved') {
        tokens.push({ key: 'approved', text: 'Approved', onRemove: () => onChange({ ...query, approved: 'any' }) });
    }
    if (mergeRequestFilters && showApprovedFilter && query.approved === 'not_approved') {
        tokens.push({
            key: 'not-approved',
            text: 'Not approved',
            onRemove: () => onChange({ ...query, approved: 'any' })
        });
    }
    if (mergeRequestFilters && query.failedPipeline) {
        tokens.push({
            key: 'failed-pipeline',
            text: 'Failed pipeline',
            onRemove: () => onChange({ ...query, failedPipeline: false })
        });
    }
    if (mergeRequestFilters && query.unresolvedThreads) {
        tokens.push({
            key: 'unresolved',
            text: 'Unresolved threads',
            onRemove: () => onChange({ ...query, unresolvedThreads: false })
        });
    }

    const keepMenuOpen = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
        event.preventDefault();
    };

    return (
        <div className={queryActive ? 'listToolbar hasFilterTokens' : 'listToolbar'}>
            <div className="listToolbarRow">
                <div className="listToolbarSearch">
                    <TextInput
                        block
                        size="small"
                        leadingVisual={SearchIcon}
                        value={query.query}
                        onChange={(event) => onChange({ ...query, query: event.currentTarget.value })}
                        placeholder={searchPlaceholder}
                        aria-label={searchAriaLabel}
                    />
                </div>
                <div className="listToolbarActions">
                    <ActionMenu>
                        <ActionMenu.Anchor>
                            <IconButton
                                icon={FilterIcon}
                                aria-label="Filter"
                                aria-pressed={filterActive}
                                size="small"
                                variant={filterActive ? 'default' : 'invisible'}
                                className="listToolbarButton"
                            />
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="medium" align="end">
                            <ActionList selectionVariant="multiple">
                                {mergeRequestFilters ? (
                                    <ActionList.Group>
                                        <ActionList.GroupHeading>Status</ActionList.GroupHeading>
                                        {showDraftFilter ? (
                                            <>
                                                <ActionList.Item
                                                    selected={query.draft === 'draft'}
                                                    onSelect={(event) => {
                                                        keepMenuOpen(event);
                                                        onChange({
                                                            ...query,
                                                            draft: query.draft === 'draft' ? 'any' : 'draft'
                                                        });
                                                    }}
                                                >
                                                    Draft
                                                </ActionList.Item>
                                                <ActionList.Item
                                                    selected={query.draft === 'not_draft'}
                                                    onSelect={(event) => {
                                                        keepMenuOpen(event);
                                                        onChange({
                                                            ...query,
                                                            draft: query.draft === 'not_draft' ? 'any' : 'not_draft'
                                                        });
                                                    }}
                                                >
                                                    Ready
                                                </ActionList.Item>
                                            </>
                                        ) : null}
                                        {showApprovedFilter ? (
                                            <>
                                                <ActionList.Item
                                                    selected={query.approved === 'approved'}
                                                    onSelect={(event) => {
                                                        keepMenuOpen(event);
                                                        onChange({
                                                            ...query,
                                                            approved: query.approved === 'approved' ? 'any' : 'approved'
                                                        });
                                                    }}
                                                >
                                                    Approved
                                                </ActionList.Item>
                                                <ActionList.Item
                                                    selected={query.approved === 'not_approved'}
                                                    onSelect={(event) => {
                                                        keepMenuOpen(event);
                                                        onChange({
                                                            ...query,
                                                            approved:
                                                                query.approved === 'not_approved'
                                                                    ? 'any'
                                                                    : 'not_approved'
                                                        });
                                                    }}
                                                >
                                                    Not approved
                                                </ActionList.Item>
                                            </>
                                        ) : null}
                                        <ActionList.Item
                                            selected={query.failedPipeline}
                                            onSelect={(event) => {
                                                keepMenuOpen(event);
                                                onChange({ ...query, failedPipeline: !query.failedPipeline });
                                            }}
                                        >
                                            Failed pipeline
                                        </ActionList.Item>
                                        <ActionList.Item
                                            selected={query.unresolvedThreads}
                                            onSelect={(event) => {
                                                keepMenuOpen(event);
                                                onChange({ ...query, unresolvedThreads: !query.unresolvedThreads });
                                            }}
                                        >
                                            Unresolved threads
                                        </ActionList.Item>
                                    </ActionList.Group>
                                ) : null}
                                {projects.length > 0 ? (
                                    <ActionList.Group>
                                        <ActionList.GroupHeading>Project</ActionList.GroupHeading>
                                        {projects.map((project) => (
                                            <ActionList.Item
                                                key={project}
                                                selected={query.projects.includes(project)}
                                                onSelect={(event) => {
                                                    keepMenuOpen(event);
                                                    onChange({
                                                        ...query,
                                                        projects: toggleValue(query.projects, project)
                                                    });
                                                }}
                                            >
                                                {project}
                                            </ActionList.Item>
                                        ))}
                                    </ActionList.Group>
                                ) : null}
                                {labels.length > 0 ? (
                                    <ActionList.Group>
                                        <ActionList.GroupHeading>Label</ActionList.GroupHeading>
                                        {labels.map((label) => (
                                            <ActionList.Item
                                                key={label}
                                                selected={query.labels.includes(label)}
                                                onSelect={(event) => {
                                                    keepMenuOpen(event);
                                                    onChange({ ...query, labels: toggleValue(query.labels, label) });
                                                }}
                                            >
                                                {label}
                                            </ActionList.Item>
                                        ))}
                                    </ActionList.Group>
                                ) : null}
                            </ActionList>
                        </ActionMenu.Overlay>
                    </ActionMenu>
                    <ActionMenu>
                        <ActionMenu.Anchor>
                            <IconButton
                                icon={SortDescIcon}
                                aria-label="Sort"
                                aria-pressed={query.sort !== 'default'}
                                size="small"
                                variant={query.sort === 'default' ? 'invisible' : 'default'}
                                className="listToolbarButton"
                            />
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="medium" align="end">
                            <ActionList selectionVariant="single">
                                {sortOptions.map((option) => (
                                    <ActionList.Item
                                        key={option.id}
                                        selected={query.sort === option.id}
                                        onSelect={() => onChange({ ...query, sort: option.id as ListSort })}
                                    >
                                        {option.label}
                                    </ActionList.Item>
                                ))}
                            </ActionList>
                        </ActionMenu.Overlay>
                    </ActionMenu>
                </div>
            </div>
            {queryActive ? (
                <div className="listToolbarTokens">
                    {tokens.map((token) => (
                        <Token key={token.key} text={token.text} size="small" onRemove={token.onRemove} />
                    ))}
                    <Button
                        variant="invisible"
                        size="small"
                        className="listToolbarClear"
                        onClick={() => onChange({ ...createEmptyListQuery(), sort: query.sort })}
                    >
                        Clear
                    </Button>
                </div>
            ) : null}
        </div>
    );
};
