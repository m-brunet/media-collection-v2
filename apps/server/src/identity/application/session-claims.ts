export interface SessionClaims {
    userId: string;
    version: number;
    restricted: boolean;
    persistent: boolean;
}
