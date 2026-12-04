import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import type { ActiveLoanDto, ReceiverLoansDto } from '../../../../../packages/contracts/src/http';
import { BookFormat } from '../../shared/book-form/book-format.util';
import { useI18n } from '../../shared/i18n/i18n-context';
import { Button } from '../../shared/ui/button';
import { Icon } from '../../shared/ui/icon';
import { BookCover } from '../books/book-cover';
import { LoanDuration } from './loan-duration.util';
import { useElementWidth } from '../locations/use-element-width';
import { LoanLinks } from './loan-links.util';
import { LoanShelfLayout } from './loan-shelf-layout.util';
import { LoanOutPill } from './loan-out-pill';

export function ReceiverShelf({
    group,
    editor,
    now,
}: {
    group: ReceiverLoansDto;
    editor: boolean;
    now: Date;
}) {
    const { t, dates } = useI18n();
    const navigate = useNavigate();
    const { receiver, loans } = group;
    const shelf = useRef<HTMLUListElement>(null);
    const width = useElementWidth(shelf);
    const wide = loans.length > 1;
    const places = LoanShelfLayout.places(width, loans.length);
    const shown = loans.slice(0, places.covers);
    const hidden = loans.length - shown.length;
    const oldest = LoanDuration.oldest(loans.map((loan) => loan.lentAt));
    const headingId = 'receiver-' + receiver.id;

    return (
        <section
            className={'receiver-group' + (wide ? ' receiver-group--wide' : '')}
            aria-labelledby={headingId}
        >
            <header className="receiver-group__header">
                <h2 id={headingId} className="receiver-group__name">
                    {receiver.name}
                </h2>
                <p className="receiver-group__count">
                    {[
                        loans.length === 1
                            ? t('loans.shelf.booksOne')
                            : t('loans.shelf.booksMany', { count: loans.length }),
                        loans.length > 1 && oldest
                            ? t('loans.shelf.oldest', { date: dates.date(oldest) })
                            : null,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </p>
                {editor && (
                    <Button
                        icon="lend-return"
                        className="receiver-group__returns"
                        aria-label={t('loans.recordReturnsNamed', { name: receiver.name })}
                        onClick={() => navigate(LoanLinks.receiverReturns(receiver.id))}
                    >
                        {loans.length === 1 ? t('loans.recordReturn') : t('loans.recordReturns')}
                    </Button>
                )}
            </header>
            <ul
                ref={shelf}
                className="loan-shelf"
                aria-label={receiver.name}
                style={wide ? ({ '--shelf-columns': places.columns } as CSSProperties) : undefined}
            >
                {shown.map((loan) => (
                    <LoanTile
                        key={loan.loanId}
                        loan={loan}
                        receiverId={receiver.id}
                        editor={editor}
                        now={now}
                    />
                ))}
                {hidden > 0 && (
                    <li className="loan-tile">
                        <Link
                            to={LoanLinks.receiverReturns(receiver.id)}
                            className="loan-more"
                            aria-label={t('loans.moreNamed', {
                                count: loans.length,
                                name: receiver.name,
                            })}
                        >
                            <span className="loan-more__count">
                                {t('loans.more', { count: hidden })}
                            </span>
                            <span className="loan-more__hint">
                                {t('loans.moreHint', { count: loans.length })}
                            </span>
                        </Link>
                    </li>
                )}
            </ul>
        </section>
    );
}

function LoanTile({
    loan,
    receiverId,
    editor,
    now,
}: {
    loan: ActiveLoanDto;
    receiverId: string;
    editor: boolean;
    now: Date;
}) {
    const { t } = useI18n();
    const navigate = useNavigate();
    const { book } = loan;

    return (
        <li className="loan-tile">
            <Link to={'/books/' + book.id} className="loan-tile__book">
                <span aria-hidden="true">
                    <BookCover
                        src={book.hasCover ? BookFormat.cover(book.id, book.updatedAt) : null}
                        title={book.title}
                    />
                </span>
                <span className="loan-tile__title">{book.title}</span>
            </Link>
            <span className="loan-tile__author">{book.authors.join(', ')}</span>
            <span className="loan-tile__foot">
                <LoanOutPill lentAt={loan.lentAt} now={now} />
                {editor && (
                    <button
                        type="button"
                        className="icon-button loan-tile__return"
                        aria-label={t('loans.recordReturnNamed', { title: book.title })}
                        title={t('loans.recordReturn')}
                        onClick={() => navigate(LoanLinks.returns(receiverId, loan.loanId))}
                    >
                        <Icon name="lend-return" size={16} />
                    </button>
                )}
            </span>
        </li>
    );
}
