'use client';

import { useState } from 'react';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UploadCloud, X, AlertTriangle } from 'lucide-react';

// This component now receives its state from the parent page
export default function FileUpload({ productFiles, onFilesChange, existingFiles = [], onRemoveExisting }) {
  const [confirmFile, setConfirmFile] = useState(null); // { filePath, fileName }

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
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setConfirmFile({ filePath: file.filePath, fileName: file.fileName })}
                aria-label={`Remove ${file.fileName}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-background border border-border rounded-xl shadow-xl p-6 max-w-sm w-full mx-4 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-sm">Delete file?</h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  <span className="font-medium text-foreground">{confirmFile.fileName}</span> will be permanently removed. Buyers who already purchased this product will lose access to this file.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmFile(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="flex-1"
                onClick={() => { onRemoveExisting(confirmFile.filePath); setConfirmFile(null); }}
              >
                Delete
              </Button>
            </div>
          </div>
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