import type { TagPreviewReader } from '../../../../application/ports/driven/tag-preview-reader.interface.js';
import type { TagPreviewView } from '../../../../application/tag-views.js';
import type { DatabaseConnections } from '../../../../../shared/infrastructure/adapters/driven/persistence/database-connections.adapter.js';

export class KyselyTagPreviewReader implements TagPreviewReader {
    constructor(private readonly connections: DatabaseConnections) {}

    async latestCovers(perTag: number): Promise<Map<string, TagPreviewView[]>> {
        const rows = await this.connections.current
            .selectFrom((eb) =>
                eb
                    .selectFrom('book_tags')
                    .innerJoin('books', 'books.id', 'book_tags.book_id')
                    .where('books.cover_file', 'is not', null)
                    .select((inner) => [
                        'book_tags.tag_id',
                        'books.id',
                        'books.title',
                        'books.updated_at',
                        inner.fn
                            .agg<number>('row_number')
                            .over((over) =>
                                over
                                    .partitionBy('book_tags.tag_id')
                                    .orderBy('books.created_at', 'desc')
                                    .orderBy('books.id', 'desc'),
                            )
                            .as('position'),
                    ])
                    .as('ranked'),
            )
            .selectAll()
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
