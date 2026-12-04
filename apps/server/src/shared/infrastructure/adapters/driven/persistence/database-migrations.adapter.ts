import type { IdGenerator } from '../../../../application/ports/driven/id-generator.interface.js';
import type { Migration, MigrationProvider } from 'kysely/migration';
import { FoundationMigration } from './migrations/001-foundation.js';
import { MediaCollectionFoundationMigration } from './migrations/002-media-collection-foundation.js';
import { AccessAndAuditMigration } from './migrations/003-access-and-audit.js';
import { CaseInsensitiveUsernamesMigration } from './migrations/004-case-insensitive-usernames.js';
import { BooksMigration } from './migrations/005-books.js';
import { UuidPrimaryKeysMigration } from './migrations/006-uuid-primary-keys.js';
import { CollectionsMigration } from './migrations/007-collections.js';
import { LocationsAndTagsMigration } from './migrations/008-locations-and-tags.js';
import { LendingMigration } from './migrations/009-lending.js';
import { GeneratedTitlesMigration } from './migrations/010-generated-titles.js';
import { ColourSchemesMigration } from './migrations/011-colour-schemes.js';
import { PairingCodesMigration } from './migrations/012-pairing-codes.js';
import { CollectionCategoriesMigration } from './migrations/013-collection-categories.js';
import { InternetPortsMigration } from './migrations/014-internet-ports.js';
import { KeptCoversMigration } from './migrations/015-kept-covers.js';
import { BookcaseSizesMigration } from './migrations/016-bookcase-sizes.js';
import { CollectionStatusesMigration } from './migrations/017-collection-statuses.js';
import { CollectionLastVolumesMigration } from './migrations/018-collection-last-volumes.js';
import { AccountDeletionMigration } from './migrations/019-account-deletion.js';
import { DisplayShelvesMigration } from './migrations/020-display-shelves.js';

export class DatabaseMigrations implements MigrationProvider {
    constructor(private readonly ids: IdGenerator) {}

    async getMigrations(): Promise<Record<string, Migration>> {
        return {
            '001-foundation': this.migration(new FoundationMigration()),
            '002-media-collection-foundation': this.migration(
                new MediaCollectionFoundationMigration(),
            ),
            '003-access-and-audit': this.migration(new AccessAndAuditMigration()),
            '004-case-insensitive-usernames': this.migration(
                new CaseInsensitiveUsernamesMigration(),
            ),
            '005-books': this.migration(new BooksMigration()),
            '006-uuid-primary-keys': this.migration(new UuidPrimaryKeysMigration(this.ids)),
            '007-collections': this.migration(new CollectionsMigration()),
            '008-locations-and-tags': this.migration(new LocationsAndTagsMigration()),
            '009-lending': this.migration(new LendingMigration()),
            '010-generated-titles': this.migration(new GeneratedTitlesMigration()),
            '011-colour-schemes': this.migration(new ColourSchemesMigration()),
            '012-pairing-codes': this.migration(new PairingCodesMigration()),
            '013-collection-categories': this.migration(new CollectionCategoriesMigration()),
            '014-internet-ports': this.migration(new InternetPortsMigration()),
            '015-kept-covers': this.migration(new KeptCoversMigration()),
            '016-bookcase-sizes': this.migration(new BookcaseSizesMigration()),
            '017-collection-statuses': this.migration(new CollectionStatusesMigration()),
            '018-collection-last-volumes': this.migration(new CollectionLastVolumesMigration()),
            '019-account-deletion': this.migration(new AccountDeletionMigration()),
            '020-display-shelves': this.migration(new DisplayShelvesMigration()),
        };
    }

    // Kysely copies enumerable migration properties, so expose the class method as an own callback.
    private migration(migration: Migration): Migration {
        return { up: (db) => migration.up(db) };
    }
}
