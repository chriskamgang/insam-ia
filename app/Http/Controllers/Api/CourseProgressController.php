<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CourseProgress;
use App\Models\UniteEnseignement;
use App\Services\AcademicAccess;
use Illuminate\Http\Request;

class CourseProgressController extends Controller
{
    private function findCourse(Request $request): UniteEnseignement
    {
        $user = $request->user();
        $query = UniteEnseignement::where('category_id', $user->category_id)
            ->whereIn('semestre', AcademicAccess::semesters($user->niveau));

        if ($request->filled('ue_id')) return $query->findOrFail($request->integer('ue_id'));
        return $query->where('nom', $request->input('title'))->firstOrFail();
    }

    public function store(Request $request)
    {
        $request->validate([
            'ue_id' => 'nullable|integer',
            'title' => 'required_without:ue_id|string|max:255',
            'course_completed' => 'sometimes|boolean',
            'score' => 'nullable|integer|min:0|max:100',
        ]);

        $ue = $this->findCourse($request);
        $progress = CourseProgress::firstOrCreate(
            ['user_id' => $request->user()->id, 'ue_id' => $ue->id],
            ['progress' => 0]
        );
        if ($request->boolean('course_completed')) {
            $progress->update(['progress' => 100, 'completed_at' => now()]);
        }

        return response()->json(['course' => $ue, 'progress' => $progress]);
    }

    public function markCompleted(Request $request)
    {
        $request->validate(['ue_id' => 'nullable|integer', 'title' => 'required_without:ue_id|string|max:255']);
        $ue = $this->findCourse($request);
        $progress = CourseProgress::updateOrCreate(
            ['user_id' => $request->user()->id, 'ue_id' => $ue->id],
            ['progress' => 100, 'completed_at' => now()]
        );
        return response()->json(['course' => $ue, 'progress' => $progress]);
    }

    public function checkCompleted(Request $request)
    {
        $request->validate(['ue_id' => 'nullable|integer', 'title' => 'required_without:ue_id|string|max:255']);
        $ue = $this->findCourse($request);
        $completed = CourseProgress::where('user_id', $request->user()->id)
            ->where('ue_id', $ue->id)->where('progress', 100)->exists();
        return response()->json(['completed' => $completed]);
    }

    public function btsProgression()
    {
        return response()->json(['exams' => []]);
    }

    public function ueProgression(Request $request)
    {
        $user = $request->user();
        $ues = UniteEnseignement::where('category_id', $user->category_id)
            ->whereIn('semestre', AcademicAccess::semesters($user->niveau))
            ->orderBy('semestre')->get();
        $progress = CourseProgress::where('user_id', $user->id)
            ->whereIn('ue_id', $ues->pluck('id'))->pluck('progress', 'ue_id');

        return response()->json(['semesters' => $ues->groupBy('semestre')->map(fn ($group, $semester) => [
            'semestre' => (int) $semester,
            'avg_score' => (int) round($group->avg(fn ($ue) => $progress[$ue->id] ?? 0)),
            'ues' => $group->map(fn ($ue) => ['nom' => $ue->nom, 'score' => $progress[$ue->id] ?? 0])->values(),
        ])->values()]);
    }

    public function revisionQuiz(Request $request)
    {
        return response()->json(['message' => 'Choisissez un cours dans votre parcours pour lancer un quiz.'], 422);
    }
}
