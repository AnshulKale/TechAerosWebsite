'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import ReportModal from '@/components/shared/ReportModal';
import { useState } from 'react';

export default function ProductTabs({ descriptionContent, technicalContent, filesContent, product }) {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  return (
    <>
      <Tabs defaultValue="description">
        <div className="flex items-center justify-between mb-1">
          <TabsList className="h-auto p-0 bg-transparent border-b rounded-none w-full justify-start gap-0">
            <TabsTrigger value="description" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
              Description
            </TabsTrigger>
            <TabsTrigger value="details" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
              Technical Details
            </TabsTrigger>
            <TabsTrigger value="files" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 pb-2 pt-1 text-sm font-medium">
              Files
            </TabsTrigger>
          </TabsList>
          <Button
            variant="ghost"
            size="sm"
            className="text-amber-500 hover:text-amber-400 hover:bg-amber-950/20 text-xs flex-shrink-0"
            onClick={() => setIsReportModalOpen(true)}
          >
            Report
          </Button>
        </div>

        <TabsContent value="description" className="mt-6">
          {descriptionContent}
        </TabsContent>
        <TabsContent value="details" className="mt-4">
          {technicalContent}
        </TabsContent>
        <TabsContent value="files" className="mt-4">
          {filesContent}
        </TabsContent>
      </Tabs>

      <ReportModal
        isOpen={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        product={product}
      />
    </>
  );
}