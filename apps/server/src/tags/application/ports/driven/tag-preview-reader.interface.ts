import type { TagPreviewView } from '../../tag-views.js';

export interface TagPreviewReader {
    latestCovers(perTag: number): Promise<Map<string, TagPreviewView[]>>;
}
