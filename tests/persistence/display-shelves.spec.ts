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
    const path = await mkdtemp(join(tmpdir(), 'display-shelves-'));

    paths.push(path);
    const db = new Kysely<unknown>({
        dialect: new SqliteDialect({
            database: new BetterSqlite3(join(path, 'application.sqlite')),
        }),
    });

    connections.push(db);
    const migrator = new Migrator({ db, provider: new DatabaseMigrations(new UuidGenerator()) });
    const result =
        name === 'latest' ? await migrator.migrateToLatest() : await migrator.migrateTo(name);

    if (result.error) {
        throw result.error;
    }

    return { db, migrator };
}

async function insertShelf(db: Kysely<unknown>, id: string) {
    const bookcaseId = randomUUID();

    await sql`insert into bookcases (id, name, name_key, created_at, updated_at)
        values (${bookcaseId}, 'Oak', 'oak', '2026-01-01', '2026-01-01')`.execute(db);
    await sql`insert into shelves (id, bookcase_id, name, name_key, created_at, updated_at)
        values (${id}, ${bookcaseId}, 'Top', 'top', '2026-01-01', '2026-01-01')`.execute(db);

    return bookcaseId;
}

async function displayOf(db: Kysely<unknown>, id: string) {
    const rows = await sql<{
        display: number;
    }>`select display from shelves where id = ${id}`.execute(db);

    return rows.rows[0]?.display;
}

it('keeps a shelf from before the update for books', async () => {
    const { db, migrator } = await migratedTo('019-account-deletion');
    const id = randomUUID();

    await insertShelf(db, id);

    await migrator.migrateToLatest();

    const display = await displayOf(db, id);

    expect(display).toBe(0);
});
it('keeps a shelf added without a display value for books', async () => {
    const { db } = await migratedTo('latest');
    const id = randomUUID();

    await insertShelf(db, id);

    const display = await displayOf(db, id);

    expect(display).toBe(0);
});
it('refuses a display value other than 0 or 1', async () => {
    const { db } = await migratedTo('latest');
    const id = randomUUID();

    await insertShelf(db, id);

    const result = sql`update shelves set display = 2 where id = ${id}`.execute(db);

    await expect(result).rejects.toThrow();
});
