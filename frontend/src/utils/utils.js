import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import katex from 'katex';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Sensor email untuk privasi (zakiramadhan@gmail.com -> zak***an@gmail.com)
 */
export const maskEmail = (email) => {
    if (!email) return "-";
    const [name, domain] = email.split("@");
    if (!domain) return email;
    
    if (name.length <= 2) return `${name}***@${domain}`;
    if (name.length <= 4) return `${name.substring(0, 1)}***@${domain}`;
    
    return `${name.substring(0, 3)}***${name.substring(name.length - 2)}@${domain}`;
};

/**
 * Normalisasi spasi dan trim string
 */
export const normalizeInput = (text) => {
    if (typeof text !== 'string') return text;
    return text.trim().replace(/\s+/g, ' ');
};

/**
 * Sanitize HTML untuk Quill & MathJax/Katex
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
 * Render semua rumus matematika (LaTeX) dalam sebuah elemen menggunakan MathJax
 */
export const renderMath = (element) => {
    if (!element) return;
    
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

    const textContent = element.textContent || "";
    if (textContent.includes('$') || textContent.includes('\\(') || textContent.includes('\\[') || textContent.includes('\\begin{')) {
        hasMathContent = true;
    }

    if (hasMathContent) {
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([element])
                .catch((err) => console.warn("MathJax Typeset Error:", err));
        } else {
            setTimeout(() => renderMath(element), 500);
        }
    }
};
