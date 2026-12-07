import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './helpers';

describe('renderMarkdown', () => {
    it('renders unordered and ordered lists', () => {
        const html = renderMarkdown('- first\n- second\n\n1. alpha\n2. beta');

        expect(html).toContain('<ul>');
        expect(html).toContain('<ol>');
        expect(html).toContain('<li>first</li>');
        expect(html).toContain('<li>second</li>');
        expect(html).toContain('<li>alpha</li>');
        expect(html).toContain('<li>beta</li>');
    });

    it('keeps blockquotes, tables, strikethrough, and fenced code', () => {
        const html = renderMarkdown(
            '> quoted\n\n| header | header |\n| --- | --- |\n| y | y |\n\n~~old~~\n\n```ts\nconst ready = true;\n```'
        );

        expect(html).toContain('<blockquote>');
        expect(html).toContain('<table>');
        expect(html).toContain('<th>');
        expect(html).toContain('<del>old</del>');
        expect(html).toContain('<pre>');
        expect(html).toContain('const ready = true;');
    });

    it('keeps GitHub-style task list checkboxes', () => {
        const html = renderMarkdown('- [ ] open\n- [x] done');

        expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*disabled/);
        expect(html).toMatch(/<input[^>]*checked/);
        expect(html).toContain('open');
        expect(html).toContain('done');
    });

    it('strips scripts, javascript links, and iframes', () => {
        const html = renderMarkdown(
            '<script>alert(1)</script>\n\n[xss](javascript:alert(1))\n\n<iframe src="https://evil.example"></iframe>'
        );

        expect(html).not.toContain('<script');
        expect(html).not.toContain('javascript:');
        expect(html).not.toContain('<iframe');
        expect(html).toContain('xss');
    });
});
