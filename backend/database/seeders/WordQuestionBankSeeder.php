<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Option;
use App\Models\Question;
use DOMDocument;
use DOMXPath;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use ZipArchive;

class WordQuestionBankSeeder extends Seeder
{
    private const DATASETS = [
        [
            'key' => 'health',
            'name' => 'Kesehatan Umum',
            'description' => 'Bank soal Kesehatan Umum dari dokumen Word terbaru.',
            'question_file' => 'SOAL KESEHATAN UMUM LCC.docx',
            'answer_file' => 'KUNCI JAWABAN SOAL KESEHATAN UMUM lCC.docx',
            'question_count' => 20,
            'question_format' => 'fixed_prefixed_options',
            'answer_format' => 'prefixed_letter',
            'header_lines' => 1,
        ],
        [
            'key' => 'ipa',
            'name' => 'IPA',
            'description' => 'Bank soal IPA dari dokumen Word terbaru.',
            'question_file' => 'KATEGORI IPA.docx',
            'answer_file' => 'KUNCI JAWABAN IPA.docx',
            'question_count' => 20,
            'question_format' => 'numbered_prefixed_options',
            'answer_format' => 'numbered_letter',
            'header_lines' => 1,
        ],
        [
            'key' => 'ips',
            'name' => 'IPS',
            'description' => 'Bank soal IPS dari dokumen Word terbaru.',
            'question_file' => 'Soal IPS 20 HECO.docx',
            'answer_file' => 'Kunci Jawaban IPS soal 20 HECO.docx',
            'question_count' => 20,
            'question_format' => 'fixed_plain_options',
            'answer_format' => 'colon_letter',
            'header_lines' => 2,
        ],
    ];

    private const ANSWER_HINT_OVERRIDES = [
        'ips' => [
            5 => 'allow_mismatch',
        ],
    ];

    public function run(): void
    {
        $datasets = $this->loadSeedDatasets();

        $this->truncateQuestionBank();

        Model::withoutEvents(function () use ($datasets) {
            DB::transaction(function () use ($datasets) {
                foreach ($datasets as $dataset) {
                    $category = Category::create([
                        'name' => $dataset['name'],
                        'description' => $dataset['description'],
                    ]);

                    foreach ($dataset['questions'] as $questionPayload) {
                        $question = Question::create([
                            'category_id' => $category->id,
                            'question_text' => $questionPayload['question_text'],
                            'points' => 1,
                        ]);

                        $options = [];
                        foreach ($questionPayload['options'] as $optionIndex => $optionText) {
                            $options[] = [
                                'question_id' => $question->id,
                                'option_text' => $optionText,
                                'is_correct' => $optionIndex === $questionPayload['correct_index'],
                                'created_at' => now(),
                                'updated_at' => now(),
                            ];
                        }

                        Option::insert($options);
                    }
                }
            });
        });

        $this->command?->info('Seeder Word berhasil dijalankan.');
        foreach ($datasets as $dataset) {
            $this->command?->info("- {$dataset['name']}: " . count($dataset['questions']) . ' soal');
        }
    }

