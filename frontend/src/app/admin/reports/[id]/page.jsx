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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
    Shield, 
    MessageSquare, 
    Clock, 
    User, 
    Store, 
    Package,
    AlertTriangle,
    CheckCircle,
    XCircle
} from 'lucide-react';

export default function IndividualReportPage() {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [actionDialogOpen, setActionDialogOpen] = useState(false);
    const [selectedAction, setSelectedAction] = useState('');
    const [actionTarget, setActionTarget] = useState('user'); // 'user' or 'store'
    const [banDuration, setBanDuration] = useState('');
    const [banDurationType, setBanDurationType] = useState('days');
    const [actionReason, setActionReason] = useState('');
    
    const params = useParams();
    const { id: reportId } = params;

    const fetchReport = async () => {
        if (reportId) {
            try {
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
            await api.post(`/admin/reports/${reportId}/message`, { text: message });
            toast({ title: "Success", description: "Message sent to user." });
            setMessage('');
            fetchReport();
        } catch (error) {
            toast({ title: "Error", description: "Failed to send message.", variant: "destructive" });
        }
    };

    const handleAction = async () => {
        try {
            const actionData = {
                action: selectedAction,
                target: actionTarget,
                reason: actionReason
            };

            // Add duration for time-limited actions
            if (['tempban', 'mute'].includes(selectedAction) && banDuration) {
                actionData.duration = parseInt(banDuration);
                actionData.durationType = banDurationType;
            }

            await api.post(`/admin/reports/${reportId}/action`, actionData);
            toast({ title: "Action Applied", description: `${selectedAction} action has been applied successfully.` });
            setActionDialogOpen(false);
            resetActionForm();
            fetchReport();
        } catch (error) {
            toast({ title: "Error", description: "Failed to perform action.", variant: "destructive" });
        }
    };

    const resetActionForm = () => {
        setSelectedAction('');
        setActionTarget('user');
        setBanDuration('');
        setBanDurationType('days');
        setActionReason('');
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'resolved': return 'bg-green-100 text-green-800';
            case 'dismissed': return 'bg-gray-100 text-gray-800';
            case 'escalated': return 'bg-red-100 text-red-800';
            default: return 'bg-blue-100 text-blue-800';
        }
    };

    const getSeverityColor = (reason) => {
        const highSeverity = ['harassment', 'illegal', 'fraud', 'violence'];
        const mediumSeverity = ['spam', 'inappropriate', 'copyright'];
        
        if (highSeverity.some(s => reason?.toLowerCase().includes(s))) {
            return 'text-red-600';
        } else if (mediumSeverity.some(s => reason?.toLowerCase().includes(s))) {
            return 'text-orange-600';
        }
        return 'text-yellow-600';
    };

    if (loading) return <PageSkeleton />;
    if (!report) return <div className="text-center py-8">Report not found.</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <Link href="/admin/reports" className="text-sm text-muted-foreground hover:underline flex items-center gap-1 mb-2">
                        ← Back to Reports
                    </Link>
                    <h1 className="text-2xl font-semibold">Report Case #{report._id.substring(0, 8)}</h1>
                    <p className="text-muted-foreground">
                        Reported product: <Link href={`/products/${report.reportedProduct.slug}`} className="text-primary hover:underline font-medium">{report.reportedProduct.name}</Link>
                    </p>
                </div>
                <Badge className={getStatusColor(report.status)}>{report.status}</Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Case Information */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Shield className="h-4 w-4" />
                                Case Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-xs text-muted-foreground">Reporter</Label>
                                    <p className="font-medium flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        {report.reporter.username}
                                    </p>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Store Owner</Label>
                                    <p className="font-medium flex items-center gap-1">
                                        <Store className="h-3 w-3" />
                                        {report.reportedSeller.username}
                                    </p>
                                </div>
                            </div>
                            
                            <Separator />
                            
                            <div>
                                <Label className="text-xs text-muted-foreground">Report Reason</Label>
                                <p className={`font-medium ${getSeverityColor(report.reason)}`}>{report.reason}</p>
                            </div>
                            
                            <div>
                                <Label className="text-xs text-muted-foreground">Reported On</Label>
                                <p className="font-medium flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {new Date(report.createdAt).toLocaleString()}
                                </p>
                            </div>

                            {report.description && (
                                <>
                                    <Separator />
                                    <div>
                                        <Label className="text-xs text-muted-foreground">Description</Label>
                                        <p className="text-sm mt-1 p-2 bg-muted rounded text-muted-foreground">{report.description}</p>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* Action Panel */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <AlertTriangle className="h-4 w-4" />
                                Moderation Actions
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <AlertDialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
                                <AlertDialogTrigger asChild>
                                    <Button 
                                        variant="destructive" 
                                        className="w-full"
                                        onClick={() => setActionDialogOpen(true)}
                                    >
                                        Take Action
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="max-w-md">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Moderation Action</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Configure and apply a moderation action for this report.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    
                                    <div className="space-y-4 py-4">
                                        <div>
                                            <Label>Action Type</Label>
                                            <Select value={selectedAction} onValueChange={setSelectedAction}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select action" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="warn">Issue Warning</SelectItem>
                                                    <SelectItem value="mute">Temporary Mute</SelectItem>
                                                    <SelectItem value="tempban">Temporary Ban</SelectItem>
                                                    <SelectItem value="permaban">Permanent Ban</SelectItem>
                                                    <SelectItem value="delete_product">Delete Product</SelectItem>
                                                    <SelectItem value="suspend_store">Suspend Store</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <Label>Target</Label>
                                            <Select value={actionTarget} onValueChange={setActionTarget}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="user">User Account</SelectItem>
                                                    <SelectItem value="store">Store/Shop</SelectItem>
                                                    <SelectItem value="product">Product Only</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {(['tempban', 'mute', 'suspend_store'].includes(selectedAction)) && (
                                            <div className="flex gap-2">
                                                <div className="flex-1">
                                                    <Label>Duration</Label>
                                                    <Input
                                                        type="number"
                                                        placeholder="Duration"
                                                        value={banDuration}
                                                        onChange={(e) => setBanDuration(e.target.value)}
                                                        min="1"
                                                    />
                                                </div>
                                                <div className="w-24">
                                                    <Label>Unit</Label>
                                                    <Select value={banDurationType} onValueChange={setBanDurationType}>
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="hours">Hours</SelectItem>
                                                            <SelectItem value="days">Days</SelectItem>
                                                            <SelectItem value="weeks">Weeks</SelectItem>
                                                            <SelectItem value="months">Months</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                        )}

                                        <div>
                                            <Label>Reason (Internal)</Label>
                                            <Textarea
                                                placeholder="Document the reason for this action..."
                                                value={actionReason}
                                                onChange={(e) => setActionReason(e.target.value)}
                                                rows={3}
                                            />
                                        </div>
                                    </div>

                                    <AlertDialogFooter>
                                        <AlertDialogCancel onClick={resetActionForm}>Cancel</AlertDialogCancel>
                                        <AlertDialogAction 
                                            onClick={handleAction}
                                            disabled={!selectedAction || !actionReason.trim()}
                                            className="bg-destructive hover:bg-destructive/90"
                                        >
                                            Apply Action
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="flex-1"
                                    onClick={() => handleAction({ action: 'resolve' })}
                                >
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Resolve
                                </Button>
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="flex-1"
                                    onClick={() => handleAction({ action: 'dismiss' })}
                                >
                                    <XCircle className="h-3 w-3 mr-1" />
                                    Dismiss
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Communication Log */}
                <div className="lg:col-span-2">
                    <Card className="h-fit">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <MessageSquare className="h-4 w-4" />
                                Communication Log
                            </CardTitle>
                            <CardDescription>Messages are visible to the reported user</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-80 overflow-y-auto space-y-3 border rounded-lg p-4 bg-slate-50/50">
                                {report.communicationThread && report.communicationThread.length > 0 ? (
                                    report.communicationThread.map(msg => (
                                        <div key={msg._id} className={`flex flex-col ${msg.senderType === 'Moderator' ? 'items-end' : 'items-start'}`}>
                                            <div className={`rounded-lg px-3 py-2 max-w-sm ${
                                                msg.senderType === 'Moderator' 
                                                    ? 'bg-primary text-primary-foreground' 
                                                    : 'bg-white border shadow-sm'
                                            }`}>
                                                <p className="text-sm">{msg.text}</p>
                                            </div>
                                            <span className="text-xs text-muted-foreground mt-1 px-1">
                                                {msg.senderType} • {new Date(msg.timestamp).toLocaleTimeString()}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                        <p className="text-sm">No messages yet</p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="mt-4 space-y-2">
                                <Textarea 
                                    placeholder="Type your message to the store owner..."
                                    value={message} 
                                    onChange={(e) => setMessage(e.target.value)} 
                                    rows={3}
                                />
                                <Button 
                                    onClick={handleSendMessage}
                                    disabled={!message.trim()}
                                    className="w-full"
                                >
                                    Send Message
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

function PageSkeleton() {
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-96" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-6">
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
                <div className="lg:col-span-2">
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        </div>
    );
}