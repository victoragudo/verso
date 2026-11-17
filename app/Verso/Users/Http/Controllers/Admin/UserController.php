<?php

namespace App\Verso\Users\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Verso\Core\Admin\AdminPreferences;
use App\Verso\Core\Database\TextSearch;
use App\Verso\Core\Enums\Role;
use App\Verso\Core\Support\OptionalRoles;
use App\Verso\Users\Actions\ChangeUserRole;
use App\Verso\Users\Actions\CreateUser;
use App\Verso\Users\Actions\DeleteUser;
use App\Verso\Users\Http\Requests\DeleteUserRequest;
use App\Verso\Users\Http\Requests\StoreUserRequest;
use App\Verso\Users\Http\Requests\UpdateUserRoleRequest;
use App\Verso\Users\Support\Invitations;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

// Admin page to list, create, change the role of and delete users.
class UserController extends Controller
{
    public function __construct(protected Invitations $invitations) {}

    public function index(Request $request, #[CurrentUser] User $user): Response
    {
        Gate::authorize('viewAny', User::class);

        $role = Role::tryFrom((string) $request->query('role'));
        $search = trim((string) $request->query('search'));

        $users = $this->filtered($role, $search)
            ->whereNull('invited_at')
            ->orderBy('name')
            ->orderBy('id')
            ->paginate((int) config('verso.admin.per_page'))
            ->withQueryString()
            ->through(fn (User $row): array => $this->row($row, $user));

        $invitations = $this->filtered($role, $search)
            ->whereNotNull('invited_at')
            ->latest('invited_at')
            ->orderBy('id')
            ->limit(max((int) config('verso.users.pending_invitations_limit'), 1))
            ->get()
            ->map(fn (User $row): array => $this->row($row, $user))
            ->all();

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'invitations' => $invitations,
            'filters' => ['role' => $role?->value, 'search' => $search],
            'counts' => $this->roleCounts(),
            'listView' => AdminPreferences::of($user)->listViewProps('users'),
            'roles' => array_map(fn (Role $role): array => ['value' => $role->value, 'label' => $role->label()], app(OptionalRoles::class)->available()),
            'reassignOptions' => User::query()
                ->where('role', '!=', Role::Subscriber)
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn (User $option): array => ['id' => $option->id, 'name' => $option->name])
                ->all(),
        ]);
    }

    public function store(StoreUserRequest $request, CreateUser $createUser): RedirectResponse
    {
        $created = $createUser->handle($request->userData());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$created->name} was added."]);

        return back();
    }

    public function updateRole(UpdateUserRoleRequest $request, ChangeUserRole $changeUserRole, User $user): RedirectResponse
    {
        $changeUserRole->handle($user, $request->role(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$user->name} is now {$user->role->label()}."]);

        return back();
    }

    public function destroy(DeleteUserRequest $request, DeleteUser $deleteUser, User $user): RedirectResponse
    {
        $deleteUser->handle($user, $request->reassignTo());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$user->name} was deleted."]);

        return back();
    }

    /**
     * Users with their entry count, filtered by role and by a name or email search.
     *
     * @return Builder<User>
     */
    protected function filtered(?Role $role, string $search): Builder
    {
        return User::query()
            ->select('users.*')
            ->selectSub(DB::table('entries')->selectRaw('count(*)')->whereColumn('entries.author_id', 'users.id'), 'entries_count')
            ->when($role !== null, fn (Builder $query) => $query->where('role', $role))
            ->when($search !== '', fn (Builder $query) => TextSearch::apply($query, ['name', 'email'], $search));
    }

    /**
     * @return array<string, mixed>
     */
    protected function row(User $row, User $viewer): array
    {
        return [
            'id' => $row->id,
            'name' => $row->name,
            'email' => $row->email,
            'role' => $row->role->value,
            'role_label' => $row->role->label(),
            'invited' => $this->invitations->isPending($row),
            'entries_count' => (int) $row->getAttribute('entries_count'),
            'created_at' => $row->created_at?->toIso8601String(),
            'updated_at' => $row->updated_at?->toIso8601String(),
            'two_factor' => $row->two_factor_confirmed_at !== null,
            'is_self' => $row->is($viewer),
        ];
    }

    /**
     * Number of users for each role, plus "all".
     *
     * @return array<string, int>
     */
    protected function roleCounts(): array
    {
        $counts = User::query()
            ->toBase()
            ->select('role', DB::raw('count(*) as aggregate'))
            ->groupBy('role')
            ->pluck('aggregate', 'role');

        $result = ['all' => (int) $counts->sum()];

        foreach (app(OptionalRoles::class)->available() as $role) {
            $result[$role->value] = (int) ($counts[$role->value] ?? 0);
        }

        return $result;
    }
}
