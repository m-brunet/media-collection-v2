import { Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';
import { Required } from '../../../../../domain/required.helper.js';

interface AccountReference {
    table: string;
    action: 'cascade' | 'set null';
}

export class AccountDeletionMigration implements Migration {
    private static readonly references: readonly AccountReference[] = [
        { table: 'audit_logs', action: 'set null' },
        { table: 'reading_statuses', action: 'cascade' },
        { table: 'personal_notes', action: 'cascade' },
    ];

    async up(db: Kysely<unknown>): Promise<void> {
        // The SQLite migrator does not supply a transaction, and SQLite cannot change a
        // foreign key in place: each table is rebuilt as the SQLite ALTER TABLE guide describes.
        await db.transaction().execute(async (transaction) => {
            for (const reference of AccountDeletionMigration.references) {
                await this.rebuild(transaction, reference);
            }
        });
    }

    private async rebuild(db: Kysely<unknown>, { table, action }: AccountReference): Promise<void> {
        const schema = await sql<{ sql: string }>`select sql from sqlite_master
            where type = 'table' and name = ${table}`.execute(db);
        const definition = Required.at(schema.rows, 0, `${table} has a table definition`).sql;

        if (
            new RegExp(
                `references\\s+"?users"?\\s*\\(\\s*"?id"?\\s*\\)\\s+on delete ${action}`,
                'i',
            ).test(definition)
        ) {
            return;
        }

        const rebuilt = `${table}_rebuilt`;
        const changed = definition
            .replace(
                /references\s+"?users"?\s*\(\s*"?id"?\s*\)/i,
                (clause) => `${clause} on delete ${action}`,
            )
            .replace(/^create table\s+"?\w+"?/i, `create table "${rebuilt}"`);

        if (!changed.includes(`on delete ${action}`) || !changed.includes(rebuilt)) {
            throw new Error(`Unexpected account reference in ${table}.`);
        }

        const indexes = await sql<{ sql: string }>`select sql from sqlite_master
            where type = 'index' and sql is not null and tbl_name = ${table}`.execute(db);

        await sql.raw(changed).execute(db);
        await sql`insert into ${sql.table(rebuilt)} select * from ${sql.table(table)}`.execute(db);
        await db.schema.dropTable(table).execute();
        await sql`alter table ${sql.table(rebuilt)} rename to ${sql.table(table)}`.execute(db);

        for (const index of indexes.rows) {
            await sql.raw(index.sql).execute(db);
        }
    }
}
