<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourseProgress extends Model
{
    protected $table = 'course_progress';
    protected $fillable = ['user_id', 'ue_id', 'progress', 'completed_at'];
    protected function casts(): array { return ['completed_at' => 'datetime', 'progress' => 'integer']; }
}
