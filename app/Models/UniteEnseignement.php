<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UniteEnseignement extends Model
{
    protected $table = 'unites_enseignement';

    protected $fillable = ['category_id', 'filiere', 'nom', 'code', 'annee', 'semestre', 'sort_order'];

    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
    public function knowledgeDocuments(): HasMany { return $this->hasMany(KnowledgeDocument::class, 'ue_id'); }
    public function progress(): HasMany { return $this->hasMany(CourseProgress::class, 'ue_id'); }
}
