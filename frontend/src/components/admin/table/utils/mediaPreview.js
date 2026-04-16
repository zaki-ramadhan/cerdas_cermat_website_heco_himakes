export const normalizeEvidenceMedia = (item) => {
    const mediaItems = Array.isArray(item?.evidence_media) && item.evidence_media.length > 0
        ? item.evidence_media
        : (item?.media_url
            ? [{ url: item.media_url, type: item.media_type, label: "Bukti" }]
            : []);

    return mediaItems
        .map((media, index) => ({
            id: media.id || `${item?.id || "media"}-${index}`,
            url: media.url || media.mediaUrl,
            type: media.type || media.mediaType || "image",
            label: media.label || `Bukti ${index + 1}`,
        }))
        .filter((media) => !!media.url);
};

export const getEvidenceSummary = (item) => {
    const items = normalizeEvidenceMedia(item);
    return {
        items,
        mediaCount: items.length,
        hasImage: items.some((media) => media.type === "image"),
        hasVideo: items.some((media) => media.type === "video"),
    };
};

export const buildEvidencePreviewState = (item, initialIndex = 0) => {
    const items = normalizeEvidenceMedia(item);
    if (items.length === 0) return null;

    return {
        items,
        initialIndex,
    };
};
