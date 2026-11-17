<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

// Seeds a demo site: the admin, plugins, photos, writers, posts, pages, terms, menus, comments, plugin demo content and the demo theme.
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::factory()->admin()->create([
            'name' => 'Verso Admin',
            'email' => 'admin@verso.test',
        ]);

        $this->call([PluginSeeder::class, MediaSeeder::class, ContentSeeder::class, MenuSeeder::class, CommentSeeder::class, PluginDemoSeeder::class, DemoThemeSeeder::class]);
    }
}
