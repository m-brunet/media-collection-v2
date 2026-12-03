import { useI18n } from '../../shared/i18n/i18n-context';
import { LoanDuration } from './loan-duration.util';

export function LoanOutPill({ lentAt, now }: { lentAt: string; now: Date }) {
    const { t } = useI18n();
    const duration = LoanDuration.of(lentAt, now);

    return (
        <span className={'loan-out' + (duration.long ? ' loan-out--long' : '')}>
            {t(duration.key, duration.values)}
        </span>
    );
}
