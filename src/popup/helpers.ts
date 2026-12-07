import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export const calculateTimeElapsed = (timestamp: number | string) => {
    const startStamp = new Date(timestamp).getTime();
    const newDate = new Date();
    const newStamp = newDate.getTime();
    let diff = Math.round((newStamp - startStamp) / 1000);

    const d = Math.floor(diff / (24 * 60 * 60));
    diff = diff - d * 24 * 60 * 60;
    const h = Math.floor(diff / (60 * 60));
    diff = diff - h * 60 * 60;
    const m = Math.ceil(diff / 60);

    if (d >= 1) {
        return `${d}d ${h}h`;
    }
    if (h >= 1) {
        return `${h}h ${m}min`;
    }
    return `${m} minutes`;
};

export const getHumanReadableDate = (timestamp: number) => {
    return new Date(timestamp).toUTCString();
};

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

const sanitizeDescription = (html: string) => {
    return sanitizeHtml(html, {
        allowedTags: [
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'blockquote',
            'p',
            'a',
            'ul',
            'ol',
            'li',
            'b',
            'i',
            'strong',
            'em',
            'strike',
            'del',
            'ins',
            's',
            'code',
            'hr',
            'br',
            'div',
            'span',
            'table',
            'thead',
            'tbody',
            'tfoot',
            'caption',
            'tr',
            'th',
            'td',
            'pre',
            'img',
            'summary',
            'details',
            'input',
            'sup',
            'sub',
            'kbd'
        ],
        allowedAttributes: {
            a: ['href', 'name', 'target', 'rel'],
            img: ['src', 'srcset', 'alt', 'title', 'width', 'height', 'loading'],
            th: ['align'],
            td: ['align'],
            code: ['class'],
            details: ['open'],
            input: ['type', 'checked', 'disabled']
        },
        allowedSchemes: ['http', 'https'],
        allowedSchemesByTag: {
            a: ['http', 'https'],
            img: ['http', 'https']
        },
        transformTags: {
            input: (_tagName, attribs) => ({
                tagName: 'input',
                attribs: {
                    type: 'checkbox',
                    disabled: '',
                    ...(attribs.checked !== undefined && attribs.checked !== 'false' ? { checked: '' } : {})
                }
            })
        }
    });
};

export const cleanupDescription = (description: string) => {
    if (!description || typeof description !== 'string' || description === '') {
        return '';
    }
    return sanitizeDescription(description);
};

export const renderMarkdown = (description: string) => {
    if (!description || typeof description !== 'string') {
        return '';
    }
    return sanitizeDescription(String(marked.parse(description, { async: false, gfm: true })));
};
