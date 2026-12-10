import { useMemo, useState, type JSX, type MouseEvent } from 'react';
import { ActionList, Label, Link, TextInput } from '@primer/react';
import { ClockIcon, RepoIcon, SearchIcon, StarIcon } from '@primer/octicons-react';
import { GITLAB_QUERY_QUICK_PROJECTS } from '../../common/gitlabQueries';
import { QuickProject, QuickProjectsList } from '../../common/types';
import { calculateTimeElapsed } from '../helpers';
import { createNewTab } from '../utils/createNewTab';
import { useGitlabQuery } from '../utils/useGitlabQuery';
import { ErrorFlash } from '../components/ErrorFlash';
import { Loading } from '../components/Loading';

const matchesSearch = (project: QuickProject, query: string): boolean => {
    if (!query) {
        return true;
    }
    const haystack = `${project.name} ${project.pathWithNamespace}`.toLowerCase();
    return haystack.includes(query);
};

const groupByHost = (projects: QuickProject[]): { host: string; projects: QuickProject[] }[] => {
    const hosts = new Map<string, QuickProject[]>();
    for (const project of projects) {
        const list = hosts.get(project.accountHost) ?? [];
        list.push(project);
        hosts.set(project.accountHost, list);
    }
    return [...hosts.entries()].map(([host, grouped]) => ({ host, projects: grouped }));
};

const ProjectRow = ({ project }: { project: QuickProject }): JSX.Element => {
    const activity = project.lastActivityAt ? calculateTimeElapsed(project.lastActivityAt) : '';

    return (
        <ActionList.Item className="mrItem">
            <div className="itemRow">
                <div className="projectMain">
                    <Link
                        as="a"
                        href={project.webUrl}
                        className="projectTitle"
                        title={project.pathWithNamespace}
                        onClick={(event: MouseEvent<HTMLElement>) => createNewTab(event, project.webUrl)}
                    >
                        {project.starred ? <StarIcon /> : <RepoIcon />} {project.name}
                    </Link>
                    <div className="itemMeta">
                        <span className="projectPath">{project.pathWithNamespace}</span>
                        {activity ? (
                            <Label size="small" variant="secondary" className="mrLabel labelMuted">
                                <ClockIcon /> &#160;{activity}
                            </Label>
                        ) : null}
                    </div>
                </div>
            </div>
        </ActionList.Item>
    );
};

const emptyProjects: QuickProjectsList = { favorites: [], workedOn: [] };

export const Projects = (): JSX.Element => {
    const [query, setQuery] = useState('');
    const {
        data: projects,
        loading,
        hydrating,
        refreshing,
        error,
        dismissError
    } = useGitlabQuery<QuickProjectsList>({
        cacheKey: GITLAB_QUERY_QUICK_PROJECTS,
        message: { type: 'getQuickProjects' },
        fallback: emptyProjects
    });

    const normalizedQuery = query.trim().toLowerCase();
    const favorites = useMemo(
        () => projects.favorites.filter((project) => matchesSearch(project, normalizedQuery)),
        [projects.favorites, normalizedQuery]
    );
    const workedOn = useMemo(
        () => projects.workedOn.filter((project) => matchesSearch(project, normalizedQuery)),
        [projects.workedOn, normalizedQuery]
    );

    const uniqueHosts = new Set(
        [...projects.favorites, ...projects.workedOn].map((project) => project.accountHost)
    );
    const showHosts = uniqueHosts.size > 1;

    const renderSection = (title: string, rows: QuickProject[]) => {
        if (rows.length === 0) {
            return null;
        }

        const groups = showHosts ? groupByHost(rows) : [{ host: '', projects: rows }];

        return (
            <ActionList.Group>
                <ActionList.GroupHeading as="h3">{title}</ActionList.GroupHeading>
                {groups.map(({ host, projects: grouped }) => (
                    <ActionList.Group key={`${title}-${host || 'all'}`}>
                        {host ? (
                            <ActionList.GroupHeading as="h4" variant="subtle">
                                {host}
                            </ActionList.GroupHeading>
                        ) : null}
                        {grouped.map((project) => (
                            <ProjectRow key={`${project.accountUuid}-${project.id}`} project={project} />
                        ))}
                    </ActionList.Group>
                ))}
            </ActionList.Group>
        );
    };

    if (loading) {
        return <Loading />;
    }

    const isEmpty = favorites.length === 0 && workedOn.length === 0;
    const showEmpty = isEmpty && !hydrating;

    return (
        <>
            <div className="projectsSearch">
                <TextInput
                    block
                    leadingVisual={SearchIcon}
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    placeholder="Search projects"
                    aria-label="Search projects"
                    loading={refreshing}
                    loaderPosition="trailing"
                    loaderText="Updating projects"
                />
            </div>
            {error ? <ErrorFlash error={error} compact onDismiss={dismissError} /> : null}
            {showEmpty ? (
                <div className="emptyContainer">
                    <p className="emptyCopy">
                        {normalizedQuery ? 'No matching projects' : 'No starred or contributed projects'}
                    </p>
                </div>
            ) : (
                <ActionList className="mrList" role="list" variant="full">
                    {renderSection('Favorites', favorites)}
                    {renderSection('Worked on', workedOn)}
                </ActionList>
            )}
        </>
    );
};
