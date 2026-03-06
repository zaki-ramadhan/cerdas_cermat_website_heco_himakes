import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import katex from 'katex';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';

import { toast } from 'react-toastify';

export const copyToClipboard = async (text, label = "Data") => {
    if (!text) return;
    try {
        await navigator.clipboard.writeText(text);
        toast.success(`${label} berhasil disalin ke clipboard`);
    } catch (err) {
        toast.error("Gagal menyalin data");
    }
};

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const maskEmail = (email) => {
    if (!email) return "-";
    const [name, domain] = email.split("@");
    if (!domain) return email;
    
    if (name.length <= 2) return `${name}***@${domain}`;
    if (name.length <= 4) return `${name.substring(0, 1)}***@${domain}`;
    
    return `${name.substring(0, 3)}***${name.substring(name.length - 2)}@${domain}`;
};

export const formatDateTime = (dateString, showTime = true) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";

    const options = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    };

    if (showTime) {
        options.hour = '2-digit';
        options.minute = '2-digit';
        options.hour12 = false;
    }

    return new Intl.DateTimeFormat('id-ID', options).format(date);
};

export const normalizeInput = (text) => {
    if (typeof text !== 'string') return text;
    return text.trim().replace(/\s+/g, ' ');
};

export const sanitizeHtml = (html) => {
    if (!html) return "";
    return DOMPurify.sanitize(html, {
        ADD_TAGS: [
            'iframe', 'span', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 
            'msqrt', 'mfrac', 'annotation', 'mover', 'munder', 'munderover', 'mtable', 'mtr', 'mtd'
        ], 
        ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'data-value', 'class'],
    });
};

export const renderMath = (element) => {
    if (!element) return;
    
    const formulas = element.querySelectorAll('.ql-formula');
    let needsTypeset = false;

    formulas.forEach(el => {
        // HANYA proses jika belum ada MathJax container di dalamnya
        if (!el.querySelector('.mjx-container')) {
            const tex = el.getAttribute('data-value');
            if (tex) {
                // HANYA isi jika textContent masih kosong atau tidak mengandung tanda dolar
                if (!el.textContent.includes('$')) {
                    el.textContent = `$${tex}$`;
                    needsTypeset = true;
                }
            }
        }
    });

    // Cek juga apakah ada teks mentah yang mengandung simbol matematika
    if (!needsTypeset) {
        const text = element.textContent || "";
        if (text.includes('$') || text.includes('\\(') || text.includes('\\[')) {
            needsTypeset = true;
        }
    }

    if (needsTypeset) {
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([element])
                .catch((err) => console.warn("MathJax Rendering Error:", err));
        } else {
            // Fallback ke KaTeX jika MathJax belum siap
            try {
                const spans = element.querySelectorAll('.ql-formula');
                spans.forEach(span => {
                    const tex = span.getAttribute('data-value');
                    if (tex && !span.querySelector('.katex')) {
                        katex.render(tex, span, { throwOnError: false, displayMode: false });
                    }
                });
            } catch (e) {}
        }
    }
};
