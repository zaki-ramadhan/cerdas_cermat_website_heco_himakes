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
    private const MISSING_OPTION_PLACEHOLDER = 'Pilihan tambahan tidak tersedia.';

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
        $this->truncateQuestionBank();

        Model::withoutEvents(function () use ($validDatasets) {
            DB::transaction(function () use ($validDatasets) {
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

            $mappedDatasets = array_map(function (array $dataset): array {
                return [
                    'category' => $dataset['name'],
                    'description' => $dataset['description'] ?? null,
                    'questions' => $dataset['questions'] ?? [],
                    'answers' => $dataset['answers'] ?? [],
                ];
            }, $datasets);

            return $this->repairFrozenSeedDatasets($mappedDatasets);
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

    private function repairFrozenSeedDatasets(array $datasets): array
    {
        $overrides = [
            'IPA' => [
                13 => [
                    'question_text' => 'Suatu organisme memiliki ciri: sel eukariotik, bersel satu, memiliki kloroplas, dan dapat bergerak bebas. Organisme tersebut termasuk kingdom …',
                    'options' => ['Monera', 'Protista', 'Fungi', 'Plantae', 'Animalia'],
                    'correct_index' => 1,
                ],
                14 => [
                    'question_text' => 'Dalam suatu penelitian, ditemukan bahwa seorang wanita memiliki kadar hormon LH yang sangat rendah sehingga ovulasi tidak terjadi. Akibat langsung dari kondisi tersebut adalah …',
                    'options' => [
                        'Terhambatnya pematangan folikel',
                        'Tidak terjadinya pelepasan ovum',
                        'Tidak terbentuknya estrogen',
                        'Tidak terjadinya menstruasi',
                        'Terganggunya implantasi embrio',
                    ],
                    'correct_index' => 1,
                ],
                15 => [
                    'question_text' => 'Seseorang mengalami gangguan dalam mengendalikan gerakan otot rangka secara sadar, tetapi refleks masih berlangsung normal dan keseimbangan tubuh tidak terganggu. Selain itu, kemampuan berpikir dan mengingat tetap baik. Berdasarkan kondisi tersebut, bagian sistem saraf pusat yang paling mungkin mengalami gangguan adalah …',
                    'options' => ['Medula oblongata', 'Cerebellum', 'Cerebrum', 'Sumsum tulang belakang', 'Pons'],
                    'correct_index' => 2,
                ],
                16 => [
                    'question_text' => 'Beberapa pernyataan berikut ada hubungannya dengan pembelahan sel: (1) terjadi pada sel tubuh, (2) terjadi pada proses gametogenesis, (3) sifat sel anak sama dengan sifat sel induk, (4) sifat sel anak tidak sama dengan sifat sel induk, (5) pembelahan sel berlangsung satu kali, (6) pembelahan sel berlangsung dua kali. Yang merupakan ciri khas mitosis adalah…',
                    'options' => ['1-2-3', '2-3-4', '3-4-5', '1-3-5', '4-5-6'],
                    'correct_index' => 3,
                ],
                17 => [
                    'question_text' => 'Jamur benang terdiri atas massa benang yang bercabang-cabang yang disebut miselium. Miselium tersusun dari hifa (filamen) yang merupakan benang-benang tunggal. Badan vegetatif jamur yang tersusun dari filamen-filamen disebut thallus. Berdasarkan fungsinya dibedakan dua macam hifa, yaitu hifa fertil dan…..',
                    'options' => ['Hifa vegetatif', 'Higa generatif', 'Hifa infertil', 'Hifa tertil', 'Hifa filamen'],
                    'correct_index' => 0,
                ],
                18 => [
                    'question_text' => 'Suatu ekosistem mengalami eutrofikasi sehingga fitoplankton meningkat tajam. Dampak paling mungkin pada rantai makanan adalah …',
                    'options' => [
                        'Penurunan kadar oksigen dan kematian ikan',
                        'Peningkatan populasi predator puncak',
                        'Penurunan jumlah zooplankton',
                        'Ekosistem menjadi lebih stabil',
                        'Energi produsen berkurang',
                    ],
                    'correct_index' => 0,
                ],
                37 => [
                    'correct_index' => 2,
                ],
                38 => [
                    'question_text' => 'Guna menyimpan muatan sebesar 1 C digunakan kapasitor yang berkapasitas 2,5 µF dan dihubungkan paralel pada beda potensial 200 V. Jumlah kapasitor yang diperlukan adalah....',
                    'options' => ['120', '60', '170', '260', '320'],
                    'correct_index' => 1,
                ],
                39 => [
                    'question_text' => 'Tiga buah kapasitor masing-masing kapasitasnya 3 F, 6 F, dan 9 F dihubungkan secara seri. Rangkaian kapasitor tersebut dihubungkan dengan tegangan 220 V. Tegangan antara ujung-ujung kapasitor 3 F adalah ... V.',
                    'options' => ['120', '60', '170', '260', '320'],
                    'correct_index' => 0,
                ],
                40 => [
                    'question_text' => 'Sebuah rangkaian kapasitor terdiri atas tiga kapasitor dengan kapasitas 2 F, 3 F, dan 4 F disusun secara seri, serta diberikan tegangan sebesar 13 volt. Perhatikan pernyataan berikut! (1) Muatan di dalam kapasitor tersebut adalah 12 C. (2) Potensial listrik yang melalui kapasitor 2 F sebesar 6 volt. (3) Potensial listrik yang melalui kapasitor 3 F sebesar 5 volt. (4) Potensial listrik yang melalui kapasitor 4 F sebesar 3 volt. Pernyataan yang benar adalah...',
                    'options' => ['(1), (3), dan (4)', '(3), (4), dan (5)', '(1), (2), dan (4)', '(2), (3), dan (4)', '(1), (3), dan (5)'],
                    'correct_index' => 2,
                ],
                41 => [
                    'question_text' => 'Toroid terdiri dari 3.000 lilitan dialiri arus listrik sebesar 5 A. Jika jari-jari dalam dan luar berturut-turut 1 m dan 2 m, induksi magnet di tengah toroid adalah….',
                    'options' => ['5', '4', '3', '2', self::MISSING_OPTION_PLACEHOLDER],
                ],
                42 => [
                    'question_text' => 'Sebuah kawat melingkar berjari-jari 2 cm dialiri arus 2 A. Medan magnet di pusat kawat melingkar adalah ... T.',
                    'options' => ['1', '2', '3', '4', '5'],
                ],
            ],
            'IPS' => [
                16 => [
                    'question_text' => 'Penyebab krisis keuangan global tahun 2008 adalah….',
                    'options' => [
                        'Hancurnya mata uang negara-negara asia',
                        'Pandemi yang melanda di seluruh dunia',
                        'Harga minyak dunia yang melonjak naik',
                        'Runtuhnya kredit perumahan di Amerika serikat',
                        'Perang yang melanda di Eropa',
                    ],
                    'correct_index' => 3,
                ],
                17 => [
                    'question_text' => 'Kebijakan menilai mata uang sendiri terhadap nilai mata uang asing disebut kebijakan…',
                    'options' => ['Revaluasi', 'Pasar terbuka', 'Diskonto', 'Cadangan kas', 'Kredit selektif'],
                    'correct_index' => 0,
                ],
                18 => [
                    'question_text' => 'Ciri-ciri kurva permintaan dan penawaran: (1) bergerak dari atas menuju kanan bawah, (2) harga berbanding terbalik dengan jumlah barang, (3) memiliki angka koefisien negatif, (4) apabila harga barang naik maka jumlah barang yang akan bertambah, (5) rumus fungsi digambarkan dengan P = a + bQ. Berdasarkan ciri-ciri di atas, yang termasuk ciri kurva permintaan adalah…',
                    'options' => ['1, 2, dan 3', '2, 3, dan 5', '1, 3, dan 5', '3, 4, dan 5', '2, 3, dan 4'],
                    'correct_index' => 2,
                ],
                19 => [
                    'question_text' => 'Permintaan apel di Malang ditunjukkan oleh persamaan Q = 80 - 2P, sedangkan penawarannya Q = -120 + 8P. Harga dan jumlah keseimbangan pasar apel di Malang masing-masing adalah…',
                    'options' => ['P = 20, Q = 40', 'P = 200, Q = 40', 'P = 2000, Q = 40', 'P = 20.000, Q = 40', 'P = 200.000, Q = 40'],
                    'correct_index' => 0,
                ],
                20 => [
                    'question_text' => 'Ketika penawaran dan permintaan mengalami peningkatan, namun peningkatan penawaran lebih besar dibandingkan peningkatan permintaan, maka harga keseimbangan……',
                    'options' => [
                        'Meningkat dan kuantitas meningkat',
                        'Menurun dan kuantitas meningkat',
                        'Meningkat dan kuantitas menurun',
                        'Menurun dan kuantitas menurun',
                        'Kuantitas tidak berubah',
                    ],
                    'correct_index' => 1,
                ],
                21 => [
                    'question_text' => 'Pernyataan berikut yang merupakan contoh dalam interaksi sosial tidak langsung….',
                    'options' => [
                        'Andi memimpin diskusi di kelas',
                        'Orang tua sedang menonton TV bersama anak-anaknya',
                        'Guru menjelaskan materi kepada murid-muridnya di kelas',
                        'Dokter melayani pasiennya',
                        'Kapolda menindak tegas pelaku perampokan',
                    ],
                    'correct_index' => 1,
                ],
            ],
        ];

        foreach ($datasets as &$dataset) {
            $category = $dataset['category'] ?? '';
            $questions = $dataset['questions'] ?? [];

            foreach ($questions as $index => &$question) {
                $override = $overrides[$category][$index + 1] ?? null;
                if ($override) {
                    $question = array_merge($question, $override);
                }

                $question['question_text'] = trim((string) ($question['question_text'] ?? ''));
                $question['options'] = array_values(array_map(
                    fn ($option) => trim((string) $option),
                    $question['options'] ?? []
                ));

                while (count($question['options']) < 5) {
                    $question['options'][] = self::MISSING_OPTION_PLACEHOLDER;
                }

                if (count($question['options']) > 5) {
                    $question['options'] = array_slice($question['options'], 0, 5);
                }

                $question['correct_index'] = max(0, min(4, (int) ($question['correct_index'] ?? 0)));
            }

            $dataset['questions'] = $questions;
        }
        unset($question, $dataset);

        return $datasets;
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
