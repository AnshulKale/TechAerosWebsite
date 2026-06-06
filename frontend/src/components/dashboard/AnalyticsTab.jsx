'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, HelpCircle } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { addDays, format } from "date-fns";
import AnalyticsTabSkeleton from '@/components/skeletons/AnalyticsTabSkeleton';
import ProductPerformanceChart from '@/components/dashboard/ProductPerformanceChart';
import { Tooltip as ShadTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const StatCard = ({ title, value, description }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <TooltipProvider>
                <ShadTooltip>
                    <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{description}</p>
                    </TooltipContent>
                </ShadTooltip>
            </TooltipProvider>
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);


const AnalyticsTab = ({ store }) => {
  const [preset, setPreset] = useState('30d');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('all');
  
  // --- 1. Define how many days to project into the future ---
  const futureDays = 10;
  
  const [dateRange, setDateRange] = useState({
    from: addDays(new Date(), -29),
    // --- 2. Initialize the end date to include the future projection ---
    to: addDays(new Date(), futureDays),
  });

  useEffect(() => {
    if (store && dateRange.from && dateRange.to) {
      setLoading(true);
      const params = new URLSearchParams({
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
      });

      api.get(`/analytics/dashboard/${store._id}?${params.toString()}`)
        .then(response => {
          const formattedData = response.data.map(item => ({
            date: new Date(item.date).toLocaleString('en-US', { month: 'short', day: 'numeric' }),
            Impressions: parseInt(item.impressionCount, 10),
            Views: parseInt(item.viewCount, 10),
            Sales: parseInt(item.salesCount, 10),
          })).sort((a, b) => new Date(a.date) - new Date(b.date));
          setData(formattedData);
        })
        .catch(err => console.error("Failed to fetch stats", err))
        .finally(() => setLoading(false));
    }
  }, [store, dateRange]);

  const handlePresetRange = (value) => {
    setPreset(value);
    // --- 3. Ensure preset ranges also project into the future ---
    const to = addDays(new Date(), futureDays);
    let from;
    if (value === '30d') from = addDays(new Date(), -29);
    else if (value === '90d') from = addDays(new Date(), -89);
    else if (value === '180d') from = addDays(new Date(), -179);
    else if (value === '365d') from = addDays(new Date(), -364);
    setDateRange({ from, to });
  };
  
  const handleCustomDateChange = (newRange) => {
    setDateRange(newRange);
    setPreset('custom');
  }

  if (loading) {
    return <AnalyticsTabSkeleton />;
  }
  
  const totalImpressions = data.reduce((acc, cur) => acc + cur.Impressions, 0);
  const totalViews = data.reduce((acc, cur) => acc + cur.Views, 0);
  const totalSales = data.reduce((acc, cur) => acc + cur.Sales, 0);
  const clickThroughRate = totalImpressions > 0 ? ((totalViews / totalImpressions) * 100).toFixed(2) + '%' : '0%';
  const conversionRate = totalViews > 0 ? ((totalSales / totalViews) * 100).toFixed(2) + '%' : '0%';

  if (data.length === 0) {
    return <p>Not enough data to display analytics yet. Check back tomorrow!</p>;
  }

  return (
    <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Impressions" value={totalImpressions.toLocaleString()} description="How many times your products appeared in search or on category pages." />
            <StatCard title="Click-Through Rate (CTR)" value={clickThroughRate} description="The percentage of impressions that resulted in a user viewing your product page." />
            <StatCard title="Total Views" value={totalViews.toLocaleString()} description="How many times your product pages have been viewed." />
            <StatCard title="Conversion Rate" value={conversionRate} description="The percentage of views that resulted in a sale." />
        </div>
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <CardTitle>Store Performance</CardTitle>
                <CardDescription>Impressions, views, and sales over the selected period.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Select onValueChange={setSelectedMetric} defaultValue="all">
                    <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Select Metric" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Metrics</SelectItem>
                        <SelectItem value="impressions">Impressions</SelectItem>
                        <SelectItem value="views">Views</SelectItem>
                        <SelectItem value="sales">Sales</SelectItem>
                    </SelectContent>
                </Select>
                <Select onValueChange={handlePresetRange} value={preset}>
                    <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Select Range" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="30d">Last 30 days</SelectItem>
                        <SelectItem value="90d">Last 90 days</SelectItem>
                        <SelectItem value="180d">Last 6 months</SelectItem>
                        <SelectItem value="365d">Last 12 months</SelectItem>
                        <SelectItem value="custom" disabled>Custom Range</SelectItem>
                    </SelectContent>
                </Select>
                <Popover>
                    <PopoverTrigger asChild><Button variant="outline" className="w-full sm:w-auto"><CalendarIcon className="mr-2 h-4 w-4" />{dateRange?.from ? (`${format(dateRange.from, "LLL dd, y")} - ${format(dateRange.to, "LLL dd, y")}`) : (<span>Pick a date</span>)}</Button></PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end"><Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={handleCustomDateChange} numberOfMonths={2}/></PopoverContent>
                </Popover>
            </div>
          </CardHeader>
          <CardContent className="h-[400px] w-full pr-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/><stop offset="95%" stopColor="#8884d8" stopOpacity={0}/></linearGradient>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8}/><stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/></linearGradient>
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