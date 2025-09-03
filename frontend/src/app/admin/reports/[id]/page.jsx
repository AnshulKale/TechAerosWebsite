'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function IndividualReportPage() {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const params = useParams();
    const { id: reportId } = params;

    const fetchReport = async () => {
        if (reportId) {
            try {
                // IMPORTANT: Create this backend endpoint
                const { data } = await api.get(`/admin/reports/${reportId}`);
                setReport(data);
            } catch (err) {
                console.error(err);
                toast({ title: "Error", description: "Failed to fetch report details.", variant: "destructive" });
            } finally {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        fetchReport();
    }, [reportId]);
    
    const handleSendMessage = async () => {
        if (!message.trim()) return;
        try {
            // IMPORTANT: Create this backend endpoint
            await api.post(`/admin/reports/${reportId}/message`, { text: message });
            toast({ title: "Success", description: "Message sent to user." });
            setMessage('');
            fetchReport(); // Re-fetch to show the new message
        } catch (error) {
            toast({ title: "Error", description: "Failed to send message.", variant: "destructive" });
        }
    };

    const handleAction = async (action, details = {}) => {
        try {
            // IMPORTANT: Create this backend endpoint
            await api.post(`/admin/reports/${reportId}/action`, { action, ...details });
            toast({ title: "Action Taken", description: `Case action '${action}' was successful.` });
            fetchReport(); // Re-fetch to show updated status
        } catch (error) {
            toast({ title: "Error", description: "Failed to perform action.", variant: "destructive" });
        }
    };

    if (loading) return <PageSkeleton />;
    if (!report) return <div className="text-center">Report not found.</div>;

    return (
        <div className="max-w-6xl mx-auto">
            <Link href="/admin/reports" className="text-sm text-muted-foreground mb-4 inline-block hover:underline">&larr; Back to all reports</Link>
            <h1 className="text-3xl font-bold mb-1">Report Case #{report._id.substring(0, 8)}</h1>
            <p className="text-muted-foreground mb-6">Reviewing report against product: <Link href={`/products/${report.reportedProduct.slug}`} className="text-primary hover:underline">{report.reportedProduct.name}</Link></p>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Details & Actions */}
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Case Details</CardTitle></CardHeader>
                        <CardContent className="space-y-3 text-sm">
                           <DetailRow label="Status" value={<Badge>{report.status}</Badge>} />
                           <DetailRow label="Reason" value={report.reason} />
                           <DetailRow label="Reported By" value={report.reporter.username} />
                           <DetailRow label="Store Owner" value={report.reportedUser.username} />
                           <DetailRow label="Reported On" value={new Date(report.createdAt).toLocaleString()} />
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader><CardTitle>Moderator Actions</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-2 gap-2">
                            <ConfirmActionButton action="WARN_USER" onConfirm={() => handleAction('WARN_USER')} label="Warn User" variant="secondary" />
                            <ConfirmActionButton action="DELETE_PRODUCT" onConfirm={() => handleAction('DELETE_PRODUCT')} label="Delete Product" variant="destructive" />
                            <ConfirmActionButton action="TEMPBAN_USER" onConfirm={() => handleAction('TEMPBAN_USER')} label="Temp Ban" variant="destructive" />
                            <ConfirmActionButton action="PERMABAN_USER" onConfirm={() => handleAction('PERMABAN_USER')} label="Permaban" variant="destructive" />
                            <ConfirmActionButton action="RESOLVE" onConfirm={() => handleAction('RESOLVE')} label="Mark as Resolved" variant="default" className="col-span-2" />
                            <ConfirmActionButton action="DISMISS" onConfirm={() => handleAction('DISMISS')} label="Dismiss Report" variant="outline" className="col-span-2" />
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Communication Log */}
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader><CardTitle>Communication Log</CardTitle><CardDescription>Messages sent here are visible to the reported user.</CardDescription></CardHeader>
                        <CardContent>
                            <div className="h-96 overflow-y-auto space-y-4 border p-4 rounded-md bg-stone-50">
                                {report.communicationLog.length > 0 ? report.communicationLog.map(msg => (
                                    <div key={msg._id} className={`flex flex-col ${msg.senderType === 'Moderator' ? 'items-end' : 'items-start'}`}>
                                        <div className={`rounded-lg px-4 py-2 max-w-sm ${msg.senderType === 'Moderator' ? 'bg-primary text-primary-foreground' : 'bg-white'}`}>
                                            <p className="text-sm">{msg.text}</p>
                                        </div>
                                        <span className="text-xs text-muted-foreground mt-1">{msg.senderType} - {new Date(msg.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                )) : <p className="text-sm text-center text-muted-foreground">No messages yet.</p>}
                            </div>
                            <div className="mt-4 flex flex-col gap-2">
                                <Textarea placeholder="Write a message to the store owner..." value={message} onChange={(e) => setMessage(e.target.value)} />
                                <Button onClick={handleSendMessage}>Send Message</Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

function DetailRow({ label, value }) {
    return (
        <div className="flex justify-between">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-right">{value}</span>
        </div>
    );
}

function ConfirmActionButton({ action, onConfirm, label, variant, className }) {
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant={variant} className={className}>{label}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action, '{label}', will be logged and may notify the user. This cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>Confirm Action</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}


function PageSkeleton() {
    return (
        <div>
            <Skeleton className="h-6 w-1/4 mb-6" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-6">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
                <div className="lg:col-span-2">
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        </div>
    );
}