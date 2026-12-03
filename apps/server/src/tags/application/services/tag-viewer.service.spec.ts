import { describe, expect, it } from 'vitest';
import { TagDoubles } from '../testing/tag-doubles.test-support.js';

describe('TagViewer', () => {
    it('shows a tag with the number of books carrying it', async () => {
        const current = TagDoubles.labels();
        const tag = await TagDoubles.tagged(current, 'Fantasy');

        await TagDoubles.labelled(current, 'dune', tag);
        await TagDoubles.labelled(current, 'hobbit', tag);

        const result = await current.viewer.view(tag);

        expect(result).toMatchObject({ id: tag.id, name: 'Fantasy', bookCount: 2 });
    });
    it('shows an unused tag with no books and no covers', async () => {
        const current = TagDoubles.labels();
        const tag = await TagDoubles.tagged(current, 'To explore');

        const result = await current.viewer.view(tag);

        expect(result).toMatchObject({ bookCount: 0, previews: [] });
    });
    it('leaves out the books without a cover', async () => {
        const current = TagDoubles.labels();
        const tag = await TagDoubles.tagged(current, 'Fantasy');

        await TagDoubles.labelled(current, 'dune', tag);
        await TagDoubles.labelled(current, 'hobbit', tag);
        TagDoubles.covered(current, 'dune', 'Dune', '2026-01-01T00:00:00.000Z');

        const result = await current.viewer.view(tag);

        expect(result.previews).toEqual([
            { id: 'dune', title: 'Dune', updatedAt: '2026-01-01T00:00:00.000Z' },
        ]);
    });
    it('shows each tag of a list with its own counts and covers', async () => {
        const current = TagDoubles.labels();
        const fantasy = await TagDoubles.tagged(current, 'Fantasy');
        const classics = await TagDoubles.tagged(current, 'Classics');

        await TagDoubles.labelled(current, 'hobbit', fantasy, classics);
        await TagDoubles.labelled(current, 'dune', fantasy);
        TagDoubles.covered(current, 'hobbit', 'The Hobbit', '2026-01-01T00:00:00.000Z');

        const result = await current.viewer.viewAll([fantasy, classics]);

        expect(result.map((view) => [view.name, view.bookCount, view.previews.length])).toEqual([
            ['Fantasy', 2, 1],
            ['Classics', 1, 1],
        ]);
    });
});
