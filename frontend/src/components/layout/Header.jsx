'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Search, ShoppingCart, LayoutDashboard, Code2, Crown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import api from '@/lib/api';
import NotificationBell from '../shared/NotificationBell';

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function Header() {
  const { isAuthenticated, user, logout, loading: authLoading } = useAuth();
  const { itemCount } = useCart();
  const [isVisible, setIsVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const hasAdminAccess = user && (
    user.roles?.some(r => r.name === 'admin' || r.name === 'moderator') ||
    (user.role?.name === 'admin' || user.role?.name === 'moderator')
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  // Dark (hero) mode only on the homepage while the hero is still visible.
  // Every other page always gets the light header.
  const isDarkMode = pathname === '/' && isAtTop;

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
        setSuggestions(response.data.suggestions || []);
        setShowSuggestions(true);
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
    router.push(searchQuery.trim() ? `/products?query=${encodeURIComponent(searchQuery)}` : '/products');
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
    const onScroll = () => {
      const y = window.scrollY;
      setIsAtTop(y < 72);
      setIsVisible(!(y > lastScrollY && y > 80));
      setLastScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lastScrollY]);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-full'} ${isDarkMode ? 'border-b border-white/[0.08]' : 'border-b border-border shadow-[0_2px_16px_rgba(0,0,0,0.08)]'}`}
      style={isDarkMode
        ? { background: '#0F0E1A' }
        : { background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)' }
      }
    >
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <div className="flex gap-6 md:gap-10">
          <Link href="/" className="flex items-center space-x-2">
            <Image width={40} height={40} className="rounded-lg" src="/TechAerosLogo.webp" alt="TechAeros logo" />
            <span className={`hidden sm:inline-block font-bold transition-colors duration-300 ${isDarkMode ? 'text-white' : 'text-foreground'}`}>
              TechAeros
            </span>
          </Link>
        </div>

        {/* Search */}
        <div className="flex flex-1 items-center justify-center px-2 sm:px-8">
          <div className="relative w-full max-w-md" ref={searchRef}>
            <form onSubmit={handleSearch}>
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 z-10 transition-colors duration-300 ${isDarkMode ? 'text-white/40' : 'text-muted-foreground'}`} />
              <Input
                type="search"
                placeholder="Search products..."
                className={`pl-10 h-10 rounded-full transition-all duration-300 ${isDarkMode ? 'bg-white/10 border-white/15 text-white placeholder:text-white/35 focus:border-white/40' : ''}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
              />
            </form>
            {(showSuggestions || isLoadingSuggestions) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden">
                {isLoadingSuggestions ? (
                  <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
                ) : suggestions.length > 0 ? (
                  <ul className="py-1">
                    {suggestions.map((suggestion, index) => (
                      <li key={index}>
                        <button
                          type="button"
                          className="w-full text-left px-4 py-2 hover:bg-accent text-popover-foreground text-sm"
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          {suggestion}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-4 py-3 text-sm text-muted-foreground">
                    No results — press <kbd className="text-xs bg-muted px-1 rounded">Enter</kbd> to search anyway
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Nav actions */}
        <div className={`flex items-center justify-end space-x-2 md:space-x-4 transition-colors duration-300 ${isDarkMode ? 'text-white' : 'text-foreground'}`}>
          {authLoading ? (
            <div className="w-[88px] h-8" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/pricing"
                className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide border transition-all duration-200 shadow-sm ${
                  isDarkMode
                    ? 'bg-amber-400/10 border-amber-400/30 text-amber-300 hover:bg-amber-400/20'
                    : 'bg-amber-500/10 border-amber-500/40 text-amber-600 hover:bg-amber-500/20'
                }`}
              >
                <Crown className="h-3.5 w-3.5 shrink-0" />
                Plans
              </Link>

              <Link
                href="/obfuscator"
                className={`hidden sm:inline-flex items-center mr-3 gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-wide border transition-all duration-200 shadow-sm ${
                  isDarkMode
                    ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                    : 'bg-primary/10 border-primary/40 text-primary hover:bg-primary/20'
                }`}
              >
                <Code2 className="h-3.5 w-3.5 shrink-0" />
                Obfuscator
              </Link>

              <Button variant="ghost" size="icon" asChild aria-label="Go to dashboard"
                className={isDarkMode ? 'hover:bg-white/10' : ''}>
                <Link href="/dashboard/">
                  <LayoutDashboard className="h-5 w-5" />
                </Link>
              </Button>

              <NotificationBell />

              <Button variant="ghost" size="icon" className={`relative ${isDarkMode ? 'hover:bg-white/10' : ''}`} asChild aria-label="View cart">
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
                  <Button variant="ghost" className={`relative h-8 w-8 rounded-full ${isDarkMode ? 'hover:bg-white/10' : ''}`}>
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
                      <Link href="/admin/reports" className="flex items-center text-primary">Admin Panel</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center space-x-2">
              <Button
                asChild
                variant="ghost"
                className={isDarkMode ? 'text-white hover:bg-white/10 hover:text-white' : ''}
              >
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Sign Up</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
