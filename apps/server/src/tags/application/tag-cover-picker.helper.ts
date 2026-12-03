import type { CoveredTaggedBook } from './ports/driven/tag-cover-candidates.interface.js';
import type { TagPreviewView } from './tag-views.js';

export class TagCoverPicker {
    static pick(
        books: readonly CoveredTaggedBook[],
        perTag: number,
    ): Map<string, TagPreviewView[]> {
        const latest = [...books].sort(
            (first, second) =>
                second.createdAt.localeCompare(first.createdAt) ||
                second.id.localeCompare(first.id),
        );
        const previews = new Map<string, TagPreviewView[]>();

        for (const tagId of new Set(latest.flatMap((book) => book.tagIds))) {
            const carrying = latest.filter((book) => book.tagIds.includes(tagId));

            previews.set(
                tagId,
                TagCoverPicker.varied(carrying, tagId, perTag).map((book) => ({
                    id: book.id,
                    title: book.title,
                    updatedAt: book.updatedAt,
                })),
            );
        }

        return previews;
    }

    private static varied(
        latest: readonly CoveredTaggedBook[],
        tagId: string,
        perTag: number,
    ): CoveredTaggedBook[] {
        const remaining = [...latest];
        const chosen: CoveredTaggedBook[] = [];
        const collections = new Set<string>();
        const combinations = new Set<string>();

        while (chosen.length < perTag && remaining.length > 0) {
            let best = 0;
            let bestNovelty = -1;

            remaining.forEach((book, index) => {
                const novelty =
                    (book.collectionId !== null && collections.has(book.collectionId) ? 0 : 1) +
                    (combinations.has(TagCoverPicker.combination(book, tagId)) ? 0 : 1);

                if (novelty > bestNovelty) {
                    best = index;
                    bestNovelty = novelty;
                }
            });

            const [book] = remaining.splice(best, 1);

            if (!book) {
                break;
            }

            chosen.push(book);
            combinations.add(TagCoverPicker.combination(book, tagId));

            if (book.collectionId !== null) {
                collections.add(book.collectionId);
            }
        }

        return chosen;
    }

    private static combination(book: CoveredTaggedBook, tagId: string): string {
        return book.tagIds
            .filter((other) => other !== tagId)
            .sort()
            .join(',');
    }
}
