'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import {
  Bold, Italic, UnderlineIcon, Strikethrough,
  List, ListOrdered, AlignLeft, AlignCenter, AlignRight,
  Heading2, Heading3, Quote, Undo, Redo,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

// --- Toolbar button ---
function ToolbarBtn({ onClick, active, title, children }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        'p-1.5 rounded hover:bg-accent transition-colors',
        active && 'bg-accent text-accent-foreground'
      )}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({ value, onChange, placeholder = 'Write a description…' }) {
  const editor = useEditor({
    immediatelyRender: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        // StarterKit doesn't include underline — but we add it separately below,
        // so explicitly disable any underline-adjacent config here to avoid duplicates.
      }),
      Placeholder.configure({ placeholder }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Underline,
    ],
    content: value || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'min-h-[160px] outline-none px-4 py-3 text-sm leading-relaxed',
      },
    },
  });

  // Sync external value changes (e.g. when loading edit data)
  useEffect(() => {
    if (editor && value !== undefined && editor.getHTML() !== value) {
      editor.commands.setContent(value || '', false);
    }
  }, [value, editor]);

  if (!editor) return null;

  const btn = (action, label, icon, isActive) => (
    <ToolbarBtn onClick={action} active={isActive} title={label}>
      {icon}
    </ToolbarBtn>
  );

  return (
    <div className="rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5 bg-muted/40">
        {btn(() => editor.chain().focus().toggleBold().run(), 'Bold', <Bold className="w-4 h-4" />, editor.isActive('bold'))}
        {btn(() => editor.chain().focus().toggleItalic().run(), 'Italic', <Italic className="w-4 h-4" />, editor.isActive('italic'))}
        {btn(() => editor.chain().focus().toggleUnderline().run(), 'Underline', <UnderlineIcon className="w-4 h-4" />, editor.isActive('underline'))}
        {btn(() => editor.chain().focus().toggleStrike().run(), 'Strikethrough', <Strikethrough className="w-4 h-4" />, editor.isActive('strike'))}

        <Separator orientation="vertical" className="h-5 mx-1" />

        {btn(() => editor.chain().focus().toggleHeading({ level: 2 }).run(), 'Heading 2', <Heading2 className="w-4 h-4" />, editor.isActive('heading', { level: 2 }))}
        {btn(() => editor.chain().focus().toggleHeading({ level: 3 }).run(), 'Heading 3', <Heading3 className="w-4 h-4" />, editor.isActive('heading', { level: 3 }))}

        <Separator orientation="vertical" className="h-5 mx-1" />

        {btn(() => editor.chain().focus().toggleBulletList().run(), 'Bullet list', <List className="w-4 h-4" />, editor.isActive('bulletList'))}
        {btn(() => editor.chain().focus().toggleOrderedList().run(), 'Numbered list', <ListOrdered className="w-4 h-4" />, editor.isActive('orderedList'))}
        {btn(() => editor.chain().focus().toggleBlockquote().run(), 'Quote', <Quote className="w-4 h-4" />, editor.isActive('blockquote'))}

        <Separator orientation="vertical" className="h-5 mx-1" />

        {btn(() => editor.chain().focus().setTextAlign('left').run(), 'Align left', <AlignLeft className="w-4 h-4" />, editor.isActive({ textAlign: 'left' }))}
        {btn(() => editor.chain().focus().setTextAlign('center').run(), 'Align center', <AlignCenter className="w-4 h-4" />, editor.isActive({ textAlign: 'center' }))}
        {btn(() => editor.chain().focus().setTextAlign('right').run(), 'Align right', <AlignRight className="w-4 h-4" />, editor.isActive({ textAlign: 'right' }))}

        <Separator orientation="vertical" className="h-5 mx-1" />

        {btn(() => editor.chain().focus().undo().run(), 'Undo', <Undo className="w-4 h-4" />, false)}
        {btn(() => editor.chain().focus().redo().run(), 'Redo', <Redo className="w-4 h-4" />, false)}
      </div>

      {/* Editor area */}
      <EditorContent editor={editor} />
    </div>
  );
}
