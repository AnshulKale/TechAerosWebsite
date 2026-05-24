'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardProvider, useDashboard } from '@/context/dashboard/DashboardContext';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// UI Components
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  PlusCircle, Eye, BarChart, Package, Settings, CreditCard, ShoppingCart, ChevronsLeft, Trash2, Menu, X
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import CreateStoreForm from '@/components/dashboard/CreateStoreForm';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: BarChart },
  { href: '/dashboard/products', label: 'Products', icon: Package },
  { href: '/dashboard/orders', label: 'Sales', icon: ShoppingCart },
  { href: '/dashboard/payouts', label: 'Payouts', icon: CreditCard },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart },
  { href: '/dashboard/settings', label: 'Store Settings', icon: Settings },
];

// --- Reusable store controls block (used in both sidebar and mobile top area) ---
function StoreControls({ stores, selectedStore, setSelectedStore, showDeleteConfirm, setShowDeleteConfirm,
  transferStoreId, setTransferStoreId, isDeleting, handleDeleteStore, onNewStore }) {
  return (
    <div className="space-y-2 min-w-0">
      <h2 className="text-lg font-semibold">My Stores</h2>
      {stores.length > 0 && selectedStore && (
        <Select value={selectedStore._id} onValueChange={(id) => setSelectedStore(stores.find(s => s._id === id))}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Select a store…" /></SelectTrigger>
          <SelectContent>
            {stores.map(s => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {selectedStore && (
        <Button variant="outline" size="sm" asChild className="w-full">
          <Link href={`/store/${selectedStore.slug}`}><Eye className="mr-2 h-4 w-4" />View Store</Link>
        </Button>
      )}
      <Button variant="outline" size="sm" className="w-full" onClick={onNewStore}>
        <PlusCircle className="mr-2 h-4 w-4" />New Store
      </Button>
      {selectedStore && !showDeleteConfirm && (
        <Button variant="ghost" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => setShowDeleteConfirm(true)}>
          <Trash2 className="mr-2 h-4 w-4" />Delete Store
        </Button>
      )}
      {selectedStore && showDeleteConfirm && (
        <div className="border rounded-md p-2 space-y-2">
          <p className="text-xs text-muted-foreground">Delete <span className="font-semibold">{selectedStore.name}</span>?</p>
          {stores.length > 1 && (
            <Select value={transferStoreId} onValueChange={setTransferStoreId}>
              <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="No transfer" /></SelectTrigger>
              <SelectContent>
                {stores.filter(s => s._id !== selectedStore._id).map(s => (
                  <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" className="flex-1 h-7 text-xs" onClick={() => { setShowDeleteConfirm(false); setTransferStoreId(''); }}>Cancel</Button>
            <Button size="sm" variant="destructive" className="flex-1 h-7 text-xs" onClick={handleDeleteStore} disabled={isDeleting}>
              {isDeleting ? '…' : 'Delete'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Nav list (used in desktop sidebar and mobile Sheet) ---
function NavList({ pathname, onNavClick }) {
  return (
    <nav className="flex flex-col space-y-1">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Button key={item.href} asChild variant={isActive ? 'default' : 'ghost'} className="justify-start" onClick={onNavClick}>
            <Link href={item.href}>
              <item.icon className="mr-2 h-4 w-4 flex-shrink-0" />
              {item.label}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}

function DashboardUI({ children }) {
  const pathname = usePathname();
  const { stores, selectedStore, setSelectedStore, loading, setStores } = useDashboard();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [transferStoreId, setTransferStoreId] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const sharedStoreProps = {
    stores, selectedStore, setSelectedStore,
    showDeleteConfirm, setShowDeleteConfirm,
    transferStoreId, setTransferStoreId,
    isDeleting,
    onNewStore: () => setShowCreateForm(true),
    handleDeleteStore: async () => {
      if (!selectedStore) return;
      setIsDeleting(true);
      try {
        await api.delete(`/stores/${selectedStore._id}`, {
          data: transferStoreId ? { transferToStoreId: transferStoreId } : {},
        });
        const remaining = stores.filter(s => s._id !== selectedStore._id);
        setStores(remaining);
        setSelectedStore(remaining[0] || null);
        setShowDeleteConfirm(false);
        setTransferStoreId('');
        toast.success('Store deleted successfully.');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not delete store. Please try again.');
      } finally {
        setIsDeleting(false);
      }
    },
  };

  if (loading) return <DashboardSkeleton />;

  if (stores.length === 0 && !showCreateForm) {
    return <div className="container mx-auto py-8"><CreateStoreForm onStoreCreated={(s) => { setStores([s]); setSelectedStore(s); }} /></div>;
  }
  if (showCreateForm) {
    return <div className="container mx-auto py-8"><CreateStoreForm onStoreCreated={(s) => { setStores(p => [...p, s]); setSelectedStore(s); setShowCreateForm(false); }} onCancel={() => setShowCreateForm(false)} /></div>;
  }

  return (
    <div className="container mx-auto py-4 md:py-8">

      {/* ── Mobile: sticky hamburger strip ── */}
      <div className="flex md:hidden items-center gap-3 mb-4 top-16 z-40 bg-background border-b py-2 -mx-4 px-4">
        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-4 flex flex-col gap-4">
            <SheetTitle className="sr-only">Dashboard Navigation</SheetTitle>
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide pt-2">Navigation</p>
            <NavList pathname={pathname} onNavClick={() => setMobileSheetOpen(false)} />
          </SheetContent>
        </Sheet>
        {/* Active page label */}
        <span className="text-sm font-medium">
          {navItems.find(i => i.href === pathname)?.label || 'Dashboard'}
        </span>
      </div>

      <div className="flex gap-8">

        {/* ── Desktop sidebar ── */}
        <aside className={cn(
          "hidden md:flex sticky top-24 h-[calc(100vh-8rem)] flex-col p-2 transition-all duration-300 ease-in-out rounded-lg border",
          isCollapsed ? "w-[60px] items-center" : "w-[220px] items-stretch"
        )}>
          <div className="flex-grow space-y-4 min-w-0">
            <div className={cn("min-w-0", isCollapsed && "hidden")}>
              <StoreControls {...sharedStoreProps} />
            </div>
            <TooltipProvider delayDuration={0}>
              <nav className={cn("flex flex-col space-y-1 min-w-0", !isCollapsed && "pt-4")}>
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return isCollapsed ? (
                    <Tooltip key={item.href}>
                      <TooltipTrigger asChild>
                        <Button asChild variant={isActive ? 'default' : 'ghost'} className="justify-center h-10 w-10 p-0">
                          <Link href={item.href}><item.icon className="h-4 w-4" /></Link>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right"><p>{item.label}</p></TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button key={item.href} asChild variant={isActive ? 'default' : 'ghost'} className="justify-start">
                      <Link href={item.href}><item.icon className="mr-2 h-4 w-4 flex-shrink-0" />{item.label}</Link>
                    </Button>
                  );
                })}
              </nav>
            </TooltipProvider>
          </div>
          <div className="mt-auto border-t -mx-2 pt-2">
            <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(!isCollapsed)} className="w-full">
              <ChevronsLeft className={cn("h-4 w-4 transition-transform duration-300", isCollapsed && "rotate-180")} />
            </Button>
          </div>
        </aside>

        {/* ── Main content ── */}
        <main className="flex-1 min-w-0 px-5">
          {/* Mobile: store controls always visible above page content */}
          <div className="md:hidden mb-6 p-4 rounded-lg border space-y-3">
            <StoreControls {...sharedStoreProps} />
          </div>
          {children}
        </main>

      </div>
    </div>
  );
}

// Main export remains the same
export default function DashboardLayout({ children }) {
  return (
    <DashboardProvider>
      <DashboardUI>
        {children}
      </DashboardUI>
    </DashboardProvider>
  );
}