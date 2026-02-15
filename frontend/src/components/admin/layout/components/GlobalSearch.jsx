import React from "react";
import { Search, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router";
import { cn } from "@/utils/utils";

const GlobalSearch = ({
    searchQuery, setSearchQuery,
    searchResults, setSearchResults,
    isSearching,
    showSearchResults, setShowSearchResults,
    searchRef
}) => {
    const navigate = useNavigate();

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
                    {isSearching ? (
                        <Loader2 size={14} className="animate-spin text-blue-500" />
                    ) : (
                        searchQuery && (
                            <button
                                onClick={() => { setSearchQuery(""); setSearchResults(null); }}
                                className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        )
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
                                <div className="w-14 h-14 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-400 border border-zinc-200/50">
                                    <Search size={24} />
                                </div>
                                <p className="text-sm font-bold text-zinc-700">Lanjutkan Mengetik...</p>
                                <p className="text-xs text-zinc-500 mt-1.5">Masukkan minimal 3 karakter untuk mencari.</p>
                            </div>
                        ) : !searchResults ? (
                            <div className="py-8 flex justify-center">
                                <Loader2 size={24} className="animate-spin text-zinc-300" />
                            </div>
                        ) : (
                            <>
                                {searchResults.participants.length === 0 && searchResults.questions.length === 0 ? (
                                    <div className="px-4 py-10 text-center">
                                        <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
                                            <Search size={20} className="text-zinc-300" />
                                        </div>
                                        <p className="text-xs text-zinc-500 font-bold">Tidak ada hasil yang cocok.</p>
                                        <p className="text-[10px] text-zinc-400 mt-1 uppercase tracking-tight">Coba gunakan kata kunci lain</p>
                                    </div>
                                ) : (
                                    <>
                                        {searchResults.participants.length > 0 && (
                                            <div className="px-2 pb-2">
                                                <p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Peserta</p>
                                                {searchResults.participants.map(p => (
                                                    <button
                                                        key={p.id}
                                                        onClick={() => {
                                                            navigate("/admin/participants", { state: { selectedItem: p } });
                                                            setShowSearchResults(false);
                                                            setSearchQuery("");
                                                        }}
                                                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
                                                    >
                                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-[10px] shrink-0">{p.name?.charAt(0)}</div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-zinc-900 truncate">{p.name}</p>
                                                            <p className="text-[10px] text-zinc-500 truncate">{p.email}</p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {searchResults.questions.length > 0 && (
                                            <div className={cn("px-2 pt-2 pb-1", searchResults.participants.length > 0 ? "mt-1 border-t border-zinc-100" : "")}>
                                                <p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Soal</p>
                                                {searchResults.questions.map(q => (
                                                    <button
                                                        key={q.id}
                                                        onClick={() => {
                                                            navigate("/admin/questions");
                                                            setShowSearchResults(false);
                                                            setSearchQuery("");
                                                        }}
                                                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
                                                    >
                                                        <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold text-[10px] shrink-0">Q</div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-zinc-900 line-clamp-1" dangerouslySetInnerHTML={{ __html: q.question_text }} />
                                                            <p className="text-[10px] text-zinc-500 uppercase font-bold">{q.category?.name || "UMUM"}</p>
                                                        </div>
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
