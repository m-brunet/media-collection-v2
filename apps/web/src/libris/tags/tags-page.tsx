import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { TagDto } from '../../../../../packages/contracts/src/http';
import { api } from '../../shared/api.util';
import { ApiErrorMessage } from '../../shared/api-error-message.util';
import { useI18n } from '../../shared/i18n/i18n-context';
import { useSession } from '../../shared/session/session-context';
import { Button } from '../../shared/ui/button';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/layout';
import { MenuButton } from '../../shared/ui/menu-button';
import { NameDialog } from '../../shared/ui/name-dialog';
import { Notice } from '../../shared/ui/notice';
import { EmptyState, LoadingState } from '../../shared/ui/states';
import { BookDraft } from '../../shared/book-form/book-draft.util';
import { BookFormat } from '../../shared/book-form/book-format.util';
import { BookCover } from '../books/book-cover';
import { TagOrder } from './tag-order.util';

type Editing =
    | { kind: 'create' }
    | { kind: 'rename'; tag: TagDto }
    | { kind: 'delete'; tag: TagDto };

function TagCovers({ tag }: { tag: TagDto }) {
    if (tag.bookCount === 0) {
        return (
            <div className="tag-card__covers" aria-hidden="true">
                <span className="tag-card__empty" />
            </div>
        );
    }

    return (
        <div className="tag-card__covers" aria-hidden="true">
            {tag.previews.length === 0 ? (
                <BookCover src={null} title={tag.name} size="small" />
            ) : (
                tag.previews.map((preview) => (
                    <BookCover
                        key={preview.id}
                        src={BookFormat.cover(preview.id, preview.updatedAt)}
                        title={preview.title}
                        size="small"
                    />
                ))
            )}
        </div>
    );
}

function TagCard({
    tag,
    editor,
    onEdit,
}: {
    tag: TagDto;
    editor: boolean;
    onEdit(editing: Editing): void;
}) {
    const { t } = useI18n();
    const count =
        tag.bookCount === 0
            ? t('tags.unused')
            : tag.bookCount === 1
              ? t('tags.booksOne')
              : t('tags.booksMany', { count: tag.bookCount });
    const identity = (
        <>
            <TagCovers tag={tag} />
            <span className="tag-card__name">{tag.name}</span>
            <span className="tag-card__count">{count}</span>
        </>
    );

    return (
        <li className={tag.bookCount === 0 ? 'tag-card tag-card--unused' : 'tag-card'}>
            {tag.bookCount === 0 ? (
                <div className="tag-card__body">{identity}</div>
            ) : (
                <Link
                    to={'/books?tag=' + encodeURIComponent(tag.id)}
                    className="tag-card__body"
                    aria-label={tag.name + ', ' + count}
                >
                    {identity}
                </Link>
            )}
            {editor && (
                <div className="tag-card__menu">
                    <MenuButton
                        label={t('tags.actions', { name: tag.name })}
                        actions={[
                            {
                                label: t('tags.rename'),
                                icon: 'edit',
                                onSelect: () => onEdit({ kind: 'rename', tag }),
                            },
                            {
                                label: t('tags.delete'),
                                icon: 'delete',
                                danger: true,
                                onSelect: () => onEdit({ kind: 'delete', tag }),
                            },
                        ]}
                    />
                </div>
            )}
        </li>
    );
}

