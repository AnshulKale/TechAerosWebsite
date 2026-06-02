'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ShoppingCart, Upload, LayoutDashboard, Code2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import api from '@/lib/api'; 
import NotificationBell from '../shared/NotificationBell'; // Import the new functional component
import { Shield } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";



export default function Header() {
  const { isAuthenticated, user, logout, loading: authLoading } = useAuth();
  const { itemCount } = useCart();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  // Check roles array (post-migration) and fall back to legacy single role field
  const hasAdminAccess = user && (
    user.roles?.some(r => r.name === 'admin' || r.name === 'moderator') ||
    (user.role?.name === 'admin' || user.role?.name === 'moderator')
  );
  // Search and autocomplete state
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();

  // Debounce hook for API calls
  const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
      const handler = setTimeout(() => setDebouncedValue(value), delay);
      return () => clearTimeout(handler);
    }, [value, delay]);
    return debouncedValue;
  };

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedSearchQuery.length < 2) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }
      setIsLoadingSuggestions(true);
      try {
        const response = await api.get(`/products/suggestions?query=${encodeURIComponent(debouncedSearchQuery)}`);
        const results = response.data.suggestions || [];
        setSuggestions(results);
        setShowSuggestions(true); // always show dropdown so user sees "no results" instead of silent disappear
      } catch (error) {
        console.error('Failed to fetch suggestions:', error);
      } finally {
        setIsLoadingSuggestions(false);
      }
    };
    fetchSuggestions();
  }, [debouncedSearchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (!searchQuery.trim()) {
      router.push('/products');
      return;
    }
    router.push(`/products?query=${encodeURIComponent(searchQuery)}`);
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    router.push(`/products?query=${encodeURIComponent(suggestion)}`);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const controlNavbar = () => {
      if (window.scrollY > lastScrollY && window.scrollY > 80) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      setLastScrollY(window.scrollY);
    };
    window.addEventListener('scroll', controlNavbar);
    return () => window.removeEventListener('scroll', controlNavbar);
  }, [lastScrollY]);

  return (
    <header className={`sticky top-0 z-50 w-full border-b border-gray-700 bg-gray-900 text-gray-300 transition-transform duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex gap-6 md:gap-10">
          <Link href="/" className="flex items-center space-x-2">
            <img className='w-10 rounded-lg' src='/TechAerosLogo.webp'></img>
            <span className="hidden sm:inline-block font-bold text-white">TechAeros</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-2 sm:px-8">
          <div className="relative w-full max-w-md" ref={searchRef}>
            <form onSubmit={handleSearch}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 z-10" />
              <Input
                type="search"
                placeholder="Search products..."
                className="pl-10 h-10 rounded-full bg-gray-800 border-gray-600 text-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
              />
            </form>
            {(showSuggestions || isLoadingSuggestions) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 overflow-hidden">
                {isLoadingSuggestions ? (
                  <div className="px-4 py-3 text-sm text-gray-400">Searching...</div>
                ) : suggestions.length > 0 ? (
                  <ul className="py-1">
                    {suggestions.map((suggestion, index) => (
                      <li key={index}>
                        <button
                          type="button"
                          className="w-full text-left px-4 py-2 hover:bg-gray-700 text-white text-sm"
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          {suggestion}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-4 py-3 text-sm text-gray-400">
                    No results — press <kbd className="text-xs bg-gray-700 px-1 rounded">Enter</kbd> to search anyway
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end space-x-2 md:space-x-4">
          {authLoading ? (
            <div className="w-[88px] h-8" /> // placeholder — prevents login↔avatar flicker
          ) : isAuthenticated ? (
            <>
              <Link
                href="/obfuscator"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide bg-gradient-to-r from-violet-500/20 to-cyan-500/20 border border-violet-500/40 text-violet-300 hover:text-white hover:border-violet-400/70 hover:from-violet-500/30 hover:to-cyan-500/30 transition-all duration-200 shadow-sm shadow-violet-900/40"
              >
                <Code2 className="h-3.5 w-3.5 shrink-0" />
                Obfuscator
              </Link>

              <Button variant="ghost" size="icon" asChild>
                <Link href="/dashboard/">
                  <LayoutDashboard  className="h-5 w-5" />
                </Link>
              </Button>
              
              {/* Replace the static Popover with our new functional component */}
              <NotificationBell />

              <Button variant="ghost" size="icon" className="relative" asChild>
                <Link href="/cart">
                  <ShoppingCart className="h-5 w-5" />
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                      {itemCount > 9 ? '9+' : itemCount}
                    </span>
                  )}
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                      <AvatarFallback>{user.name ? user.name[0].toUpperCase() : '?'}</AvatarFallback>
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
                  <DropdownMenuItem asChild><Link href={`/profile/${user.username}`}>Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/purchases">My Purchases</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/account-settings">Settings</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/dashboard">Dashboard</Link></DropdownMenuItem>
                  {hasAdminAccess && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin/reports" className="flex items-center text-primary">
                          Admin Panel
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild><Link href="/profile/orders">My Orders</Link></DropdownMenuItem>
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
