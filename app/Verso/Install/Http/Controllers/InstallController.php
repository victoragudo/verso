<?php

namespace App\Verso\Install\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Verso\Install\Actions\InstallVerso;
use App\Verso\Install\Http\Requests\InstallRequest;
use App\Verso\Install\Requirement;
use App\Verso\Install\Requirements;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

// The web installer: shows the server checks and the setup form.
class InstallController extends Controller
{
    public function show(Requirements $requirements): Response
    {
        return Inertia::render('install/index', [
            'requirements' => array_map(fn (Requirement $requirement): array => $requirement->toArray(), $requirements->check()),
            'ready' => $requirements->passes(),
            'versoVersion' => (string) config('verso.version'),
            'defaults' => ['site_name' => (string) config('app.name')],
        ]);
    }

    public function store(InstallRequest $request, Requirements $requirements, InstallVerso $installVerso): RedirectResponse
    {
        if (! $requirements->passes()) {
            return back()->withErrors(['requirements' => 'Fix the failed server checks before you install Verso.']);
        }

        $admin = $installVerso->handle($request->installData());

        Auth::login($admin);
        $request->session()->regenerate();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Verso is installed. Welcome!']);

        return redirect()->route('admin.dashboard');
    }
}
