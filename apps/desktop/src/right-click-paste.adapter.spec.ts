import { expect, it } from 'vitest';
import type { PastingContents, RightClickTarget } from './right-click-paste.adapter.js';
import { RightClickPaste } from './right-click-paste.adapter.js';

class RecordingContents implements PastingContents {
    pastes = 0;
    private listener: ((event: unknown, target: RightClickTarget) => void) | undefined;

    on(_event: 'context-menu', listener: (event: unknown, target: RightClickTarget) => void): this {
        this.listener = listener;

        return this;
    }

    paste(): void {
        this.pastes += 1;
    }

    rightClick(target: RightClickTarget): void {
        this.listener?.({}, target);
    }
}

function attached(): RecordingContents {
    const contents = new RecordingContents();

    new RightClickPaste().attach(contents);

    return contents;
}

it('pastes the clipboard on a right click inside an input', () => {
    const contents = attached();

    contents.rightClick({ isEditable: true, editFlags: { canPaste: true } });

    expect(contents.pastes).toBe(1);
});
it('does nothing on a right click outside an input', () => {
    const contents = attached();

    contents.rightClick({ isEditable: false, editFlags: { canPaste: true } });

    expect(contents.pastes).toBe(0);
});
it('does nothing on a right click inside an input that cannot take a paste', () => {
    const contents = attached();

    contents.rightClick({ isEditable: true, editFlags: { canPaste: false } });

    expect(contents.pastes).toBe(0);
});
it('pastes nothing before any right click', () => {
    const contents = new RecordingContents();

    new RightClickPaste().attach(contents);

    expect(contents.pastes).toBe(0);
});
