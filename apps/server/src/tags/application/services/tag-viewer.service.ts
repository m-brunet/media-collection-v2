import type { BookTagStore } from '../ports/driven/book-tag-store.interface.js';
import type { TagCoverCandidates } from '../ports/driven/tag-cover-candidates.interface.js';
import { TagCoverPicker } from '../tag-cover-picker.helper.js';
import type { TagPreviewView, TagView } from '../tag-views.js';
import type { Tag } from '../../domain/entities/tag.entity.js';

export class TagViewer {
    static readonly previewCount = 3;

    constructor(
        private readonly store: BookTagStore,
        private readonly candidates: TagCoverCandidates,
    ) {}

    async view(tag: Tag): Promise<TagView> {
        const [counts, previews] = await this.usage();

        return this.shown(tag, counts, previews);
    }

    async viewAll(tags: readonly Tag[]): Promise<TagView[]> {
        const [counts, previews] = await this.usage();

        return tags.map((tag) => this.shown(tag, counts, previews));
    }

    private async usage() {
        const [counts, books] = await Promise.all([
            this.store.countByTag(),
            this.candidates.list(),
        ]);

        return [counts, TagCoverPicker.pick(books, TagViewer.previewCount)] as const;
    }

    private shown(
        tag: Tag,
        counts: ReadonlyMap<string, number>,
        previews: ReadonlyMap<string, TagPreviewView[]>,
    ): TagView {
        return {
            id: tag.id,
            name: tag.snapshot.name,
            bookCount: counts.get(tag.id) ?? 0,
            previews: previews.get(tag.id) ?? [],
        };
    }
}
