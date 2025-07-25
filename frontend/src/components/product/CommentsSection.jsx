'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export default function CommentsSection({ productId }) {
  // In the future, you would have state here for comments, loading, etc.
  // and useEffect to fetch comments for the given productId.

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comments</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Form for new comment */}
          <div className="flex gap-4">
            <Textarea placeholder="Write a comment..." />
            <Button>Post</Button>
          </div>

          {/* Placeholder for where comments will be listed */}
          <div className="pt-4">
            <p className="text-muted-foreground text-center">
              No comments yet. Be the first to say something!
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}