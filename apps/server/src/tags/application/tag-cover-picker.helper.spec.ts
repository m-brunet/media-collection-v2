import { describe, expect, it } from 'vitest';
import type { CoveredTaggedBook } from './ports/driven/tag-cover-candidates.interface.js';
import { TagCoverPicker } from './tag-cover-picker.helper.js';

function book(
    id: string,
    month: string,
    tagIds: string[],
    collectionId: string | null = null,
): CoveredTaggedBook {
    const at = '2026-' + month + '-01T00:00:00.000Z';

    return { id, title: id, createdAt: at, updatedAt: at, collectionId, tagIds };
}

function ids(previews: Map<string, { id: string }[]>, tagId: string) {
    return (previews.get(tagId) ?? []).map((preview) => preview.id);
}

describe('TagCoverPicker', () => {
    it('shows the three books added last when nothing tells them apart', () => {
        const books = [
            book('dune', '01', ['fantasy']),
            book('hobbit', '02', ['fantasy']),
            book('earthsea', '03', ['fantasy']),
            book('piranesi', '04', ['fantasy']),
        ];

        const result = TagCoverPicker.pick(books, 3);

        expect(ids(result, 'fantasy')).toEqual(['piranesi', 'earthsea', 'hobbit']);
    });
    it('takes one cover per collection before a second one from the same collection', () => {
        const books = [
            book('daughter', '01', ['riftwar'], 'empire'),
            book('magician', '02', ['riftwar'], 'riftwar'),
            book('silverthorn', '03', ['riftwar'], 'riftwar'),
            book('darkness', '04', ['riftwar'], 'riftwar'),
        ];

        const result = TagCoverPicker.pick(books, 3);

        expect(ids(result, 'riftwar')).toEqual(['darkness', 'daughter', 'silverthorn']);
    });
    it('takes one cover per combination of other tags before repeating one', () => {
        const books = [
            book('rulebook', '01', ['wod']),
            book('vampire-1', '02', ['wod', 'vtm']),
            book('vampire-2', '03', ['wod', 'vtm']),
        ];

        const result = TagCoverPicker.pick(books, 3);

        expect(ids(result, 'wod')).toEqual(['vampire-2', 'rulebook', 'vampire-1']);
    });
    it('keeps the latest books for a tag whose books all share the same other tags', () => {
        const books = [
            book('rulebook', '01', ['wod']),
            book('vampire-1', '02', ['wod', 'vtm']),
            book('vampire-2', '03', ['wod', 'vtm']),
            book('vampire-3', '04', ['wod', 'vtm']),
        ];

        const result = TagCoverPicker.pick(books, 3);

        expect(ids(result, 'vtm')).toEqual(['vampire-3', 'vampire-2', 'vampire-1']);
        expect(ids(result, 'wod')).toEqual(['vampire-3', 'rulebook', 'vampire-2']);
    });
    it('prefers a book bringing both a new collection and new other tags', () => {
        const books = [
            book('werewolf', '01', ['wod', 'wta'], 'w5'),
            book('vampire-loose', '02', ['wod', 'vtm']),
            book('vampire-v5', '03', ['wod', 'vtm'], 'v5'),
            book('vampire-v5-2', '04', ['wod', 'vtm'], 'v5'),
        ];

        const result = TagCoverPicker.pick(books, 3);

        expect(ids(result, 'wod')).toEqual(['vampire-v5-2', 'werewolf', 'vampire-loose']);
    });
    it('shows fewer covers when the tag has fewer books with one', () => {
        const books = [book('dune', '01', ['fantasy'])];

        const result = TagCoverPicker.pick(books, 3);

        expect(result.get('fantasy')).toEqual([
            { id: 'dune', title: 'dune', updatedAt: '2026-01-01T00:00:00.000Z' },
        ]);
    });
});
