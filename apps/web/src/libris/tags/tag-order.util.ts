import type { TagDto } from '../../../../../packages/contracts/src/http';
import type { MessageKey } from '../../shared/i18n/catalog-en';

export type TagOrderName = 'used' | 'name';

export class TagOrder {
    static readonly choices: readonly { order: TagOrderName; label: MessageKey }[] = [
        { order: 'used', label: 'tags.sortUsed' },
        { order: 'name', label: 'tags.sortName' },
    ];

    static of(value: string): TagOrderName {
        return value === 'name' ? 'name' : 'used';
    }

    static sorted(tags: readonly TagDto[], order: TagOrderName): TagDto[] {
        if (order === 'name') {
            return [...tags];
        }

        return [...tags].sort((first, second) => second.bookCount - first.bookCount);
    }
}
