import { describe, expect, it } from 'vitest';
import { LoanDuration } from './loan-duration.util';

const now = new Date(2026, 11, 3, 12);

function lent(year: number, month: number, day: number): string {
    return new Date(year, month - 1, day, 12).toISOString();
}

describe('LoanDuration.of', () => {
    it('says a book lent today is out today', () => {
        const duration = LoanDuration.of(lent(2026, 12, 3), now);

        expect(duration).toEqual({ key: 'loans.out.today', long: false });
    });

    it('counts one day', () => {
        const duration = LoanDuration.of(lent(2026, 12, 2), now);

        expect(duration).toEqual({ key: 'loans.out.dayOne', long: false });
    });

    it('counts days within the first week', () => {
        const duration = LoanDuration.of(lent(2026, 11, 28), now);

        expect(duration).toEqual({ key: 'loans.out.dayMany', values: { count: 5 }, long: false });
    });

    it('counts one week', () => {
        const duration = LoanDuration.of(lent(2026, 11, 25), now);

        expect(duration).toEqual({ key: 'loans.out.weekOne', long: false });
    });

    it('counts weeks before three months', () => {
        const duration = LoanDuration.of(lent(2026, 9, 10), now);

        expect(duration).toEqual({ key: 'loans.out.weekMany', values: { count: 12 }, long: false });
    });

    it('counts months from three months', () => {
        const duration = LoanDuration.of(lent(2026, 9, 3), now);

        expect(duration).toEqual({
            key: 'loans.out.monthMany',
            values: { count: 3 },
            long: false,
        });
    });

    it('is not long the day before six months', () => {
        const duration = LoanDuration.of(lent(2026, 6, 4), now);

        expect(duration).toEqual({
            key: 'loans.out.monthMany',
            values: { count: 5 },
            long: false,
        });
    });

    it('is long from six months', () => {
        const duration = LoanDuration.of(lent(2026, 6, 3), now);

        expect(duration).toEqual({ key: 'loans.out.monthMany', values: { count: 6 }, long: true });
    });

    it('keeps counting months after a year', () => {
        const duration = LoanDuration.of(lent(2025, 10, 1), now);

        expect(duration).toEqual({ key: 'loans.out.monthMany', values: { count: 14 }, long: true });
    });
});

describe('LoanDuration.oldest', () => {
    it('finds the earliest lending date', () => {
        const oldest = LoanDuration.oldest([
            '2026-10-22T09:00:00.000Z',
            '2026-05-03T09:00:00.000Z',
            '2026-07-14T09:00:00.000Z',
        ]);

        expect(oldest).toBe('2026-05-03T09:00:00.000Z');
    });

    it('has no oldest date without loans', () => {
        const oldest = LoanDuration.oldest([]);

        expect(oldest).toBeNull();
    });
});
