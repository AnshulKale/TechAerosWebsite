'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const AnalyticsTab = ({ store }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store) {
      setLoading(true);
      api.get(`/analytics/dashboard/${store._id}`)
        .then(response => {
          // Format the data from our API to be used by the Recharts library
          const formattedData = response.data.map(item => ({
            // Format the date to be more readable, e.g., "Aug 20"
            date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            Impressions: item.impressionCount,
            // --- NEW: Add Views and Sales from the API response ---
            Views: item.viewCount,
            Sales: item.salesCount,
          }));
          setData(formattedData);
        })
        .catch(err => console.error("Failed to fetch stats", err))
        .finally(() => setLoading(false));
    }
  }, [store]);

  if (loading) {
    return <p>Loading analytics data...</p>;
  }
  
  if (data.length === 0) {
    return <p>Not enough data to display analytics yet. Check back tomorrow!</p>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Store Performance</CardTitle>
        {/* --- UPDATED: Description reflects new data --- */}
        <CardDescription>Impressions, views, and sales over the last 30 days.</CardDescription>
      </CardHeader>
      <CardContent className="h-[400px] w-full pr-6">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="Impressions" stroke="#8884d8" strokeWidth={2} activeDot={{ r: 8 }} />
            {/* --- NEW: Line components for Views and Sales --- */}
            <Line type="monotone" dataKey="Views" stroke="#82ca9d" strokeWidth={2} />
            <Line type="monotone" dataKey="Sales" stroke="#ffc658" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default AnalyticsTab;