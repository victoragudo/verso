<?php

namespace Database\Seeders;

use App\Models\User;
use App\Verso\Core\Enums\Role;
use Illuminate\Database\Seeder;

// Seeds a demo site: an admin, an author, posts, pages, categories and tags.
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

        $this->call(ContentSeeder::class);
    }
}
