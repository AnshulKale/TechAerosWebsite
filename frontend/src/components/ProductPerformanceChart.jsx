// frontend/src/components/ProductPerformanceChart.jsx
'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE', '#00C49F'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border p-2 rounded-md shadow-lg">
        <p className="label font-bold">{`${label}`}</p>
        {payload.map((entry, index) => (
          <p key={`item-${index}`} style={{ color: entry.color }}>
            {`${entry.name}: ${entry.value.toLocaleString()}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function ProductPerformanceChart({ store, dateRange }) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (store && dateRange.from && dateRange.to) {
            setLoading(true);
            const params = new URLSearchParams({
                from: dateRange.from.toISOString(),
                to: dateRange.to.toISOString(),
            });

            api.get(`/analytics/product-performance/${store._id}?${params.toString()}`)
                .then(response => {
                    setData(response.data);
                })
                .catch(err => console.error("Failed to fetch product performance", err))
                .finally(() => setLoading(false));
        }
    }, [store, dateRange]);

    if (loading) {
        return <Skeleton className="h-[400px] w-full" />;
    }

    if (data.length === 0) {
        return null; // Don't show the chart if there's no data
    }
    
    // Get all unique product names to create the bars
    const productKeys = Object.keys(data[0] || {}).filter(key => key !== 'date');

    return (
        <Card>
            <CardHeader>
                <CardTitle>Top Product Performance</CardTitle>
                <CardDescription>A breakdown of sales for your top-performing products in the selected period.</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px] w-full pr-6">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {productKeys.map((key, index) => (
                            <Bar key={key} dataKey={key} stackId="a" fill={COLORS[index % COLORS.length]} />
                        ))}
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}