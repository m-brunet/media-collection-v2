import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { ReceiverLoansDto } from '../../../../../packages/contracts/src/http';
import { api } from '../../shared/api.util';
import { ApiErrorMessage } from '../../shared/api-error-message.util';
import { useI18n } from '../../shared/i18n/i18n-context';
import { useSession } from '../../shared/session/session-context';
import { Button } from '../../shared/ui/button';
import { PageHeader } from '../../shared/ui/layout';
import { Notice } from '../../shared/ui/notice';
import { EmptyState, LoadingState } from '../../shared/ui/states';
import { TextField } from '../../shared/ui/text-field';
import { ReceiverShelf } from './receiver-shelf';

export function LoansPage() {
    const { t } = useI18n();
    const { account } = useSession();
    const navigate = useNavigate();
    const location = useLocation();
    const done = (location.state as { done?: string } | null)?.done;
    const editor = account?.role !== 'guest';
    const [search, setSearch] = useState('');
    const [result, setResult] = useState<{ search: string; groups: ReceiverLoansDto[] } | null>(
        null,
    );
    const [failure, setFailure] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [now] = useState(() => new Date());

    useEffect(() => {
        let current = true;
        const timer = setTimeout(
            () => {
                api.request<ReceiverLoansDto[]>(
                    '/loans?search=' + encodeURIComponent(search.trim()),
                ).then(
                    (groups) => {
                        if (current) {
                            setResult({ search: search.trim(), groups });
                            setFailure(null);
                        }
                    },
                    (error: unknown) => current && setFailure(t(ApiErrorMessage.key(error))),
                );
            },
            search ? 200 : 0,
        );

        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [search, attempt, t]);

    const groups = result?.groups ?? [];
    const lentCount = groups.reduce((count, group) => count + group.loans.length, 0);
    const nothingLent = result !== null && result.search === '' && groups.length === 0;

    return (
        <>
            <PageHeader
                title={t('loans.title')}
                intro={
                    result && !nothingLent && result.search === ''
                        ? [
                              lentCount === 1
                                  ? t('loans.booksOne')
                                  : t('loans.booksMany', { count: lentCount }),
                              groups.length === 1
                                  ? t('loans.receiversOne')
                                  : t('loans.receiversMany', { count: groups.length }),
                          ].join(' · ')
                        : undefined
                }
            />
            <div className="stack">
                {done && (
                    <Notice
                        tone="success"
                        onClose={() =>
                            navigate(
                                { pathname: location.pathname, search: location.search },
                                { replace: true, state: null },
                            )
                        }
                    >
                        {done}
                    </Notice>
                )}
                {failure && (
                    <Notice tone="error">
                        {failure}{' '}
                        <Button variant="ghost" onClick={() => setAttempt(attempt + 1)}>
                            {t('loans.retry')}
                        </Button>
                    </Notice>
                )}
                {!result && !failure && <LoadingState label={t('loans.loading')} />}
                {nothingLent && (
                    <EmptyState
                        icon="lend"
                        title={t('loans.empty')}
                        body={t('loans.emptyBody')}
                        action={<Link to="/books">{t('loans.browse')}</Link>}
                    />
                )}
                {result && !nothingLent && (
                    <>
                        <TextField
                            label={t('loans.searchLabel')}
                            type="search"
                            placeholder={t('loans.searchPlaceholder')}
                            className="loans-page__search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        {groups.length === 0 ? (
                            <EmptyState
                                icon="search"
                                title={t('loans.noResults', { search: result.search })}
                                body={t('loans.noResultsHint')}
                            />
                        ) : (
                            <div className="receiver-shelves">
                                {groups.map((group) => (
                                    <ReceiverShelf
                                        key={group.receiver.id}
                                        group={group}
                                        editor={editor}
                                        now={now}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
