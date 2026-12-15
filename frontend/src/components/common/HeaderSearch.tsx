'use client';

import { Search, X } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';

export default function HeaderSearch() {
  const { globalSearch, setGlobalSearch } = useUiStore();

  return (
    <div className="relative hidden md:block">
      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        placeholder="Tìm kiếm..."
        value={globalSearch}
        onChange={(e) => setGlobalSearch(e.target.value)}
        className="h-8 w-48 focus:w-64 rounded-full border border-slate-200 bg-slate-50/80 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 transition-all duration-200 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      />
      {globalSearch && (
        <button
          type="button"
          onClick={() => setGlobalSearch('')}
          aria-label="Xóa tìm kiếm"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-0 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
