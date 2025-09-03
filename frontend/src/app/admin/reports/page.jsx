'use client';

import { useState, useEffect, useMemo } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminReportsPage() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('open');

    useEffect(() => {
        const fetchReports = async () => {
            setLoading(true);
            try {
                // IMPORTANT: Create this backend endpoint
                const { data } = await api.get('/admin/reports'); 
                setReports(data || []);
            } catch (error) {
                console.error("Failed to fetch reports:", error);
                setReports([]); // Ensure reports is an array on error
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, []);

    const filteredReports = useMemo(() => {
        if (!reports.length) return { open: [], closed: [] };

        const lowercasedFilter = searchTerm.toLowerCase();

        const open = reports.filter(report => 
            (report.status === 'Open' || report.status === 'In Review') &&
            (report._id.toLowerCase().includes(lowercasedFilter) ||
             report.reporter?.username.toLowerCase().includes(lowercasedFilter) ||
             report.reportedProduct?.name.toLowerCase().includes(lowercasedFilter) ||
             report.reportedUser?.username.toLowerCase().includes(lowercasedFilter))
        );
        const closed = reports.filter(report => 
            (report.status === 'Resolved' || report.status === 'Dismissed') &&
            (report._id.toLowerCase().includes(lowercasedFilter) ||
             report.reporter?.username.toLowerCase().includes(lowercasedFilter) ||
             report.reportedProduct?.name.toLowerCase().includes(lowercasedFilter) ||
             report.reportedUser?.username.toLowerCase().includes(lowercasedFilter))
        );
        
        return { open, closed };
    }, [reports, searchTerm]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Content Reports</CardTitle>
                <CardDescription>Review and manage user-submitted reports from across the platform.</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <div className="flex justify-between items-center mb-4">
                        <TabsList>
                            <TabsTrigger value="open">Open Cases</TabsTrigger>
                            <TabsTrigger value="closed">Closed Cases</TabsTrigger>
                        </TabsList>
                        <div className="w-full max-w-sm">
                            <Input 
                                placeholder="Search by ID, user, product..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <TabsContent value="open">
                        {loading ? <ReportsTableSkeleton /> : <ReportsTable reports={filteredReports.open} />}
                    </TabsContent>
                    <TabsContent value="closed">
                        {loading ? <ReportsTableSkeleton /> : <ReportsTable reports={filteredReports.closed} />}
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}

function ReportsTable({ reports }) {
    const statusVariant = {
        'Open': 'destructive',
        'In Review': 'secondary',
        'Resolved': 'default',
        'Dismissed': 'outline'
    };

    if (reports.length === 0) {
        return <div className="text-center text-muted-foreground p-8">No reports found.</div>;
    }

    return (
        <div className="border rounded-md">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Case ID</TableHead>
                        <TableHead>Reported Content</TableHead>
                        <TableHead>Reported By</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {reports.map(report => (
                        <TableRow key={report._id}>
                            <TableCell className="font-mono text-xs">{report._id.substring(0, 8)}...</TableCell>
                            <TableCell className="font-medium">{report.reportedProduct?.name || 'N/A'}</TableCell>
                            <TableCell>{report.reporter?.username || 'N/A'}</TableCell>
                            <TableCell>{report.reason}</TableCell>
                            <TableCell>
                                <Badge variant={statusVariant[report.status]}>{report.status}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                                <Button asChild variant="outline" size="sm">
                                    <Link href={`/admin/reports/${report._id}`}>View Case</Link>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

function ReportsTableSkeleton() {
    return (
        <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
            ))}
        </div>
    );
}