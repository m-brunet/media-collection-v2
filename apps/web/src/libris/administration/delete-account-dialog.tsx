import type { AccountSummary } from '../../../../../packages/contracts/src/http';
import { api } from '../../shared/api.util';
import { useI18n } from '../../shared/i18n/i18n-context';
import { Button } from '../../shared/ui/button';
import { Dialog } from '../../shared/ui/dialog';
import { Notice } from '../../shared/ui/notice';
import { useAction } from '../../shared/use-action';

export function DeleteAccountDialog({
    account,
    onClose,
    onDeleted,
}: {
    account: AccountSummary | null;
    onClose(): void;
    onDeleted(account: AccountSummary): void;
}) {
    const { t } = useI18n();
    const action = useAction();
    const values = { username: account?.username ?? '' };
    const close = () => {
        action.setFeedback(null);
        onClose();
    };
    const confirm = () => {
        if (!account) {
            return;
        }

        void action.run(async () => {
            await api.request<void>('/users/' + account.id, { method: 'DELETE' });
            onDeleted(account);
        });
    };

    return (
        <Dialog
            open={account !== null}
            title={t('accounts.deleteTitle', values)}
            onClose={close}
            footer={
                <>
                    <Button onClick={close}>{t('common.cancel')}</Button>
                    <Button variant="danger" busy={action.busy} onClick={confirm}>
                        {t('accounts.delete')}
                    </Button>
                </>
            }
        >
            <div className="form">
                <p>{t('accounts.deleteBody', values)}</p>
                {account?.role === 'owner' && <p>{t('accounts.deleteOwnerData')}</p>}
                <p>
                    <strong>{t('accounts.deleteIrreversible')}</strong>
                </p>
                {action.feedback && <Notice tone="error">{action.feedback.text}</Notice>}
            </div>
        </Dialog>
    );
}
