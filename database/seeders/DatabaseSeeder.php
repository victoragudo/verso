<?php

namespace Database\Seeders;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use Illuminate\Database\Seeder;

// Seeds a demo site: users, plugins, photos, posts, pages, terms, menus, comments and plugin demo content.
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::factory()->admin()->create([
            'name' => 'Verso Admin',
            'email' => 'admin@verso.test',
        ]);

        User::factory()->role(Role::Author)->create([
            'name' => 'Clara Montes',
            'email' => 'clara@verso.test',
        ]);

        $this->call([PluginSeeder::class, MediaSeeder::class, ContentSeeder::class, MenuSeeder::class, CommentSeeder::class, PluginDemoSeeder::class]);
    }
}
