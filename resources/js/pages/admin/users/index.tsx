import { Head, Link, router, usePage } from '@inertiajs/react';
import { Mail, Search, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/components/verso/content/pagination';
import { AddUserDialog } from '@/components/verso/users/add-user-dialog';
import { DeleteUserDialog } from '@/components/verso/users/delete-user-dialog';
import { RoleSelect } from '@/components/verso/users/role-select';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { index, role as updateRole } from '@/routes/admin/users';
import { resend as resendInvitation } from '@/routes/admin/users/invitation';
import type { AdminUser, Paginated, RoleOption, UserRole } from '@/types';

type Props = {
    users: Paginated<AdminUser>;
    filters: { role: UserRole | null; search: string };
    counts: Record<'all' | UserRole, number>;
    roles: RoleOption[];
    reassignOptions: { id: number; name: string }[];
};

// Lists users with a role filter and search. Admins add, invite, change roles and delete here.
export default function UsersIndex({
    users,
    filters,
    counts,
    roles,
    reassignOptions,
}: Props) {
    const { errors } = usePage().props as { errors: Record<string, string> };
    const [search, setSearch] = useState(filters.search);
    const [adding, setAdding] = useState<'create' | 'invite' | null>(null);
    const [deleting, setDeleting] = useState<AdminUser | null>(null);
    const tabs: { key: 'all' | UserRole; label: string }[] = [
        { key: 'all', label: 'All' },
        ...roles.map((role) => ({ key: role.value, label: role.label })),
    ];

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url({ query: { role: filters.role ?? undefined, search } }),
            {},
            { preserveState: true },
        );
    };

    const changeRole = (user: AdminUser, value: UserRole) => {
        router.put(
            updateRole.url(user.id),
            { role: value },
            { preserveScroll: true },
        );
    };

    const resend = (user: AdminUser) => {
        router.post(
            resendInvitation.url(user.id),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Users" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="text-xl font-semibold">Users</h1>
                        <p className="text-sm text-muted-foreground">
                            People who can sign in to this site.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setAdding('create')}
                        >
                            <UserPlus />
                            Add user
                        </Button>
                        <Button onClick={() => setAdding('invite')}>
                            <Mail />
                            Invite
                        </Button>
                    </div>
                </div>

                {errors.role && (
                    <div
                        role="alert"
                        className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                        {errors.role}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <nav className="flex flex-wrap gap-1 text-sm">
                        {tabs.map((tab) => (
                            <Link
                                key={tab.key}
                                href={index.url({
                                    query: {
                                        role:
                                            tab.key === 'all'
                                                ? undefined
                                                : tab.key,
                                    },
                                })}
                                className={cn(
                                    'rounded-md px-3 py-1.5 hover:bg-accent',
                                    (filters.role ?? 'all') === tab.key &&
                                        'bg-accent font-medium',
                                )}
                            >
                                {tab.label}{' '}
                                <span className="text-muted-foreground tabular-nums">
                                    ({counts[tab.key]})
                                </span>
                            </Link>
                        ))}
                    </nav>
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by name or email"
                            aria-label="Search"
                            className="w-56"
                        />
                        <Button type="submit" variant="outline" size="icon">
                            <Search />
                            <span className="sr-only">Search</span>
                        </Button>
                    </form>
                </div>

                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-3">Name</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="text-right">
                                    Entries
                                </TableHead>
                                <TableHead>Joined</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            )}
                            {users.data.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell className="pl-3">
                                        <div className="flex items-center gap-2 font-medium">
                                            {user.name}
                                            {user.is_self && (
                                                <Badge variant="secondary">
                                                    You
                                                </Badge>
                                            )}
                                            {user.invited && (
                                                <Badge variant="outline">
                                                    Invited
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {user.email}
                                        </div>
                                    </TableCell>
                                    <TableCell className="w-44">
                                        <RoleSelect
                                            id={`role-${user.id}`}
                                            roles={roles}
                                            value={user.role}
                                            onChange={(value) =>
                                                changeRole(user, value)
                                            }
                                        />
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {user.entries_count}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {formatDate(user.created_at)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {user.invited && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => resend(user)}
                                            >
                                                Resend invitation
                                            </Button>
                                        )}
                                        {!user.is_self && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-destructive"
                                                onClick={() =>
                                                    setDeleting(user)
                                                }
                                                aria-label={`Delete ${user.name}`}
                                            >
                                                <Trash2 />
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <Pagination page={users} />
            </div>

            <AddUserDialog
                mode={adding}
                roles={roles}
                onClose={() => setAdding(null)}
            />
            <DeleteUserDialog
                user={deleting}
                options={reassignOptions}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

UsersIndex.layout = () => ({
    breadcrumbs: [{ title: 'Users', href: index() }],
});
