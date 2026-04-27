import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Paperclip, X, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function TicketComposer({ onSubmit, sending }) {
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const fileList = Array.from(e.target.files || []);
    if (!fileList.length) return;
    setUploading(true);
    const uploaded = [];
    for (const file of fileList) {
      const res = await base44.integrations.Core.UploadFile({ file });
      if (res?.file_url) uploaded.push({ name: file.name, url: res.file_url });
    }
    setFiles((prev) => [...prev, ...uploaded]);
    setUploading(false);
    e.target.value = '';
  };

  const handleSend = () => {
    if (!content.trim()) return;
    onSubmit({ content: content.trim(), attachments: files });
    setContent('');
    setFiles([]);
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card p-3 space-y-2">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Écrivez votre message…"
        className="min-h-[80px] border-0 focus-visible:ring-0 resize-none p-0 text-sm"
      />
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-1 text-[11px] bg-muted px-2 py-1 rounded-md"
            >
              <Paperclip className="w-3 h-3" />
              <span className="truncate max-w-[160px]">{f.name}</span>
              <button
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <label className="cursor-pointer text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <input type="file" multiple className="hidden" onChange={handleUpload} />
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Paperclip className="w-3.5 h-3.5" />
          )}
          Joindre
        </label>
        <Button
          size="sm"
          onClick={handleSend}
          disabled={!content.trim() || sending || uploading}
          className="gap-1.5"
        >
          {sending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Envoyer
        </Button>
      </div>
    </div>
  );
}