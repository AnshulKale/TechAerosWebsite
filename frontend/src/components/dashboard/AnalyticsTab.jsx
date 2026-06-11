'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, BarChart, Bar, Cell, PieChart, Pie,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, HelpCircle, TrendingUp, TrendingDown, Users, Globe2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { addDays, format } from 'date-fns';
import AnalyticsTabSkeleton from '@/components/skeletons/AnalyticsTabSkeleton';
import ProductPerformanceChart from '@/components/dashboard/ProductPerformanceChart';
import { Tooltip as ShadTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const BRAND = '#219dfb';
const money = (n) => `$${(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ─── KPI card with vs-previous-period delta ───────────────────────────────────
function KpiCard({ title, value, delta, hint, prevLabel }) {
  const up = typeof delta === 'number' && delta > 0;
  const down = typeof delta === 'number' && delta < 0;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <TooltipProvider>
          <ShadTooltip>
            <TooltipTrigger asChild><HelpCircle className="h-4 w-4 text-muted-foreground" /></TooltipTrigger>
            <TooltipContent><p>{hint}</p></TooltipContent>
          </ShadTooltip>
        </TooltipProvider>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {typeof delta === 'number' ? (
          <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${up ? 'text-emerald-500' : down ? 'text-red-500' : 'text-muted-foreground'}`}>
            {up ? <TrendingUp className="h-3 w-3" /> : down ? <TrendingDown className="h-3 w-3" /> : null}
            {delta > 0 ? '+' : ''}{delta}%
            <span className="font-normal text-muted-foreground">vs previous period</span>
          </p>
        ) : prevLabel ? (
          <p className="mt-1 text-xs text-muted-foreground">prev: {prevLabel}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ─── Conversion funnel ─────────────────────────────────────────────────────────
function Funnel({ funnel }) {
  const steps = [
    { label: 'Impressions', value: funnel.impressions, color: '#8b5cf6' },
    { label: 'Product views', value: funnel.views, color: BRAND },
    { label: 'Sales', value: funnel.sales, color: '#34c98e' },
  ];
  const max = Math.max(steps[0].value, 1);
  return (
    <div className="flex flex-col gap-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        const rate = prev > 0 ? ((s.value / prev) * 100).toFixed(1) : null;
        return (
          <div key={s.label}>
            <div className="mb-1 flex items-baseline justify-between text-xs">
              <span className="font-medium">{s.label}</span>
              <span className="text-muted-foreground">
                {s.value.toLocaleString()}
                {rate != null && <span className="ml-2 font-semibold text-foreground">{rate}%</span>}
              </span>
            </div>
            <div className="h-5 overflow-hidden rounded-md bg-muted">
              <div
                className="h-full rounded-md transition-all"
                style={{ width: `${Math.max((s.value / max) * 100, s.value > 0 ? 2 : 0)}%`, background: s.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main tab ──────────────────────────────────────────────────────────────────
const AnalyticsTab = ({ store }) => {
  const [preset, setPreset] = useState('30d');
  const [traffic, setTraffic] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('all');

  const [dateRange, setDateRange] = useState({
    from: addDays(new Date(), -29),
    to: new Date(),
  });

  useEffect(() => {
    if (!store || !dateRange.from || !dateRange.to) return;
    setLoading(true);
    const params = new URLSearchParams({
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
    });

    Promise.all([
      api.get(`/analytics/dashboard/${store._id}?${params}`),
      api.get(`/analytics/overview/${store._id}?${params}`),
    ])
      .then(([trafficRes, overviewRes]) => {
        setTraffic(trafficRes.data.map(item => ({
          date: new Date(item.date).toLocaleString('en-US', { month: 'short', day: 'numeric' }),
          Impressions: parseInt(item.impressionCount, 10),
          Views: parseInt(item.viewCount, 10),
          Sales: parseInt(item.salesCount, 10),
        })));
        setOverview(overviewRes.data);
      })
      .catch(err => console.error('Failed to fetch analytics', err))
      .finally(() => setLoading(false));
  }, [store, dateRange]);

  const handlePresetRange = (value) => {
    setPreset(value);
    const to = new Date();
    let from;
    if (value === '7d')       from = addDays(to, -6);
    else if (value === '30d') from = addDays(to, -29);
    else if (value === '90d') from = addDays(to, -89);
    else if (value === '365d') from = addDays(to, -364);
    setDateRange({ from, to });
  };

  if (loading) return <AnalyticsTabSkeleton />;
  if (!overview) return <p>Analytics are unavailable right now — try again shortly.</p>;

  const s = overview.summary;
  const revenueSeries = overview.revenueSeries.map(d => ({
    date: new Date(d.date).toLocaleString('en-US', { month: 'short', day: 'numeric' }),
    Revenue: d.revenue,
    Sales: d.sales,
  }));
  const customerPie = [
    { name: 'New buyers', value: overview.customers.newBuyers, color: BRAND },
    { name: 'Returning', value: overview.customers.returningBuyers, color: '#8b5cf6' },
  ];
  const hasCustomers = overview.customers.newBuyers + overview.customers.returningBuyers > 0;

  return (
    <div className="space-y-6">
      {/* ── Range controls ── */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Select onValueChange={handlePresetRange} value={preset}>
          <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Range" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="365d">Last 12 months</SelectItem>
            <SelectItem value="custom" disabled>Custom</SelectItem>
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full sm:w-auto">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateRange?.from ? `${format(dateRange.from, 'LLL dd, y')} – ${format(dateRange.to, 'LLL dd, y')}` : 'Pick a date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange}
              onSelect={(r) => { if (r?.from && r?.to) { setDateRange(r); setPreset('custom'); } }} numberOfMonths={2} />
          </PopoverContent>
        </Popover>
      </div>

      {/* ── KPI row 1: money ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Revenue" value={money(s.revenue.value)} delta={s.revenue.delta} hint="Gross sales for the selected period." prevLabel={money(s.revenue.prev)} />
        <KpiCard title="Net earnings" value={money(s.netRevenue.value)} delta={s.netRevenue.delta} hint="Your earnings after the 10% platform fee." prevLabel={money(s.netRevenue.prev)} />
        <KpiCard title="Items sold" value={s.sales.value.toLocaleString()} delta={s.sales.delta} hint="Individual items sold (one order can contain several)." prevLabel={String(s.sales.prev)} />
        <KpiCard title="Avg. order value" value={money(s.aov.value)} hint="Average revenue per order." prevLabel={money(s.aov.prev)} />
      </div>

      {/* ── KPI row 2: traffic ── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Impressions" value={s.impressions.value.toLocaleString()} delta={s.impressions.delta} hint="Times your products appeared in search or category pages." prevLabel={String(s.impressions.prev)} />
        <KpiCard title="Product views" value={s.views.value.toLocaleString()} delta={s.views.delta} hint="Times your product pages were opened." prevLabel={String(s.views.prev)} />
        <KpiCard title="Conversion rate" value={`${s.conversion.value}%`} hint="Views that turned into a sale." prevLabel={`${s.conversion.prev}%`} />
        <KpiCard title="Unique buyers" value={s.buyers.value.toLocaleString()} delta={s.buyers.delta} hint="Distinct customers who bought in this period." prevLabel={String(s.buyers.prev)} />
      </div>

      {/* ── Revenue chart ── */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue</CardTitle>
          <CardDescription>Daily gross revenue and items sold.</CardDescription>
        </CardHeader>
        <CardContent className="h-[320px] w-full pr-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueSeries}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={BRAND} stopOpacity={0.7} />
                  <stop offset="95%" stopColor={BRAND} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis yAxisId="rev" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v) => `$${v}`} />
              <YAxis yAxisId="sales" orientation="right" tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
              <Tooltip formatter={(value, name) => name === 'Revenue' ? money(value) : value} />
              <Legend />
              <Area yAxisId="rev" type="monotone" dataKey="Revenue" stroke={BRAND} strokeWidth={2} fill="url(#colorRevenue)" />
              <Line yAxisId="sales" type="monotone" dataKey="Sales" stroke="#34c98e" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Funnel + customers + regions ── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conversion funnel</CardTitle>
            <CardDescription>From being seen to being bought.</CardDescription>
          </CardHeader>
          <CardContent><Funnel funnel={overview.funnel} /></CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4" /> Customers</CardTitle>
            <CardDescription>New vs returning buyers this period.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasCustomers ? (
              <div className="flex items-center gap-4">
                <div className="h-[120px] w-[120px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={customerPie} dataKey="value" innerRadius={36} outerRadius={56} paddingAngle={3} strokeWidth={0}>
                        {customerPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-1 flex-col gap-2 text-sm">
                  {customerPie.map(e => (
                    <div key={e.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: e.color }} />{e.name}</span>
                      <span className="font-bold">{e.value}</span>
                    </div>
                  ))}
                  {overview.customers.top[0] && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Top buyer: <span className="font-semibold text-foreground">{overview.customers.top[0].username}</span> ({money(overview.customers.top[0].spent)})
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No purchases in this period yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Globe2 className="h-4 w-4" /> Visitor regions</CardTitle>
            <CardDescription>Where your product views come from.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.regions.length > 0 ? (
              <div className="flex flex-col gap-2">
                {overview.regions.slice(0, 6).map(r => {
                  const max = Math.max(...overview.regions.map(x => x.views), 1);
                  return (
                    <div key={r.country} className="flex items-center gap-2 text-xs">
                      <span className="w-16 shrink-0 font-semibold">{r.country}</span>
                      <div className="h-3.5 flex-1 overflow-hidden rounded bg-muted">
                        <div className="h-full rounded" style={{ width: `${(r.views / max) * 100}%`, background: BRAND }} />
                      </div>
                      <span className="w-12 shrink-0 text-right text-muted-foreground">{r.views.toLocaleString()}</span>
                    </div>
                  );
                })}
                <p className="mt-1 text-[11px] text-muted-foreground">Country tracking starts from today's visits — older traffic shows as “Unknown”.</p>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No region data yet — it's collected from new visits going forward.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Top products table ── */}
      <Card>
        <CardHeader>
          <CardTitle>Product leaderboard</CardTitle>
          <CardDescription>Your best performers — and what gets looked at but not bought.</CardDescription>
        </CardHeader>
        <CardContent>
          {overview.topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Product</th>
                    <th className="pb-2 pr-4 text-right font-medium">Revenue</th>
                    <th className="pb-2 pr-4 text-right font-medium">Sales</th>
                    <th className="pb-2 pr-4 text-right font-medium">Views</th>
                    <th className="pb-2 text-right font-medium">Conversion</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.topProducts.map(p => (
                    <tr key={p.productId} className="border-b border-border/50 last:border-0">
                      <td className="max-w-[260px] truncate py-2.5 pr-4 font-medium">{p.name}</td>
                      <td className="py-2.5 pr-4 text-right font-semibold">{money(p.revenue)}</td>
                      <td className="py-2.5 pr-4 text-right">{p.sales}</td>
                      <td className="py-2.5 pr-4 text-right text-muted-foreground">{p.views.toLocaleString()}</td>
                      <td className="py-2.5 text-right">
                        {p.conversion != null ? (
                          <span className={p.conversion >= 2 ? 'text-emerald-500 font-semibold' : p.conversion === 0 && p.views > 20 ? 'text-amber-500 font-semibold' : ''}>
                            {p.conversion}%
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No product activity in this period yet.</p>
          )}
        </CardContent>
      </Card>

      {/* ── Traffic chart (impressions / views / sales) ── */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Traffic</CardTitle>
            <CardDescription>Impressions, views, and sales over the selected period.</CardDescription>
          </div>
          <Select onValueChange={setSelectedMetric} defaultValue="all">
            <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Select Metric" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Metrics</SelectItem>
              <SelectItem value="impressions">Impressions</SelectItem>
              <SelectItem value="views">Views</SelectItem>
              <SelectItem value="sales">Sales</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="h-[360px] w-full pr-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={traffic}>
              <defs>
                <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} /><stop offset="95%" stopColor="#8884d8" stopOpacity={0} /></linearGradient>
                <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8} /><stop offset="95%" stopColor="#82ca9d" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} />
              <Tooltip />
              <Legend />
              {(selectedMetric === 'all' || selectedMetric === 'impressions') && <Area type="monotone" dataKey="Impressions" stroke="#8884d8" fill="url(#colorImpressions)" />}
              {(selectedMetric === 'all' || selectedMetric === 'views') && <Area type="monotone" dataKey="Views" stroke="#82ca9d" fill="url(#colorViews)" />}
              {(selectedMetric === 'all' || selectedMetric === 'sales') && <Line type="monotone" dataKey="Sales" stroke="#ffc658" strokeWidth={3} dot={false} />}
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <ProductPerformanceChart store={store} dateRange={dateRange} />
    </div>
  );
};

export default AnalyticsTab;
