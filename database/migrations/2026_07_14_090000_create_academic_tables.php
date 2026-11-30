<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('unites_enseignement', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->string('filiere')->nullable();
            $table->string('nom');
            $table->string('code')->nullable();
            $table->unsignedTinyInteger('annee');
            $table->unsignedTinyInteger('semestre');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['category_id', 'semestre']);
        });

        Schema::table('knowledge_documents', function (Blueprint $table) {
            $table->foreignId('ue_id')->nullable()->constrained('unites_enseignement')->nullOnDelete();
        });

        Schema::table('exams', function (Blueprint $table) {
            $table->foreignId('ue_id')->nullable()->constrained('unites_enseignement')->nullOnDelete();
        });

        Schema::create('exam_ue', function (Blueprint $table) {
            $table->foreignId('exam_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ue_id')->constrained('unites_enseignement')->cascadeOnDelete();
            $table->primary(['exam_id', 'ue_id']);
        });

        Schema::create('course_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ue_id')->constrained('unites_enseignement')->cascadeOnDelete();
            $table->unsignedTinyInteger('progress')->default(0);
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'ue_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('course_progress');
        Schema::dropIfExists('exam_ue');
        Schema::table('exams', fn (Blueprint $table) => $table->dropConstrainedForeignId('ue_id'));
        Schema::table('knowledge_documents', fn (Blueprint $table) => $table->dropConstrainedForeignId('ue_id'));
        Schema::dropIfExists('unites_enseignement');
    }
};
