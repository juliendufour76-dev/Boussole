import { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';

function base64ToFile({ name, type, data }) {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: type || 'application/octet-stream' });
}

// Envoie les pièces jointes reprises du mail (et celles ajoutées à la main) et suit leur état.
export default function useEmailAttachments(initial) {
  const [items, setItems] = useState([]);

  const patch = (key, data) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...data } : i)));

  const upload = async (key, file) => {
    try {
      const res = await base44.integrations.Core.UploadFile({ file });
      patch(key, { status: 'done', url: res.file_url });
    } catch {
      patch(key, { status: 'error', error: "Échec de l'envoi" });
    }
  };

  const addFiles = (entries) => {
    const added = entries.map((e, idx) => ({ key: `${Date.now()}-${idx}-${e.name}`, ...e }));
    setItems((list) => [...list, ...added.map(({ file, ...rest }) => rest)]);
    added.forEach((a) => a.file && upload(a.key, a.file));
  };

  const started = useRef(false);
  useEffect(() => {
    if (!initial?.length || started.current) return;
    started.current = true;
    addFiles(
      initial.map((a) =>
        a.error
          ? { name: a.name, status: 'error', error: a.error }
          : { name: a.name, status: 'uploading', file: base64ToFile(a) }
      )
    );
  }, [initial]);

  return {
    items,
    addLocalFiles: (files) => addFiles(files.map((file) => ({ name: file.name, status: 'uploading', file }))),
    remove: (key) => setItems((list) => list.filter((i) => i.key !== key)),
    uploading: items.some((i) => i.status === 'uploading'),
    attachments: items.filter((i) => i.status === 'done').map((i) => ({ name: i.name, url: i.url })),
  };
}