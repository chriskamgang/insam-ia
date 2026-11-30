<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CourseProgress;
use App\Models\KnowledgeDocument;
use App\Models\UniteEnseignement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AcademicAccessTest extends TestCase
{
    use RefreshDatabase;

    private function catalogue(): array
    {
        $category = Category::create(['name' => 'Informatique', 'icon' => 'fas fa-code']);
        $ues = collect(range(1, 6))->map(function ($semester) use ($category) {
            $ue = UniteEnseignement::create([
                'category_id' => $category->id,
                'nom' => 'Cours S'.$semester,
                'annee' => (int) ceil($semester / 2),
                'semestre' => $semester,
            ]);
            KnowledgeDocument::create([
                'category_id' => $category->id,
                'ue_id' => $ue->id,
                'title' => 'Document S'.$semester,
                'filename' => 's'.$semester.'.txt',
                'content' => 'Contenu du semestre '.$semester,
                'type' => 'course',
            ]);
            return $ue;
        });

        return [$category, $ues];
    }

    public function test_each_enrolled_level_only_receives_its_semesters(): void
    {
        [$category] = $this->catalogue();

        foreach (['BTS1' => [1, 2], 'BTS2' => [1, 2, 3, 4], 'LICENCE' => [1, 2, 3, 4, 5, 6]] as $niveau => $expected) {
            $user = User::factory()->create(['category_id' => $category->id, 'niveau' => $niveau, 'role' => 'student']);
            Sanctum::actingAs($user);
            $response = $this->getJson('/api/academic/courses')->assertOk();
            $this->assertSame($expected, array_column($response->json('courses'), 'semestre'));
            $this->assertSame($expected, $response->json('semesters'));
        }
    }

    public function test_student_cannot_read_a_document_from_a_locked_semester(): void
    {
        [$category, $ues] = $this->catalogue();
        $user = User::factory()->create(['category_id' => $category->id, 'niveau' => 'BTS1', 'role' => 'student']);
        Sanctum::actingAs($user);

        $this->getJson('/api/academic/documents/'.$ues[0]->knowledgeDocuments()->first()->id)->assertOk();
        $this->getJson('/api/academic/documents/'.$ues[2]->knowledgeDocuments()->first()->id)->assertForbidden();
    }

    public function test_level_one_must_be_completed_before_upgrading_to_level_two(): void
    {
        [$category, $ues] = $this->catalogue();
        $user = User::factory()->create(['category_id' => $category->id, 'niveau' => 'BTS1', 'role' => 'student']);
        Sanctum::actingAs($user);
        $payload = ['cycle' => 'BTS', 'category_id' => $category->id, 'annee' => 2];

        $this->putJson('/api/academic', $payload)->assertForbidden();

        foreach ($ues->take(2) as $ue) {
            CourseProgress::create(['user_id' => $user->id, 'ue_id' => $ue->id, 'progress' => 100, 'completed_at' => now()]);
        }

        $this->putJson('/api/academic', $payload)->assertOk()->assertJsonPath('user.niveau', 'BTS2');
    }
}
