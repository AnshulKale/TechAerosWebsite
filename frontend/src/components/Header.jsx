'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Bell, ShoppingCart, Upload, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';

// --- ALGOLIA IMPORTS ---
import algoliasearch from 'algoliasearch/lite';
import { InstantSearch, useSearchBox, useHits } from 'react-instantsearch-hooks-web';

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// --- ALGOLIA SETUP ---
const searchClient = algoliasearch(
  process.env.NEXT_PUBLIC_ALGOLIA_APP_ID,
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_ONLY_KEY
);

// --- UPDATED AUTOCOMPLETE COMPONENT ---
function Autocomplete() {
  const { query, refine } = useSearchBox();
  const { hits } = useHits();
  const router = useRouter();
  const [isSearching, setIsSearching] = useState(false);
  const [isSuggestionsVisible, setIsSuggestionsVisible] = useState(true); // 1. State to control visibility
  const autocompleteRef = useRef(null); // 2. Ref to track the component's container

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    toast.info('Finding the best results for you...');
    try {
      const response = await fetch('/api/search-to-filter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      if (!response.ok) throw new Error('Search failed');
      const { url } = await response.json();
      router.push(url);
    } catch (error) {
      toast.error('Could not perform search.');
      router.push(`/products?query=${encodeURIComponent(query)}`);
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    refine('');
  };

  // 3. Effect to handle clicks outside the component
  useEffect(() => {
    function handleClickOutside(event) {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setIsSuggestionsVisible(false);
      }
    }
    // Bind the event listener
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      // Unbind the event listener on clean up
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [autocompleteRef]);

  return (
    <div className="relative w-full max-w-md" ref={autocompleteRef}> {/* 4. Attach the ref */}
      <form onSubmit={handleSearchSubmit}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <Input
          type="search"
          placeholder="Search products..."
          className="pl-10 h-10 rounded-full bg-gray-800 border-gray-600 text-white"
          value={query}
          onChange={(e) => refine(e.currentTarget.value)}
          onFocus={() => setIsSuggestionsVisible(true)} // 5. Show suggestions on focus
          disabled={isSearching}
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 hover:text-white"
          >
            <X />
          </button>
        )}
      </form>

      {/* 6. Use the visibility state to show/hide the dropdown */}
      {isSuggestionsVisible && query.length > 0 && hits.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-50">
          <ul className="divide-y divide-gray-700">
            {hits.slice(0, 5).map(hit => (
              <li key={hit.objectID}>
                <Link 
                  href={`/products/${hit.slug}`} 
                  className="flex items-center p-3 hover:bg-gray-700"
                  onClick={() => setIsSuggestionsVisible(false)} // Hide on click
                >
                  <div className="ml-3">
                    <p className="text-sm font-medium text-white">{hit.name}</p>
                    <p className="text-xs text-gray-400">{hit.category}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// --- MAIN HEADER COMPONENT (UNCHANGED) ---
export default function Header() {
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const controlNavbar = () => {
      if (typeof window !== 'undefined') {
        if (window.scrollY > lastScrollY && window.scrollY > 80) {
          setIsVisible(false);
        } else {
          setIsVisible(true);
        }
        setLastScrollY(window.scrollY);
      }
    };
    window.addEventListener('scroll', controlNavbar);
    return () => window.removeEventListener('scroll', controlNavbar);
  }, [lastScrollY]);

  return (
    <header className={`sticky top-0 z-50 w-full border-b border-gray-700 bg-gray-900 text-gray-300 transition-transform duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex gap-6 md:gap-10">
          <Link href="/" className="flex items-center space-x-2">
            <span className="inline-block font-bold text-white">TechAeros</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-8">
          <InstantSearch searchClient={searchClient} indexName="products">
            <Autocomplete />
          </InstantSearch>
        </div>

        <div className="flex items-center justify-end space-x-2 md:space-x-4">
          {isAuthenticated ? (
            <>
              <Button variant="ghost" size="icon" asChild>
                <Link href="/dashboard/upload"><Upload className="h-5 w-5" /></Link>
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>
                </PopoverTrigger>
                <PopoverContent className="w-80"><p>No new notifications.</p></PopoverContent>
              </Popover>
              <Button variant="ghost" size="icon" className="relative" asChild>
                <Link href="/cart">
                  <ShoppingCart className="h-5 w-5" />
                  {itemCount > 0 && (<span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">{itemCount > 9 ? '9+' : itemCount}</span>)}
                </Link>
              </Button>
              <Button variant="outline">Orders</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="/avatars/01.png" alt="User avatar" />
                      <AvatarFallback>{user?.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link href="/profile">Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/dashboard">Dashboard</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center space-x-2">
              <Button asChild><Link href="/login">Login</Link></Button>
              <Button variant="secondary" asChild><Link href="/register">Sign Up</Link></Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
