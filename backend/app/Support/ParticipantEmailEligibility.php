<?php

namespace App\Support;

class ParticipantEmailEligibility
{
    private const PLACEHOLDER_DOMAINS = [
        'dummy.com',
        'example.com',
        'example.org',
        'example.net',
        'test.com',
        'localhost',
        'mailinator.com',
        'guerrillamail.com',
        'yopmail.com',
        'temp-mail.org',
        '10minutemail.com',
    ];

    private const PLACEHOLDER_SUFFIXES = [
        '.example',
        '.invalid',
        '.local',
        '.test',
    ];

    public static function assess(?string $email, bool $checkDns = true): array
    {
        $normalized = strtolower(trim((string) $email));

        if ($normalized === '') {
            return self::fail('missing', 'Alamat email peserta belum diisi.');
        }

        if (!filter_var($normalized, FILTER_VALIDATE_EMAIL)) {
            return self::fail('format', 'Format email peserta tidak valid.');
        }

        $domain = substr(strrchr($normalized, '@') ?: '', 1);

        if ($domain === '') {
            return self::fail('domain_missing', 'Domain email peserta tidak valid.');
        }

        if (self::isPlaceholderDomain($domain)) {
            return self::fail('placeholder_domain', 'Domain email peserta bersifat placeholder atau sementara.');
        }

        if ($checkDns && !self::hasDnsRecord($domain)) {
            return self::fail('dns_missing', 'Domain email peserta tidak memiliki DNS email yang dapat dijangkau.');
        }

        return [
            'deliverable' => true,
            'email' => $normalized,
            'domain' => $domain,
            'code' => null,
            'reason' => null,
        ];
    }

    public static function isAllowedForRegistration(?string $email): bool
    {
        return self::assess($email, true)['deliverable'] ?? false;
    }

    public static function failureReason(?string $email, bool $checkDns = true): ?string
    {
        $assessment = self::assess($email, $checkDns);

        return $assessment['reason'] ?? null;
    }

    private static function fail(string $code, string $reason): array
    {
        return [
            'deliverable' => false,
            'email' => null,
            'domain' => null,
            'code' => $code,
            'reason' => $reason,
        ];
    }

    private static function isPlaceholderDomain(string $domain): bool
    {
        if (in_array($domain, self::PLACEHOLDER_DOMAINS, true)) {
            return true;
        }

        foreach (self::PLACEHOLDER_SUFFIXES as $suffix) {
            if (str_ends_with($domain, $suffix)) {
                return true;
            }
        }

        return false;
    }

    private static function hasDnsRecord(string $domain): bool
    {
        if (!function_exists('checkdnsrr')) {
            return true;
        }

        return checkdnsrr($domain, 'MX')
            || checkdnsrr($domain, 'A')
            || checkdnsrr($domain, 'AAAA');
    }
}
