'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from '@/components/ui/skeleton';

const PayoutsTab = ({ store }) => {
    const [earnings, setEarnings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (store) {
            setLoading(true);
            api.get(`/analytics/earnings/${store._id}`)
                .then(response => {
                    setEarnings(response.data);
                })
                .catch(err => {
                    console.error("Failed to fetch earnings data:", err);
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [store]);

    const formatCurrency = (amount) => `$${(amount / 100).toFixed(2)}`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
    });

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    if (earnings.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Payouts</CardTitle>
                    <CardDescription>A detailed history of all your sales and earnings.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-center text-muted-foreground py-8">You haven't made any sales yet.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Payouts</CardTitle>
                <CardDescription>A detailed history of all your sales and earnings.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Product</TableHead>
                            <TableHead className="text-right">Revenue</TableHead>
                            <TableHead className="text-right">Platform Fee</TableHead>
                            <TableHead className="text-right">Net Earnings</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {earnings.map((earning) => (
                            // --- THIS IS THE FIX ---
                            // Change the key to the new unique identifier.
                            <TableRow key={earning.uniqueKey}>
                                <TableCell>{formatDate(earning.date)}</TableCell>
                                <TableCell className="font-medium">{earning.productName}</TableCell>
                                <TableCell className="text-right">{formatCurrency(earning.revenue)}</TableCell>
                                <TableCell className="text-right text-destructive">-{formatCurrency(earning.platformFee)}</TableCell>
                                <TableCell className="text-right font-semibold text-green-600">{formatCurrency(earning.netEarning)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

export default PayoutsTab;