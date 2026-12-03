import type {
    CoveredTaggedBook,
    TagCoverCandidates,
} from '../../../../application/ports/driven/tag-cover-candidates.interface.js';
import type { DatabaseConnections } from '../../../../../shared/infrastructure/adapters/driven/persistence/database-connections.adapter.js';

export class KyselyTagCoverCandidates implements TagCoverCandidates {
    constructor(private readonly connections: DatabaseConnections) {}

    async list(): Promise<CoveredTaggedBook[]> {
        const rows = await this.connections.current
            .selectFrom('book_tags')
            .innerJoin('books', 'books.id', 'book_tags.book_id')
            .leftJoin('collection_books', 'collection_books.book_id', 'books.id')
            .where('books.cover_file', 'is not', null)
            .select([
                'books.id',
                'books.title',
                'books.created_at',
                'books.updated_at',
                'collection_books.collection_id',
                'book_tags.tag_id',
            ])
            .execute();
        const books = new Map<string, CoveredTaggedBook>();

        for (const row of rows) {
            const book = books.get(row.id) ?? {
                id: row.id,
                title: row.title,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
                collectionId: row.collection_id,
                tagIds: [],
            };

            if (!book.tagIds.includes(row.tag_id)) {
                book.tagIds.push(row.tag_id);
            }

            books.set(row.id, book);
        }

        return [...books.values()];
    }
}
