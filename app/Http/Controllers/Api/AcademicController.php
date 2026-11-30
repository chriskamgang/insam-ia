<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CourseProgress;
use App\Models\Exam;
use App\Models\KnowledgeDocument;
use App\Models\RevisionCard;
use App\Models\QuizResult;
use App\Models\UniteEnseignement;
use App\Services\AcademicAccess;
use Illuminate\Http\Request;

class AcademicController extends Controller
{
    public function options()
    {
        $filieres = Category::with('filiere:id,name')->orderBy('sort_order')->orderBy('name')->get()
            ->groupBy(fn (Category $category) => $category->filiere?->name ?? $category->name)
            ->map(fn ($categories, $name) => [
                'name' => $name,
                'specialites' => $categories->map(fn (Category $category) => [
                    'id' => $category->id, 'name' => $category->name,
                ])->values(),
            ])->values();

        return response()->json(['filieres' => $filieres]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'cycle' => 'required|in:BTS,HND,Licence,Master',
            'category_id' => 'required|exists:categories,id',
            'annee' => 'required|integer|min:1|max:3',
        ]);

        $cycle = $data['cycle'];
        $year = $cycle === 'Licence' ? 3 : (int) $data['annee'];
        if (($cycle === 'Master' && $year > 2) || (in_array($cycle, ['BTS', 'HND'], true) && $year > 3)) {
            return response()->json(['message' => 'Niveau invalide pour ce cycle.'], 422);
        }
        $niveau = match ($cycle) {
            'Licence' => 'L3',
            'Master' => 'M'.$year,
            default => $cycle.$year,
        };

        $user = $request->user();
        if (!AcademicAccess::canChangeLevel($user, $niveau)) {
            return response()->json(['message' => 'Terminez les cours du niveau actuel avant de passer au niveau suivant.'], 403);
        }

        $category = Category::findOrFail($data['category_id']);
        $user->update([
            'category_id' => $category->id,
            'filiere' => $category->name,
            'niveau' => $niveau,
        ]);

