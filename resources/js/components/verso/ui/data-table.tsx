import type { Key, ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { RowActions } from './row-actions';
import type { RowAction } from './row-actions';

export type DataTableColumn<T> = {
    key: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    className?: string;
    primary?: boolean;
    hideOnMobile?: boolean;
    wrap?: boolean;
};

type Selection<T, K extends Key> = {
    selected: K[];
    onChange: (selected: K[]) => void;
    label: (row: T) => string;
};

type Props<T, K extends Key> = {
    rows: T[];
    columns: DataTableColumn<T>[];
    rowKey: (row: T) => K;
    rowActions?: (row: T) => RowAction[];
    rowLabel?: (row: T) => string;
    selection?: Selection<T, K>;
    empty?: ReactNode;
    caption?: string;
    className?: string;
};

// Dense table with a sticky header and row menus. Becomes cards under md.
export function DataTable<T, K extends Key>({
    rows,
    columns,
    rowKey,
    rowActions,
    rowLabel,
    selection,
    empty,
    caption,
    className,
}: Props<T, K>) {
    const keys = rows.map(rowKey);
    const allSelected =
        selection !== undefined &&
        rows.length > 0 &&
        keys.every((key) => selection.selected.includes(key));

    const toggle = (key: K, checked: boolean) => {
        if (!selection) {
            return;
        }

        selection.onChange(
            checked
                ? [...selection.selected, key]
                : selection.selected.filter((value) => value !== key),
        );
    };

    if (rows.length === 0 && empty) {
        return (
            <div
                className={cn('rounded-lg border bg-card shadow-xs', className)}
            >
                {empty}
            </div>
        );
    }

    const actionsLabel = (row: T) =>
        rowLabel ? `Actions for ${rowLabel(row)}` : undefined;

    const primary = columns.find((column) => column.primary) ?? columns[0];
    const secondary = columns.filter(
        (column) => column !== primary && !column.hideOnMobile,
    );

    return (
        <div className={cn('rounded-lg border bg-card shadow-xs', className)}>
            <table className="hidden w-full text-sm tabular-nums md:table">
                {caption && <caption className="sr-only">{caption}</caption>}
                <thead>
                    <tr>
                        {selection && (
                            <th className="sticky top-14 z-10 w-10 rounded-tl-lg border-b bg-muted/95 py-2 pl-4 text-left backdrop-blur">
                                <Checkbox
                                    aria-label="Select all rows"
                                    checked={allSelected}
                                    onCheckedChange={(checked) =>
                                        selection.onChange(
                                            checked === true ? keys : [],
                                        )
                                    }
                                />
                            </th>
                        )}
                        {columns.map((column, index) => (
                            <th
                                key={column.key}
                                scope="col"
                                className={cn(
                                    'sticky top-14 z-10 border-b bg-muted/95 px-4 py-2 text-left text-xs font-medium whitespace-nowrap text-muted-foreground backdrop-blur',
                                    index === 0 &&
                                        !selection &&
                                        'rounded-tl-lg',
                                    index === columns.length - 1 &&
                                        !rowActions &&
                                        'rounded-tr-lg',
                                    column.className,
                                )}
                            >
                                {column.header}
                            </th>
                        ))}
                        {rowActions && (
                            <th className="sticky top-14 z-10 w-12 rounded-tr-lg border-b bg-muted/95 px-2 py-2 backdrop-blur">
                                <span className="sr-only">Actions</span>
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, rowIndex) => {
                        const key = keys[rowIndex];
                        const isSelected =
                            selection?.selected.includes(key) ?? false;

                        return (
                            <tr
                                key={key}
                                data-state={isSelected ? 'selected' : undefined}
                                className="border-b transition-colors last:border-b-0 hover:bg-muted/50 data-[state=selected]:bg-brand-soft/60"
                            >
                                {selection && (
                                    <td className="py-2.5 pl-4 align-middle">
                                        <Checkbox
                                            aria-label={selection.label(row)}
                                            checked={isSelected}
                                            onCheckedChange={(checked) =>
                                                toggle(key, checked === true)
                                            }
                                        />
                                    </td>
                                )}
                                {columns.map((column) => (
                                    <td
                                        key={column.key}
                                        className={cn(
                                            'px-4 py-2.5 align-middle',
                                            column.className,
                                        )}
                                    >
                                        {column.cell(row)}
                                    </td>
                                ))}
                                {rowActions && (
                                    <td className="px-2 py-1.5 text-right align-middle">
                                        <RowActions
                                            actions={rowActions(row)}
                                            label={actionsLabel(row)}
                                        />
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <ul className="divide-y md:hidden">
                {rows.map((row, rowIndex) => {
                    const key = keys[rowIndex];
                    const isSelected =
                        selection?.selected.includes(key) ?? false;

                    return (
                        <li
                            key={key}
                            className={cn(
                                'flex gap-3 p-4',
                                isSelected && 'bg-brand-soft/60',
                            )}
                        >
                            {selection && (
                                <label className="-m-2.5 flex size-10 shrink-0 items-center justify-center">
                                    <Checkbox
                                        aria-label={selection.label(row)}
                                        checked={isSelected}
                                        onCheckedChange={(checked) =>
                                            toggle(key, checked === true)
                                        }
                                    />
                                </label>
                            )}
                            <div className="min-w-0 flex-1">
                                <div className="min-w-0 text-sm font-medium text-foreground">
                                    {primary.cell(row)}
                                </div>
                                {secondary.length > 0 && (
                                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                                        {secondary.map((column) => (
                                            <div
                                                key={column.key}
                                                className="contents"
                                            >
                                                <dt className="text-muted-foreground">
                                                    {column.header}
                                                </dt>
                                                <dd
                                                    className={cn(
                                                        'min-w-0',
                                                        !column.wrap &&
                                                            'truncate',
                                                    )}
                                                >
                                                    {column.cell(row)}
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </div>
                            {rowActions && (
                                <div className="-my-2 -mr-2 shrink-0">
                                    <RowActions
                                        actions={rowActions(row)}
                                        label={actionsLabel(row)}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
