export const removeDuplicateObjectFromArray = <T>(array: T[], key: string): T[] => {
    return array.filter(
        (obj, index, self) =>
            index ===
            self.findIndex(
                (element) =>
                    (element as { [index: string]: unknown })[key] === (obj as { [index: string]: unknown })[key]
            )
    );
};

export const mergeRequestIdentity = (mr: {
    id?: number;
    project_id?: number;
    iid?: number;
}): string => {
    if (typeof mr.id === 'number') {
        return `id:${mr.id}`;
    }
    if (typeof mr.project_id === 'number' && typeof mr.iid === 'number') {
        return `iid:${mr.project_id}:${mr.iid}`;
    }
    return `iid:${mr.iid ?? ''}`;
};

export const removeDuplicateMergeRequests = <T extends { id?: number; project_id?: number; iid?: number }>(
    array: T[]
): T[] => {
    return array.filter(
        (obj, index, self) =>
            index === self.findIndex((element) => mergeRequestIdentity(element) === mergeRequestIdentity(obj))
    );
};
