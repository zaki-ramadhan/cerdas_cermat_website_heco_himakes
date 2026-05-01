const ABSOLUTE_URL_PATTERN = /^(?:https?:)?\/\//i;

export const resolveLogMediaUrl = (log) => {
    const rawUrl =
        log?.media_url ||
        log?.media?.[0]?.public_url ||
        log?.media?.[0]?.media_url ||
        log?.media_path ||
        null;

    if (!rawUrl) {
        return null;
    }

    if (ABSOLUTE_URL_PATTERN.test(rawUrl) || rawUrl.startsWith("blob:") || rawUrl.startsWith("data:") || rawUrl.startsWith("/")) {
        return rawUrl;
    }

    const apiBase = import.meta.env.VITE_API_URL?.replace(/\/api$/, "")?.replace(/\/$/, "");
    return apiBase ? `${apiBase}/storage/${String(rawUrl).replace(/^\/+/, "")}` : rawUrl;
};
