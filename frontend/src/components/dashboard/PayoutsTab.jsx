'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from '@/components/ui/skeleton';

const PayoutsTab = ({ store }) => {
    const [payouts, setPayouts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (store) {
            setLoading(true);
            // Fetch from the new, dedicated payouts endpoint
            api.get(`/payouts/mystore?storeId=${store._id}`)
                .then(response => {
                    setPayouts(response.data);
                })
                .catch(err => {
                    console.error("Failed to fetch payouts data:", err);
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [store]);

    const formatCurrency = (amount) => `$${parseFloat(amount).toFixed(2)}`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    });

    const getStatusVariant = (status) => {
        switch (status) {
            case 'paid': return 'success';
            case 'processing': return 'secondary';
            case 'failed': return 'destructive';
            default: return 'outline'; // pending
        }
    };

    if (loading) {
        return <Skeleton className="w-full h-64" />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Payout History</CardTitle>
                <CardDescription>
                    A summary of all payouts for your store. Payouts are generated monthly.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Payout Date</TableHead>
                            <TableHead>Gross Revenue</TableHead>
                            <TableHead>Platform Fee</TableHead>
                            <TableHead className="text-right">Net Payout</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {payouts.length > 0 ? payouts.map((payout) => (
                            <TableRow key={payout.id}>
                                <TableCell className="font-medium">{formatDate(payout.payout_date)}</TableCell>
                                <TableCell>{formatCurrency(payout.gross_revenue)}</TableCell>
                                <TableCell className="text-destructive">-{formatCurrency(payout.platform_fee)}</TableCell>
                                <TableCell className="text-right font-semibold text-green-600">
                                    {formatCurrency(payout.net_payout)}
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge variant={getStatusVariant(payout.status)} className="capitalize">
                                        {payout.status}
                                    </Badge>
                                </TableCell>
                            </TableRow>
                        )) : (
                             <TableRow>
                                <TableCell colSpan="5" className="text-center h-24">
                                    No payouts have been generated for your store yet.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

export default PayoutsTab;