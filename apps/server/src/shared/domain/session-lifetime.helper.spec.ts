import { expect, it } from 'vitest';
import { SessionLifetime } from './session-lifetime.helper.js';

it('lasts 24 hours in seconds', () => {
    const expected = 86_400;

    const result = SessionLifetime.secondsFor(false);

    expect(result).toBe(expected);
});
it('gives the same lifetime in milliseconds', () => {
    const expected = 86_400_000;

    const result = SessionLifetime.millisecondsFor(false);

    expect(result).toBe(expected);
});
it('keeps a persistent session for 30 days in seconds', () => {
    const expected = 2_592_000;

    const result = SessionLifetime.secondsFor(true);

    expect(result).toBe(expected);
});
it('gives the persistent lifetime in milliseconds', () => {
    const expected = 2_592_000_000;

    const result = SessionLifetime.millisecondsFor(true);

    expect(result).toBe(expected);
});