        return response()->json(['user' => $user->load('category:id,name,icon'), 'semesters' => AcademicAccess::semesters($niveau)]);
    }

    private function accessibleUes(Request $request)
    {
        $user = $request->user();
        $semesters = AcademicAccess::semesters($user->niveau);
        if (!$user->category_id || !$semesters) return collect();

        return UniteEnseignement::where('category_id', $user->category_id)
            ->whereIn('semestre', $semesters)
            ->with('knowledgeDocuments:id,ue_id,title,type,filename,content')
            ->orderBy('semestre')->orderBy('sort_order')->orderBy('nom')->get();
    }

    public function courses(Request $request)
    {
        $ues = $this->accessibleUes($request);
        $progress = CourseProgress::where('user_id', $request->user()->id)
            ->whereIn('ue_id', $ues->pluck('id'))->pluck('progress', 'ue_id');

        $courses = $ues->map(function ($ue) use ($progress) {
            $doc = $ue->knowledgeDocuments->first();
            return [
                'id' => $ue->id, 'nom' => $ue->nom, 'code' => $ue->code,
                'annee' => $ue->annee, 'semestre' => $ue->semestre,
                'progress' => (int) ($progress[$ue->id] ?? 0),
                'document_id' => $doc?->id,
                'documents' => $ue->knowledgeDocuments->count(),
                'chapters' => $doc ? preg_match_all('/^#{1,3}\s+/m', $doc->content ?? '') : 0,
                'types' => $ue->knowledgeDocuments->pluck('type')->unique()->values(),
            ];
        });

        return response()->json([
            'courses' => $courses,
            'global' => $courses->count() ? (int) round($courses->avg('progress')) : 0,
            'max_level' => $ues->count() ? (int) ceil($ues->max('semestre') / 2) : AcademicAccess::level($request->user()->niveau),
            'semesters' => AcademicAccess::semesters($request->user()->niveau),
        ]);
    }

    public function progression(Request $request)
    {
        $courses = $this->courses($request)->getData(true)['courses'];
        $total = count($courses);
        $done = count(array_filter($courses, fn ($c) => $c['progress'] === 100));
        $global = $total ? (int) round(array_sum(array_column($courses, 'progress')) / $total) : 0;
        $next = collect($courses)->first(fn ($c) => $c['progress'] < 100 && $c['document_id']);
        $user = $request->user();
        $quizResults = QuizResult::where('user_id', $user->id)->get();
        $quizCount = $quizResults->count();
        $quizCorrect = $quizResults->sum('score');
        $quizQuestions = $quizResults->sum('total');
        $quizPercent = $quizQuestions ? (int) round($quizCorrect / $quizQuestions * 100) : 0;

        return response()->json([
            'global' => $global,
            'level' => $user->niveau ?: 'Non défini',
            'message' => $done.' cours terminés sur '.$total.'.',
            'cours' => ['pct' => $global, 'done' => $done, 'total' => $total],
            'exercices' => ['pct' => 0, 'done' => 0, 'total' => 0],
            'quiz' => ['pct' => $quizPercent, 'done' => $quizCount, 'total' => $quizCount],
            'recap' => ['cours_termines' => $done, 'exercices_reussis' => 0, 'score_moyen' => $quizPercent],
            'details' => collect($courses)->map(fn ($c) => ['title' => $c['nom'], 'sub' => 'Semestre '.$c['semestre'], 'pct' => $c['progress'], 'done' => $c['progress'] === 100, 'at' => null]),
            'evolution' => [['pct' => null], ['pct' => null], ['pct' => null], ['pct' => null]],
            'time_seconds' => 0,
            'next' => $next ? ['title' => $next['nom'], 'document_id' => $next['document_id']] : null,
            'appreciation' => $total ? ($global >= 75 ? 'Très belle progression !' : 'Continuez vos cours à votre rythme.') : 'Vos cours apparaîtront dès que votre programme sera disponible.',
        ]);
    }

    public function library(Request $request)
    {
        $ueIds = $this->accessibleUes($request)->pluck('id');
        $tab = $request->query('tab', 'tous');
        $items = collect();

        if (in_array($tab, ['tous', 'cours'], true)) {
            $items = $items->concat(KnowledgeDocument::with('ue:id,nom')->whereIn('ue_id', $ueIds)->get()->map(fn ($d) => [
                'id' => $d->id, 'kind' => 'cours', 'title' => $d->title, 'sub' => $d->ue?->nom ?? 'Cours',
                'size' => 0, 'file_path' => null,
            ]));
        }

        if (in_array($tab, ['tous', 'epreuves'], true)) {
            $items = $items->concat(Exam::where(fn ($q) => $q->whereIn('ue_id', $ueIds)
                ->orWhereHas('unitesEnseignement', fn ($ue) => $ue->whereIn('unites_enseignement.id', $ueIds)))->get()->map(fn ($e) => [
                'id' => $e->id, 'kind' => 'epreuve', 'title' => $e->title, 'sub' => $e->matiere ?? 'Épreuve',
                'size' => 0, 'file_path' => $e->file_path,
            ]));
        }

        if (in_array($tab, ['tous', 'fiches'], true)) {
            $items = $items->concat(RevisionCard::where('user_id', $request->user()->id)
                ->where('status', 'completed')->latest()->get()->map(fn ($card) => [
                    'id' => $card->id, 'kind' => 'fiche', 'title' => $card->title,
                    'sub' => $card->source ?: 'Fiche de révision', 'size' => 0, 'file_path' => null,
                ]));
        }

        return response()->json(['items' => $items->values()]);
    }

    public function sujets(Request $request)
    {
        $ueIds = $this->accessibleUes($request)->pluck('id');
        $query = Exam::where(fn ($builder) => $builder->whereIn('ue_id', $ueIds)
            ->orWhereHas('unitesEnseignement', fn ($ue) => $ue->whereIn('unites_enseignement.id', $ueIds)));
        if ($request->filled('q')) {
            $q = $request->string('q');
            $query->where(fn ($builder) => $builder->where('title', 'like', "%{$q}%")->orWhere('matiere', 'like', "%{$q}%"));
        }
        return response()->json(['sujets' => $query->latest()->get()]);
    }

    public function document(Request $request, KnowledgeDocument $document)
    {
        $ue = $document->ue;
        abort_unless($ue && AcademicAccess::canAccess($request->user(), $ue), 403);
        return response()->json(['document' => $document]);
    }
}
