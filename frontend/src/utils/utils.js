import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import katex from 'katex';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Sensor email untuk privasi
 */
export const maskEmail = (email) => {
    if (!email) return "-";
    const [user, domain] = email.split("@");
    if (!domain) return email;
    return user.length <= 2 ? `${user}***@${domain}` : `${user.substring(0, 3)}***@${domain}`;
};

/**
 * Sanitize HTML dengan konfigurasi khusus untuk Quill & MathJax/Katex
 * Mengizinkan iframe (video) dan atribut data-value (rumus)
 */
export const sanitizeHtml = (html) => {
    if (!html) return "";
    return DOMPurify.sanitize(html, {
        ADD_TAGS: [
            'iframe', 'span', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 
            'msqrt', 'mfrac', 'mfrac', 'annotation', 'mover', 'munder', 'munderover', 'mtable', 'mtr', 'mtd'
        ], 
        ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'data-value', 'class'],
    });
};

/**
 * Fungsi sakti untuk merender semua rumus matematika dalam sebuah elemen
 * Menggunakan MathJax untuk merender rumus LaTeX
 * @param {HTMLElement} element 
 */
export const renderMath = (element) => {
    if (!element) return;
    
    // 1. Konversi elemen formula Quill (.ql-formula) menjadi format yang bisa dibaca MathJax
    const formulas = element.querySelectorAll('.ql-formula');
    let hasMathContent = false;

    formulas.forEach(el => {
        if (el.querySelector('.mjx-container')) return;
        const tex = el.getAttribute('data-value');
        if (tex) {
            if (!el.textContent.includes('$')) {
                el.textContent = `$${tex}$`;
                hasMathContent = true;
            }
        }
    });

    // 2. Deteksi apakah ada rumus manual ($...$) yang perlu dirender
    const textContent = element.textContent || "";
    if (textContent.includes('$') || textContent.includes('\\(') || textContent.includes('\\[') || textContent.includes('\\begin{')) {
        hasMathContent = true;
    }

    // 3. Panggil MathJax untuk merender ulang elemen tersebut
    if (hasMathContent) {
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([element])
                .catch((err) => console.warn("MathJax Typeset Error:", err));
        } else {
            // Jika MathJax belum siap (sedang dimuat), coba lagi dalam 500ms
            setTimeout(() => renderMath(element), 500);
        }
    }
};
