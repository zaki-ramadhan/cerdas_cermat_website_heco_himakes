<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Question;
use App\Models\Option;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class QuestionSeeder extends Seeder
{
    public function run(): void
    {
        Schema::disableForeignKeyConstraints();
        DB::table('options')->truncate();
        DB::table('questions')->truncate();
        DB::table('categories')->truncate();
        Schema::enableForeignKeyConstraints();

        $categories = [
            'Pengetahuan Kuantitatif' => 'Menguji kemampuan matematika dasar, aljabar, geometri, dan statistik.',
            'Penalaran Umum' => 'Menguji kemampuan berpikir logis, deduktif, induktif, dan analisis pola.',
            'Literasi Bahasa Indonesia' => 'Menguji kemampuan memahami isi, struktur, dan makna teks dalam Bahasa Indonesia.',
            'Literasi Bahasa Inggris' => 'Menguji kemampuan memahami teks bacaan dalam Bahasa Inggris secara kritis.',
        ];

        $catModels = [];
        foreach ($categories as $name => $desc) {
            $catModels[$name] = Category::create([
                'name' => $name,
                'description' => $desc
            ]);
        }

        $this->seedKuantitatif($catModels['Pengetahuan Kuantitatif']);

        $this->seedPenalaranUmum($catModels['Penalaran Umum']);

        $this->seedLiterasiIndo($catModels['Literasi Bahasa Indonesia']);

        $this->seedLiterasiInggris($catModels['Literasi Bahasa Inggris']);
    }

    private function seedKuantitatif($category)
    {
        $data = [
            [
                'text' => 'Jika \( x^2 - 4x + 3 = 0 \), maka nilai dari \( x_1 + x_2 \) adalah...',
                'options' => [
                    ['text' => '3', 'correct' => false],
                    ['text' => '4', 'correct' => true],
                    ['text' => '1', 'correct' => false],
                    ['text' => '-4', 'correct' => false],
                    ['text' => '0', 'correct' => false],
                ]
            ],
            [
                'text' => 'Diberikan matriks \( A = \begin{pmatrix} 2 & 1 \\ 3 & 4 \end{pmatrix} \). Determinan dari matriks \( A \) adalah...',
                'options' => [
                    ['text' => '5', 'correct' => true],
                    ['text' => '11', 'correct' => false],
                    ['text' => '2', 'correct' => false],
                    ['text' => '8', 'correct' => false],
                    ['text' => '10', 'correct' => false],
                ]
            ],
            [
                'text' => 'Sebuah segitiga memiliki alas \( 2x+4 \) dan tinggi \( x-1 \). Jika luas segitiga adalah 24, maka nilai \( x \) adalah...',
                'options' => [
                    ['text' => '4', 'correct' => false],
                    ['text' => '5', 'correct' => true],
                    ['text' => '6', 'correct' => false],
                    ['text' => '3', 'correct' => false],
                    ['text' => '8', 'correct' => false],
                ]
            ],
            [
                'text' => 'Peluang munculnya jumlah mata dadu 7 atau 11 pada pelemparan dua dadu sekaligus adalah...',
                'options' => [
                    ['text' => '2/9', 'correct' => true],
                    ['text' => '1/6', 'correct' => false],
                    ['text' => '1/12', 'correct' => false],
                    ['text' => '5/36', 'correct' => false],
                    ['text' => '1/4', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( f(x) = 3x - 5 \), maka \( f^{-1}(10) \) adalah...',
                'options' => [
                    ['text' => '5', 'correct' => true],
                    ['text' => '15', 'correct' => false],
                    ['text' => '25', 'correct' => false],
                    ['text' => '10', 'correct' => false],
                    ['text' => '2', 'correct' => false],
                ]
            ],
            [
                'text' => 'Himpunan penyelesaian dari pertidaksamaan \( \frac{x-3}{x+2} \leq 0 \) adalah...',
                'options' => [
                    ['text' => '\( -2 < x \leq 3 \)', 'correct' => true],
                    ['text' => '\( -2 \leq x \leq 3 \)', 'correct' => false],
                    ['text' => '\( x < -2 \) atau \( x \geq 3 \)', 'correct' => false],
                    ['text' => '\( x \leq -2 \) atau \( x \geq 3 \)', 'correct' => false],
                    ['text' => '\( x \leq 3 \)', 'correct' => false],
                ]
            ],
            [
                'text' => 'Rata-rata tinggi badan 10 siswa adalah 165 cm. Jika ditambah 5 siswa lagi, rata-ratanya menjadi 168 cm. Rata-rata tinggi 5 siswa tambahan tersebut adalah...',
                'options' => [
                    ['text' => '174 cm', 'correct' => true],
                    ['text' => '170 cm', 'correct' => false],
                    ['text' => '172 cm', 'correct' => false],
                    ['text' => '175 cm', 'correct' => false],
                    ['text' => '176 cm', 'correct' => false],
                ]
            ],
            [
                'text' => 'Suku ke-n barisan aritmatika dinyatakan dengan \( U_n = 5n - 2 \). Jumlah 10 suku pertama barisan tersebut adalah...',
                'options' => [
                    ['text' => '255', 'correct' => true],
                    ['text' => '245', 'correct' => false],
                    ['text' => '265', 'correct' => false],
                    ['text' => '275', 'correct' => false],
                    ['text' => '285', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( 2^{x+3} = 32 \), maka nilai dari \( x^2 + x \) adalah...',
                'options' => [
                    ['text' => '6', 'correct' => true],
                    ['text' => '2', 'correct' => false],
                    ['text' => '12', 'correct' => false],
                    ['text' => '20', 'correct' => false],
                    ['text' => '0', 'correct' => false],
                ]
            ],
            [
                'text' => 'Volume sebuah bola adalah \( 36\pi \). Luas permukaan bola tersebut adalah...',
                'options' => [
                    ['text' => '\( 36\pi \)', 'correct' => true],
                    ['text' => '\( 18\pi \)', 'correct' => false],
                    ['text' => '\( 72\pi \)', 'correct' => false],
                    ['text' => '\( 48\pi \)', 'correct' => false],
                    ['text' => '\( 24\pi \)', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( \log_2 3 = a \), maka nilai dari \( \log_8 27 \) adalah...',
                'options' => [
                    ['text' => '\( a \)', 'correct' => true],
                    ['text' => '\( 3a \)', 'correct' => false],
                    ['text' => '\( \frac{1}{3}a \)', 'correct' => false],
                    ['text' => '\( \frac{3}{2}a \)', 'correct' => false],
                    ['text' => '\( a^3 \)', 'correct' => false],
                ]
            ],
            [
                'text' => 'Harga 3 buku dan 2 pensil adalah Rp 15.000. Harga 4 buku dan 3 pensil adalah Rp 20.500. Harga 1 buku dan 1 pensil adalah...',
                'options' => [
                    ['text' => 'Rp 5.500', 'correct' => true],
                    ['text' => 'Rp 5.000', 'correct' => false],
                    ['text' => 'Rp 6.000', 'correct' => false],
                    ['text' => 'Rp 4.500', 'correct' => false],
                    ['text' => 'Rp 6.500', 'correct' => false],
                ]
            ],
            [
                'text' => 'Nilai dari \( \lim_{x \to 2} \frac{x^2 - 4}{x - 2} \) adalah...',
                'options' => [
                    ['text' => '4', 'correct' => true],
                    ['text' => '2', 'correct' => false],
                    ['text' => '0', 'correct' => false],
                    ['text' => 'undefined', 'correct' => false],
                    ['text' => '8', 'correct' => false],
                ]
            ],
            [
                'text' => 'Turunan pertama dari \( f(x) = (2x - 3)^4 \) adalah...',
                'options' => [
                    ['text' => '\( 8(2x - 3)^3 \)', 'correct' => true],
                    ['text' => '\( 4(2x - 3)^3 \)', 'correct' => false],
                    ['text' => '\( 2(2x - 3)^3 \)', 'correct' => false],
                    ['text' => '\( 16(2x - 3)^3 \)', 'correct' => false],
                    ['text' => '\( (2x - 3)^3 \)', 'correct' => false],
                ]
            ],
            [
                'text' => 'Sebuah kotak berisi 5 bola merah dan 3 bola putih. Diambil 2 bola secara acak. Peluang terambilnya kedua bola berwarna merah adalah...',
                'options' => [
                    ['text' => '5/14', 'correct' => true],
                    ['text' => '10/28', 'correct' => false],
                    ['text' => '15/28', 'correct' => false],
                    ['text' => '1/2', 'correct' => false],
                    ['text' => '5/28', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( \sin A = 3/5 \) (A lancip), maka \( \cos 2A \) adalah...',
                'options' => [
                    ['text' => '7/25', 'correct' => true],
                    ['text' => '24/25', 'correct' => false],
                    ['text' => '16/25', 'correct' => false],
                    ['text' => '-7/25', 'correct' => false],
                    ['text' => '1/5', 'correct' => false],
                ]
            ],
            [
                'text' => 'Diberikan \( x+y = 7 \) dan \( x^2 - y^2 = 21 \). Nilai dari \( x-y \) adalah...',
                'options' => [
                    ['text' => '3', 'correct' => true],
                    ['text' => '7', 'correct' => false],
                    ['text' => '14', 'correct' => false],
                    ['text' => '1', 'correct' => false],
                    ['text' => '5', 'correct' => false],
                ]
            ],
            [
                'text' => 'Sisa pembagian suku banyak \( P(x) = x^3 - 2x^2 + 4x - 5 \) oleh \( x - 1 \) adalah...',
                'options' => [
                    ['text' => '-2', 'correct' => true],
                    ['text' => '2', 'correct' => false],
                    ['text' => '0', 'correct' => false],
                    ['text' => '1', 'correct' => false],
                    ['text' => '-5', 'correct' => false],
                ]
            ],
            [
                'text' => 'Persamaan lingkaran yang berpusat di (0,0) dan melalui titik (3,4) adalah...',
                'options' => [
                    ['text' => '\( x^2 + y^2 = 25 \)', 'correct' => true],
                    ['text' => '\( x^2 + y^2 = 5 \)', 'correct' => false],
                    ['text' => '\( x^2 + y^2 = 7 \)', 'correct' => false],
                    ['text' => '\( x^2 + y^2 = 12 \)', 'correct' => false],
                    ['text' => '\( x^2 + y^2 = 16 \)', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( a, b, c \) adalah bilangan bulat positif sehingga \( ab=12 \), \( bc=20 \), dan \( ac=15 \). Nilai dari \( abc \) adalah...',
                'options' => [
                    ['text' => '60', 'correct' => true],
                    ['text' => '3600', 'correct' => false],
                    ['text' => '120', 'correct' => false],
                    ['text' => '30', 'correct' => false],
                    ['text' => '47', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jumlah dua bilangan adalah 20 dan hasil kali keduanya adalah 75. Selisih kedua bilangan tersebut adalah...',
                'options' => [
                    ['text' => '10', 'correct' => true],
                    ['text' => '5', 'correct' => false],
                    ['text' => '15', 'correct' => false],
                    ['text' => '0', 'correct' => false],
                    ['text' => '8', 'correct' => false],
                ]
            ],
            [
                'text' => 'Sebuah bunga tabungan 10% per tahun (bunga tunggal). Jika modal awal adalah Rp 2.000.000, maka besar tabungan setelah 3 tahun adalah...',
                'options' => [
                    ['text' => 'Rp 2.600.000', 'correct' => true],
                    ['text' => 'Rp 2.200.000', 'correct' => false],
                    ['text' => 'Rp 2.662.000', 'correct' => false],
                    ['text' => 'Rp 3.000.000', 'correct' => false],
                    ['text' => 'Rp 2.300.000', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( \sqrt{x + \sqrt{x + \sqrt{x + ...}}} = 6 \), maka nilai \( x \) adalah...',
                'options' => [
                    ['text' => '30', 'correct' => true],
                    ['text' => '36', 'correct' => false],
                    ['text' => '42', 'correct' => false],
                    ['text' => '6', 'correct' => false],
                    ['text' => '25', 'correct' => false],
                ]
            ],
            [
                'text' => 'Banyaknya susunan huruf yang dapat dibentuk dari kata "MATEMATIKA" adalah...',
                'options' => [
                    ['text' => '151.200', 'correct' => true],
                    ['text' => '3.628.800', 'correct' => false],
                    ['text' => '302.400', 'correct' => false],
                    ['text' => '75.600', 'correct' => false],
                    ['text' => '50.400', 'correct' => false],
                ]
            ],
            [
                'text' => 'Jika \( a\#b = \frac{a+b}{a-b} \), maka nilai dari \( (5\#3)\#2 \) adalah...',
                'options' => [
                    ['text' => '3', 'correct' => true],
                    ['text' => '4', 'correct' => false],
                    ['text' => '2', 'correct' => false],
                    ['text' => '1', 'correct' => false],
                    ['text' => '6', 'correct' => false],
                ]
            ],
        ];

        foreach ($data as $q) {
            $question = Question::create([
                'category_id' => $category->id,
                'question_text' => $q['text'],
                'points' => 1,
            ]);

            foreach ($q['options'] as $o) {
                Option::create([
                    'question_id' => $question->id,
                    'option_text' => $o['text'],
                    'is_correct' => $o['correct'],
                ]);
            }
        }
    }

    private function seedPenalaranUmum($category)
    {
        $questions = [
            "Semua murid yang rajin pasti lulus ujian. Sebagian murid yang lulus ujian mendapatkan beasiswa. Kesimpulan yang tepat adalah...",
            "Jika hari ini hujan, maka jalanan basah. Hari ini jalanan tidak basah. Kesimpulan yang sah adalah...",
            "Beberapa dosen adalah peneliti. Semua peneliti adalah penulis. Kesimpulan yang tepat adalah...",
            "Jika Budi belajar, maka ia pintar. Jika Budi pintar, maka ia juara kelas. Kesimpulan yang sah adalah...",
            "Semua mamalia bernapas dengan paru-paru. Paus adalah mamalia. Maka...",
        ];

        for ($i = 0; $i < 25; $i++) {
            $text = $questions[$i % count($questions)];
            $q = Question::create([
                'category_id' => $category->id,
                'question_text' => $text,
                'points' => 1,
            ]);

            $options = [
                ['text' => "Sebagian murid yang rajin mendapatkan beasiswa", 'correct' => true],
                ['text' => "Semua murid yang rajin mendapatkan beasiswa", 'correct' => false],
                ['text' => "Murid yang mendapatkan beasiswa pasti rajin", 'correct' => false],
                ['text' => "Tidak ada murid rajin yang tidak lulus", 'correct' => false],
                ['text' => "Sebagian murid yang tidak lulus mendapatkan beasiswa", 'correct' => false],
            ];

            foreach ($options as $o) {
                Option::create([
                    'question_id' => $q->id,
                    'option_text' => $o['text'],
                    'is_correct' => $o['correct'],
                ]);
            }
        }
    }

    private function seedLiterasiIndo($category)
    {
        $texts = [
            "Kecerdasan buatan telah mengubah lanskap industri modern dengan mengotomatisasi tugas-tugas rutin dan memberikan wawasan berbasis data yang mendalam. Apa gagasan utama dari kutipan di atas?",
            "Ketahanan pangan nasional menjadi prioritas utama pemerintah dalam menghadapi krisis iklim global yang tidak menentu. Kata prioritas dalam kalimat tersebut bermakna...",
            "Pendidikan karakter di sekolah dasar sangat krusial untuk membentuk kepribadian anak di masa depan. Sinonim kata krusial adalah...",
        ];

        for ($i = 0; $i < 25; $i++) {
            $text = $texts[$i % count($texts)];
            $q = Question::create([
                'category_id' => $category->id,
                'question_text' => $text,
                'points' => 1,
            ]);

            $options = [
                ['text' => "Dampak AI pada industri modern", 'correct' => true],
                ['text' => "Cara kerja mesin otomasi", 'correct' => false],
                ['text' => "Pengangguran akibat teknologi", 'correct' => false],
                ['text' => "Sejarah perkembangan komputer", 'correct' => false],
                ['text' => "Kelemahan kecerdasan buatan", 'correct' => false],
            ];

            foreach ($options as $o) {
                Option::create([
                    'question_id' => $q->id,
                    'option_text' => $o['text'],
                    'is_correct' => $o['correct'],
                ]);
            }
        }
    }

    private function seedLiterasiInggris($category)
    {
        $texts = [
            "The rapid melting of polar ice caps is a clear indicator of global warming, leading to rising sea levels and loss of biodiversity. What is the author's primary concern?",
            "Renewable energy sources such as solar and wind power are essential for reducing carbon emissions. The word essential is closest in meaning to...",
            "Digital transformation has forced companies to adapt or risk becoming obsolete in the competitive market. What can be inferred about companies that do not adapt?",
        ];

        for ($i = 0; $i < 25; $i++) {
            $text = $texts[$i % count($texts)];
            $q = Question::create([
                'category_id' => $category->id,
                'question_text' => $text,
                'points' => 1,
            ]);

            $options = [
                ['text' => "Environmental degradation and climate change", 'correct' => true],
                ['text' => "The lifestyle of polar bears", 'correct' => false],
                ['text' => "Methods of ice exploration", 'correct' => false],
                ['text' => "Benefits of cold weather", 'correct' => false],
                ['text' => "Economic impact of maritime trade", 'correct' => false],
            ];

            foreach ($options as $o) {
                Option::create([
                    'question_id' => $q->id,
                    'option_text' => $o['text'],
                    'is_correct' => $o['correct'],
                ]);
            }
        }
    }
}
