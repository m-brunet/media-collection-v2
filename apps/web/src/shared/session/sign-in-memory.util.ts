export interface RememberedSignIn {
    username: string;
    staySignedIn: boolean;
}

export class SignInMemory {
    private static readonly key = 'media-collection.sign-in';
    private static readonly empty: RememberedSignIn = { username: '', staySignedIn: false };

    static read(): RememberedSignIn {
        try {
            return SignInMemory.parse(window.localStorage.getItem(SignInMemory.key));
        } catch {
            return SignInMemory.empty;
        }
    }

    static write(remembered: RememberedSignIn): void {
        try {
            window.localStorage.setItem(SignInMemory.key, JSON.stringify(remembered));
        } catch {}
    }

    private static parse(stored: string | null): RememberedSignIn {
        if (!stored) {
            return SignInMemory.empty;
        }

        const value: unknown = JSON.parse(stored);

        if (typeof value !== 'object' || value === null) {
            return SignInMemory.empty;
        }

        const { username, staySignedIn } = value as Record<string, unknown>;

        return {
            username: typeof username === 'string' ? username.slice(0, 40) : '',
            staySignedIn: staySignedIn === true,
        };
    }
}
