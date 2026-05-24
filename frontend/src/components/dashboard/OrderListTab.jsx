'use client';

import { useState, useEffect } from 'react';
import React from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from "@/components/ui/button"; // Import Button
import { ChevronDown } from 'lucide-react';

const OrderListTab = ({ store }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openOrderId, setOpenOrderId] = useState(null); // State to track the open row

    useEffect(() => {
        if (store) {
            setLoading(true);
            api.get(`/orders/mystore?storeId=${store._id}`)
                .then(response => setOrders(response.data))
                .catch(err => console.error("Failed to fetch store orders:", err))
                .finally(() => setLoading(false));
        }
    }, [store]);

    const formatCurrency = (amount) => `$${parseFloat(amount).toFixed(2)}`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

    const handleToggle = (orderId) => {
        setOpenOrderId(prevId => (prevId === orderId ? null : orderId));
    };

    if (loading) return <Skeleton className="h-64 w-full" />;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Sales</CardTitle>
                <CardDescription>A list of all sales made from your store.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12"></TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Items</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {orders.length > 0 ? orders.map((order) => (
                            // Use React.Fragment to group the two rows for each order
                            <React.Fragment key={order.order_id}>
                                <TableRow>
                                    <TableCell>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={() => handleToggle(order.order_id)}
                                            className="h-8 w-8"
                                        >
                                            <ChevronDown 
                                                className={`h-4 w-4 transition-transform ${openOrderId === order.order_id ? 'rotate-180' : ''}`} 
                                            />
                                        </Button>
                                    </TableCell>
                                    <TableCell>{formatDate(order.created_at)}</TableCell>
                                    <TableCell className="font-medium">{order.buyer_username}</TableCell>
                                    <TableCell>{order.items.length} item(s)</TableCell>
                                    <TableCell>
                                        <Badge variant={order.order_status === 'completed' ? 'default' : 'secondary'}>
                                            {order.order_status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-medium">{formatCurrency(order.total_price)}</TableCell>
                                </TableRow>
                                {/* Conditionally render the details row based on the open state */}
                                {openOrderId === order.order_id && (
                                    <tr className="bg-muted/50">
                                        <TableCell colSpan={6} className="p-0">
                                            <div className="p-4">
                                                <p className="text-xs text-muted-foreground mb-3 font-mono">
                                                  Order ID: <span className="select-all text-foreground">#{order.order_id}</span>
                                                </p>
                                                <h4 className="font-semibold mb-2">Order Items:</h4>
                                                <ul className="list-disc pl-5 space-y-1">
                                                    {order.items.map((item, index) => (
                                                        <li key={index} className="flex justify-between">
                                                            <span>{item.name} (x{item.quantity})</span>
                                                            <span className="font-mono">{formatCurrency(item.price)}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </TableCell>
                                    </tr>
                                )}
                            </React.Fragment>
                        )) : (
                            <TableRow>
                                <TableCell colSpan="6" className="text-center h-24">
                                    You haven't made any sales yet.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

export default OrderListTab;