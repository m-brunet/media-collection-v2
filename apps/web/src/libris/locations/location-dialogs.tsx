import { useState } from 'react';
import type {
    BookcaseDto,
    BookcaseSize,
    ShelfDto,
} from '../../../../../packages/contracts/src/http';
import { api } from '../../shared/api.util';
import { useI18n } from '../../shared/i18n/i18n-context';
import { ChoiceButtons } from '../../shared/ui/choice-buttons';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Notice } from '../../shared/ui/notice';
import { NameDialog } from '../../shared/ui/name-dialog';
import { SelectField } from '../../shared/ui/select-field';

export type LocationEditing =
    | { kind: 'create-bookcase' }
    | { kind: 'rename-bookcase'; bookcase: BookcaseDto }
    | { kind: 'edit-bookcase'; bookcase: BookcaseDto }
    | { kind: 'delete-bookcase'; bookcase: BookcaseDto }
    | { kind: 'create-shelf'; bookcase: BookcaseDto }
    | { kind: 'move-shelf'; shelf: ShelfDto }
    | { kind: 'edit-shelf'; shelf: ShelfDto }
    | { kind: 'delete-shelf'; shelf: ShelfDto };

function ShelfDialog({
    bookcases,
    editing,
    onDone,
    onClose,
}: {
    bookcases: BookcaseDto[];
    editing: Extract<LocationEditing, { kind: 'create-shelf' | 'move-shelf' }>;
    onDone(message: string, shelf: ShelfDto): void;
    onClose(): void;
}) {
    const { t } = useI18n();
    const moving = editing.kind === 'move-shelf' ? editing.shelf : null;
    const [bookcaseId, setBookcaseId] = useState(
        moving ? moving.bookcaseId : editing.kind === 'create-shelf' ? editing.bookcase.id : '',
    );
    const destination = bookcases.find((bookcase) => bookcase.id === bookcaseId);

    return (
        <NameDialog
            open
            title={moving ? t('shelf.moveTitle', { name: moving.name }) : t('shelf.createTitle')}
            body={moving ? t('shelf.moveBody') : t('shelf.createBody')}
            label={t('shelf.name')}
            placeholder={t('shelf.namePlaceholder')}
            initial={moving?.name ?? ''}
            submit={moving ? t('shelf.move') : t('shelf.create')}
            onSubmit={async (name) => {
                const shelf = moving
                    ? await api.request<ShelfDto>('/shelves/' + moving.id, {
                          method: 'PATCH',
                          body: { name, bookcaseId },
                      })
                    : await api.request<ShelfDto>('/bookcases/' + bookcaseId + '/shelves', {
                          method: 'POST',
                          body: { name },
                      });

                onDone(
                    moving
                        ? t('shelf.moved', { name: shelf.name, bookcase: destination?.name ?? '' })
                        : t('shelf.created', { name: shelf.name }),
                    shelf,
                );
            }}
            onClose={onClose}
        >
            <SelectField
                label={t('location.bookcase')}
                required
                value={bookcaseId}
                options={bookcases.map((bookcase) => ({
                    value: bookcase.id,
                    label: bookcase.name,
                }))}
                onChange={(event) => setBookcaseId(event.target.value)}
            />
        </NameDialog>
    );
}

function EditBookcaseDialog({
    bookcase,
    onDone,
    onClose,
}: {
    bookcase: BookcaseDto;
    onDone(message: string): void;
    onClose(): void;
}) {
    const { t } = useI18n();
    const [size, setSize] = useState<BookcaseSize>(bookcase.size);

    return (
        <NameDialog
            open
            title={t('bookcase.editTitle')}
            body={t('bookcase.renameBody')}
            label={t('bookcase.name')}
            initial={bookcase.name}
            submit={t('bookcase.save')}
            onSubmit={async (name) => {
                const saved = await api.request<BookcaseDto>('/bookcases/' + bookcase.id, {
                    method: 'PATCH',
                    body: { name, size },
                });

                onDone(t('bookcase.edited', { name: saved.name }));
            }}
            onClose={onClose}
        >
            <ChoiceButtons<BookcaseSize>
                label={t('bookcase.width')}
                value={size}
                choices={[
                    { value: 'large', label: t('bookcase.large') },
                    { value: 'small', label: t('bookcase.small') },
                ]}
                onChange={setSize}
            />
        </NameDialog>
    );
}

