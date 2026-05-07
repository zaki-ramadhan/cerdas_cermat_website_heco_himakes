import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Search, Loader2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/api/axios";
import { cn } from "@/utils/utils";

const GlobalSearch = () => {
    const navigate = useNavigate();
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
        const handler = setTimeout(async () => {
            setIsSearching(true);
            try {
                const [pRes, qRes] = await Promise.all([
                    api.get(`/admin/participants?search=${searchQuery}&per_page=5`, { signal: controller.signal }),
                    api.get(`/admin/questions?search=${searchQuery}&per_page=5`, { signal: controller.signal }),
                ]);

                if (!controller.signal.aborted) {
                    setSearchResults({
                        participants: pRes.data.data || [],
                        questions: qRes.data.data || [],
                    });
                    setShowSearchResults(true);
                }
            } catch (err) {
                if (err.name !== "CanceledError") console.error("Search failed:", err);
            } finally {
                if (!controller.signal.aborted) setIsSearching(false);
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

        const handleFocusOutside = () => {
            requestAnimationFrame(() => {
                if (searchRef.current && !searchRef.current.contains(document.activeElement)) {
                    setShowSearchResults(false);
                }
            });
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("focusin", handleFocusOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("focusin", handleFocusOutside);
        };
    }, []);

    const handleResultClick = (path, state = {}) => {
        navigate(path, {
            state
        });
        setShowSearchResults(false);
        setSearchQuery("");
        setSearchResults(null);
    };

    return (
        <div className="relative max-w-md w-full hidden md:block" ref={searchRef}>
            <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                <input
                    type="text"
                    placeholder="Cari peserta atau soal..."
                    className="w-full bg-white border border-zinc-300 focus:border-zinc-500 focus:ring-4 focus:ring-zinc-500/5 rounded-xl py-2.5 pl-10 pr-12 text-xs font-medium outline-none transition-all shadow-sm"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (e.target.value.length > 0) setShowSearchResults(true);
                    }}
                    onFocus={() => searchQuery.length > 0 && setShowSearchResults(true)}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    {isSearching ? <Loader2 size={14} className="animate-spin text-blue-500" /> : searchQuery && (
                        <button onClick={() => { setSearchQuery(""); setSearchResults(null); }} className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer">
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showSearchResults && searchQuery.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute top-full left-0 mt-2 w-full bg-white border border-zinc-200 shadow-md rounded-2xl overflow-hidden py-2 z-50 max-h-[60vh] overflow-y-auto custom-scrollbar"
                    >
                        {searchQuery.length < 3 ? (
                            <div className="px-4 py-8 text-center">
                                <Search size={24} className="mx-auto mb-4 text-zinc-400" />
                                <p className="text-sm font-bold text-zinc-700">Lanjutkan Mengetik...</p>
                                <p className="text-xs text-zinc-500 mt-1.5">Minimal 3 karakter.</p>
                            </div>
                        ) : !searchResults ? (
                            <div className="py-8 flex justify-center"><Loader2 size={24} className="animate-spin text-zinc-300" /></div>
                        ) : (
                            <>
                                {searchResults.participants.length === 0 && searchResults.questions.length === 0 ? (
                                    <div className="px-6 py-12 text-center flex flex-col items-center justify-center">
                                        <div className="w-14 h-14 bg-zinc-50 rounded-2xl flex items-center justify-center mb-4 border border-zinc-100 shadow-sm">
                                            <Search size={24} className="text-zinc-300" strokeWidth={1.5} />
                                        </div>
                                        <h3 className="text-sm font-bold text-zinc-900 mb-1">Tidak Ada Hasil</h3>
                                        <p className="text-[11px] text-zinc-500 max-w-50 leading-relaxed font-medium">
                                            Kata kunci "<span className="text-zinc-900 font-bold">{searchQuery}</span>" tidak ditemukan pada data peserta maupun bank soal.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {searchResults.participants.length > 0 && (
                                            <div className="px-2 pb-2 border-b border-zinc-100">
                                                <p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Peserta</p>
                                                {searchResults.participants.map(p => (
                                                    <button
                                                        key={p.id}
                                                        onClick={() => handleResultClick("/admin/participants", {
                                                            selectedItem: p,
                                                            selectedItemId: p.id,
                                                        })}
                                                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
                                                    >
                                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-[10px] shrink-0">{p.name?.charAt(0)}</div>
                                                        <div className="min-w-0"><p className="text-xs font-bold text-zinc-900 truncate">{p.name}</p><p className="text-[10px] text-zinc-500 truncate">{p.email}</p></div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {searchResults.questions.length > 0 && (
                                            <div className="px-2 pt-2">
                                                <p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Soal</p>
                                                {searchResults.questions.map(q => (
                                                    <button
                                                        key={q.id}
                                                        onClick={() => handleResultClick("/admin/questions", {
                                                            initialSearch: searchQuery,
                                                            selectedQuestionId: q.id,
                                                        })}
                                                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold text-[10px] shrink-0">Q</div>
                                                        <div className="min-w-0"><p className="text-xs font-bold text-zinc-900 line-clamp-1" dangerouslySetInnerHTML={{ __html: q.question_text }} /><p className="text-[10px] text-zinc-500 uppercase font-bold">{q.category?.name || "UMUM"}</p></div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default GlobalSearch;
