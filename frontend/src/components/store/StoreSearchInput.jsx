'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import api from '@/lib/api';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';

export default function StoreSearchInput() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  
<<<<<<< HEAD:frontend/src/components/StoreSearchInput.jsx
  // FIX: Reads 'query' from URL to stay in sync
  const [searchTerm, setSearchTerm] = useState(searchParams.get('query') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);
=======
  const [searchTerm, setSearchTerm] = useState(searchParams.get('query') || '');
>>>>>>> 8b5b909c47b913e8325ffc88ef0ea936f9e90a8e:frontend/src/components/store/StoreSearchInput.jsx

  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  // This is your suggestion logic - it is correct and has been restored.
  useEffect(() => {
<<<<<<< HEAD:frontend/src/components/StoreSearchInput.jsx
    const fetchSuggestions = async () => {
      if (debouncedSearchTerm.length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const storeSlug = pathname.split('/')[2];
        // It correctly calls the suggestions endpoint
        const response = await api.get(`/products/suggestions?query=${debouncedSearchTerm}&storeSlug=${storeSlug}`);
        setSuggestions(response.data.suggestions || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Failed to fetch suggestions:', error);
      }
    };
    fetchSuggestions();
  }, [debouncedSearchTerm, pathname]);
=======
    setSearchTerm(searchParams.get('query') || '');
  }, [searchParams]);
>>>>>>> 8b5b909c47b913e8325ffc88ef0ea936f9e90a8e:frontend/src/components/store/StoreSearchInput.jsx

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlWithSearch(searchTerm);
  };
  
  const handleSuggestionClick = (suggestion) => {
    setSearchTerm(suggestion);
    updateUrlWithSearch(suggestion);
  };
  
  const updateUrlWithSearch = (term) => {
    setShowSuggestions(false);
    const params = new URLSearchParams(searchParams);
<<<<<<< HEAD:frontend/src/components/StoreSearchInput.jsx
    if (term.trim()) {
      // FIX: Sets the parameter as 'query' to match the backend
      params.set('query', term.trim());
    } else {
      // FIX: Deletes the 'query' parameter
=======

    if (searchTerm.trim()) {
      params.set('query', searchTerm.trim());
    } else {
>>>>>>> 8b5b909c47b913e8325ffc88ef0ea936f9e90a8e:frontend/src/components/store/StoreSearchInput.jsx
      params.delete('query');
    }
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  };

  // This is also your correct logic for handling clicks outside the search box.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
<<<<<<< HEAD:frontend/src/components/StoreSearchInput.jsx
    <div className="relative w-full md:w-1/2" ref={searchRef}>
      <form onSubmit={handleSearchSubmit}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search within this store..."
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
        />
      </form>
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border rounded-lg shadow-lg z-50">
          <ul>
            {suggestions.map((suggestion, index) => (
              <li key={index}>
                <button
                  type="button"
                  className="w-full text-left px-4 py-2 hover:bg-accent"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
=======
    <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
      <Input
        type="text"
        placeholder="Search within this store..."
        className="pl-10"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={updateSearch} // Also update when user clicks away
      />
    </form>
>>>>>>> 8b5b909c47b913e8325ffc88ef0ea936f9e90a8e:frontend/src/components/store/StoreSearchInput.jsx
  );
}

