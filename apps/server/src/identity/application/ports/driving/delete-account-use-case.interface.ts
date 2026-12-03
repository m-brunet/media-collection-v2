import type { Actor } from '../../../../shared/domain/actor.helper.js';

export interface DeleteAccountUseCase {
    execute(actor: Actor, accountId: string): Promise<void>;
}
