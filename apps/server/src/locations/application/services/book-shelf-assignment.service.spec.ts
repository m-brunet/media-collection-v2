import { describe, expect, it } from 'vitest';
import { LocationDoubles } from '../testing/location-doubles.test-support.js';

describe('BookShelfAssignment', () => {
    it('places a book on a shelf, with its bookcase', async () => {
        const current = LocationDoubles.furniture();
        const { bookcase, shelf } = await LocationDoubles.withShelf(
            current,
            'Oak bookcase',
            'Shelf 3',
        );

        const result = await current.assignment.assign('dune', shelf.id);

        expect(result).toEqual({
            bookcaseId: bookcase.id,
            bookcaseName: 'Oak bookcase',
            shelfId: shelf.id,
            shelfName: 'Shelf 3',
        });
        expect(current.store.shelves.get('dune')).toBe(shelf.id);
    });
    it('moves a book to another shelf', async () => {
        const current = LocationDoubles.furniture();
        const { shelf: top } = await LocationDoubles.withShelf(current, 'Oak', 'Top');
        const { shelf: bottom } = await LocationDoubles.withShelf(current, 'Study', 'Bottom');

        await current.assignment.assign('dune', top.id);

        await current.assignment.assign('dune', bottom.id);

        expect(current.store.shelves.get('dune')).toBe(bottom.id);
    });
    it('leaves a book unassigned', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await current.assignment.assign('dune', shelf.id);

        const result = await current.assignment.assign('dune', null);

        expect(result).toBeNull();
        expect(current.store.shelves.has('dune')).toBe(false);
    });
    it('refuses an unknown shelf without changing the book', async () => {
        const current = LocationDoubles.furniture();

        const result = current.assignment.assign('dune', 'unknown');

        await expect(result).rejects.toMatchObject({ reason: 'shelf-missing' });
        expect(current.store.shelves.has('dune')).toBe(false);
    });
    it('describes where a book is kept', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await current.assignment.assign('dune', shelf.id);

        const result = await current.assignment.of('dune');

        expect(result).toMatchObject({ bookcaseName: 'Oak', shelfName: 'Top' });
    });
    it('describes an unassigned book', async () => {
        const current = LocationDoubles.furniture();

        const result = await current.assignment.of('dune');

        expect(result).toBeNull();
    });
    it('locates a shelf without placing any book on it', async () => {
        const current = LocationDoubles.furniture();
        const { bookcase, shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        const result = await current.assignment.locate(shelf.id);

        expect(result).toEqual({
            bookcaseId: bookcase.id,
            bookcaseName: 'Oak',
            shelfId: shelf.id,
            shelfName: 'Top',
        });
        expect(current.store.shelves.size).toBe(0);
    });
    it('refuses to locate an unknown shelf', async () => {
        const current = LocationDoubles.furniture();

        const result = current.assignment.locate('unknown');

        await expect(result).rejects.toMatchObject({ reason: 'shelf-missing' });
    });
    it('refuses to place a book on a display shelf', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await LocationDoubles.displayed(current, shelf);

        const result = current.assignment.assign('dune', shelf.id);

        await expect(result).rejects.toMatchObject({ code: 'conflict', reason: 'shelf-display' });
        expect(current.store.shelves.has('dune')).toBe(false);
    });
    it('refuses to locate a display shelf as a destination', async () => {
        const current = LocationDoubles.furniture();
        const { shelf } = await LocationDoubles.withShelf(current, 'Oak', 'Top');

        await LocationDoubles.displayed(current, shelf);

        const result = current.assignment.locate(shelf.id);

        await expect(result).rejects.toMatchObject({ reason: 'shelf-display' });
    });
});
