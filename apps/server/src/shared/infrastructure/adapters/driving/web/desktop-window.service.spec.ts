import type { Request } from 'express';
import { expect, it } from 'vitest';
import { DesktopWindow } from './desktop-window.service.js';

function request(header?: string): Request {
    return {
        get: (name: string) => (name === DesktopWindow.header ? header : undefined),
    } as Request;
}

it('allows the desktop window carrying the launch secret', () => {
    const desktop = new DesktopWindow('launch-secret');

    const result = desktop.allows(request('launch-secret'));

    expect(result).toBe(true);
});

it('refuses a request without the secret, such as a browser', () => {
    const desktop = new DesktopWindow('launch-secret');

    const result = desktop.allows(request());

    expect(result).toBe(false);
});

it('refuses a wrong secret', () => {
    const desktop = new DesktopWindow('launch-secret');

    const result = desktop.allows(request('guessed-secret'));

    expect(result).toBe(false);
});

it('refuses every request when the backend has no secret', () => {
    const desktop = new DesktopWindow(null);

    const result = desktop.allows(request('launch-secret'));

    expect(result).toBe(false);
});
