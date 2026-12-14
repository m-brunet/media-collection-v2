import { randomBytes } from 'node:crypto';
import type { BrowserWindow } from 'electron';

export class DesktopRequestSigner {
    private static readonly header = 'X-Media-Collection-Desktop';
    readonly secret = randomBytes(32).toString('base64url');

    attach(window: BrowserWindow, origin: string): void {
        const contents = window.webContents.id;

        window.webContents.session.webRequest.onBeforeSendHeaders((details, callback) => {
            const signed =
                details.webContentsId === contents && details.url.startsWith(origin + '/api/');

            callback({
                requestHeaders: signed
                    ? { ...details.requestHeaders, [DesktopRequestSigner.header]: this.secret }
                    : details.requestHeaders,
            });
        });
    }
}
