import { describe, expect, it } from 'vitest';
import { AccountLifecycle } from '../testing/account-lifecycle.test-support.js';
import { ManagedAccountLoader } from '../services/managed-account-loader.service.js';
import { DeactivateAccount } from './deactivate-account.usecase.js';
import { DeleteAccount } from './delete-account.usecase.js';

async function deactivatedHousehold() {
    const household = await AccountLifecycle.household();
    const deactivate = new DeactivateAccount(
        household.users,
        new ManagedAccountLoader(household.users),
        household.operations,
    );

    await deactivate.execute(household.admin, 'owner');
    household.trail.entries.splice(0);

    return household;
}

describe('DeleteAccount', () => {
    it('deletes a deactivated Owner', async () => {
        const { users, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        await subject.execute(admin, 'owner');

        expect(await users.findById('owner')).toBeNull();
    });
    it('releases the username of the deleted account', async () => {
        const { users, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        await subject.execute(admin, 'owner');

        expect(await users.findByUsername('camille')).toBeNull();
    });
    it('records the deletion with the account it removed', async () => {
        const { users, trail, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        await subject.execute(admin, 'owner');

        expect(trail.entries).toEqual([
            expect.objectContaining({
                category: 'account.deleted',
                outcome: 'successful',
                actorId: 'admin',
                subjectId: 'owner',
                before: expect.objectContaining({ username: 'camille', role: 'owner' }),
                after: null,
            }),
        ]);
    });
    it('refuses to delete an active account', async () => {
        const { users, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        const result = subject.execute(admin, 'guest');

        await expect(result).rejects.toMatchObject({ code: 'conflict', reason: 'still-active' });
        expect(await users.findById('guest')).not.toBeNull();
    });
    it('refuses to delete the protected administrator', async () => {
        const { users, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        const result = subject.execute(admin, 'admin');

        await expect(result).rejects.toMatchObject({ reason: 'protected-administrator' });
        expect(await users.findById('admin')).not.toBeNull();
    });
    it('refuses a Guest deleting another account', async () => {
        const { users, operations } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);
        const guest = (await users.findById('guest'))!.actor;

        const result = subject.execute(guest, 'owner');

        await expect(result).rejects.toMatchObject({ code: 'forbidden', reason: 'admin-only' });
        expect(await users.findById('owner')).not.toBeNull();
    });
    it('reports an unknown account', async () => {
        const { users, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        const result = subject.execute(admin, 'missing');

        await expect(result).rejects.toMatchObject({
            code: 'not_found',
            reason: 'account-missing',
        });
    });
    it('records a refused deletion as Failed', async () => {
        const { users, trail, operations, admin } = await deactivatedHousehold();
        const subject = new DeleteAccount(users, new ManagedAccountLoader(users), operations);

        await subject.execute(admin, 'guest').catch(() => undefined);

        expect(trail.entries).toEqual([
            expect.objectContaining({
                category: 'account.deleted',
                outcome: 'failed',
                subjectId: 'guest',
                failure: 'conflict:still-active',
            }),
        ]);
    });
});
