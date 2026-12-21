import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import type { BookDto, MembershipDto, NewBookDto } from '../../packages/contracts/src/http.js';
import { RuntimeFixture, RuntimeSetup } from '../api/runtime-setup.js';
import { Client } from '../api/client.js';
import { BookInputFixture } from '../api/fixtures/book-input.fixture.js';
import { BrowserFixture, capture, viewports } from './browser.js';

const browser = new BrowserFixture();
let runtime: RuntimeFixture;
let base: string;
let admin: Client;
let edition = 0;

beforeAll(async () => {
    await browser.launch();
});
afterAll(async () => {
    await browser.close();
});
beforeEach(async () => {
    runtime = new RuntimeFixture();
    const started = await runtime.start();

    base = started.client.base;
    admin = started.client;
    await RuntimeSetup.administrator(admin);
    await account('camille', 'owner');
    await account('morgan', 'guest');
});
afterEach(async () => {
    await browser.closeContexts();
    await runtime.teardown();
});

async function account(username: string, role: 'owner' | 'guest') {
    await admin.call('/users', 'POST', { username, password: 'temporary-pw', role });
    const client = new Client(base);

    await client.login(username, 'temporary-pw');
    await client.call('/account/password', 'PATCH', {
        currentPassword: 'temporary-pw',
        password: username + '-password',
    });
}

function membership(name: string, volumeFrom: number, volumeTo = volumeFrom): MembershipDto {
    return { collection: { name }, volumeFrom, volumeTo };
}

async function member(
    collection: MembershipDto,
    overrides: Partial<NewBookDto> = {},
): Promise<BookDto> {
    const response = await admin.call<BookDto>(
        '/books',
        'POST',
        BookInputFixture.of({
            title: 'Batman ' + ++edition,
            isbn: null,
            noIsbn: true,
            confirmDistinct: true,
            authors: [{ name: 'Bob Kane' }],
            category: 'comics',
            collection,
            ...overrides,
        }),
    );

    if (response.status !== 201) {
        throw new Error('Book fixture failed: ' + response.text);
    }

    return response.body;
}

async function finish(book: BookDto) {
    const response = await admin.call('/collections/' + book.collection!.id + '/finish', 'POST');

    if (response.status !== 200) {
        throw new Error('Finishing failed: ' + response.text);
    }
}

