<?php

namespace App\Filament\Resources\UnitesEnseignement\Pages;

use App\Filament\Resources\UnitesEnseignement\UniteEnseignementResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditUniteEnseignement extends EditRecord
{
    protected static string $resource = UniteEnseignementResource::class;
    protected function getHeaderActions(): array { return [DeleteAction::make()]; }
}
