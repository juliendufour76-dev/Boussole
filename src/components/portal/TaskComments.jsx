import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function TaskComments({ task, identity }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const list = await base44.entities.Message.filter(
      { task_id: task.id, scope: 'task' },
      'created_date',
      100
    );
    setComments(list);
  };

  useEffect(() => {
    load();
  }, [task.id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    await base44.entities.Message.create({
      project_id: task.project_id,
      task_id: task.id,
      scope: 'task',
      author_name: identity?.name || 'Client',
      author_email: identity?.email || '',
      author_type: 'client',
      content: text.trim(),
      read_by_agency: false,
      read_by_client: true,
    });
    setText('');
    await load();
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-8 space-y-5 scrollbar-thin">
        {comments.length === 0 && (
          <p className="text-sm text-muted-foreground italic text-center py-12">
            Aucun commentaire pour l'instant. Soyez le premier à écrire.
          </p>
        )}
        {comments.map((c) => (
          <CommentBubble key={c.id} comment={c} />
        ))}
      </div>
      <form onSubmit={handleSend} className="border-t border-border p-4 bg-muted/30">
        <div className="flex gap-2 items-end">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Écrire un commentaire..."
            className="min-h-[60px] resize-none bg-background"
          />
          <Button type="submit" disabled={loading || !text.trim()} size="icon" className="h-[60px] w-12">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

function CommentBubble({ comment }) {
  const isClient = comment.author_type === 'client';
  const initials = (comment.author_name || '?')
    .split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className={`flex gap-3 ${isClient ? 'flex-row-reverse' : ''}`}>
      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-medium ${
        isClient ? 'bg-brand text-brand-foreground' : 'bg-secondary text-secondary-foreground'
      }`}>
        {initials}
      </div>
      <div className={`max-w-[80%] ${isClient ? 'items-end' : ''} flex flex-col`}>
        <div className={`text-xs text-muted-foreground mb-1 ${isClient ? 'text-right' : ''}`}>
          <strong className="text-foreground font-medium">{comment.author_name}</strong>
          <span className="mx-1.5">·</span>
          {formatDistanceToNow(new Date(comment.created_date), { addSuffix: true, locale: fr })}
        </div>
        <div className={`px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
          isClient
            ? 'bg-foreground text-background rounded-tr-sm'
            : 'bg-muted text-foreground rounded-tl-sm'
        }`}>
          {comment.content}
        </div>
      </div>
    </div>
  );
}