    private function loadSeedDatasets(): array
    {
        if ($this->hasAllWordDocuments()) {
            try {
                return $this->parseWordDatasets();
            } catch (\Throwable $e) {
                $this->command?->warn('Dokumen Word terdeteksi tetapi tidak dapat diparse langsung, fallback ke data seed statis: ' . $e->getMessage());
            }
        }

        $dataFile = database_path('seeders/data/question_bank.php');
        if (!is_file($dataFile)) {
            throw new RuntimeException('File data seed statis tidak ditemukan.');
        }

        $datasets = require $dataFile;
        if (!is_array($datasets) || empty($datasets)) {
            throw new RuntimeException('File data seed statis kosong atau tidak valid.');
        }

        return array_map(function (array $dataset): array {
            $questions = array_map(function (array $question, int $index) use ($dataset): array {
                $options = array_values(array_map(
                    fn ($option) => $this->normalizeText((string) $option),
                    $question['options'] ?? []
                ));

                if (count($options) !== 5) {
                    throw new RuntimeException(
                        "Data statis kategori {$dataset['name']} soal nomor " . ($index + 1) . ' tidak memiliki 5 opsi.'
                    );
                }

                $correctIndex = $question['correct_index'] ?? null;
                if (!is_int($correctIndex) && !ctype_digit((string) $correctIndex)) {
                    throw new RuntimeException(
                        "Data statis kategori {$dataset['name']} soal nomor " . ($index + 1) . ' tidak memiliki kunci jawaban valid.'
                    );
                }

                $correctIndex = (int) $correctIndex;
                if ($correctIndex < 0 || $correctIndex > 4) {
                    throw new RuntimeException(
                        "Data statis kategori {$dataset['name']} soal nomor " . ($index + 1) . ' memiliki indeks kunci di luar rentang.'
                    );
                }

                return [
                    'question_text' => $this->normalizeText((string) ($question['question_text'] ?? '')),
                    'options' => $options,
                    'correct_index' => $correctIndex,
                ];
            }, $dataset['questions'] ?? [], array_keys($dataset['questions'] ?? []));

            return [
                'key' => $dataset['key'] ?? strtolower(str_replace(' ', '_', $dataset['name'] ?? '')),
                'name' => $dataset['name'],
                'description' => $dataset['description'] ?? null,
                'questions' => $questions,
            ];
        }, $datasets);
    }

    private function hasAllWordDocuments(): bool
    {
        foreach (self::DATASETS as $dataset) {
            try {
                $this->resolveRootDocumentPath($dataset['question_file']);
                $this->resolveRootDocumentPath($dataset['answer_file']);
            } catch (\Throwable) {
                return false;
            }
        }

        return true;
    }

    private function parseWordDatasets(): array
    {
        $parsed = [];

        foreach (self::DATASETS as $dataset) {
            $questionPath = $this->resolveRootDocumentPath($dataset['question_file']);
            $answerPath = $this->resolveRootDocumentPath($dataset['answer_file']);

            $questions = $this->parseQuestions(
                $this->readDocxParagraphs($questionPath),
                $dataset
            );

            $answers = $this->parseAnswers(
                $this->readDocxParagraphs($answerPath),
                $dataset
            );

            if (count($questions) !== $dataset['question_count']) {
                throw new RuntimeException(
                    "Kategori {$dataset['name']} terbaca " . count($questions) .
                    " soal, seharusnya {$dataset['question_count']}."
                );
            }

            if (count($answers) !== $dataset['question_count']) {
                throw new RuntimeException(
                    "Kunci jawaban kategori {$dataset['name']} terbaca " . count($answers) .
                    " butir, seharusnya {$dataset['question_count']}."
                );
            }

            foreach ($questions as $index => &$question) {
                if (count($question['options']) !== 5) {
                    throw new RuntimeException(
                        "Kategori {$dataset['name']} soal nomor " . ($index + 1) . ' tidak memiliki tepat 5 opsi.'
                    );
                }

                $question['correct_index'] = $answers[$index]['index'];
                $this->validateAnswerHint($dataset, $index + 1, $question['options'], $answers[$index]);
            }
            unset($question);

            $parsed[] = [
                'key' => $dataset['key'],
                'name' => $dataset['name'],
                'description' => $dataset['description'],
                'questions' => $questions,
            ];
        }

        return $parsed;
    }

    private function parseQuestions(array $paragraphs, array $dataset): array
    {
        return match ($dataset['question_format']) {
            'fixed_prefixed_options' => $this->parseFixedQuestions(
                array_slice($paragraphs, $dataset['header_lines']),
                $dataset['question_count'],
                true
            ),
            'fixed_plain_options' => $this->parseFixedQuestions(
                array_slice($paragraphs, $dataset['header_lines']),
                $dataset['question_count'],
                false
            ),
            'numbered_prefixed_options' => $this->parseNumberedQuestions(
                array_slice($paragraphs, $dataset['header_lines'])
            ),
            default => throw new RuntimeException("Format soal {$dataset['question_format']} tidak didukung."),
        };
    }

