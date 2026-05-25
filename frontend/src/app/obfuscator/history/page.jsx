'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { Download, Loader2, ArrowLeft, Zap, Shield, Clock, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

function TierBadge({ tier }) {
  return tier === 'tier1' ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 text-xs font-medium">
      <Zap className="h-3 w-3" /> Tier 1
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2 py-0.5 text-xs font-medium">
      <Shield className="h-3 w-3" /> Tier 2
    </span>
  );
}

function TableSkeleton() {
  return Array.from({ length: 5 }).map((_, i) => (
    <TableRow key={i}>
      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
      <TableCell><Skeleton className="h-8 w-24 rounded-md" /></TableCell>
    </TableRow>
  ));
}

export default function ObfuscatorHistoryPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [jobs, setJobs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [downloading, setDownloading] = useState({}); // { [jobId]: true }

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) { router.push('/login'); return; }

    api.get('/obfuscator/history')
      .then(res => setJobs(res.data))
      .catch(() => toast.error('Failed to load history.'))
      .finally(() => setLoading(false));
  }, [isAuthenticated, authLoading]);

  const handleDownload = async (jobId) => {
    setDownloading(prev => ({ ...prev, [jobId]: true }));
    try {
      const { data } = await api.get(`/obfuscator/download/${jobId}`);
      const a = document.createElement('a');
      a.href = data.downloadUrl;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed.');
    } finally {
      setDownloading(prev => ({ ...prev, [jobId]: false }));
    }
  };

  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const daysLeft = (expiresAt) => {
    const diff = new Date(expiresAt) - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  if (authLoading) return null;

  return (
    <div className="container mx-auto px-4 py-10 max-w-5xl">

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/obfuscator"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Obfuscation History</h1>
          <p className="text-muted-foreground mt-0.5">Your past jobs — files are available for 30 days.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Past Jobs</CardTitle>
          <CardDescription>
            {!loading && `${jobs.length} job${jobs.length !== 1 ? 's' : ''} total`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">File</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Obfuscated</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="pr-6 text-right">Download</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>

              {loading && <TableSkeleton />}

              {!loading && jobs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-16 text-center text-muted-foreground">
                    No obfuscation jobs yet. Go to the{' '}
                    <Link href="/obfuscator" className="text-primary hover:underline">Obfuscator</Link>{' '}
                    to run one.
                  </TableCell>
                </TableRow>
              )}

              {!loading && jobs.map(job => {
                const left = daysLeft(job.fileExpiresAt);
                const expired = job.expired;
                return (
                  <TableRow key={job._id}>

                    {/* Filename */}
                    <TableCell className="pl-6 font-medium">
                      {job.originalFilename}
                    </TableCell>

                    {/* Tier badge */}
                    <TableCell><TierBadge tier={job.tier} /></TableCell>

                    {/* Date */}
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDate(job.createdAt)}
                    </TableCell>

                    {/* Expiry */}
                    <TableCell className="text-sm whitespace-nowrap">
                      {expired ? (
                        <span className="flex items-center gap-1 text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> Expired
                        </span>
                      ) : (
                        <span className={`flex items-center gap-1 ${left <= 5 ? 'text-amber-400' : 'text-muted-foreground'}`}>
                          <Clock className="h-3.5 w-3.5" />
                          {left} day{left !== 1 ? 's' : ''} left
                        </span>
                      )}
                    </TableCell>

                    {/* Download */}
                    <TableCell className="pr-6 text-right">
                      {expired ? (
                        <span className="text-xs text-muted-foreground">File gone — re-run to get a new one</span>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!!downloading[job._id]}
                          onClick={() => handleDownload(job._id)}
                        >
                          {downloading[job._id]
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <><Download className="h-3.5 w-3.5 mr-1.5" />Download</>}
                        </Button>
                      )}
                    </TableCell>

                  </TableRow>
                );
              })}

            </TableBody>
          </Table>
        </CardContent>
      </Card>

    </div>
  );
}
