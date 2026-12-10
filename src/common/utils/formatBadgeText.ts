export const formatBadgeText = (counts: number[], sum: boolean): string => {
    if (counts.length === 0) {
        return '';
    }
    if (!sum) {
        return counts.join('⋅');
    }
    const total = counts.reduce((acc, count) => acc + count, 0);
    return total > 0 ? String(total) : '';
};
