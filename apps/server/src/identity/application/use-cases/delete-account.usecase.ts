import type { DeleteAccountUseCase } from '../ports/driving/delete-account-use-case.interface.js';
import type { UserRemover } from '../ports/driven/user-remover.interface.js';
import type { AuditedOperation } from '../../../shared/application/services/audited-operation.service.js';
import type { Actor } from '../../../shared/domain/actor.helper.js';
import { ActorAuthorization } from '../../../shared/domain/actor.helper.js';
import { AccountAudit } from '../account-audit.js';
import { ManagedAccountLoader } from '../services/managed-account-loader.service.js';

export class DeleteAccount implements DeleteAccountUseCase {
    constructor(
        private readonly users: UserRemover,
        private readonly accounts: ManagedAccountLoader,
        private readonly operations: AuditedOperation,
    ) {}

    async execute(actor: Actor, accountId: string): Promise<void> {
        await this.operations.run(
            {
                category: AccountAudit.deleted,
                actorId: actor.id,
                subjectType: AccountAudit.subject,
                subjectId: accountId,
            },
            async () => {
                ActorAuthorization.requireAdmin(actor);
                const user = await this.accounts.load(accountId);

                user.ensureDeletable();
                await this.users.remove(user, user.snapshot.tokenVersion);

                return { result: undefined, before: { ...user.summary }, after: null };
            },
        );
    }
}
