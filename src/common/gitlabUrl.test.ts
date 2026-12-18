import { describe, expect, it } from 'vitest';
import { absoluteGitlabUrl } from './gitlabUrl';

describe('absoluteGitlabUrl', () => {
    it('prefixes relative upload paths with the account origin', () => {
        expect(absoluteGitlabUrl('/uploads/-/system/user/avatar/1/ada.png', 'https://gitlab.example.com')).toBe(
            'https://gitlab.example.com/uploads/-/system/user/avatar/1/ada.png'
        );
    });

    it('keeps absolute URLs', () => {
        expect(absoluteGitlabUrl('https://secure.gravatar.com/avatar/ada', 'https://gitlab.example.com')).toBe(
            'https://secure.gravatar.com/avatar/ada'
        );
    });

    it('adds https to protocol-relative URLs', () => {
        expect(absoluteGitlabUrl('//gitlab.example.com/uploads/ada.png', 'https://ignored.example')).toBe(
            'https://gitlab.example.com/uploads/ada.png'
        );
    });
});
