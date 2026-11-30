<?php

namespace App\Filament\Resources\UnitesEnseignement;

use App\Filament\Resources\UnitesEnseignement\Pages\CreateUniteEnseignement;
use App\Filament\Resources\UnitesEnseignement\Pages\EditUniteEnseignement;
use App\Filament\Resources\UnitesEnseignement\Pages\ListUnitesEnseignement;
use App\Models\UniteEnseignement;
use BackedEnum;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Filament\Actions\EditAction;

class UniteEnseignementResource extends Resource
{
    protected static ?string $model = UniteEnseignement::class;
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedRectangleStack;
    protected static ?string $modelLabel = 'Unité d’enseignement';
    protected static ?string $pluralModelLabel = 'Unités d’enseignement';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('category_id')->relationship('category', 'name')->label('Spécialité')->required()->searchable()->preload(),
            TextInput::make('nom')->label('Nom du cours')->required(),
            TextInput::make('code')->label('Code'),
            TextInput::make('filiere')->label('Filière'),
            Select::make('annee')->options([1 => 'Niveau 1', 2 => 'Niveau 2', 3 => 'Niveau 3', 4 => 'Master 1', 5 => 'Master 2'])->required(),
            Select::make('semestre')->options(array_combine(range(1, 10), array_map(fn ($n) => 'Semestre '.$n, range(1, 10))))->required(),
            TextInput::make('sort_order')->label('Ordre')->numeric()->default(0)->required(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table->columns([
            TextColumn::make('nom')->label('Cours')->searchable(),
            TextColumn::make('category.name')->label('Spécialité')->searchable(),
            TextColumn::make('annee')->label('Niveau')->sortable(),
            TextColumn::make('semestre')->label('Semestre')->sortable(),
            TextColumn::make('code')->label('Code'),
        ])->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListUnitesEnseignement::route('/'),
            'create' => CreateUniteEnseignement::route('/create'),
            'edit' => EditUniteEnseignement::route('/{record}/edit'),
        ];
    }
}
