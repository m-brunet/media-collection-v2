import { describe, expect, it } from 'vitest';
import { guest, TagDoubles } from '../testing/tag-doubles.test-support.js';
import { ListTags } from './list-tags.usecase.js';

describe('ListTags', () => {
    it('lists tags by name with their book counts and covers, unused ones included', async () => {
        const current = TagDoubles.labels();
        const fantasy = await TagDoubles.tagged(current, 'Fantasy');

        await TagDoubles.tagged(current, 'Adventure');
        await TagDoubles.labelled(current, 'dune', fantasy);
        TagDoubles.covered(current, 'dune', 'Dune', '2026-02-01T00:00:00.000Z');

        const result = await new ListTags(current.tags, current.viewer).execute(guest, '');

        expect(result).toEqual([
            { id: 'tag-2', name: 'Adventure', bookCount: 0, previews: [] },
            {
                id: fantasy.id,
                name: 'Fantasy',
                bookCount: 1,
                previews: [{ id: 'dune', title: 'Dune', updatedAt: '2026-02-01T00:00:00.000Z' }],
            },
        ]);
    });
    it('keeps the tags whose name contains the search, ignoring case and accents', async () => {
        const current = TagDoubles.labels();

        await TagDoubles.tagged(current, 'Médiéval');
        await TagDoubles.tagged(current, 'Fantasy');

        const result = await new ListTags(current.tags, current.viewer).execute(guest, 'EVAL');

        expect(result.map((tag) => tag.name)).toEqual(['Médiéval']);
    });
});
