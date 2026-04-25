import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function ChatPanel({ projectId, identity }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);

  const load = async () => {
    const list = await base44.entities.Message.filter(
      { project_id: projectId, scope: 'project' },
      'created_date',
      200
    );
    setMessages(list);
    const u = list.filter((m) => m.author_type === 'agency' && !m.read_by_client).length;
    setUnread(u);
  };

  useEffect(() => {
    load();
    const unsub = base44.entities.Message.subscribe((event) => {
      if (event.data?.project_id === projectId && event.data?.scope === 'project') {
        load();
      }
    });
    return () => unsub && unsub();
  }, [projectId]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      // Mark agency messages as read
      const unread = messages.filter((m) => m.author_type === 'agency' && !m.read_by_client);
      unread.forEach((m) => base44.entities.Message.update(m.id, { read_by_client: true }));
      setUnread(0);
    }
  }, [open, messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    await base44.entities.Message.create({
      project_id: projectId,
      scope: 'project',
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
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 group flex items-center gap-3 px-5 py-4 rounded-full bg-foreground text-background shadow-2xl hover:scale-[1.02] transition-transform"
      >
        <MessageSquare className="w-5 h-5" />
        <span className="font-medium pr-1">Discussion</span>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gold text-foreground text-xs font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-end md:items-center md:justify-end"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ x: 0, y: '100%' }}
              animate={{ x: 0, y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 240 }}
              className="w-full md:w-[440px] md:m-6 md:rounded-2xl bg-background shadow-2xl flex flex-col h-[85vh] md:h-[640px] border border-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div>
                  <div className="font-serif text-lg">Messagerie projet</div>
                  <div className="text-xs text-muted-foreground">Discussion avec votre équipe</div>
                </div>
                <button onClick={() => setOpen(false)} className="p-2 hover:bg-muted rounded-full">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
                {messages.length === 0 && (
                  <p className="text-sm text-muted-foreground italic text-center py-12">
                    Démarrez la conversation.
                  </p>
                )}
                {messages.map((m) => <ChatBubble key={m.id} message={m} />)}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={handleSend} className="border-t border-border p-3 flex gap-2 items-end bg-muted/30">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Votre message..."
                  className="min-h-[44px] resize-none bg-background"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                />
                <Button type="submit" disabled={loading || !text.trim()} size="icon">
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function ChatBubble({ message }) {
  const isClient = message.author_type === 'client';
  return (
    <div className={`flex ${isClient ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] flex flex-col ${isClient ? 'items-end' : 'items-start'}`}>
        <div className="text-[10px] text-muted-foreground mb-1 px-2">
          {message.author_name} · {formatDistanceToNow(new Date(message.created_date), { addSuffix: true, locale: fr })}
        </div>
        <div className={`px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
          isClient
            ? 'bg-foreground text-background rounded-br-sm'
            : 'bg-muted text-foreground rounded-bl-sm'
        }`}>
          {message.content}
        </div>
      </div>
    </div>
  );
}