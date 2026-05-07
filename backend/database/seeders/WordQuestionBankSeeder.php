<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Eloquent\Model;
use App\Models\Option;
use App\Models\Question;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use ZipArchive;

class WordQuestionBankSeeder extends Seeder
{
    private const EXPECTED_QUESTION_COUNT = 60;

    private const DATASETS = [
        [
            'key' => 'health',
            'category' => 'Kesehatan Umum',
            'description' => 'Bank soal kesehatan umum dari dokumen Word.',
            'question_file' => 'SOAL KESEHATAN UMUM.docx',
            'answer_file' => 'KUNCI JAWABAN KESEHATAN UMUM.docx',
            'question_parser' => 'parseHealthQuestionDocument',
            'answer_parser' => 'parseNumberedAnswerDocument',
        ],
        [
            'key' => 'ipa',
            'category' => 'IPA',
            'description' => 'Bank soal IPA campuran dari dokumen Word.',
            'question_file' => 'SOAL HECO IPA 60 SOAL CAMPURAN IPA.docx',
            'answer_file' => 'KUNCI JAWABAN SOAL IPA FIXBGT.docx',
            'question_parser' => 'parseIpaQuestionDocument',
            'answer_parser' => 'parseBareAnswerDocument',
        ],
        [
            'key' => 'ips',
            'category' => 'IPS',
            'description' => 'Bank soal IPS dari dokumen Word.',
            'question_file' => 'SOAL IPS.docx',
            'answer_file' => 'KUNCI JAWABAN SOAL IPS.docx',
            'question_parser' => 'parseIpsQuestionDocument',
            'answer_parser' => 'parseIpsAnswerDocument',
        ],
    ];

