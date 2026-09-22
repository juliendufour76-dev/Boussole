import React, { useState } from 'react';
import { Monitor, Loader2 } from 'lucide-react';

// CTA « Capturer mon écran » : ouvre le sélecteur natif du navigateur
// (onglet / fenêtre / écran), prend un instantané et le renvoie en File image,
// prêt à être uploadé comme une capture classique.
// Masqué automatiquement sur les navigateurs non compatibles (ex: Safari iOS).
export default function CaptureScreenButton({ onCapture, disabled = false }) {
  const [capturing, setCapturing] = useState(false);

  const supported =
    typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

  if (!supported) return null;

  const capture = async () => {
    setCapturing(true);
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = () => video.play().then(resolve).catch(reject);
        video.onerror = reject;
      });
      // Attendre que la première frame soit réellement décodée.
      if (video.requestVideoFrameCallback) {
        await new Promise((resolve) => video.requestVideoFrameCallback(() => resolve()));
      } else {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        const stamp = new Date().toISOString().slice(0, 19).replace('T', '_');
        onCapture(new File([blob], `capture-ecran-${stamp}.png`, { type: 'image/png' }));
      }
    } catch (err) {
      // Annulation par l'utilisateur ou refus de permission — silencieux.
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
      setCapturing(false);
    }
  };

  return (
    <button
      type="button"
      onClick={capture}
      disabled={disabled || capturing}
      className="cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 px-3 py-2 border border-primary/40 bg-primary/5 text-primary rounded-md text-xs hover:bg-primary/10 transition-colors"
    >
      {capturing ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Capture…
        </>
      ) : (
        <>
          <Monitor className="w-3.5 h-3.5" /> Capturer mon écran
        </>
      )}
    </button>
  );
}