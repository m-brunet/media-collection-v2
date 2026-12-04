import { LocationName } from '../value-objects/location-name.value-object.js';
import { Failure } from '../../../shared/domain/exceptions/failure.js';
import { NameKey } from '../../../shared/domain/name-key.helper.js';

export interface ShelfState {
    id: string;
    bookcaseId: string;
    name: string;
    display: boolean;
    createdAt: string;
    updatedAt: string;
}

export class Shelf {
    private state: ShelfState;

    constructor(state: ShelfState) {
        this.state = { ...state, name: LocationName.of(state.name, 'shelf') };
    }

    get id(): string {
        return this.state.id;
    }

    get snapshot(): ShelfState {
        return { ...this.state };
    }

    get key(): string {
        return NameKey.of(this.state.name);
    }

    rename(name: string, now: string): void {
        this.state.name = LocationName.of(name, 'shelf');
        this.state.updatedAt = now;
    }

    moveTo(bookcaseId: string, now: string): void {
        this.state.bookcaseId = bookcaseId;
        this.state.updatedAt = now;
    }

    showAsDisplay(display: boolean, bookCount: number, now: string): void {
        if (display && bookCount > 0) {
            throw new Failure(
                'conflict',
                'Move the books on this shelf to another shelf before making it a display shelf.',
                'shelf-not-empty',
                { bookCount },
            );
        }

        this.state.display = display;
        this.state.updatedAt = now;
    }

    ensureTakesBooks(): void {
        if (this.state.display) {
            throw new Failure(
                'conflict',
                "Books can't be placed on a display shelf.",
                'shelf-display',
            );
        }
    }
}