    public function run(): void
    {
        $validDatasets = $this->loadSeedDatasets();

        Model::withoutEvents(function () use ($validDatasets) {
            DB::transaction(function () use ($validDatasets) {
                $this->truncateQuestionBank();

                foreach ($validDatasets as $dataset) {
                    $category = Category::create([
                        'name' => $dataset['category'],
                        'description' => $dataset['description'],
                    ]);

                    foreach ($dataset['questions'] as $index => $questionPayload) {
                        $question = Question::create([
                            'category_id' => $category->id,
                            'question_text' => $questionPayload['question_text'],
                            'points' => 1,
                        ]);

                        $correctIndex = $questionPayload['correct_index'] ?? $dataset['answers'][$index] ?? null;
                        if (!is_int($correctIndex)) {
                            throw new RuntimeException("Kunci jawaban soal nomor " . ($index + 1) . " pada kategori {$dataset['category']} tidak valid.");
                        }

                        $options = [];

                        foreach ($questionPayload['options'] as $optionIndex => $optionText) {
                            $options[] = [
                                'question_id' => $question->id,
                                'option_text' => $optionText,
                                'is_correct' => $optionIndex === $correctIndex,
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
        foreach ($validDatasets as $dataset) {
            $this->command?->info("- {$dataset['category']}: " . count($dataset['questions']) . ' soal');
        }
    }

    private function loadSeedDatasets(): array
    {
        $dataFile = database_path('seeders/data/question_bank.php');
        if (is_file($dataFile)) {
            $datasets = require $dataFile;
            if (!is_array($datasets) || empty($datasets)) {
                throw new RuntimeException('File data seed soal statis kosong atau tidak valid.');
            }

            return array_map(function (array $dataset): array {
                return [
                    'category' => $dataset['name'],
                    'description' => $dataset['description'] ?? null,
                    'questions' => $dataset['questions'] ?? [],
                    'answers' => $dataset['answers'] ?? [],
                ];
            }, $datasets);
        }

        $mode = strtolower((string) env('WORD_QUESTION_SEED_MODE', 'strict'));
        $allowPartial = $mode === 'partial';

        $validDatasets = [];
        $invalidDatasets = [];

        foreach (self::DATASETS as $dataset) {
            try {
                $validDatasets[] = $this->parseDataset($dataset);
            } catch (\Throwable $e) {
                $invalidDatasets[] = [
                    'key' => $dataset['key'],
                    'category' => $dataset['category'],
                    'reason' => $e->getMessage(),
                ];
            }
        }

        if (!empty($invalidDatasets)) {
            $this->command?->warn('Beberapa dokumen Word belum valid:');
            foreach ($invalidDatasets as $invalid) {
                $this->command?->warn("- {$invalid['category']}: {$invalid['reason']}");
            }
        }

        if (empty($validDatasets)) {
            throw new RuntimeException('Tidak ada dataset Word yang valid untuk diimpor.');
        }

        if (!$allowPartial && !empty($invalidDatasets)) {
            throw new RuntimeException(
                'Seeder dibatalkan karena ada dokumen yang belum valid. ' .
                'Perbaiki file Word terlebih dahulu atau jalankan dengan WORD_QUESTION_SEED_MODE=partial untuk hanya mengimpor dataset yang valid.'
            );
        }

        if (!empty($invalidDatasets) && $allowPartial) {
            $this->command?->warn('Mode partial aktif: dataset invalid dilewati.');
        }

        return $validDatasets;
    }

    private function parseDataset(array $dataset): array
    {
        $questionPath = $this->resolveRootDocumentPath($dataset['question_file']);
        $answerPath = $this->resolveRootDocumentPath($dataset['answer_file']);

        if (!is_file($questionPath)) {
            throw new RuntimeException("File soal tidak ditemukan: {$dataset['question_file']}");
        }

        if (!is_file($answerPath)) {
            throw new RuntimeException("File kunci tidak ditemukan: {$dataset['answer_file']}");
        }

        $questionHash = hash_file('sha256', $questionPath);
        $answerHash = hash_file('sha256', $answerPath);

        if ($questionHash === $answerHash) {
            throw new RuntimeException('File soal dan file kunci identik. File kunci jawaban tampaknya salah.');
        }

        $questionParagraphs = $this->readDocxParagraphs($questionPath);
        $answerParagraphs = $this->readDocxParagraphs($answerPath);

        $questions = $this->{$dataset['question_parser']}($questionParagraphs, $dataset);
        $answers = $this->{$dataset['answer_parser']}($answerParagraphs, $dataset);

        if (count($questions) !== self::EXPECTED_QUESTION_COUNT) {
            throw new RuntimeException('Jumlah soal terparse tidak mencapai 60 butir.');
        }

        if (count($answers) !== count($questions)) {
            throw new RuntimeException('Jumlah kunci jawaban tidak sama dengan jumlah soal.');
        }

        foreach ($questions as $index => $question) {
            if (count($question['options']) < 4 || count($question['options']) > 5) {
                $number = $index + 1;
                throw new RuntimeException("Soal nomor {$number} memiliki jumlah opsi tidak valid.");
            }

            if (!array_key_exists($answers[$index], $question['options'])) {
                $number = $index + 1;
                throw new RuntimeException("Kunci jawaban soal nomor {$number} menunjuk opsi yang tidak tersedia.");
            }
        }

        return [
            'category' => $dataset['category'],
            'description' => $dataset['description'],
            'questions' => $questions,
            'answers' => $answers,
        ];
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

        throw new RuntimeException(
            "File dokumen tidak ditemukan: {$filename}. " .
            'Letakkan file di root project, folder backend, atau set WORD_QUESTION_DOCS_PATH di .env production.'
        );
    }

    private function readDocxParagraphs(string $path): array
    {
        if (!class_exists(ZipArchive::class)) {
            throw new RuntimeException('PHP extension zip belum aktif. Seeder Word membutuhkan ekstensi zip untuk membaca file .docx.');
        }

        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException('Gagal membuka dokumen Word.');
        }

        $xml = $zip->getFromName('word/document.xml');
        $zip->close();

        if ($xml === false) {
            throw new RuntimeException('Isi dokumen Word tidak dapat dibaca.');
        }

        $doc = new \DOMDocument();
        $doc->loadXML($xml);
        $xpath = new \DOMXPath($doc);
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

    private function parseNumberedQuestionDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'SOAL')) {
            array_shift($paragraphs);
        }

        $questions = [];
        $currentQuestion = null;
        $currentOptions = [];
        $usesPrefixedOptions = false;

        foreach ($paragraphs as $line) {
            if (preg_match('/^\d+[\.\)]\s*(.+)$/u', $line, $matches)) {
                if ($currentQuestion !== null) {
                    $questions[] = [
                        'question_text' => $currentQuestion,
                        'options' => $currentOptions,
                    ];
                }

                $currentQuestion = trim($matches[1]);
                $currentOptions = [];
                $usesPrefixedOptions = false;
                continue;
            }

            if (preg_match('/^[a-eA-E][\.\)]\s*(.+)$/u', $line, $matches)) {
                $currentOptions[] = trim($matches[1]);
                $usesPrefixedOptions = true;
                continue;
            }

            if ($currentQuestion === null) {
                continue;
            }

            if ($usesPrefixedOptions) {
                if (!empty($currentOptions)) {
                    $lastIndex = count($currentOptions) - 1;
                    $currentOptions[$lastIndex] .= ' ' . trim($line);
                    continue;
                }

                $currentQuestion .= ' ' . trim($line);
                continue;
            }

            if (count($currentOptions) < 5) {
                $currentOptions[] = trim($line);
                continue;
            }

            $questions[] = [
                'question_text' => $currentQuestion,
                'options' => $currentOptions,
            ];

            $currentQuestion = trim($line);
            $currentOptions = [];
            $usesPrefixedOptions = false;
        }

        if ($currentQuestion !== null) {
            $questions[] = [
                'question_text' => $currentQuestion,
                'options' => $currentOptions,
            ];
        }

        return $questions;
    }

    private function parseHealthQuestionDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'SOAL')) {
            array_shift($paragraphs);
        }

        $questions = [];
        $currentQuestion = null;
        $currentOptions = [];
        $usesPrefixedOptions = false;
        $total = count($paragraphs);
        $index = 0;

        while ($index < $total) {
            $line = $paragraphs[$index];

            if (preg_match('/^37[\.\)]\s*(.+)$/u', $line, $matches)) {
                if ($currentQuestion !== null) {
                    $questions[] = [
                        'question_text' => $currentQuestion,
                        'options' => $currentOptions,
                    ];
                }

                $index++;
                $questions[] = [
                    'question_text' => trim($matches[1]),
                    'options' => $this->consumePlainOptionBlock($paragraphs, $index, 5),
                ];

                for ($number = 38; $number <= 48; $number++) {
                    if (!isset($paragraphs[$index])) {
                        throw new RuntimeException("Dokumen kesehatan terpotong sebelum soal nomor {$number}.");
                    }

                    $questionText = trim($paragraphs[$index++]);
                    $optionCount = $number === 39 ? 6 : 5;
                    $options = $this->consumePlainOptionBlock($paragraphs, $index, $optionCount);
                    $options = $this->deduplicateNormalizedOptions($options);

                    $questions[] = [
                        'question_text' => $questionText,
                        'options' => $options,
                    ];
                }

                $currentQuestion = null;
                $currentOptions = [];
                $usesPrefixedOptions = false;
                continue;
            }

            if (preg_match('/^\d+[\.\)]\s*(.+)$/u', $line, $matches)) {
                if ($currentQuestion !== null) {
                    $questions[] = [
                        'question_text' => $currentQuestion,
                        'options' => $currentOptions,
                    ];
                }

                $currentQuestion = trim($matches[1]);
                $currentOptions = [];
                $usesPrefixedOptions = false;
                $index++;
                continue;
            }

            if (preg_match('/^[a-eA-E][\.\)]\s*(.+)$/u', $line, $matches)) {
                $currentOptions[] = trim($matches[1]);
                $usesPrefixedOptions = true;
                $index++;
                continue;
            }

            if ($currentQuestion !== null) {
                if ($usesPrefixedOptions && !empty($currentOptions)) {
                    $lastIndex = count($currentOptions) - 1;
                    $currentOptions[$lastIndex] .= ' ' . trim($line);
                } elseif ($usesPrefixedOptions) {
                    $currentQuestion .= ' ' . trim($line);
                } elseif (count($currentOptions) < 5) {
                    $currentOptions[] = trim($line);
                } else {
                    $questions[] = [
                        'question_text' => $currentQuestion,
                        'options' => $currentOptions,
                    ];

                    $currentQuestion = trim($line);
                    $currentOptions = [];
                    $usesPrefixedOptions = false;
                }
            }

            $index++;
        }

        if ($currentQuestion !== null) {
            $questions[] = [
                'question_text' => $currentQuestion,
                'options' => $currentOptions,
            ];
        }

        return $questions;
    }

    private function parseFixedBlockQuestionDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'SOAL')) {
            array_shift($paragraphs);
        }

