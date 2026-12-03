import type { MessageKey } from '../../shared/i18n/catalog-en';
import type { MessageValues } from '../../shared/i18n/translator.util';

export interface LoanDurationText {
    key: MessageKey;
    values?: MessageValues;
    long: boolean;
}

export class LoanDuration {
    static readonly longAfterMonths = 6;

    static of(lentAt: string, now: Date): LoanDurationText {
        const lent = new Date(lentAt);
        const days = LoanDuration.calendarDays(lent, now);
        const months = LoanDuration.calendarMonths(lent, now);
        const long = months >= LoanDuration.longAfterMonths;

        if (days < 1) {
            return { key: 'loans.out.today', long };
        }

        if (days < 7) {
            return days === 1
                ? { key: 'loans.out.dayOne', long }
                : { key: 'loans.out.dayMany', values: { count: days }, long };
        }

        if (months < 3) {
            const weeks = Math.floor(days / 7);

            return weeks === 1
                ? { key: 'loans.out.weekOne', long }
                : { key: 'loans.out.weekMany', values: { count: weeks }, long };
        }

        return { key: 'loans.out.monthMany', values: { count: months }, long };
    }

    static oldest(lentDates: readonly string[]): string | null {
        return lentDates.reduce<string | null>(
            (oldest, lentAt) =>
                oldest === null || new Date(lentAt) < new Date(oldest) ? lentAt : oldest,
            null,
        );
    }

    private static calendarDays(then: Date, now: Date): number {
        return Math.max(
            0,
            Math.round((LoanDuration.day(now) - LoanDuration.day(then)) / 86_400_000),
        );
    }

    private static calendarMonths(then: Date, now: Date): number {
        const months =
            (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth());

        return Math.max(0, now.getDate() < then.getDate() ? months - 1 : months);
    }

    private static day(value: Date): number {
        return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
    }
}
