'use client';

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { UploadCloud, X } from 'lucide-react';

// dnd-kit imports
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// The SortableImage component remains the same
const SortableImage = ({ imgObj, onRemove }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: imgObj.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="relative aspect-video border rounded-md overflow-hidden group">
      <img src={imgObj.preview} alt="Product preview" className="w-full h-full object-cover pointer-events-none" />
      <button type="button" onClick={() => onRemove(imgObj.id)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <X size={16} />
      </button>
    </div>
  );
};

// --- THIS IS THE MAIN CHANGE ---
// The component now accepts `imageFiles` and `onFilesChange` as props from its parent.
export default function ImageUpload({ imageFiles, onFilesChange }) {

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files);
    
    const newImageObjects = files.map((file, index) => ({
      id: Date.now() + index,
      file,
      preview: URL.createObjectURL(file)
    }));
    
    // Call the function passed down from the parent to update the state
    onFilesChange([...imageFiles, ...newImageObjects]);
  };

  const handleRemoveImage = (idToRemove) => {
    onFilesChange(imageFiles.filter(img => img.id !== idToRemove));
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = imageFiles.findIndex(item => item.id === active.id);
      const newIndex = imageFiles.findIndex(item => item.id === over.id);
      // Call the parent's update function with the reordered array
      onFilesChange(arrayMove(imageFiles, oldIndex, newIndex));
    }
  };

  return (
    <div className="grid gap-2">
      <Label>Upload Images/Videos</Label>
      <Label htmlFor="images-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted">
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
          <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
        </div>
        <Input id="images-upload" type="file" className="hidden" multiple onChange={handleFileChange} accept="image/*,video/*" />
      </Label>
      <p className="text-sm text-muted-foreground">The first image will be the cover. Drag to reorder.</p>
      
      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={imageFiles} strategy={rectSortingStrategy}>
          <div className="mt-4 grid grid-cols-3 gap-4">
            {imageFiles.map(imgObj => (
              <SortableImage key={imgObj.id} imgObj={imgObj} onRemove={handleRemoveImage} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}