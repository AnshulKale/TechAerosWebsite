'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';

export default function ProductDetails({ 
  description, 
  attributes, 
  tags, 
  files, 
  license, 
  author, 
  uploadDate,
  onDownload 
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Details & Files Included</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Description */}
        <div className="prose dark:prose-invert max-w-none">
          <p>{description}</p>
        </div>

        <Separator />
        
        {/* Attributes */}
        {attributes && Object.keys(attributes).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2 text-foreground">Attributes</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              {Object.entries(attributes).map(([key, value]) => (
                <li key={key} className="flex justify-between">
                  <span className="capitalize text-foreground">{key.replace(/([A-Z])/g, ' $1')}:</span> 
                  <strong>{value.toString()}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {/* Tags */}
        <div>
          <h3 className="text-sm font-semibold mb-2 text-foreground">Tags</h3>
           <div className="flex flex-wrap gap-2">
             {tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
           </div>
        </div>

        {/* Files */}
        <div>
          <h3 className="text-sm font-semibold mb-2 text-foreground">Files</h3>
          <div className="space-y-2">
            {files.map(file => (
               <Button 
                  key={file._id} 
                  onClick={() => onDownload(file)}
                  variant="outline"
                  className="w-full justify-start"
                >
                  {file.fileName}
                </Button>
            ))}
          </div>
        </div>
        
        {/* License */}
        <div>
          <h3 className="text-sm font-semibold text-foreground">License</h3>
          <p className="text-sm text-muted-foreground">{license} License</p>
        </div>

        {/* Author Info */}
        <Separator />
         <div>
          <h3 className="text-sm font-semibold mb-2 text-foreground">Author</h3>
            <div className="flex items-center gap-2 mt-2">
                <Avatar className="h-8 w-8">
                  {/* Add a real avatar image source here later */}
                  <AvatarFallback>{author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="text-sm text-muted-foreground">{author.name}</span>
            </div>
         </div>

      </CardContent>
    </Card>
  );
}