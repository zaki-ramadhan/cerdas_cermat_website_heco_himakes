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

const JAKARTA_TIMEZONE = 'Asia/Jakarta';

export const parseServerDateTime = (value) => {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (!trimmed) return null;

    const sqlLike = trimmed.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/);
    const normalized = sqlLike ? `${sqlLike[1]}T${sqlLike[2]}Z` : trimmed;
    const parsed = new Date(normalized);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getJakartaParts = (value) => {
    const date = parseServerDateTime(value);
    if (!date) return null;

    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: JAKARTA_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || '00';

    return {
        year: get('year'),
        month: get('month'),
        day: get('day'),
        hour: get('hour'),
        minute: get('minute'),
        second: get('second'),
    };
};

export const formatDateTimeJakarta = (value, showTime = true) => {
    const date = parseServerDateTime(value);
    if (!date) return "-";

    const options = {
        timeZone: JAKARTA_TIMEZONE,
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

export const toJakartaDateTimeLocalValue = (value) => {
    const parts = getJakartaParts(value);
    if (!parts) return "";

    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
};

export const fromJakartaDateTimeLocalValue = (value) => {
    if (!value || typeof value !== 'string') return null;

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!match) return null;

    const [, year, month, day, hour, minute] = match;
    const utcMillis = Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour) - 7,
        Number(minute),
        0,
        0,
    );

    return new Date(utcMillis).toISOString();
};

export const isPastDateTime = (value) => {
    const date = parseServerDateTime(value);
    if (!date) return false;

    return date.getTime() <= Date.now();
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
        if (!el.querySelector('.mjx-container')) {
            const tex = el.getAttribute('data-value');
            if (tex) {
                if (!el.textContent.includes('$')) {
                    el.textContent = `$${tex}$`;
                    needsTypeset = true;
                }
            }
        }
    });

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
            try {
                const spans = element.querySelectorAll('.ql-formula');
                spans.forEach(span => {
                    const tex = span.getAttribute('data-value');
                    if (tex && !span.querySelector('.katex')) {
                        katex.render(tex, span, { throwOnError: false, displayMode: false });
                    }
                });
            } catch (e) {
                if (import.meta.env.DEV) {
                    console.debug("KaTeX rendering error:", e);
                }
            }
        }
    }
};
