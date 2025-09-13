'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { submitReport } from '@/lib/api';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2 } from 'lucide-react';

export default function ReportModal({ isOpen, onOpenChange, product }) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      toast({ 
        variant: "destructive", 
        title: "Authentication Error", 
        description: "You must be logged in to submit a report." 
      });
      return;
    }
    if (!reason || !description.trim()) {
      toast({ 
        variant: "destructive", 
        title: "Missing Information", 
        description: "Please select a reason and provide a detailed description." 
      });
      return;
    }

    setIsLoading(true);
    try {
      await submitReport({
        productId: product._id,
        reason,
        description,
      });

      // Fixed success toast - use simple text instead of JSX component
      toast({
        title: "✅ Report Submitted Successfully!",
        description: "Thank you! Our team will review it shortly.",
        className: 'border-green-500 bg-green-50 text-green-900',
        duration: 5000, // Show for 5 seconds
      });

      // Dispatch custom event to update notifications immediately
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));

      onOpenChange(false); // Close modal on success
      setReason('');
      setDescription('');
    } catch (error) {
      toast({ 
        variant: "destructive", 
        title: "Submission Failed", 
        description: error.response?.data?.message || "An unexpected error occurred." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!product) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Report "{product.name}"</DialogTitle>
          <DialogDescription>
            Help us maintain a safe marketplace by providing details about the issue.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="reason" className="text-right">
              Reason
            </Label>
            <Select onValueChange={setReason} value={reason}>
                <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="Misleading Information">Misleading Information</SelectItem>
                    <SelectItem value="Fraudulent Product">Fraudulent Product</SelectItem>
                    <SelectItem value="Copyright Infringement">Copyright Infringement</SelectItem>
                    <SelectItem value="Contains Malware/Virus">Contains Malware/Virus</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="description" className="text-right">
              Description
            </Label>
            <Textarea
              id="description"
              placeholder="Please provide as much detail as possible..."
              className="col-span-3 min-h-[100px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? 'Submitting...' : 'Submit Report'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}