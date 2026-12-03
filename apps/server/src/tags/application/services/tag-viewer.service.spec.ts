import { describe, expect, it } from 'vitest';
import type { Tag } from '../../domain/entities/tag.entity.js';
import { TagDoubles } from '../testing/tag-doubles.test-support.js';

async function coveredBook(
    current: ReturnType<typeof TagDoubles.labels>,
    tag: Tag,
    bookId: string,
    addedAt: string,
) {
    await TagDoubles.labelled(current, bookId, tag);
    TagDoubles.covered(current, bookId, bookId, addedAt);
}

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
    it('previews the covers of the three books added last', async () => {
        const current = TagDoubles.labels();
        const tag = await TagDoubles.tagged(current, 'Fantasy');

        await coveredBook(current, tag, 'dune', '2026-01-01T00:00:00.000Z');
        await coveredBook(current, tag, 'hobbit', '2026-02-01T00:00:00.000Z');
        await coveredBook(current, tag, 'earthsea', '2026-03-01T00:00:00.000Z');
        await coveredBook(current, tag, 'piranesi', '2026-04-01T00:00:00.000Z');

        const result = await current.viewer.view(tag);

        expect(result.previews.map((preview) => preview.id)).toEqual([
            'piranesi',
            'earthsea',
            'hobbit',
        ]);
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
