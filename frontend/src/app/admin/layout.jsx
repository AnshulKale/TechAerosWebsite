'use client';

import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Flag, Users, Gift, PackageOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

export default function AdminLayout({ children }) {
    const { user, loading } = useAuth();
    const pathname = usePathname();

    // Check roles array (post-migration) with fallback to legacy single role field
    const userRoleNames = [
      ...(user?.roles?.map(r => r.name) ?? []),
      ...(user?.role?.name ? [user.role.name] : []),
    ];
    const isAdmin     = userRoleNames.includes('admin');
    const isModerator = userRoleNames.includes('moderator');
    const hasAccess   = isAdmin || isModerator;

    const navLinks = [
        { href: '/admin/reports', label: 'Reports', icon: Flag,  permission: true },
        { href: '/admin/users',   label: 'Users',   icon: Users, permission: isAdmin },
        { href: '/admin/grants',  label: 'Grants',  icon: Gift,  permission: isAdmin },
        { href: '/admin/gifts',   label: 'Gifts',   icon: PackageOpen, permission: isAdmin },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Loading user data...</p>
            </div>
        );
    }

    if (!user || !hasAccess) {
         return (
            <div className="flex items-center justify-center min-h-screen">
                <Card className="p-8">
                    <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
                    <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
                     <Link href="/" className="text-sm text-primary hover:underline mt-4 block">
                        &larr; Go back to the homepage
                    </Link>
                </Card>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-5 min-h-screen bg-stone-50">
            <aside className="md:col-span-1 border-r p-6 bg-white">
                <div className="flex items-center gap-2 mb-8">
                    <ShieldCheck className="h-6 w-6 text-primary" />
                    <h2 className="text-xl font-bold">Admin Panel</h2>
                </div>
                <nav className="flex flex-col space-y-2">
                    {navLinks.map(link => link.permission && (
                        <Link 
                            key={link.href} 
                            href={link.href} 
                            className={cn(
                                "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                                { "bg-muted text-primary": pathname.startsWith(link.href) }
                            )}
                        >
                            <link.icon className="h-4 w-4" />
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </aside>
            <main className="md:col-span-4 p-8">
                {children}
            </main>
        </div>
    );
}