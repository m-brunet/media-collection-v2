import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReceiverLoansDto } from '../../../../../packages/contracts/src/http';
import { account, deviceLanguages, FakeApi } from '../../testing/fake-api.test-support';
import { renderRoute } from '../../testing/render-route.test-support';
import { LoansPage } from './loans-page';

beforeEach(() => {
    deviceLanguages(['en-GB']);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T12:00:00.000Z'));
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function loan(id: string, title: string, lentAt: string) {
    return {
        loanId: 'loan-' + id,
        lentAt,
        book: {
            id,
            title,
            authors: ['Susanna Clarke'],
            publisher: null,
            publicationYear: null,
            isbn: null,
            hasCover: false,
            updatedAt: '2026-01-01T00:00:00.000Z',
            collection: null,
        },
    };
}

function many(count: number): ReceiverLoansDto[] {
    return [
        {
            receiver: { id: 'r-sam', name: 'Sam Taylor' },
            loans: Array.from({ length: count }, (_, index) =>
                loan('book-' + index, 'Book ' + index, '2026-10-25T09:00:00.000Z'),
            ),
        },
    ];
}

const groups: ReceiverLoansDto[] = [
    {
        receiver: { id: 'r-alexandra', name: 'Alexandra Montgomery-Worthington' },
        loans: [loan('sweetgrass', 'Braiding Sweetgrass', '2026-10-22T09:00:00.000Z')],
    },
    {
        receiver: { id: 'r-sam', name: 'Sam Taylor' },
        loans: [
            loan('piranesi', 'Piranesi', '2026-10-30T09:00:00.000Z'),
            loan('dune', 'Dune', '2026-10-25T09:00:00.000Z'),
        ],
    },
];

function show() {
    return renderRoute('/loans', { '/loans': <LoansPage /> });
}

function group(name: string) {
    return screen.getByRole('region', { name });
}

it('shows the lent books of each receiver as a shelf with how long they have been out', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: groups }));

    show();

    const sam = await screen.findByRole('region', { name: 'Sam Taylor' });

    expect(screen.getByText('3 books currently lent · 2 receivers')).toBeInTheDocument();
    expect(sam).toHaveTextContent('2 books · oldest lent 25 October 2026');
    expect(within(sam).getByRole('link', { name: 'Piranesi' })).toHaveAttribute(
        'href',
        '/books/piranesi',
    );
    expect(sam).toHaveTextContent('Out 4 weeks');
    expect(group('Alexandra Montgomery-Worthington')).toHaveTextContent('Out 6 weeks');
});

it('marks a book out for six months or more', async () => {
    const long = [
        {
            receiver: { id: 'r-sam', name: 'Sam Taylor' },
            loans: [loan('dune', 'Dune', '2026-06-01T09:00:00.000Z')],
        },
    ];

    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: long }));

    show();

    expect(await screen.findByText('Out 6 months')).toHaveClass('loan-out--long');
});

it('shows five covers then how many more books the receiver holds', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: many(12) }));

    show();

    const more = await screen.findByRole('link', { name: 'See all 12 books lent to Sam Taylor' });

    expect(more).toHaveAttribute('href', '/loans/return?receiver=r-sam');
    expect(more).toHaveTextContent('+7 more');
    expect(within(group('Sam Taylor')).getAllByRole('listitem')).toHaveLength(6);
});

it('shows five covers without more for a receiver holding five books', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: many(5) }));

    show();

    await screen.findByRole('region', { name: 'Sam Taylor' });
    expect(within(group('Sam Taylor')).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.queryByRole('link', { name: /See all/ })).not.toBeInTheDocument();
});

it('opens all the returns of a receiver', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: groups }));
    show();
    await screen.findByRole('region', { name: 'Sam Taylor' });

    await userEvent.click(screen.getByRole('button', { name: 'Record returns from Sam Taylor' }));

    expect(await screen.findByText('Elsewhere: /loans/return')).toBeInTheDocument();
});

it('opens the returns of the receiver from a lent book', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: groups }));
    show();
    await screen.findByRole('region', { name: 'Sam Taylor' });

    await userEvent.click(screen.getByRole('button', { name: 'Record the return of Dune' }));

    expect(await screen.findByText('Elsewhere: /loans/return')).toBeInTheDocument();
});

it('shows a Guest the loans without return actions', async () => {
    new FakeApi()
        .signedIn(account({ role: 'guest' }))
        .on('GET /loans', () => ({ status: 200, body: groups }));

    show();

    expect(await screen.findByRole('region', { name: 'Sam Taylor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Record the return/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Record returns/ })).not.toBeInTheDocument();
});

it('explains that nothing is lent', async () => {
    new FakeApi().signedIn(account()).on('GET /loans', () => ({ status: 200, body: [] }));

    show();

    expect(await screen.findByText('No books currently lent.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse books' })).toHaveAttribute('href', '/books');
});

it('searches receiver names and titles as the person types', async () => {
    const api = new FakeApi()
        .signedIn(account())
        .on('GET /loans', () => ({ status: 200, body: groups }))
        .on('GET /loans?search=nobody', () => ({ status: 200, body: [] }));

    show();
    await screen.findByRole('region', { name: 'Sam Taylor' });

    await userEvent.type(screen.getByLabelText('Search loans'), 'nobody');

    expect(await screen.findByText('No loan matches “nobody”.')).toBeInTheDocument();
    expect(api.calls.map((call) => call.route)).toContain('GET /loans?search=nobody');
});

it('reports loans that cannot be loaded and tries again on request', async () => {
    let attempts = 0;

    new FakeApi()
        .signedIn(account())
        .on('GET /loans', () =>
            ++attempts === 1
                ? { status: 500, body: { message: 'Down' } }
                : { status: 200, body: groups },
        );
    show();
    await screen.findByText('The request failed. Try again.');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('region', { name: 'Sam Taylor' })).toBeInTheDocument();
});
