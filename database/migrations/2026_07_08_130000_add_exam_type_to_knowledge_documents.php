<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        // SQLite stocke déjà l'énumération Laravel comme du texte libre.
        if (DB::getDriverName() === 'sqlite') return;
        DB::statement("ALTER TABLE knowledge_documents MODIFY COLUMN type ENUM('pdf', 'text', 'course', 'exam')");
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlite') return;
        DB::statement("ALTER TABLE knowledge_documents MODIFY COLUMN type ENUM('pdf', 'text', 'course')");
    }
};
