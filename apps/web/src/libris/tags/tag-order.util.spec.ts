import { describe, expect, it } from 'vitest';
import type { TagDto } from '../../../../../packages/contracts/src/http';
import { TagOrder } from './tag-order.util';

const tags: TagDto[] = [
    { id: 't1', name: 'Adventure', bookCount: 42, previews: [] },
    { id: 't2', name: 'Classics', bookCount: 86, previews: [] },
    { id: 't3', name: 'Fantasy', bookCount: 86, previews: [] },
    { id: 't4', name: 'To explore', bookCount: 0, previews: [] },
];

describe('TagOrder', () => {
    it('puts the most used tags first, keeping names in order between equals', () => {
        const result = TagOrder.sorted(tags, 'used');

        expect(result.map((tag) => tag.name)).toEqual([
            'Classics',
            'Fantasy',
            'Adventure',
            'To explore',
        ]);
    });
    it('keeps the tags by name when sorted from A to Z', () => {
        const result = TagOrder.sorted(tags, 'name');

        expect(result.map((tag) => tag.name)).toEqual([
            'Adventure',
            'Classics',
            'Fantasy',
            'To explore',
        ]);
    });
    it('reads the A to Z order from its value', () => {
        const result = TagOrder.of('name');

        expect(result).toBe('name');
    });
    it('falls back to the most used order for any other value', () => {
        const result = TagOrder.of('unknown');

        expect(result).toBe('used');
    });
});
