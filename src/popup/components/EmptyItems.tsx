import emptyInboxSvg from 'bundle-text:../assets/empty_inbox.svg';

const emptyInbox = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emptyInboxSvg)}`;

export const EmptyItems = () => (
    <div className={'emptyContainer'}>
        <img src={emptyInbox} alt="" className={'emptyInbox'} />
        <p className="emptyCopy">You&apos;re all caught up</p>
    </div>
);
