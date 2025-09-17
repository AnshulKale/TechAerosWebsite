'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardProvider, useDashboard } from '@/context/dashboard/DashboardContext';
import { cn } from '@/lib/utils';

// UI Components
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  PlusCircle, Eye, BarChart, Package, Settings, CreditCard, ShoppingCart, ChevronsLeft 
} from 'lucide-react';
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import CreateStoreForm from '@/components/dashboard/CreateStoreForm';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: BarChart },
  { href: '/dashboard/products', label: 'Products', icon: Package },
  { href: '/dashboard/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/dashboard/payouts', label: 'Payouts', icon: CreditCard },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart },
  { href: '/dashboard/settings', label: 'Store Settings', icon: Settings },
];

function DashboardUI({ children }) {
  const pathname = usePathname();
  const { stores, selectedStore, setSelectedStore, loading, setStores } = useDashboard();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleStoreCreated = (newStore) => {
    setStores((prevStores) => [...prevStores, newStore]);
    setSelectedStore(newStore);
    setShowCreateForm(false);
  };

  if (loading) return <DashboardSkeleton />;

  if (stores.length === 0 && !showCreateForm) {
    return <div className="container mx-auto py-8"><CreateStoreForm onStoreCreated={handleStoreCreated} /></div>;
  }
  
  if (showCreateForm) {
      return <div className="container mx-auto py-8"><CreateStoreForm onStoreCreated={handleStoreCreated} onCancel={() => setShowCreateForm(false)} /></div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="grid grid-cols-1 md:flex md:gap-8">
        
        {/* ✨ FIX: Simplified sidebar container */}
        <aside className={cn(
        "sticky top-24 h-[calc(100vh-8rem)] flex flex-col p-2 transition-all duration-300 ease-in-out rounded-lg border",
        isCollapsed ? "w-[60px] items-center" : "w-full md:w-[220px] items-stretch"
        )}>
        <div className="flex-grow space-y-4 min-w-0">
            {/* Store selector section */}
            <div className={cn("space-y-2 min-w-0", isCollapsed && "hidden")}>
                <div className="flex justify-between items-center min-w-0">
                    <h2 className="text-lg font-semibold whitespace-nowrap truncate">My Stores</h2>
                </div>
                {stores.length > 0 && selectedStore && (
                <Select
                    value={selectedStore._id}
                    onValueChange={(storeId) => setSelectedStore(stores.find(s => s._id === storeId))}
                >
                    <SelectTrigger className="w-full min-w-0">
                    <div className="truncate w-full text-left min-w-0">
                        <SelectValue placeholder="Select a store..." />
                    </div>
                    </SelectTrigger>
                    <SelectContent>
                    {stores.map(s => (
                        <SelectItem key={s._id} value={s._id} className="truncate">
                        {s.name}
                        </SelectItem>
                    ))}
                    </SelectContent>
                </Select>
                )}
                {selectedStore && (
                <Button variant="outline" size="sm" asChild className="w-full min-w-0">
                    <Link href={`/store/${selectedStore.slug}`} className="truncate">
                    <Eye className="mr-2 h-4 w-4 flex-shrink-0" /> 
                    <span className="truncate">View Store</span>
                    </Link>
                </Button>
                )}
            </div>
            
            <TooltipProvider delayDuration={0}>
            <nav className="flex flex-col space-y-1 pt-4 min-w-0">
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
                    <Button key={item.href} asChild variant={isActive ? 'default' : 'ghost'} className="justify-start min-w-0">
                    <Link href={item.href} className="flex items-center min-w-0">
                        <item.icon className="mr-2 h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{item.label}</span>
                    </Link>
                    </Button>
                );
                })}
            </nav>
            </TooltipProvider>
        </div>

        {/* Collapse button */}
        <div className="mt-auto border-t -mx-2 pt-2">
            <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(!isCollapsed)} className="w-full">
            <ChevronsLeft className={cn("h-4 w-4 transition-transform duration-300", isCollapsed && "rotate-180")} />
            </Button>
        </div>
        </aside>
        
        <main className="flex-grow">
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