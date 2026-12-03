export interface TagPreviewView {
    id: string;
    title: string;
    updatedAt: string;
}

export interface TagView {
    id: string;
    name: string;
    bookCount: number;
    previews: TagPreviewView[];
}
