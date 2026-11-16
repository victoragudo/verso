<?php

namespace App\Verso\Users\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Verso\Core\Enums\Role;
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

        $users = User::query()
            ->select('users.*')
            ->selectSub(DB::table('entries')->selectRaw('count(*)')->whereColumn('entries.author_id', 'users.id'), 'entries_count')
            ->when($role !== null, fn (Builder $query) => $query->where('role', $role))
            ->when($search !== '', fn (Builder $query) => $query->where(
                fn (Builder $query) => $query->where('name', 'like', '%'.$search.'%')->orWhere('email', 'like', '%'.$search.'%'),
            ))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate((int) config('verso.admin.per_page'))
            ->withQueryString()
            ->through(fn (User $row): array => $this->row($row, $user));

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'filters' => ['role' => $role?->value, 'search' => $search],
            'counts' => $this->roleCounts(),
            'roles' => array_map(fn (Role $role): array => ['value' => $role->value, 'label' => $role->label()], Role::cases()),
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
        $changeUserRole->handle($user, $request->role());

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

        foreach (Role::cases() as $role) {
            $result[$role->value] = (int) ($counts[$role->value] ?? 0);
        }

        return $result;
    }
}
