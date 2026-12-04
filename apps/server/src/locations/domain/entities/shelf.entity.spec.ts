import { describe, expect, it } from 'vitest';
import { Shelf } from './shelf.entity.js';

const top = () =>
    new Shelf({
        id: 'top',
        bookcaseId: 'oak',
        name: 'Top ',
        display: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    });

describe('Shelf', () => {
    it('keeps its label and compares names without case or outer spaces', () => {
        const shelf = top();

        const result = shelf.key;

        expect(result).toBe('top');
        expect(shelf.snapshot.name).toBe('Top');
    });
    it('renames', () => {
        const shelf = top();

        shelf.rename('Middle', '2026-02-01T00:00:00.000Z');

        expect(shelf.snapshot).toMatchObject({
            name: 'Middle',
            updatedAt: '2026-02-01T00:00:00.000Z',
        });
    });
    it('moves to another bookcase', () => {
        const shelf = top();

        shelf.moveTo('study', '2026-02-01T00:00:00.000Z');

        expect(shelf.snapshot).toMatchObject({ bookcaseId: 'study', name: 'Top' });
    });
    it('refuses an empty name', () => {
        const shelf = top();

        const result = () => shelf.rename('', '2026-02-01T00:00:00.000Z');

        expect(result).toThrow(expect.objectContaining({ reason: 'shelf-name-invalid' }));
    });
    it('becomes a display shelf when it holds no book', () => {
        const shelf = top();

        shelf.showAsDisplay(true, 0, '2026-02-01T00:00:00.000Z');

        expect(shelf.snapshot).toMatchObject({
            display: true,
            updatedAt: '2026-02-01T00:00:00.000Z',
        });
    });
    it('refuses to become a display shelf while it holds books', () => {
        const shelf = top();

        const change = () => shelf.showAsDisplay(true, 12, '2026-02-01T00:00:00.000Z');

        expect(change).toThrow(
            expect.objectContaining({
                code: 'conflict',
                reason: 'shelf-not-empty',
                details: { bookCount: 12 },
            }),
        );
        expect(shelf.snapshot.display).toBe(false);
    });
    it('goes back to holding books', () => {
        const shelf = top();

        shelf.showAsDisplay(true, 0, '2026-02-01T00:00:00.000Z');

        shelf.showAsDisplay(false, 0, '2026-02-02T00:00:00.000Z');

        expect(shelf.snapshot.display).toBe(false);
    });
    it('takes books when it is not a display shelf', () => {
        const shelf = top();

        const check = () => shelf.ensureTakesBooks();

        expect(check).not.toThrow();
    });
    it('refuses books as a display shelf', () => {
        const shelf = top();

        shelf.showAsDisplay(true, 0, '2026-02-01T00:00:00.000Z');

        const check = () => shelf.ensureTakesBooks();

        expect(check).toThrow(
            expect.objectContaining({ code: 'conflict', reason: 'shelf-display' }),
        );
    });
});