async function signedIn(username: string, viewport = viewports.referenceDesktop): Promise<Page> {
    const page = await browser.page(base, { viewport });

    await page.goto('/');
    await page.getByLabel(/^Username/).fill(username);
    await page.getByLabel(/^Password/).fill(username + '-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('heading', { name: 'Overview' }).waitFor();
    await page.getByRole('link', { name: 'Library', exact: true }).click();
    await page.getByRole('heading', { name: 'Library', exact: true }).waitFor();

    return page;
}

async function openCollection(page: Page, name: string) {
    await page.getByRole('link', { name: 'Collections' }).click();
    await page.getByRole('heading', { name: 'Collections' }).waitFor();
    await page
        .getByRole('list')
        .getByRole('link', { name: new RegExp('^' + name) })
        .click();
    await page.getByRole('heading', { name }).waitFor();
}

describe('Collections', () => {
    it('creates a collection from the book form and counts its volumes', async () => {
        const page = await signedIn('camille');

        await page.getByRole('button', { name: 'Add a book' }).first().click();
        await page.getByLabel('This book has no ISBN').check();
        await page.getByLabel(/^Title/).fill('Batman: Year Two');
        await page.getByRole('combobox', { name: 'Add author' }).fill('Mike W. Barr');
        await page.getByRole('option', { name: 'Add “Mike W. Barr” as a new author' }).click();
        await page.getByRole('checkbox', { name: 'Part of a collection' }).check();
        await page.getByRole('combobox', { name: /Collection name/ }).fill('Batman');
        await page.getByRole('textbox', { name: /Volume number/ }).fill('3');
        await page.getByRole('button', { name: 'Save book' }).first().click();
        await page.getByText('Batman: Year Two').first().waitFor();
        await page.getByRole('link', { name: 'Collections' }).click();
        const row = page.getByRole('link', { name: /Batman/ });

        await row.waitFor();

        expect(await row.textContent()).toContain('1 / 3');
        expect(await row.textContent()).toContain('Unfinished');
        await capture(page, 'collections-list');
    });

    it('marks a complete collection Finished, counting an omnibus once', async () => {
        await member(membership('Batman', 1, 3));
        await member(membership('Batman', 2));
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');

        await page.getByRole('button', { name: 'Mark Finished' }).click();

        await page.getByText('Complete', { exact: true }).waitFor();
        await page.getByText('Finished', { exact: true }).waitFor();
        expect(await page.getByText('3 of 3 expected volumes Owned').count()).toBe(1);
        await capture(page, 'collection-finished');
    });

    it('shows an omnibus once among the covers of its volumes', async () => {
        await member(membership('Batman', 1, 3));
        await member(membership('Batman', 2));
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');

        const covers = page.getByRole('region', { name: 'Volumes' });

        await covers.getByRole('link', { name: /Omnibus 1–3/ }).waitFor();
        expect(await covers.getByRole('link', { name: /Omnibus 1–3/ }).count()).toBe(1);
        expect(await covers.getByRole('link').count()).toBe(2);
    });

    it('reopens a Finished collection when the person chooses to', async () => {
        const book = await member(membership('Batman', 1));

        await finish(book);
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');

        await page.getByRole('button', { name: 'Reopen collection' }).click();

        await page.getByText('No known missing volumes', { exact: true }).waitFor();
        await page.getByText('Unfinished', { exact: true }).waitFor();
        expect(await page.getByRole('button', { name: 'Mark Finished' }).isEnabled()).toBe(true);
    });

    it('reopens a Finished collection when a missing volume is saved', async () => {
        const book = await member(membership('Batman', 1));

        await finish(book);

        await member(membership('Batman', 3), { ownership: 'not-owned' });

        const page = await signedIn('camille');

        await openCollection(page, 'Batman');
        expect(await page.getByText('2 missing', { exact: true }).count()).toBe(1);
        expect(
            await page
                .getByRole('region', { name: 'Volumes' })
                .getByRole('link', { name: /, Not owned$/ })
                .count(),
        ).toBe(1);
    });

    it('replaces a planned volume with the purchased edition after an explicit choice', async () => {
        const planned = await member(membership('Batman', 12), {
            title: 'Batman 12 (planned)',
            ownership: 'not-owned',
        });
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');
        await page.getByRole('button', { name: 'Add a book' }).click();
        await page.getByLabel('This book has no ISBN').check();
        await page.getByLabel(/^Title/).fill('Batman 12 (bought)');
        await page.getByRole('combobox', { name: 'Add author' }).fill('Bob Kane');
        await page.getByRole('option', { name: 'Bob Kane' }).click();
        await page.getByRole('textbox', { name: /Volume number/ }).fill('12');
        await page.getByRole('button', { name: 'Save book' }).first().click();
        const dialog = page.getByRole('dialog', { name: 'This volume is already planned' });

        await dialog.waitFor();
        await capture(page, 'collection-planned-conflict');
        await dialog
            .getByRole('button', { name: 'Delete planned record and add purchased edition' })
            .click();
        await page.getByText('Batman 12 (bought)').first().waitFor();

        expect((await admin.call('/books/' + planned.id)).status).toBe(404);
    });

    it('renames a collection for every member book', async () => {
        const book = await member(membership('Batman', 1));
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');
        await page.getByRole('button', { name: 'Edit collection' }).click();
        const dialog = page.getByRole('dialog', { name: 'Edit collection' });

        await dialog.getByRole('textbox', { name: /Collection name/ }).fill('The Batman');

        await dialog.getByRole('button', { name: 'Save collection' }).click();

        await page.getByRole('heading', { name: 'The Batman' }).waitFor();
        expect((await admin.call<BookDto>('/books/' + book.id)).body.collection?.name).toBe(
            'The Batman',
        );
    });

    it('deletes a collection while keeping its books', async () => {
        const book = await member(membership('Batman', 1));
        const page = await signedIn('camille');

        await openCollection(page, 'Batman');
        await page.getByRole('button', { name: 'Edit collection' }).click();
        await page
            .getByRole('dialog', { name: 'Edit collection' })
            .getByRole('button', { name: 'Delete collection' })
            .click();

        await page
            .getByRole('dialog', { name: 'Delete this collection?' })
            .getByRole('button', { name: 'Delete collection' })
            .click();

        await page.getByText('“Batman” was deleted. Its books were kept.').waitFor();
        expect((await admin.call<BookDto>('/books/' + book.id)).body.collection).toBeNull();
    });

    it('shows three collection cards per row at 1280 px', async () => {
        await member(membership('Akira', 1));
        await member(membership('Batman', 1));
        await member(membership('Dune', 1, 3));
        await member(membership('Naruto', 1));
        const page = await signedIn('camille', viewports.minimumDesktop);

        await page.getByRole('link', { name: 'Collections' }).click();

        const cards = page.locator('.collection-card');

        await cards.nth(3).waitFor();
        const rows = await cards.evaluateAll((elements) =>
            elements.map((element) => Math.round(element.getBoundingClientRect().top)),
        );

        expect([
            rows[1] === rows[0] && rows[2] === rows[0],
            rows[3]! > rows[0]!,
            await page.evaluate(() => document.documentElement.scrollWidth <= 1280),
        ]).toEqual([true, true, true]);
        await capture(page, 'collections-list-1280');
    });

    it('keeps the search, filters, status and sort on one toolbar row at 1280 px', async () => {
        await member(membership('Batman', 1));
        const page = await signedIn('camille', viewports.minimumDesktop);

        await page.getByRole('link', { name: 'Collections' }).click();

        const status = page.getByRole('group', { name: 'Status' });

        await status.getByText('Unfinished').waitFor();
        const [search, choice, sort] = await Promise.all(
            [
                page.getByRole('searchbox'),
                status.getByText('Unfinished'),
                page.getByRole('combobox', { name: 'Sort collections' }),
            ].map((locator) => locator.boundingBox()),
        );

        const middle = (box: { y: number; height: number } | null | undefined) =>
            Math.round(box!.y + box!.height / 2);

        expect([
            middle(choice) - middle(search),
            middle(sort) - middle(search),
            await page.evaluate(() => document.documentElement.scrollWidth <= 1280),
        ]).toEqual([0, 0, true]);
    });

    it('dims the covers of a dropped collection only', async () => {
        const batman = await member(membership('Batman', 1));

        await member(membership('Dune', 1));
        await admin.call('/collections/' + batman.collection!.id + '/drop', 'POST');
        const page = await signedIn('camille');

        await page.getByRole('link', { name: 'Collections' }).click();

        await page.getByRole('link', { name: /Dune/ }).waitFor();
        const opacity = (name: RegExp) =>
            page
                .getByRole('link', { name })
                .locator('.cover-fan')
                .evaluate((fan) => getComputedStyle(fan).opacity);

        expect([await opacity(/Batman/), await opacity(/Dune/)]).toEqual(['0.5', '1']);
    });

    it('lists only the unfinished collections once chosen', async () => {
        await member(membership('Batman', 1));
        const dune = await member(membership('Dune', 1));

        await admin.call('/collections/' + dune.collection!.id + '/finish', 'POST');
        const page = await signedIn('camille');

        await page.getByRole('link', { name: 'Collections' }).click();
        await page.getByRole('link', { name: /Dune/ }).waitFor();

        await page.getByRole('group', { name: 'Status' }).getByText('Unfinished').click();

        await expect
            .poll(async () => [
                await page.getByRole('link', { name: /Dune/ }).count(),
                await page.getByRole('link', { name: /Batman/ }).count(),
            ])
            .toEqual([0, 1]);
    });

    it.each([viewports.minimumDesktop, viewports.referenceDesktop])(
        'shows the name and count above three covers and the status under them at $width px',
        async (viewport) => {
            for (const volume of [1, 2, 3]) {
                const saved = await member(membership('Batman', volume));

                await admin.call('/books/' + saved.id + '/cover', 'PUT', undefined, {
                    raw: {
                        bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]),
                        contentType: 'image/png',
                    },
                });
            }

            await member(membership('Dune', 1));
            const page = await signedIn('camille', viewport);

            await page.getByRole('link', { name: 'Collections' }).click();

            const card = page.locator('.collection-card').first();

            await card.locator('.cover-fan .book-cover').nth(2).waitFor();
            const fit = await card.evaluate((element) => {
                const box = (selector: string) =>
                    element.querySelector(selector)!.getBoundingClientRect();
                const fan = box('.cover-fan');
                const card = element.getBoundingClientRect();

                const shown = [...element.querySelectorAll('.cover-fan .book-cover')].map((cover) =>
                    cover.getBoundingClientRect(),
                );

                return {
                    covers: shown.length,
                    coversInside: shown.every(
                        (cover) => cover.left >= fan.left && cover.right <= fan.right,
                    ),
                    nameAbove: box('.collection-card__name').bottom <= fan.top,
                    countAbove: box('.collection-card__owned').bottom <= fan.top,
                    statusBelow: box('.collection-card__status').top >= fan.bottom,
                    inside: box('.collection-card__status').bottom <= card.bottom,
                    unclipped: [
                        ...element.querySelectorAll(
                            '.collection-card__owned, .collection-card__status',
                        ),
                    ].every((child) => child.scrollWidth <= child.clientWidth + 1),
                };
            });

            expect(fit).toEqual({
                covers: 3,
                coversInside: true,
                nameAbove: true,
                countAbove: true,
                statusBelow: true,
                inside: true,
                unclipped: true,
            });
        },
    );

    it('shows the covers of a collection without clipping at 1280 px', async () => {
        await member(membership('Dune', 1));
        await member(membership('Dune', 1, 3), { publisher: 'Chilton Books' });
        const page = await signedIn('camille', viewports.minimumDesktop);

        await openCollection(page, 'Dune');

        const covers = page.getByRole('region', { name: 'Volumes' });

        await covers.getByRole('link', { name: /Omnibus 1–3/ }).waitFor();
        expect(await covers.getByRole('link').count()).toBe(2);
        expect(await page.getByRole('button', { name: 'Mark Finished' }).isVisible()).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
            viewports.minimumDesktop.width,
        );
        await capture(page, 'collection-details-1280');
    });

    it('lets a Guest read collections without changing them', async () => {
        await member(membership('Batman', 1));
        const page = await signedIn('morgan');

        await openCollection(page, 'Batman');

        expect(await page.getByRole('button', { name: 'Edit collection' }).count()).toBe(0);
        expect(await page.getByRole('button', { name: 'Mark Finished' }).count()).toBe(0);
        expect(await page.getByRole('button', { name: 'Add a book' }).count()).toBe(0);
    });
});
