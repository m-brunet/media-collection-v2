export type CoveredTaggedBook = {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    collectionId: string | null;
    tagIds: string[];
};

export interface TagCoverCandidates {
    list(): Promise<CoveredTaggedBook[]>;
}
