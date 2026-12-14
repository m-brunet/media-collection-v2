import type { UserState } from '../../domain/entities/user.entity.js';
import { User } from '../../domain/entities/user.entity.js';
import type { PasswordHasher } from '../ports/driven/password-hasher.interface.js';
import type { SessionClaims } from '../session-claims.js';
import type { SessionTokens } from '../ports/driven/session-tokens.interface.js';
import type { UserRepository } from '../ports/driven/user-repository.interface.js';
import { Failure } from '../../../shared/domain/exceptions/failure.js';
import { PairingCode } from '../../domain/entities/pairing-code.entity.js';
import type { PairingCodeRepository } from '../ports/driven/pairing-code-repository.interface.js';
import type { PairingSecrets } from '../ports/driven/pairing-secrets.interface.js';

export class MemoryUsers implements UserRepository {
    private readonly users = new Map<string, User>();

    async list(): Promise<User[]> {
        return [...this.users.values()].map((user) => new User(user.snapshot));
    }

    async findById(id: string): Promise<User | null> {
        const user = this.users.get(id);

        return user ? new User(user.snapshot) : null;
    }

    async findByUsername(name: string): Promise<User | null> {
        return (await this.list()).find((user) => user.actor.username === name) ?? null;
    }

    async create(user: User): Promise<void> {
        if (this.takenByAnother(user)) {
            throw new Failure('conflict', 'Duplicate username');
        }

        if (this.users.has(user.actor.id)) {
            throw new Error('The account ID already exists.');
        }

        this.users.set(user.actor.id, new User(user.snapshot));
    }

    private takenByAnother(user: User): boolean {
        const name = user.actor.username.toLowerCase();

        return [...this.users.values()].some(
            (other) =>
                other.actor.id !== user.actor.id && other.actor.username.toLowerCase() === name,
        );
    }

    async save(user: User, expectedVersion: number): Promise<void> {
        if (this.users.get(user.actor.id)?.snapshot.tokenVersion !== expectedVersion) {
            throw new Failure('conflict', 'Stale account');
        }

        if (this.takenByAnother(user)) {
            throw new Failure('conflict', 'Duplicate username');
        }

        this.users.set(user.actor.id, new User(user.snapshot));
    }

    async remove(user: User, expectedVersion: number): Promise<void> {
        const stored = this.users.get(user.actor.id);

        if (stored?.snapshot.tokenVersion !== expectedVersion || stored.isActive) {
            throw new Failure('conflict', 'Stale account');
        }

        this.users.delete(user.actor.id);
    }
}

export const passwords: PasswordHasher = {
    hash: async (value) => 'hash:' + value,
    matches: async (value, hash) => hash === 'hash:' + value,
};
export const tokens: SessionTokens = {
    issue: async (claims) => JSON.stringify(claims),
    verify: async (value) => {
        try {
            const claims = JSON.parse(value) as Partial<SessionClaims>;

            return typeof claims.userId === 'string' &&
                typeof claims.version === 'number' &&
                typeof claims.restricted === 'boolean'
                ? {
                      userId: claims.userId,
                      version: claims.version,
                      restricted: claims.restricted,
                      persistent: claims.persistent === true,
                  }
                : null;
        } catch {
            return null;
        }
    },
};
export const clock = { now: () => new Date('2026-01-01T00:00:00Z') };

export class IdentityDoubles {
    static user(input: Partial<UserState> = {}): User {
        return new User({
            id: 'owner',
            username: 'owner',
            role: 'admin',
            passwordHash: 'hash:old-password',
            mustChangePassword: false,
            language: null,
            tokenVersion: 0,
            active: true,
            createdAt: clock.now().toISOString(),
            ...input,
        });
    }
}

export class MemoryPairingCodes implements PairingCodeRepository {
    private readonly codes = new Map<string, PairingCode>();

    get all(): PairingCode[] {
        return [...this.codes.values()].map((code) => new PairingCode(code.snapshot));
    }

    async findByHash(codeHash: string): Promise<PairingCode | null> {
        const code = [...this.codes.values()].find((entry) => entry.snapshot.codeHash === codeHash);

        return code ? new PairingCode(code.snapshot) : null;
    }

    async replace(code: PairingCode): Promise<void> {
        for (const [id, entry] of this.codes) {
            if (entry.accountId === code.accountId) {
                this.codes.delete(id);
            }
        }

        this.codes.set(code.snapshot.id, new PairingCode(code.snapshot));
    }

    async consume(code: PairingCode): Promise<boolean> {
        const stored = this.codes.get(code.snapshot.id);

        if (!stored || stored.snapshot.usedAt !== null) {
            return false;
        }

        this.codes.set(code.snapshot.id, new PairingCode(code.snapshot));

        return true;
    }
}

export class SequentialPairingSecrets implements PairingSecrets {
    private counter = 0;

    generate(): string {
        return 'secret-' + ++this.counter;
    }

    hash(code: string): string {
        return 'hashed:' + code;
    }
}
