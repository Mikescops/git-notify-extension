import { TabId } from './types';

export const TABS: { id: TabId; label: string }[] = [
    { id: 'to_review', label: 'To Review' },
    { id: 'under_review', label: 'Under Review' },
    { id: 'drafts', label: 'Drafts' },
    { id: 'issues', label: 'Issues' },
    { id: 'todo_list', label: 'To-Dos' },
    { id: 'pipelines', label: 'Pipelines' },
    { id: 'projects', label: 'Projects' },
    { id: 'pick', label: 'Pick' }
];

export const TAB_IDS: TabId[] = TABS.map((tab) => tab.id);

export const isTabId = (value: string): value is TabId => TAB_IDS.includes(value as TabId);

export const getVisibleTabIds = (hiddenTabs: TabId[] | undefined): TabId[] => {
    const hidden = new Set(hiddenTabs ?? []);
    return TAB_IDS.filter((id) => !hidden.has(id));
};

export const resolveVisibleTab = (hiddenTabs: TabId[] | undefined, preferred?: TabId): TabId => {
    const visible = getVisibleTabIds(hiddenTabs);
    if (preferred && visible.includes(preferred)) {
        return preferred;
    }
    return visible[0] ?? 'to_review';
};