        $expectedParagraphCount = self::EXPECTED_QUESTION_COUNT * 6;
        if (count($paragraphs) !== $expectedParagraphCount) {
            throw new RuntimeException(
                "Struktur dokumen tidak konsisten. Ditemukan " . count($paragraphs) .
                " paragraf konten, seharusnya {$expectedParagraphCount} untuk 60 soal x 5 opsi."
            );
        }

        $questions = [];
        foreach (array_chunk($paragraphs, 6) as $chunk) {
            $questions[] = [
                'question_text' => $chunk[0],
                'options' => array_slice($chunk, 1, 5),
            ];
        }

        return $questions;
    }

    private function parseIpaQuestionDocument(array $paragraphs): array
    {
        return $this->parseDynamicQuestionBlocks($paragraphs);
    }

    private function parseIpsQuestionDocument(array $paragraphs, array $dataset): array
    {
        $answers = $this->parseIpsAnswerDocument(
            $this->readDocxParagraphs($this->resolveRootDocumentPath($dataset['answer_file']))
        );

        return $this->parseDynamicQuestionBlocks($paragraphs, $answers, true);
    }

    private function parseNumberedAnswerDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'KUNCI')) {
            array_shift($paragraphs);
        }

        $answers = [];
        foreach ($paragraphs as $line) {
            if (preg_match('/^\d+[\.\)]\s*([A-Ea-e])$/u', $line, $matches)) {
                $answers[] = $this->answerLetterToIndex($matches[1]);
            }
        }

        return $answers;
    }

    private function parseBareAnswerDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'KUNCI')) {
            array_shift($paragraphs);
        }

        $answers = [];
        foreach ($paragraphs as $line) {
            if (preg_match('/^[A-Ea-e]$/u', $line)) {
                $answers[] = $this->answerLetterToIndex($line);
            }
        }

        return $answers;
    }

    private function parseIpsAnswerDocument(array $paragraphs): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'ANSWER IPS')) {
            array_shift($paragraphs);
        }

        $answers = [];
        foreach ($paragraphs as $line) {
            $cleaned = preg_replace('/^[A-Ea-e]?[\.\,\)]?\s*/u', '', trim($line));
            $cleaned = $this->normalizeText((string) $cleaned);
            if ($cleaned !== '') {
                $answers[] = $cleaned;
            }
        }

        return $answers;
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

    private function parseDynamicQuestionBlocks(array $paragraphs, array $answerHints = [], bool $useAnswerHintText = false): array
    {
        if (!empty($paragraphs) && str_contains(strtoupper($paragraphs[0]), 'SOAL')) {
            array_shift($paragraphs);
        }

        $paragraphCount = count($paragraphs);
        $questionCount = self::EXPECTED_QUESTION_COUNT;
        $maxQuestionParagraphs = 6;
        $negInf = -1_000_000;
        $scores = array_fill(0, $questionCount + 1, []);
        $steps = array_fill(0, $questionCount + 1, []);
        $scores[0][0] = 0;

        for ($questionIndex = 0; $questionIndex < $questionCount; $questionIndex++) {
            foreach ($scores[$questionIndex] as $offset => $baseScore) {
                for ($questionParagraphs = 1; $questionParagraphs <= $maxQuestionParagraphs; $questionParagraphs++) {
                    $nextOffset = $offset + $questionParagraphs + 5;
                    if ($nextOffset > $paragraphCount) {
                        break;
                    }

                    $remainingParagraphs = $paragraphCount - $nextOffset;
                    $remainingQuestions = $questionCount - ($questionIndex + 1);
                    if ($remainingParagraphs < $remainingQuestions * 6) {
                        continue;
                    }
                    if ($remainingParagraphs > $remainingQuestions * ($maxQuestionParagraphs + 5)) {
                        continue;
                    }

                    $questionParts = array_slice($paragraphs, $offset, $questionParagraphs);
                    $options = array_slice($paragraphs, $offset + $questionParagraphs, 5);
                    $answerHint = $answerHints[$questionIndex] ?? null;
                    $candidateScore = $baseScore + $this->scoreDynamicQuestionBlock(
                        $questionParts,
                        $options,
                        $answerHint,
                        $useAnswerHintText
                    );

                    $existing = $scores[$questionIndex + 1][$nextOffset] ?? $negInf;
                    if ($candidateScore > $existing) {
                        $scores[$questionIndex + 1][$nextOffset] = $candidateScore;
                        $steps[$questionIndex + 1][$nextOffset] = [
                            'previous_offset' => $offset,
                            'question_parts' => $questionParts,
                            'options' => $options,
                        ];
                    }
                }
            }
        }

        if (!isset($scores[$questionCount][$paragraphCount])) {
            throw new RuntimeException('Struktur dokumen tidak bisa dipetakan aman menjadi 60 soal.');
        }

        $questions = [];
        $offset = $paragraphCount;
        for ($questionIndex = $questionCount; $questionIndex >= 1; $questionIndex--) {
            $step = $steps[$questionIndex][$offset] ?? null;
            if ($step === null) {
                throw new RuntimeException('Gagal merekonstruksi blok soal dari dokumen.');
            }

            array_unshift($questions, [
                'question_text' => implode(' ', $step['question_parts']),
                'options' => $step['options'],
            ]);

            $offset = $step['previous_offset'];
        }

        return $questions;
    }

    private function scoreDynamicQuestionBlock(
        array $questionParts,
        array $options,
        string|int|null $answerHint,
        bool $useAnswerHintText
    ): int {
        $questionText = implode(' ', $questionParts);
        $score = 0;

        if (preg_match('/(\?|\.{2,}|:)\s*$/u', $questionText)) {
            $score += 8;
        }

        if (count($questionParts) > 1) {
            $score += (count($questionParts) - 1) * 2;
        }

        foreach ($options as $option) {
            if (preg_match('/(\?|\.{2,}|:)\s*$/u', $option)) {
                $score -= 5;
            }

            if (mb_strlen($option) > 180) {
                $score -= 4;
            } elseif (mb_strlen($option) < 3) {
                $score -= 2;
            }
        }

        if ($useAnswerHintText && is_string($answerHint)) {
            $matchedIndex = $this->matchAnswerHintToOptionIndex($answerHint, $options);

            if ($matchedIndex !== null) {
                $normalizedHint = $this->normalizeForMatching($answerHint);
                $normalizedOption = $this->normalizeForMatching($options[$matchedIndex]);

                if ($normalizedHint === $normalizedOption) {
                    $score += 40;
                } else {
                    $score += 25;
                }
            } else {
                $score -= 80;
            }
        }

        return $score;
    }

    private function matchAnswerHintToOptionIndex(string $answerHint, array $options): ?int
    {
        $normalizedHint = $this->normalizeForMatching($answerHint);
        if ($normalizedHint === '') {
            return null;
        }

        foreach ($options as $index => $option) {
            $normalizedOption = $this->normalizeForMatching($option);
            if ($normalizedHint === $normalizedOption) {
                return $index;
            }
        }

        foreach ($options as $index => $option) {
            $normalizedOption = $this->normalizeForMatching($option);
            if (str_contains($normalizedOption, $normalizedHint) || str_contains($normalizedHint, $normalizedOption)) {
                return $index;
            }
        }

        $bestIndex = null;
        $bestDistance = null;
        foreach ($options as $index => $option) {
            $normalizedOption = $this->normalizeForMatching($option);
            $distance = levenshtein($normalizedHint, $normalizedOption);
            if ($bestDistance === null || $distance < $bestDistance) {
                $bestDistance = $distance;
                $bestIndex = $index;
            }
        }

        if ($bestIndex === null || $bestDistance === null) {
            return null;
        }

        $maxDistance = max(2, (int) floor(max(strlen($normalizedHint), strlen($this->normalizeForMatching($options[$bestIndex]))) * 0.2));
        return $bestDistance <= $maxDistance ? $bestIndex : null;
    }

    private function normalizeForMatching(string $text): string
    {
        $text = mb_strtolower($this->normalizeText($text));
        $text = preg_replace('/[^a-z0-9]+/iu', '', $text);
        return (string) $text;
    }

    private function consumePlainOptionBlock(array $paragraphs, int &$index, int $count): array
    {
        $options = [];

        for ($offset = 0; $offset < $count; $offset++) {
            if (!isset($paragraphs[$index])) {
                throw new RuntimeException('Dokumen Word terpotong saat membaca blok opsi jawaban.');
            }

            $options[] = trim($paragraphs[$index]);
            $index++;
        }

        return $options;
    }

    private function deduplicateNormalizedOptions(array $options): array
    {
        $unique = [];
        $seen = [];

        foreach ($options as $option) {
            $normalized = mb_strtolower($this->normalizeText($option));
            if (isset($seen[$normalized])) {
                continue;
            }

            $seen[$normalized] = true;
            $unique[] = $option;
        }

        return $unique;
    }

    private function normalizeText(string $text): string
    {
        $text = str_replace(["\r", "\n", "\t"], ' ', $text);
        $text = preg_replace('/\s+/u', ' ', $text);
        return trim((string) $text);
    }
}