    private function parseAnswers(array $paragraphs, array $dataset): array
    {
        $lines = array_slice($paragraphs, $dataset['header_lines']);

        return match ($dataset['answer_format']) {
            'prefixed_letter' => $this->parseLetterAnswers($lines, '/^([A-E])\.\s*(.+)$/u'),
            'numbered_letter' => $this->parseLetterAnswers($lines, '/^\d+\.\s*([A-E])\.?\s*(.*)$/u'),
            'colon_letter' => $this->parseLetterAnswers($lines, '/^([A-E])\s*:\s*(.+)$/u'),
            default => throw new RuntimeException("Format kunci {$dataset['answer_format']} tidak didukung."),
        };
    }

    private function parseFixedQuestions(array $lines, int $questionCount, bool $stripOptionPrefix): array
    {
        $expectedLineCount = $questionCount * 6;
        if (count($lines) !== $expectedLineCount) {
            throw new RuntimeException(
                "Struktur dokumen tidak konsisten. Ditemukan " . count($lines) .
                " baris konten, seharusnya {$expectedLineCount}."
            );
        }

        $questions = [];
        foreach (array_chunk($lines, 6) as $chunk) {
            $options = array_slice($chunk, 1, 5);
            if ($stripOptionPrefix) {
                $options = array_map([$this, 'stripOptionPrefix'], $options);
            }

            $questions[] = [
                'question_text' => $this->normalizeText($chunk[0]),
                'options' => array_map([$this, 'normalizeText'], $options),
            ];
        }

        return $questions;
    }

    private function parseNumberedQuestions(array $lines): array
    {
        $questions = [];
        $currentQuestion = null;
        $currentOptions = [];

        foreach ($lines as $line) {
            if (preg_match('/^\d+\.\s*(.+)$/u', $line, $matches)) {
                if ($currentQuestion !== null) {
                    $questions[] = [
                        'question_text' => $this->normalizeText($currentQuestion),
                        'options' => array_map([$this, 'normalizeText'], $currentOptions),
                    ];
                }

                $currentQuestion = $matches[1];
                $currentOptions = [];
                continue;
            }

            if (preg_match('/^[A-E]\.\s*(.+)$/u', $line, $matches)) {
                $currentOptions[] = $matches[1];
                continue;
            }

            if ($currentQuestion === null) {
                continue;
            }

            if (!empty($currentOptions)) {
                $last = array_key_last($currentOptions);
                $currentOptions[$last] = $currentOptions[$last] . ' ' . $line;
                continue;
            }

            $currentQuestion .= ' ' . $line;
        }

        if ($currentQuestion !== null) {
            $questions[] = [
                'question_text' => $this->normalizeText($currentQuestion),
                'options' => array_map([$this, 'normalizeText'], $currentOptions),
            ];
        }

        return $questions;
    }

    private function parseLetterAnswers(array $lines, string $pattern): array
    {
        $answers = [];

        foreach ($lines as $line) {
            if (!preg_match($pattern, $line, $matches)) {
                continue;
            }

            $answers[] = [
                'index' => $this->answerLetterToIndex($matches[1]),
                'hint' => isset($matches[2]) ? $this->normalizeText($matches[2]) : null,
            ];
        }

        return $answers;
    }

