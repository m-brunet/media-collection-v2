export interface RightClickTarget {
    isEditable: boolean;
    editFlags: { canPaste: boolean };
}

export interface PastingContents {
    on(
        event: 'context-menu',
        listener: (event: unknown, target: RightClickTarget) => void,
    ): unknown;
    paste(): void;
}

export class RightClickPaste {
    attach(contents: PastingContents): void {
        contents.on('context-menu', (_event, target) => {
            if (target.isEditable && target.editFlags.canPaste) {
                contents.paste();
            }
        });
    }
}