export function TagsPage() {
    const { t } = useI18n();
    const { account } = useSession();
    const editor = account?.role !== 'guest';
    const [tags, setTags] = useState<TagDto[] | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [order, setOrder] = useState(TagOrder.of(''));
    const [editing, setEditing] = useState<Editing | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const load = useCallback(
        () =>
            api.request<TagDto[]>('/tags').then(
                (found) => {
                    setTags(found);
                    setFailure(null);
                },
                (error: unknown) => setFailure(t(ApiErrorMessage.key(error))),
            ),
        [t],
    );

    useEffect(() => {
        void load();
    }, [load]);

    const key = BookDraft.nameKey(search);
    const shown = TagOrder.sorted(
        (tags ?? []).filter((tag) => BookDraft.nameKey(tag.name).includes(key)),
        order,
    );
    const close = () => setEditing(null);
    const changed = async (message: string) => {
        setEditing(null);
        setDone(message);
        await load();
    };

    return (
        <>
            <PageHeader
                title={t('tags.title')}
                intro={t('tags.intro')}
                actions={
                    editor && (
                        <Button
                            variant="primary"
                            icon="add"
                            onClick={() => setEditing({ kind: 'create' })}
                        >
                            {t('tags.create')}
                        </Button>
                    )
                }
            />
            <div className="stack">
                {done && (
                    <Notice tone="success" onClose={() => setDone(null)}>
                        {done}
                    </Notice>
                )}
                {failure && <Notice tone="error">{failure}</Notice>}
                {!tags && !failure && <LoadingState label={t('tags.loading')} />}
                {tags && tags.length === 0 && (
                    <EmptyState
                        icon="tag"
                        title={editor ? t('tags.empty') : t('tags.emptyGuest')}
                        action={
                            editor && (
                                <Button
                                    variant="primary"
                                    onClick={() => setEditing({ kind: 'create' })}
                                >
                                    {t('tags.create')}
                                </Button>
                            )
                        }
                    />
                )}
                {tags && tags.length > 0 && (
                    <>
                        <div className="book-toolbar">
                            <div className="search-field tags-page__search">
                                <Icon name="search" className="search-field__icon" />
                                <label htmlFor="tag-search" className="visually-hidden">
                                    {t('tags.find')}
                                </label>
                                <input
                                    id="tag-search"
                                    type="search"
                                    className="field__control search-field__control"
                                    placeholder={t('tags.searchPlaceholder')}
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                />
                            </div>
                            <label htmlFor="tag-sort" className="visually-hidden">
                                {t('tags.sortLabel')}
                            </label>
                            <select
                                id="tag-sort"
                                className="field__control field__control--select book-toolbar__sort"
                                value={order}
                                onChange={(event) => setOrder(TagOrder.of(event.target.value))}
                            >
                                {TagOrder.choices.map((choice) => (
                                    <option key={choice.order} value={choice.order}>
                                        {t(choice.label)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {shown.length === 0 ? (
                            <p className="muted">{t('tags.noResults', { search })}</p>
                        ) : (
                            <ul className="tag-grid" aria-label={t('tags.title')}>
                                {shown.map((tag) => (
                                    <TagCard
                                        key={tag.id}
                                        tag={tag}
                                        editor={editor}
                                        onEdit={setEditing}
                                    />
                                ))}
                                {editor && (
                                    <li>
                                        <button
                                            type="button"
                                            className="tag-card tag-card--new"
                                            onClick={() => setEditing({ kind: 'create' })}
                                        >
                                            <Icon name="add" size={22} />
                                            {t('tags.newCard')}
                                        </button>
                                    </li>
                                )}
                            </ul>
                        )}
                    </>
                )}
            </div>
            <NameDialog
                open={editing?.kind === 'create'}
                title={t('tags.create')}
                label={t('tags.name')}
                placeholder={t('tags.namePlaceholder')}
                submit={t('tags.create')}
                onSubmit={async (name) => {
                    const tag = await api.request<TagDto>('/tags', {
                        method: 'POST',
                        body: { name },
                    });

                    await changed(t('tags.created', { name: tag.name }));
                }}
                onClose={close}
            />
            {editing?.kind === 'rename' && (
                <NameDialog
                    open
                    title={t('tags.renameTitle')}
                    body={t('tags.renameBody')}
                    label={t('tags.name')}
                    initial={editing.tag.name}
                    submit={t('tags.renameSave')}
                    onSubmit={async (name) => {
                        const tag = await api.request<TagDto>('/tags/' + editing.tag.id, {
                            method: 'PATCH',
                            body: { name },
                        });

                        await changed(t('tags.renamed', { name: tag.name }));
                    }}
                    onClose={close}
                />
            )}
            {editing?.kind === 'delete' && (
                <ConfirmDialog
                    open
                    title={t('tags.deleteTitle', { name: editing.tag.name })}
                    body={
                        editing.tag.bookCount === 1
                            ? t('tags.deleteBodyOne')
                            : t('tags.deleteBodyMany', { count: editing.tag.bookCount })
                    }
                    confirm={t('tags.deleteConfirm')}
                    onConfirm={async () => {
                        await api.request('/tags/' + editing.tag.id, { method: 'DELETE' });
                        await changed(t('tags.deleted', { name: editing.tag.name }));
                    }}
                    onClose={close}
                />
            )}
        </>
    );
}
