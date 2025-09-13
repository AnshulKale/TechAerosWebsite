'use client';

import { useState, useEffect } from 'react';
import { useParams, notFound } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Globe, Twitter, Instagram, Youtube } from 'lucide-react'; // Example icons

const socialIcons = {
  twitter: <Twitter className="h-4 w-4" />,
  instagram: <Instagram className="h-4 w-4" />,
  youtube: <Youtube className="h-4 w-4" />,
  artstation: <Globe className="h-4 w-4" />,
  behance: <Globe className="h-4 w-4" />,
};

export default function PublicProfilePage() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (username) {
      const fetchProfile = async () => {
        try {
          const { data } = await api.get(`/auth/profile/${username}`);
          setProfile(data);
        } catch (error) {
          console.error("Failed to fetch profile", error);
          notFound(); // If user doesn't exist, show a 404 page
        } finally {
          setLoading(false);
        }
      };
      fetchProfile();
    }
  }, [username]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading profile...</div>;
  }

  if (!profile) {
    return notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl">
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column for Avatar and Socials */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="pt-6 flex flex-col items-center gap-4">
                <Avatar className="h-32 w-32 text-4xl">
                  <AvatarImage src={profile.avatarUrl} alt={profile.name} />
                  <AvatarFallback>{profile.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="text-center">
                  <h1 className="text-2xl font-bold">{profile.name}</h1>
                  <p className="text-muted-foreground">@{profile.username}</p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {profile.socialLinks && Object.entries(profile.socialLinks).map(([platform, url]) => (
                    url && (
                      <a href={url} key={platform} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="icon">
                          {socialIcons[platform] || <Globe className="h-4 w-4" />}
                        </Button>
                      </a>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column for Bio and Stores */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>About Me</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{profile.bio || 'This user has not written a bio yet.'}</p>
              </CardContent>
            </Card>

            {profile.stores && profile.stores.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Stores</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile.stores.map((store) => (
                    <div key={store._id} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      <p className="font-semibold">{store.name}</p>
                      <Link href={`/store/${store.slug}`}>
                        <Button variant="ghost">View Store</Button>
                      </Link>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}