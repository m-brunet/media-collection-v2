import type { TagPreviewReader } from '../../../../application/ports/driven/tag-preview-reader.interface.js';
import type { TagPreviewView } from '../../../../application/tag-views.js';
import type { DatabaseConnections } from '../../../../../shared/infrastructure/adapters/driven/persistence/database-connections.adapter.js';

export class KyselyTagPreviewReader implements TagPreviewReader {
    constructor(private readonly connections: DatabaseConnections) {}

    async latestCovers(perTag: number): Promise<Map<string, TagPreviewView[]>> {
        const db = this.connections.current;
        const covered = db
            .selectFrom('book_tags')
            .innerJoin('books', 'books.id', 'book_tags.book_id')
            .leftJoin('collection_books', 'collection_books.book_id', 'books.id')
            .where('books.cover_file', 'is not', null)
            .select((eb) => [
                'book_tags.tag_id',
                'books.id',
                'books.title',
                'books.updated_at',
                'books.created_at',
                eb.fn.coalesce('collection_books.collection_id', 'books.id').as('group_key'),
            ]);
        const turns = db
            .selectFrom(covered.as('covered'))
            .selectAll()
            .select((eb) =>
                eb.fn
                    .agg<number>('row_number')
                    .over((over) =>
                        over
                            .partitionBy(['tag_id', 'group_key'])
                            .orderBy('created_at', 'desc')
                            .orderBy('id', 'desc'),
                    )
                    .as('turn'),
            );
        const ranked = db
            .selectFrom(turns.as('turns'))
            .selectAll()
            .select((eb) =>
                eb.fn
                    .agg<number>('row_number')
                    .over((over) =>
                        over
                            .partitionBy('tag_id')
                            .orderBy('turn')
                            .orderBy('created_at', 'desc')
                            .orderBy('id', 'desc'),
                    )
                    .as('position'),
            );
        const rows = await db
            .selectFrom(ranked.as('ranked'))
            .select(['tag_id', 'id', 'title', 'updated_at'])
            .where('position', '<=', perTag)
            .orderBy('tag_id')
            .orderBy('position')
            .execute();
        const previews = new Map<string, TagPreviewView[]>();

        for (const row of rows) {
            previews.set(row.tag_id, [
                ...(previews.get(row.tag_id) ?? []),
                { id: row.id, title: row.title, updatedAt: row.updated_at },
            ]);
        }

        return previews;
    }
}
