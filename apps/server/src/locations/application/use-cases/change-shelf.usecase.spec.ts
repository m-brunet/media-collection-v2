import { describe, expect, it } from 'vitest';
import { guest, LocationDoubles, owner } from '../testing/location-doubles.test-support.js';
import { ChangeShelf } from './change-shelf.usecase.js';

function subject(current: ReturnType<typeof LocationDoubles.furniture>) {
    return new ChangeShelf(
        current.shelves,
        current.store,
        current.loader,
        current.naming,
        current.overview,
        current.clock,
        current.operations,
    );
}

describe('ChangeShelf', () => {
    it('renames a shelf, keeping its books', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Shelf 3');

        await LocationDoubles.placed(current, 'dune', shelf.id);

        const result = await subject(current).execute(owner, shelf.id, { name: 'Top' });

        expect(result).toMatchObject({ name: 'Top', bookCount: 1 });
        expect(current.trail.entries.at(-1)).toMatchObject({
            category: 'shelf.renamed',
            before: { name: 'Shelf 3' },
            after: { name: 'Top' },
        });
    });
    it('moves a shelf with its books to another bookcase', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');
        const { bookcase: study } = await LocationDoubles.withShelf(current, 'Study', null);

        await LocationDoubles.placed(current, 'dune', shelf.id);

        const result = await subject(current).execute(owner, shelf.id, { bookcaseId: study.id });

        expect(result).toMatchObject({ bookcaseId: study.id, bookCount: 1 });
        expect(current.store.shelves.get('dune')).toBe(shelf.id);
        expect(current.trail.entries.at(-1)).toMatchObject({
            category: 'shelf.moved',
            before: { bookcaseName: 'Oak' },
            after: { bookcaseName: 'Study' },
        });
    });
    it('refuses a move into a bookcase with an equivalent shelf name', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');
        const { bookcase: study } = await LocationDoubles.withShelf(current, 'Study', 'TOP');

        const result = subject(current).execute(owner, shelf.id, { bookcaseId: study.id });

        await expect(result).rejects.toMatchObject({ reason: 'shelf-name-taken' });
        expect(current.shelves.shelves.get(shelf.id)?.snapshot.bookcaseId).toBe(
            shelf.snapshot.bookcaseId,
        );
    });
    it('refuses the name of another shelf in the same bookcase', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await LocationDoubles.withShelf(current, 'Oak', 'Bottom');

        const result = subject(current).execute(owner, shelf.id, { name: 'bottom' });

        await expect(result).rejects.toMatchObject({ reason: 'shelf-name-taken' });
    });
    it('reports an unknown destination bookcase', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        const result = subject(current).execute(owner, shelf.id, { bookcaseId: 'unknown' });

        await expect(result).rejects.toMatchObject({ reason: 'bookcase-missing' });
    });
    it('reports an unknown shelf', async () => {
        const current = LocationDoubles.furniture();

        const result = subject(current).execute(owner, 'unknown', { name: 'Top' });

        await expect(result).rejects.toMatchObject({ reason: 'shelf-missing' });
    });
    it('refuses a Guest', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        const result = subject(current).execute(guest, shelf.id, { name: 'Bottom' });

        await expect(result).rejects.toMatchObject({ reason: 'guest-read-only' });
    });
    it('makes an empty shelf a display shelf', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        const result = await subject(current).execute(owner, shelf.id, { display: true });

        expect(result).toMatchObject({ name: 'Top', display: true, bookCount: 0 });
        expect(current.trail.entries.at(-1)).toMatchObject({
            category: 'shelf.display-changed',
            before: { display: false },
            after: { display: true },
        });
    });
    it('refuses to make a shelf with books a display shelf', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await LocationDoubles.placed(current, 'dune', shelf.id);

        const result = subject(current).execute(owner, shelf.id, { display: true });

        await expect(result).rejects.toMatchObject({
            code: 'conflict',
            reason: 'shelf-not-empty',
            details: { bookCount: 1 },
        });
        expect((await current.shelves.findById(shelf.id))?.snapshot.display).toBe(false);
    });
    it('turns a display shelf back into a shelf for books', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await LocationDoubles.displayed(current, shelf);

        const result = await subject(current).execute(owner, shelf.id, { display: false });

        expect(result.display).toBe(false);
    });
    it('records a rename when a display shelf is also renamed', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await subject(current).execute(owner, shelf.id, { name: 'Showcase', display: true });

        expect(current.trail.entries.at(-1)).toMatchObject({
            category: 'shelf.renamed',
            after: { name: 'Showcase', display: true },
        });
    });
    it('records a display change when the dialog sends the same name with it', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await subject(current).execute(owner, shelf.id, { name: 'Top', display: true });

        expect(current.trail.entries.at(-1)).toMatchObject({
            category: 'shelf.display-changed',
            after: { name: 'Top', display: true },
        });
    });
});
