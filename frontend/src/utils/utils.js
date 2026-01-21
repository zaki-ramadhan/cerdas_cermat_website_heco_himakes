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
        ADD_TAGS: ['iframe', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub'], // Izinkan tag math jika ada
        ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'data-value', 'class'], // PENTING: data-value untuk formula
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
    formulas.forEach(el => {
        const tex = el.getAttribute('data-value');
        if (tex) {
            // Ubah menjadi format inline math MathJax: $rumus$ jika belum ada
            if (!el.textContent.includes('$')) {
                el.textContent = `$${tex}$`;
            }
        }
    });

    // 2. Panggil MathJax untuk merender ulang elemen tersebut
    if (window.MathJax && window.MathJax.typesetPromise) {
        // Reset typeset sebelumnya jika ada (opsional, untuk mencegah double render yang aneh)
        // window.MathJax.typesetClear([element]); 
        
        window.MathJax.typesetPromise([element])
            .catch((err) => console.warn("MathJax Typeset Error:", err));
    }
};
