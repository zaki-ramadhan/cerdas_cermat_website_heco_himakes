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
            'msqrt', 'mfrac', 'mfrac', 'annotation', 'mover', 'munder', 'munderover', 'mtable', 'mtr', 'mtd'
        ], 
        ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target', 'data-value', 'class'],
    });
};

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
