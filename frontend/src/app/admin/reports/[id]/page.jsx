'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import api from '@/lib/api';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

const ReportDetailPage = () => {
  const { id } = useParams();
  const router = useRouter();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchReport = async () => {
    try {
      const response = await api.get(`/admin/reports/${id}`);
      setReport(response.data);
    } catch (err) {
      toast.error('Failed to fetch report details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchReport();
    }
  }, [id]);

  const handleAction = async (action, details = {}) => {
    setIsSubmitting(true);
    try {
      await api.post(`/admin/reports/${id}/action`, { action, details });
      toast.success(`Action '${action.replace('_', ' ')}' was successful.`);
      fetchReport(); // Re-fetch the report to update its status and logs
    } catch (err) {
      toast.error(`Failed to perform action: ${action}.`);
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Message cannot be empty.');
      return;
    }
    handleAction('send_message', { message });
    setMessage('');
  };

  if (loading) {
    return <ReportDetailSkeleton />;
  }

  if (!report) {
    return (
      <div className="text-center p-8">
        <p>Report not found.</p>
        <Button onClick={() => router.push('/admin/reports')} className="mt-4">
          Back to Reports
        </Button>
      </div>
    );
  }

  const { reportedBy, target, reason, additionalComments, status, logs, targetType } = report;

  const getStatusVariant = (status) => {
    switch (status) {
      case 'resolved':
        return 'success';
      case 'dismissed':
        return 'secondary';
      case 'pending':
      default:
        return 'destructive';
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Report Case #{report._id.slice(-6)}</h1>
        <Badge variant={getStatusVariant(status)} className="capitalize">
          {status}
        </Badge>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold text-sm text-gray-500">Reason for Report</h3>
                <p className="text-lg">{reason}</p>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-500">Additional Comments</h3>
                <p>{additionalComments || 'No additional comments provided.'}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Case History & Communication</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {logs && logs.length > 0 ? (
                  logs.map((log) => (
                    <div key={log._id} className="flex items-start space-x-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={log.moderator?.avatarUrl} />
                        <AvatarFallback>{log.moderator?.username?.charAt(0) || 'M'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="font-semibold">{log.moderator?.username || 'System'}</span>
                          <span className="text-gray-500 ml-2">{new Date(log.timestamp).toLocaleString()}</span>
                        </p>
                        <p className="text-sm bg-gray-100 p-2 rounded-md mt-1">
                            <strong>{log.action.replace(/_/g, ' ')}:</strong> {log.details}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No logs for this case yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Moderation Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-semibold">Take Action</h3>
                <div className="flex flex-col space-y-2">
                  <Button variant="outline" onClick={() => handleAction('dismiss_report')} disabled={isSubmitting}>Dismiss Report</Button>
                  <Button variant="destructive" onClick={() => handleAction('delete_product')} disabled={isSubmitting || targetType !== 'Product'}>Delete Product</Button>
                  <Button variant="secondary" onClick={() => handleAction('warn_seller')} disabled={isSubmitting}>Warn Seller</Button>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold">Send Message to Seller</h3>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Your message to the seller..."
                  disabled={isSubmitting}
                />
                <Button onClick={handleSendMessage} disabled={isSubmitting || !message.trim()}>
                  Send Message
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
                <CardTitle>Reported Item</CardTitle>
                <CardDescription>
                    This is the {targetType} that was reported.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {targetType === 'Product' && target ? (
                    <Link href={`/products/${target.slug}`} className="flex items-center space-x-3 group">
                        <Image src={target.images?.[0] || '/placeholder-image.svg'} alt={target.name} className="rounded-md object-cover" width={64} height={64} />
                        <div>
                            <p className="font-semibold group-hover:underline">{target.name}</p>
                            <p className="text-sm text-gray-500">by {target.store?.name}</p>
                        </div>
                    </Link>
                ) : (
                    <p>Details for target type '{targetType}' not available.</p>
                )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Reported By</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center space-x-3">
              <Avatar>
                <AvatarImage src={reportedBy?.avatarUrl} />
                <AvatarFallback>{reportedBy?.username?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{reportedBy?.username}</p>
                <p className="text-sm text-gray-500">Joined {new Date(reportedBy?.createdAt).toLocaleDateString()}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

const ReportDetailSkeleton = () => (
  <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
    <div className="flex justify-between items-center">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-6 w-24" />
    </div>
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-6">
        <Card>
          <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/5 mt-4" />
            <Skeleton className="h-5 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader>
          <CardContent><Skeleton className="h-24 w-full" /></CardContent>
        </Card>
      </div>
      <div className="md:col-span-1 space-y-6">
        <Card>
          <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-16 w-full mt-4" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader>
          <CardContent><Skeleton className="h-16 w-full" /></CardContent>
        </Card>
      </div>
    </div>
  </div>
);

export default ReportDetailPage;