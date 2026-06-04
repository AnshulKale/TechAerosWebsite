'use client';

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UploadCloud, X } from 'lucide-react';

// This component now receives its state from the parent page
export default function FileUpload({ productFiles, onFilesChange, existingFiles = [], onRemoveExisting }) {

  const handleFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);
    
    const newFileObjects = selectedFiles.map(file => ({
      id: Date.now() + Math.random(),
      fileObject: file,
      name: file.name,
      extension: file.name.split('.').pop(),
      version: '1.0'
    }));

    // "Lift the state up" by calling the function passed from the parent
    onFilesChange([...productFiles, ...newFileObjects]);
  };

  const handleRemoveFile = (idToRemove) => {
    // Tell the parent to update the state by removing the file
    onFilesChange(productFiles.filter(file => file.id !== idToRemove));
  };

  const handleVersionChange = (id, newVersion) => {
    onFilesChange(productFiles.map(file => 
      file.id === id ? { ...file, version: newVersion } : file
    ));
  };

  return (
    <div className="grid gap-2">
      <Label>Product Files</Label>
      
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
          className="hidden"
          multiple
          onChange={handleFileChange}
        />
      </Label>

      {existingFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Current Files:</h4>
          {existingFiles.map((file, index) => (
            <div key={file.filePath || file.fileName || index} className="grid grid-cols-[1fr,120px,80px,auto] gap-4 p-2 border rounded-md items-center">
              <span className="truncate font-medium">{file.fileName}</span>
              <Input placeholder="Version" defaultValue={file.version} className="h-8" />
              <span className="text-sm text-muted-foreground uppercase justify-self-center">{file.fileName.split('.').pop()}</span>
              <Button type="button" variant="ghost" size="icon" onClick={() => onRemoveExisting(file.filePath)} aria-label={`Remove ${file.fileName}`}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-2">
        {productFiles.length > 0 && <h4 className="text-sm font-medium text-muted-foreground">New Files to Upload:</h4>}
        {productFiles.map((file) => (
          <div key={file.id} className="grid grid-cols-[1fr,120px,80px,auto] gap-4 p-2 border rounded-md items-center">
            <span className="truncate font-medium">{file.name}</span>
            <Input 
              placeholder="Version (e.g., 1.0)" 
              value={file.version} 
              onChange={(e) => handleVersionChange(file.id, e.target.value)}
              className="h-8" 
            />
            <span className="text-sm text-muted-foreground uppercase justify-self-center">{file.extension}</span>
            <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveFile(file.id)} aria-label={`Remove ${file.name}`}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}