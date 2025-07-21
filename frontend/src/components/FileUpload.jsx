'use client';

import { useState } from 'react';
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UploadCloud, X } from 'lucide-react'; // Import icons

export default function FileUpload() {
  const [files, setFiles] = useState([]);

  const handleFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);
    
    // Create new file objects and add them to the existing state
    const newFileObjects = selectedFiles.map(file => ({
      id: Date.now() + Math.random(), // Unique ID for the key
      fileObject: file,
      name: file.name,
      extension: file.name.split('.').pop(),
      version: '1.0'
    }));

    setFiles(prev => [...prev, ...newFileObjects]);
  };

  const handleRemoveFile = (idToRemove) => {
    setFiles(prev => prev.filter(file => file.id !== idToRemove));
  };

  return (
    <div className="grid gap-2">
      <Label>Product Files</Label>
      
      {/* The new Dropzone UI */}
      <Label 
        htmlFor="product-files-upload" 
        className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
          <p className="mb-2 text-sm text-muted-foreground">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-muted-foreground">.ZIP, .FBX, .BLEND, .OBJ, etc.</p>
        </div>
        <Input 
          id="product-files-upload" 
          type="file" 
          className="hidden" // The actual input is hidden
          multiple
          onChange={handleFileChange}
        />
      </Label>

      {/* The multi-column list of uploaded files */}
      <div className="mt-4 space-y-2">
        {files.map((file) => (
          <div key={file.id} className="grid grid-cols-[1fr,120px,80px,auto] gap-4 p-2 border rounded-md items-center">
            <span className="truncate font-medium">{file.name}</span>
            <Input placeholder="Version (e.g., 1.0)" defaultValue={file.version} className="h-8" />
            <span className="text-sm text-muted-foreground uppercase justify-self-center">{file.extension}</span>
            <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveFile(file.id)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}