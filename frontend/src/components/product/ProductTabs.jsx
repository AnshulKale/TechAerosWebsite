'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import ReportModal from '@/components/shared/ReportModal';
import { useState } from 'react';

export default function ProductTabs({ descriptionContent, technicalContent, filesContent, product }) {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  return (
    <>
      <Card>
        <Tabs defaultValue="description">
          {/* Tab bar lives inside the card, separated from content by a divider */}
          <div className="flex items-center justify-between px-6 pt-3 border-b">
            <TabsList className="h-auto p-0 bg-transparent rounded-none justify-start gap-0">
              <TabsTrigger
                value="description"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 pb-2.5 pt-1 text-sm font-medium"
              >
                Description
              </TabsTrigger>
              <TabsTrigger
                value="details"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 pb-2.5 pt-1 text-sm font-medium"
              >
                Technical Details
              </TabsTrigger>
              <TabsTrigger
                value="files"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-3 pb-2.5 pt-1 text-sm font-medium"
              >
                Files
              </TabsTrigger>
            </TabsList>
            <Button
              variant="ghost"
              size="sm"
              className="text-amber-500 hover:text-amber-400 hover:bg-amber-950/20 text-xs flex-shrink-0 mb-1"
              onClick={() => setIsReportModalOpen(true)}
            >
              Report
            </Button>
          </div>

          <CardContent className="pt-6 pb-6">
            <TabsContent value="description" className="mt-0">
              {descriptionContent}
            </TabsContent>
            <TabsContent value="details" className="mt-0">
              {technicalContent}
            </TabsContent>
            <TabsContent value="files" className="mt-0">
              {filesContent}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <ReportModal
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        product={product}
      />
    </>
  );
}