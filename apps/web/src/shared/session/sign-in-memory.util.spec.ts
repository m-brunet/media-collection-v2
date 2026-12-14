import { afterEach, expect, it, vi } from 'vitest';
import { SignInMemory } from './sign-in-memory.util';

afterEach(() => {
    vi.unstubAllGlobals();
});

function storage(initial: Record<string, string> = {}) {
    const values = new Map(Object.entries(initial));

    return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
    };
}

it('reads the username and choice remembered on this computer', () => {
    vi.stubGlobal('window', {
        localStorage: storage({
            'media-collection.sign-in': '{"username":"alex","staySignedIn":true}',
        }),
    });

    const result = SignInMemory.read();

    expect(result).toEqual({ username: 'alex', staySignedIn: true });
});

it('starts empty when nothing is remembered', () => {
    vi.stubGlobal('window', { localStorage: storage() });

    const result = SignInMemory.read();

    expect(result).toEqual({ username: '', staySignedIn: false });
});

it('ignores a malformed remembered value', () => {
    vi.stubGlobal('window', { localStorage: storage({ 'media-collection.sign-in': '{broken' }) });

    const result = SignInMemory.read();

    expect(result).toEqual({ username: '', staySignedIn: false });
});

it('ignores remembered fields of the wrong type', () => {
    vi.stubGlobal('window', {
        localStorage: storage({
            'media-collection.sign-in': '{"username":7,"staySignedIn":"yes"}',
        }),
    });

    const result = SignInMemory.read();

    expect(result).toEqual({ username: '', staySignedIn: false });
});

it('remembers a username and choice', () => {
    const local = storage();

    vi.stubGlobal('window', { localStorage: local });

    SignInMemory.write({ username: 'alex', staySignedIn: true });

    expect(local.getItem('media-collection.sign-in')).toBe(
        '{"username":"alex","staySignedIn":true}',
    );
});

it('starts empty when storage is unavailable', () => {
    vi.stubGlobal('window', {
        localStorage: {
            getItem: () => {
                throw new Error('blocked');
            },
        },
    });

    const result = SignInMemory.read();

    expect(result).toEqual({ username: '', staySignedIn: false });
});
