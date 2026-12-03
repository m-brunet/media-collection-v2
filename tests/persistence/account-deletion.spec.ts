import { afterEach, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import BetterSqlite3 from 'better-sqlite3';
import { Kysely, SqliteDialect, sql } from 'kysely';
import { Migrator } from 'kysely/migration';
import { DatabaseMigrations } from '../../apps/server/src/shared/infrastructure/adapters/driven/persistence/database-migrations.adapter.js';
import { UuidGenerator } from '../../apps/server/src/shared/infrastructure/adapters/driven/runtime/uuid-generator.adapter.js';

const now = '2026-01-01T00:00:00.000Z';
const paths: string[] = [];
const connections: Kysely<unknown>[] = [];

afterEach(async () => {
    try {
        for (const db of connections.splice(0)) {
            await db.destroy();
        }
    } finally {
        for (const path of paths.splice(0)) {
            await rm(path, { recursive: true, force: true });
        }
    }
});

async function migratedTo(name: string) {
    const path = await mkdtemp(join(tmpdir(), 'account-deletion-'));

    paths.push(path);
    const sqlite = new BetterSqlite3(join(path, 'application.sqlite'));

    sqlite.pragma('foreign_keys = ON');
    const db = new Kysely<unknown>({ dialect: new SqliteDialect({ database: sqlite }) });

    connections.push(db);
    const migrator = new Migrator({ db, provider: new DatabaseMigrations(new UuidGenerator()) });
    const result =
        name === 'latest' ? await migrator.migrateToLatest() : await migrator.migrateTo(name);

    if (result.error) {
        throw result.error;
    }

    return { db, migrator };
}

async function household(db: Kysely<unknown>) {
    const ids = { account: randomUUID(), book: randomUUID(), audit: randomUUID() };

    await sql`insert into users (id, username, role, password_hash, must_change_password,
        token_version, created_at, language, active) values (${ids.account}, 'camille', 'owner',
        'hash', 0, 0, ${now}, null, 0)`.execute(db);
    await sql`insert into books (id, title, title_key, isbn13, isbn_converted, no_isbn, category,
        ownership, created_at, updated_at) values (${ids.book}, 'Piranesi', 'piranesi', null, 0, 1,
        'books', 'owned', ${now}, ${now})`.execute(db);
    await sql`insert into reading_statuses (user_id, book_id, read)
        values (${ids.account}, ${ids.book}, 1)`.execute(db);
    await sql`insert into personal_notes (user_id, book_id, text, updated_at)
        values (${ids.account}, ${ids.book}, 'Loved it', ${now})`.execute(db);
    await sql`insert into audit_logs (id, operation_id, category, outcome, actor_id, occurred_at,
        subject_type, subject_id) values (${ids.audit}, ${randomUUID()}, 'book.updated',
        'successful', ${ids.account}, ${now}, 'book', ${ids.book})`.execute(db);

    return ids;
}

async function count(db: Kysely<unknown>, table: string) {
    const rows = await sql<{ total: number }>`
        select count(*) as total from ${sql.table(table)}`.execute(db);

    return rows.rows[0]?.total;
}

it('keeps the personal data and history of accounts from before the update', async () => {
    const { db, migrator } = await migratedTo('018-collection-last-volumes');
    const ids = await household(db);

    await migrator.migrateToLatest();

    const audit = await sql<{ actor_id: string | null }>`
        select actor_id from audit_logs where id = ${ids.audit}`.execute(db);

    expect(audit.rows[0]?.actor_id).toBe(ids.account);
    expect(await count(db, 'reading_statuses')).toBe(1);
    expect(await count(db, 'personal_notes')).toBe(1);
});
it('keeps the audit indexes after the update', async () => {
    const { db } = await migratedTo('latest');

    const indexes = await sql<{ name: string }>`select name from sqlite_master
        where type = 'index' and tbl_name = 'audit_logs' and sql is not null`.execute(db);

    expect(indexes.rows.map((row) => row.name).sort()).toEqual([
        'audit_logs_occurred',
        'audit_logs_operation',
    ]);
});
it('removes the reading statuses and private notes of a deleted account', async () => {
    const { db, migrator } = await migratedTo('018-collection-last-volumes');
    const ids = await household(db);

    await migrator.migrateToLatest();

    await sql`delete from users where id = ${ids.account}`.execute(db);

    expect(await count(db, 'reading_statuses')).toBe(0);
    expect(await count(db, 'personal_notes')).toBe(0);
});
it('keeps the history of a deleted account without its identity', async () => {
    const { db, migrator } = await migratedTo('018-collection-last-volumes');
    const ids = await household(db);

    await migrator.migrateToLatest();

    await sql`delete from users where id = ${ids.account}`.execute(db);

    const audit = await sql<{ actor_id: string | null; category: string }>`
        select actor_id, category from audit_logs where id = ${ids.audit}`.execute(db);

    expect(audit.rows).toEqual([{ actor_id: null, category: 'book.updated' }]);
});
