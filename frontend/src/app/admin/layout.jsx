'use client';

import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Flag, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

export default function AdminLayout({ children }) {
    const { user, loading } = useAuth();
    const pathname = usePathname();

    const isAdmin = user?.role?.name === 'admin';

    const navLinks = [
        { href: '/admin/reports', label: 'Reports', icon: Flag, permission: true },
        { href: '/admin/users', label: 'Users', icon: Users, permission: isAdmin }
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Loading user data...</p>
            </div>
        );
    }
    
    // This is a basic redirect if user is not authorized. 
    // You should also protect your API routes on the backend.
    if (!user || !user.role || (user.role.name !== 'admin' && user.role.name !== 'moderator')) {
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