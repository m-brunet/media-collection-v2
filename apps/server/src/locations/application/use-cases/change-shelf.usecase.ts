import type { ChangeShelfUseCase } from '../ports/driving/change-shelf-use-case.interface.js';
import { LocationAudit } from '../location-audit.js';
import { LocationSnapshot } from '../location-snapshot.helper.js';
import type { ShelfChanges, ShelfView } from '../location-views.js';
import type { BookShelfStore } from '../ports/driven/book-shelf-store.interface.js';
import type { ShelfRepository } from '../ports/driven/shelf-repository.interface.js';
import { LocationLoader } from '../services/location-loader.service.js';
import { LocationNaming } from '../services/location-naming.service.js';
import { LocationOverview } from '../services/location-overview.service.js';
import type { ShelfState } from '../../domain/entities/shelf.entity.js';
import type { Clock } from '../../../shared/application/ports/driven/clock.interface.js';
import type { AuditedOperation } from '../../../shared/application/services/audited-operation.service.js';
import type { Actor } from '../../../shared/domain/actor.helper.js';
import { ActorAuthorization } from '../../../shared/domain/actor.helper.js';

export class ChangeShelf implements ChangeShelfUseCase {
    constructor(
        private readonly shelves: ShelfRepository,
        private readonly store: BookShelfStore,
        private readonly loader: LocationLoader,
        private readonly naming: LocationNaming,
        private readonly overview: LocationOverview,
        private readonly clock: Clock,
        private readonly operations: AuditedOperation,
    ) {}

    async execute(actor: Actor, shelfId: string, changes: ShelfChanges): Promise<ShelfView> {
        return this.operations.run(
            {
                category: LocationAudit.shelfRenamed,
                actorId: actor.id,
                subjectType: LocationAudit.shelf,
                subjectId: shelfId,
            },
            async (context) => {
                ActorAuthorization.requireLibraryEditor(actor);
                const shelf = await this.loader.shelf(shelfId);
                const original = shelf.snapshot;

                context.category = this.category(original, {
                    ...original,
                    name: changes.name ?? original.name,
                    bookcaseId: changes.bookcaseId ?? original.bookcaseId,
                    display: changes.display ?? original.display,
                });
                const before = LocationSnapshot.shelf(
                    shelf,
                    await this.loader.bookcase(original.bookcaseId),
                );
                const destination = await this.loader.bookcase(
                    changes.bookcaseId ?? original.bookcaseId,
                );
                const now = this.clock.now().toISOString();

                await this.naming.ensureShelfAvailable(
                    destination.id,
                    changes.name ?? original.name,
                    shelfId,
                );

                if (changes.name !== undefined) {
                    shelf.rename(changes.name, now);
                }

                if (destination.id !== original.bookcaseId) {
                    shelf.moveTo(destination.id, now);
                }

                if (changes.display !== undefined && changes.display !== original.display) {
                    const counts = await this.store.countByShelf();

                    shelf.showAsDisplay(changes.display, counts.get(shelfId) ?? 0, now);
                }

                context.category = this.category(original, shelf.snapshot);
                await this.shelves.save(shelf);

                return {
                    result: await this.overview.shelf(shelf),
                    before,
                    after: LocationSnapshot.shelf(shelf, destination),
                };
            },
        );
    }

    private category(before: ShelfState, after: ShelfState): string {
        if (after.bookcaseId !== before.bookcaseId) {
            return LocationAudit.shelfMoved;
        }

        return after.display !== before.display && after.name === before.name
            ? LocationAudit.shelfDisplayChanged
            : LocationAudit.shelfRenamed;
    }
}
