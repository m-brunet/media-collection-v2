import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import type { SignInOptions } from '../../../../../packages/contracts/src/http';
import { api } from '../api.util';
import { useI18n } from '../i18n/i18n-context';
import { Button } from '../ui/button';
import { Notice } from '../ui/notice';
import { TextField } from '../ui/text-field';
import { useAction } from '../use-action';
import { useSession } from './session-context';
import { SignInMemory } from './sign-in-memory.util';

export function SignInForm() {
    const { t } = useI18n();
    const { signIn, expired, pairingExpired } = useSession();
    const action = useAction();
    const [desktopWindow, setDesktopWindow] = useState(false);
    const [username, setUsername] = useState('');
    const [staySignedIn, setStaySignedIn] = useState(false);

    useEffect(() => {
        let active = true;

        void api
            .request<SignInOptions>('/auth/options', { passive: true })
            .then((options) => {
                if (!active || !options.desktopWindow) {
                    return;
                }

                const remembered = SignInMemory.read();

                setDesktopWindow(true);
                setUsername((current) => current || remembered.username);
                setStaySignedIn(remembered.staySignedIn);
            })
            // Justified: without the options the form stays a plain sign-in form.
            .catch(() => undefined);

        return () => {
            active = false;
        };
    }, []);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const keep = desktopWindow && staySignedIn;

        void action.run(
            async () => {
                await signIn(username, String(form.get('password')), keep);

                if (desktopWindow) {
                    SignInMemory.write({ username: username.trim(), staySignedIn: keep });
                }
            },
            undefined,
            { 401: 'signIn.failed', 400: 'signIn.failed' },
        );
    };

    return (
        <form className="form" onSubmit={submit} aria-label={t('signIn.title')}>
            {expired && !action.feedback && (
                <Notice tone="warning">{t('errors.unauthorized')}</Notice>
            )}
            {pairingExpired && !action.feedback && (
                <Notice tone="warning">{t('leaf.pairing.expired')}</Notice>
            )}
            <TextField
                label={t('signIn.username')}
                name="username"
                autoComplete="username"
                placeholder={t('signIn.usernamePlaceholder')}
                maxLength={40}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
            />
            <TextField
                label={t('signIn.password')}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder={t('signIn.passwordPlaceholder')}
                maxLength={128}
                required
            />
            {desktopWindow && (
                <div className="field">
                    <label className="checkbox">
                        <input
                            type="checkbox"
                            name="staySignedIn"
                            checked={staySignedIn}
                            onChange={(event) => setStaySignedIn(event.target.checked)}
                        />
                        {t('signIn.staySignedIn')}
                    </label>
                    <p className="field__hint">{t('signIn.staySignedInHint')}</p>
                </div>
            )}
            {action.feedback && <Notice tone={action.feedback.tone}>{action.feedback.text}</Notice>}
            <Button type="submit" variant="primary" busy={action.busy}>
                {t('signIn.submit')}
            </Button>
        </form>
    );
}
