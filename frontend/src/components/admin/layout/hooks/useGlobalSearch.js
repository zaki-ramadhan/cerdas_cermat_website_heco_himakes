import { useState, useEffect, useRef } from "react";
import api from "@/api/axios";

export const useGlobalSearch = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState(null);
    const [isSearching, setIsSearching] = useState(false);
    const [showSearchResults, setShowSearchResults] = useState(false);
    const searchRef = useRef(null);

    useEffect(() => {
        if (searchQuery.length < 3) {
            setSearchResults(null);
            setIsSearching(false);
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        const handler = setTimeout(async () => {
            setIsSearching(true);
            try {
                const [pRes, qRes] = await Promise.all([
                    api.get(`/admin/participants?search=${searchQuery}&per_page=5`, { signal }),
                    api.get(`/admin/questions?search=${searchQuery}&per_page=5`, { signal }),
                ]);

                if (!signal.aborted) {
                    setSearchResults({
                        participants: pRes.data.data || [],
                        questions: qRes.data.data || [],
                    });
                    setShowSearchResults(true);
                }
            } catch (err) {
                if (err.name !== "CanceledError" && err.code !== "ERR_CANCELED") {
                    console.error("Search failed:", err);
                }
            } finally {
                if (!signal.aborted) {
                    setIsSearching(false);
                }
            }
        }, 300);

        return () => {
            clearTimeout(handler);
            controller.abort();
        };
    }, [searchQuery]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setShowSearchResults(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return {
        searchQuery,
        setSearchQuery,
        searchResults,
        setSearchResults,
        isSearching,
        showSearchResults,
        setShowSearchResults,
        searchRef
    };
};