    private function validateAnswerHint(array $dataset, int $questionNumber, array $options, array $answer): void
    {
        $hint = $answer['hint'] ?? null;
        if ($hint === null || $hint === '') {
            return;
        }

        $selectedOption = $options[$answer['index']] ?? null;
        if ($selectedOption === null) {
            throw new RuntimeException("Kunci jawaban kategori {$dataset['name']} soal nomor {$questionNumber} menunjuk opsi yang tidak ada.");
        }

        if (
            isset(self::ANSWER_HINT_OVERRIDES[$dataset['key']][$questionNumber]) &&
            self::ANSWER_HINT_OVERRIDES[$dataset['key']][$questionNumber] === 'allow_mismatch'
        ) {
            return;
        }

        $normalizedOption = $this->normalizeForMatching($selectedOption);
        $normalizedHint = $this->normalizeForMatching($hint);

        if ($normalizedOption === $normalizedHint) {
            return;
        }

        if (str_contains($normalizedOption, $normalizedHint) || str_contains($normalizedHint, $normalizedOption)) {
            return;
        }

        $distance = levenshtein($normalizedOption, $normalizedHint);
        $maxDistance = max(2, (int) floor(max(strlen($normalizedOption), strlen($normalizedHint)) * 0.2));
        if ($distance <= $maxDistance) {
            return;
        }

        throw new RuntimeException(
            "Kunci jawaban kategori {$dataset['name']} soal nomor {$questionNumber} tidak cocok dengan opsi yang dipilih."
        );
    }

    private function truncateQuestionBank(): void
    {
        Schema::disableForeignKeyConstraints();
        DB::table('options')->truncate();
        DB::table('questions')->truncate();
        DB::table('categories')->truncate();
        Schema::enableForeignKeyConstraints();
    }

    private function resolveRootDocumentPath(string $filename): string
    {
        $candidates = [];

        $configuredPath = trim((string) env('WORD_QUESTION_DOCS_PATH', ''));
        if ($configuredPath !== '') {
            $candidates[] = rtrim($configuredPath, DIRECTORY_SEPARATOR . '/\\') . DIRECTORY_SEPARATOR . $filename;
        }

        $candidates[] = dirname(base_path()) . DIRECTORY_SEPARATOR . $filename;
        $candidates[] = base_path($filename);

        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                return $candidate;
            }
        }

        throw new RuntimeException("File dokumen tidak ditemukan: {$filename}");
    }

    private function readDocxParagraphs(string $path): array
    {
        if (!class_exists(ZipArchive::class)) {
            throw new RuntimeException('PHP extension zip belum aktif. Seeder Word membutuhkan ekstensi zip untuk membaca file .docx.');
        }

        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException("Gagal membuka dokumen Word: {$path}");
        }

        $xml = $zip->getFromName('word/document.xml');
        $zip->close();

        if ($xml === false) {
            throw new RuntimeException("Isi dokumen Word tidak dapat dibaca: {$path}");
        }

        $document = new DOMDocument();
        $document->loadXML($xml);

        $xpath = new DOMXPath($document);
        $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

        $paragraphs = [];
        foreach ($xpath->query('//w:p') as $paragraphNode) {
            $texts = [];
            foreach ($xpath->query('.//w:t', $paragraphNode) as $textNode) {
                $texts[] = $textNode->nodeValue;
            }

            $line = $this->normalizeText(implode('', $texts));
            if ($line !== '') {
                $paragraphs[] = $line;
            }
        }

        return $paragraphs;
    }

    private function stripOptionPrefix(string $line): string
    {
        return preg_replace('/^[A-Ea-e]\.\s*/u', '', $line) ?? $line;
    }

    private function answerLetterToIndex(string $letter): int
    {
        return match (strtoupper(trim($letter))) {
            'A' => 0,
            'B' => 1,
            'C' => 2,
            'D' => 3,
            'E' => 4,
            default => throw new RuntimeException("Huruf jawaban tidak valid: {$letter}"),
        };
    }

    private function normalizeText(string $text): string
    {
        $text = str_replace(["\r", "\n", "\t"], ' ', $text);
        $text = preg_replace('/\s+/u', ' ', $text);
        return trim((string) $text);
    }

    private function normalizeForMatching(string $text): string
    {
        $text = mb_strtolower($this->normalizeText($text));
        return (string) preg_replace('/[^a-z0-9]+/iu', '', $text);
    }
}