function EditShelfDialog({
    shelf,
    onDone,
    onClose,
}: {
    shelf: ShelfDto;
    onDone(message: string): void;
    onClose(): void;
}) {
    const { t } = useI18n();
    const [display, setDisplay] = useState(shelf.display);
    const holdsBooks = shelf.bookCount > 0;

    return (
        <NameDialog
            open
            title={t('shelf.editTitle')}
            body={t('shelf.renameBody')}
            label={t('shelf.name')}
            initial={shelf.name}
            submit={t('bookcase.save')}
            onSubmit={async (name) => {
                const saved = await api.request<ShelfDto>('/shelves/' + shelf.id, {
                    method: 'PATCH',
                    body: { name, display },
                });

                onDone(t('shelf.edited', { name: saved.name }));
            }}
            onClose={onClose}
        >
            <div className="field">
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={display}
                        disabled={holdsBooks && !display}
                        onChange={(event) => setDisplay(event.target.checked)}
                    />
                    {t('shelf.display')}
                </label>
                <p className="field__hint">{t('shelf.displayHint')}</p>
            </div>
            {holdsBooks && !display && (
                <Notice tone="warning">
                    {shelf.bookCount === 1
                        ? t('shelf.displayNotEmptyOne', { name: shelf.name })
                        : t('shelf.displayNotEmptyMany', {
                              name: shelf.name,
                              count: shelf.bookCount,
                          })}
                </Notice>
            )}
        </NameDialog>
    );
}

export function LocationDialogs({
    bookcases,
    editing,
    onDone,
    onClose,
}: {
    bookcases: BookcaseDto[];
    editing: LocationEditing | null;
    onDone(message: string, selected?: { shelf?: string; bookcase?: string }): void;
    onClose(): void;
}) {
    const { t } = useI18n();

    if (!editing) {
        return null;
    }

    switch (editing.kind) {
        case 'create-bookcase':
            return (
                <NameDialog
                    open
                    title={t('bookcase.createTitle')}
                    body={t('bookcase.createBody')}
                    label={t('bookcase.name')}
                    placeholder={t('bookcase.namePlaceholder')}
                    submit={t('bookcase.createFirst')}
                    onSubmit={async (name) => {
                        const bookcase = await api.request<BookcaseDto>('/bookcases', {
                            method: 'POST',
                            body: { name },
                        });

                        onDone(t('bookcase.created', { name: bookcase.name }), {
                            bookcase: bookcase.id,
                        });
                    }}
                    onClose={onClose}
                />
            );
        case 'rename-bookcase':
            return (
                <NameDialog
                    open
                    title={t('bookcase.renameTitle')}
                    body={t('bookcase.renameBody')}
                    label={t('bookcase.name')}
                    initial={editing.bookcase.name}
                    submit={t('common.saveName')}
                    onSubmit={async (name) => {
                        const bookcase = await api.request<BookcaseDto>(
                            '/bookcases/' + editing.bookcase.id,
                            { method: 'PATCH', body: { name } },
                        );

                        onDone(t('bookcase.renamed', { name: bookcase.name }));
                    }}
                    onClose={onClose}
                />
            );
        case 'edit-bookcase':
            return (
                <EditBookcaseDialog
                    bookcase={editing.bookcase}
                    onDone={(message) => onDone(message)}
                    onClose={onClose}
                />
            );
        case 'delete-bookcase':
            return (
                <ConfirmDialog
                    open
                    title={t('bookcase.deleteTitle', { name: editing.bookcase.name })}
                    body={
                        (editing.bookcase.bookCount === 1
                            ? t('location.unassignedOne')
                            : t('location.unassignedMany', {
                                  count: editing.bookcase.bookCount,
                              })) +
                        ' ' +
                        (editing.bookcase.shelves.length === 0
                            ? t('bookcase.deleteBodyNone')
                            : editing.bookcase.shelves.length === 1
                              ? t('bookcase.deleteBodyOne')
                              : t('bookcase.deleteBodyMany', {
                                    count: editing.bookcase.shelves.length,
                                }))
                    }
                    confirm={t('bookcase.delete')}
                    onConfirm={async () => {
                        await api.request('/bookcases/' + editing.bookcase.id, {
                            method: 'DELETE',
                        });
                        onDone(t('bookcase.deleted', { name: editing.bookcase.name }), {});
                    }}
                    onClose={onClose}
                />
            );
        case 'create-shelf':
        case 'move-shelf':
            return (
                <ShelfDialog
                    bookcases={bookcases}
                    editing={editing}
                    onDone={(message, shelf) => onDone(message, { shelf: shelf.id })}
                    onClose={onClose}
                />
            );
        case 'edit-shelf':
            return (
                <EditShelfDialog
                    shelf={editing.shelf}
                    onDone={(message) => onDone(message)}
                    onClose={onClose}
                />
            );
        case 'delete-shelf':
            return (
                <ConfirmDialog
                    open
                    title={t('shelf.deleteTitle', { name: editing.shelf.name })}
                    body={
                        (editing.shelf.bookCount === 1
                            ? t('location.unassignedOne')
                            : t('location.unassignedMany', { count: editing.shelf.bookCount })) +
                        ' ' +
                        t('shelf.deleteBody')
                    }
                    confirm={t('shelf.delete')}
                    onConfirm={async () => {
                        await api.request('/shelves/' + editing.shelf.id, { method: 'DELETE' });
                        onDone(t('shelf.deleted', { name: editing.shelf.name }), {
                            bookcase: editing.shelf.bookcaseId,
                        });
                    }}
                    onClose={onClose}
                />
            );
    }
}
