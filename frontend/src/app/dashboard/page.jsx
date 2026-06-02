'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { BarChart, Package, Settings, ShoppingCart, CreditCard } from 'lucide-react';
import { useDashboard } from "@/context/dashboard/DashboardContext";

const overviewCards = [
    {
        href: "/dashboard/products",
        icon: Package,
        title: "Products",
        description: "Manage your digital assets, add new ones, and see their status."
    },
    {
        href: "/dashboard/orders",
        icon: ShoppingCart,
        title: "Orders",
        description: "View and manage all customer orders and fulfillment."
    },
    {
        href: "/dashboard/payouts",
        icon: CreditCard,
        title: "Payouts",
        description: "Track your earnings and manage your PayPal connection."
    },
    {
        href: "/dashboard/analytics",
        icon: BarChart,
        title: "Analytics",
        description: "Track your store's performance, view sales data, and see top products."
    },
    {
        href: "/dashboard/settings",
        icon: Settings,
        title: "Store Settings",
        description: "Update your store's public name, branding, and description."
    }
];


export default function DashboardOverviewPage() {
  const { selectedStore, loading } = useDashboard();

  if (loading) return <div>Loading...</div>;
  if (!selectedStore) return <div className="text-center">Please select a store to continue.</div>;

  return (
    <div className="space-y-8">
        <div>
            <h1 className="text-3xl font-bold">Dashboard Overview</h1>
            <p className="text-muted-foreground">Quick actions for your store: <span className="font-semibold text-primary">{selectedStore.name}</span></p>
        </div>

        {/* ✨ FIX: Using flex-wrap and justify-center to handle the odd-numbered layout */}
        <div className="flex flex-wrap justify-center gap-6">
            {overviewCards.map((card) => (
                // Set a width for flex items to control how many appear per row
                <div key={card.title} className="w-full sm:w-1/2 md:w-1/3 lg:w-[30%]">
                    {/* ✨ FIX: Using your requested classnames for consistent button alignment */}
                    <Card className="flex flex-col h-full">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <card.icon className="h-5 w-5" /> {card.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col flex-1">
                            <CardDescription className="mb-2">{card.description}</CardDescription>
                            <Button asChild className="mt-auto w-full">
                                <Link href={card.href}>Manage {card.title}</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            ))}
        </div>
    </div>
  );
}