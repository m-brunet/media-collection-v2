export class SessionLifetime {
    private static readonly day = 24 * 60 * 60;
    private static readonly persistentDays = 30;

    static secondsFor(persistent: boolean): number {
        return persistent
            ? SessionLifetime.day * SessionLifetime.persistentDays
            : SessionLifetime.day;
    }

    static millisecondsFor(persistent: boolean): number {
        return SessionLifetime.secondsFor(persistent) * 1000;
    }
}
