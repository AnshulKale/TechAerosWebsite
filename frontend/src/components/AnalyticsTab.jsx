'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { addDays, format } from "date-fns";
import AnalyticsTabSkeleton from '@/components/skeletons/AnalyticsTabSkeleton';

const AnalyticsTab = ({ store }) => {
  const [preset, setPreset] = useState('30d'); // State to control the preset dropdown
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const futureDays = 10; // How many days to project into the future
  const [selectedMetric, setSelectedMetric] = useState('all');
  
  const [dateRange, setDateRange] = useState({
    from: addDays(new Date(), -29),
    to: addDays(new Date(), futureDays), // Initialize with future projection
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
            date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            Impressions: item.impressionCount,
            Views: item.viewCount,
            Sales: item.salesCount,
          })).sort((a, b) => new Date(a.date) - new Date(b.date));
          setData(formattedData);
        })
        .catch(err => console.error("Failed to fetch stats", err))
        .finally(() => setLoading(false));
    }
  }, [store, dateRange]);

  // --- 2. Updated handler to include future days ---
  const handlePresetRange = (value) => {
    setPreset(value); // Keep the dropdown in sync
    const to = addDays(new Date(), futureDays);
    let from;
    if (value === '30d') {
      from = addDays(new Date(), -29);
    } else if (value === '90d') {
      from = addDays(new Date(), -89);
    } else if (value === '180d') {
      from = addDays(new Date(), -179);
    } else if (value === '365d') {
      from = addDays(new Date(), -364);
    }
    setDateRange({ from, to });
  };
  
  const handleCustomDateChange = (newRange) => {
    setDateRange(newRange);
    setPreset('custom'); // Set preset to custom when calendar is used
  }

  if (loading) {
    return <AnalyticsTabSkeleton />;
  }
  
  if (data.length === 0) {
    return <p>Not enough data to display analytics yet. Check back tomorrow!</p>;
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
            <CardTitle>Store Performance</CardTitle>
            <CardDescription>Impressions, views, and sales over the selected period.</CardDescription>
        </div>

        {/* --- 3. UI for the new filters --- */}
        <div className="flex items-center gap-4">
            <Select onValueChange={setSelectedMetric} defaultValue="all">
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Metric" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Metrics</SelectItem>
                    <SelectItem value="impressions">Impressions</SelectItem>
                    <SelectItem value="views">Views</SelectItem>
                    <SelectItem value="sales">Sales</SelectItem>
                </SelectContent>
            </Select>

            <Select onValueChange={handlePresetRange} value={preset}>
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Range" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="30d">Last 30 days</SelectItem>
                    <SelectItem value="90d">Last 90 days</SelectItem>
                    <SelectItem value="180d">Last 6 months</SelectItem>
                    <SelectItem value="365d">Last 12 months</SelectItem>
                    <SelectItem value="custom" disabled>Custom Range</SelectItem>
                </SelectContent>
            </Select>

            <Popover>
                <PopoverTrigger asChild>
                    <Button variant={"outline"}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange?.from ? (
                                `${format(dateRange.from, "LLL dd, y")} - ${format(dateRange.to, "LLL dd, y")}`
                            ) : (
                            <span>Pick a date</span>
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={handleCustomDateChange} // Corrected prop
                        numberOfMonths={2}
                    />
                </PopoverContent>
            </Popover>
        </div>
      </CardHeader>
      <CardContent className="h-[400px] w-full pr-6">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} tickMargin={8} />
            <Tooltip />
            <Legend />
            
            {/* --- 4. Conditional rendering for chart lines --- */}
            {(selectedMetric === 'all' || selectedMetric === 'impressions') && 
              <Area type="monotone" dataKey="Impressions" stroke="#8884d8" fill="url(#colorImpressions)" />}
            
            {(selectedMetric === 'all' || selectedMetric === 'views') && 
              <Area type="monotone" dataKey="Views" stroke="#82ca9d" fill="url(#colorViews)" />}
            
            {(selectedMetric === 'all' || selectedMetric === 'sales') && 
              <Line type="monotone" dataKey="Sales" stroke="#ffc658" strokeWidth={3} dot={false} />}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default AnalyticsTab;