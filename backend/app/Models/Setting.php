<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\LogsActivity;

class Setting extends Model
{
    use LogsActivity;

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

    public static function autoSetValue($key, $value)
    {
        $type = 'string';
        
        if ($value === 'true' || $value === 'false' || $value === true || $value === false || $value === '1' || $value === '0') {
            $type = 'boolean';
            $value = filter_var($value, FILTER_VALIDATE_BOOLEAN) ? '1' : '0';
        } elseif (is_numeric($value) && !is_string($value)) {
            $type = 'integer';
        } elseif (is_array($value)) {
            $type = 'json';
        }
        
        return self::setValue($key, $value, $type);
    }
}
