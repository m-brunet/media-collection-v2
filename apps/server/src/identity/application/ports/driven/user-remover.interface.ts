import type { User } from '../../../domain/entities/user.entity.js';

export interface UserRemover {
    remove(user: User, expectedVersion: number): Promise<void>;
}
