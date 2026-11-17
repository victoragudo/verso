<?php

namespace App\Verso\Fields\Enums;

// Every kind of custom field a field group can hold.
enum FieldType: string
{
    case Text = 'text';
    case Textarea = 'textarea';
    case RichText = 'rich_text';
    case Number = 'number';
    case Email = 'email';
    case Url = 'url';
    case Select = 'select';
    case MultiSelect = 'multi_select';
    case Checkbox = 'checkbox';
    case Radio = 'radio';
    case Toggle = 'toggle';
    case Date = 'date';
    case DateTime = 'date_time';
    case Color = 'color';
    case Image = 'image';
    case File = 'file';
    case Gallery = 'gallery';
    case EntryRelation = 'entry_relation';
    case TermRelation = 'term_relation';
    case UserRelation = 'user_relation';
    case Repeater = 'repeater';
    case Group = 'group';

    public function label(): string
    {
        return match ($this) {
            self::Text => 'Text',
            self::Textarea => 'Text area',
            self::RichText => 'Rich text',
            self::Number => 'Number',
            self::Email => 'Email',
            self::Url => 'URL',
            self::Select => 'Select',
            self::MultiSelect => 'Multi select',
            self::Checkbox => 'Checkboxes',
            self::Radio => 'Radio buttons',
            self::Toggle => 'Toggle',
            self::Date => 'Date',
            self::DateTime => 'Date and time',
            self::Color => 'Color',
            self::Image => 'Image',
            self::File => 'File',
            self::Gallery => 'Gallery',
            self::EntryRelation => 'Entry relation',
            self::TermRelation => 'Term relation',
            self::UserRelation => 'User relation',
            self::Repeater => 'Repeater',
            self::Group => 'Group',
        };
    }

    // Types that pick from a list of options.
    public function hasOptions(): bool
    {
        return in_array($this, [self::Select, self::MultiSelect, self::Checkbox, self::Radio], true);
    }

    // Types whose value is a list of picked options.
    public function picksMany(): bool
    {
        return $this === self::MultiSelect || $this === self::Checkbox;
    }

    // Types that hold nested fields.
    public function hasSubFields(): bool
    {
        return $this === self::Repeater || $this === self::Group;
    }

    // Types that point to other records and may hold one or many of them.
    public function isRelation(): bool
    {
        return in_array($this, [self::EntryRelation, self::TermRelation, self::UserRelation], true);
    }

    // Types with a max length for their text.
    public function hasMaxLength(): bool
    {
        return in_array($this, [self::Text, self::Textarea, self::RichText, self::Email, self::Url], true);
    }

    /**
     * Shape sent to the admin builder.
     *
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(fn (self $type): array => ['value' => $type->value, 'label' => $type->label()], self::cases());
    }
}
