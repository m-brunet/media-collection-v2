import { sql } from 'kysely';
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export class DisplayShelvesMigration implements Migration {
    async up(db: Kysely<unknown>): Promise<void> {
        await db.schema
            .alterTable('shelves')
            .addColumn('display', 'integer', (c) =>
                c
                    .notNull()
                    .defaultTo(0)
                    .check(sql`display in (0, 1)`),
            )
            .execute();
    }
}
