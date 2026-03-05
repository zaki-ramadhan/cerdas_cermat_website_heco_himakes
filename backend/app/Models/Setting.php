<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['key', 'value', 'type'];

    public static function getValue($key, $default = null)
    {
        $setting = self::where('key', $key)->first();
        if (!$setting) return $default;

        return match ($setting->type) {
            'boolean' => filter_var($setting->value, FILTER_VALIDATE_BOOLEAN),
            'integer' => (int) $setting->value,
            'json'    => json_decode($setting->value, true),
            default   => $setting->value,
        };
    }

    public static function setValue($key, $value, $type = 'string')
    {
        $val = ($type === 'json') ? json_encode($value) : (string) $value;
        return self::updateOrCreate(['key' => $key], ['value' => $val, 'type' => $type]);
    }

    /**
     * Set value with automatic type detection.
     */
    public static function autoSetValue($key, $value)
    {
        $type = 'string';
        if (is_bool($value)) $type = 'boolean';
        elseif (is_numeric($value) && !is_string($value)) $type = 'integer';
        elseif (is_array($value)) $type = 'json';
        
        return self::setValue($key, $value, $type);
    }
}
