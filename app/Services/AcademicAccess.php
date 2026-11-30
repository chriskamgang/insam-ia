<?php

namespace App\Services;

use App\Models\CourseProgress;
use App\Models\Exam;
use App\Models\UniteEnseignement;
use App\Models\User;

class AcademicAccess
{
    public static function cycle(?string $niveau): ?string
    {
        if (!$niveau) return null;
        if (preg_match('/^L|^Licence/i', $niveau)) return 'Licence';
        if (preg_match('/^M|^Master/i', $niveau)) return 'Master';
        if (preg_match('/^HND/i', $niveau)) return 'HND';
        if (preg_match('/^BTS/i', $niveau)) return 'BTS';
        return null;
    }

    public static function level(?string $niveau): int
    {
        $cycle = self::cycle($niveau);
        if ($cycle === 'Licence') return 3;
        if (!$cycle) return 0;
        preg_match('/\d+/', $niveau, $match);
        return max(1, (int) ($match[0] ?? 1));
    }

    public static function semesters(?string $niveau): array
    {
        $cycle = self::cycle($niveau);
        $level = self::level($niveau);
        if (!$cycle || !$level) return [];
        $count = $cycle === 'Master' ? 6 + 2 * $level : 2 * $level;
        return range(1, $count);
    }

    public static function canAccess(User $user, UniteEnseignement $ue): bool
    {
        return $user->category_id === $ue->category_id
            && in_array($ue->semestre, self::semesters($user->niveau), true);
    }

    public static function canAccessExam(User $user, Exam $exam): bool
    {
        if ($user->role === 'admin' || $exam->uploaded_by === $user->id) return true;
        if ($exam->category_id !== $user->category_id) return false;
        $semesters = self::semesters($user->niveau);
        if (!$semesters) return false;

        return ($exam->ue && in_array($exam->ue->semestre, $semesters, true))
            || $exam->unitesEnseignement()->whereIn('semestre', $semesters)->exists();
    }

    public static function previousLevelCompleted(User $user): bool
    {
        $semesters = self::semesters($user->niveau);
        if (!$user->category_id || !$semesters) return false;

        $ueIds = UniteEnseignement::where('category_id', $user->category_id)
            ->whereIn('semestre', $semesters)->pluck('id');
        if ($ueIds->isEmpty()) return false;

        return CourseProgress::where('user_id', $user->id)
            ->whereIn('ue_id', $ueIds)->where('progress', 100)->count() === $ueIds->count();
    }

    public static function canChangeLevel(User $user, string $newNiveau): bool
    {
        if (!$user->niveau || !$user->category_id) return true;
        if (self::cycle($user->niveau) !== self::cycle($newNiveau)) return true;
        if (self::level($newNiveau) <= self::level($user->niveau)) return true;
        if (self::level($newNiveau) !== self::level($user->niveau) + 1) return false;
        return self::previousLevelCompleted($user);
    }
}
