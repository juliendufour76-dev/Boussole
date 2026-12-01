import React, { useEffect, useRef } from 'react';
import { createParcScene } from '@/lib/parcScene';

// Carte spatiale 3D du parc : un nœud par site, relié au hub UpSite.
// insetRight : largeur masquée à droite (fiche ouverte) pour recentrer la vue.
export default function ParcMap3D({ nodes, selectedId, onSelect, insetRight = 0 }) {
  const mountRef = useRef(null);
  const labelRef = useRef(null);
  const apiRef = useRef(null);
  const pickRef = useRef(onSelect);
  pickRef.current = onSelect;

  useEffect(() => {
    const api = createParcScene(mountRef.current, labelRef.current, nodes, (id) => pickRef.current(id));
    apiRef.current = api;
    return () => api.dispose();
  }, [nodes]);

  useEffect(() => {
    apiRef.current?.setSelected(selectedId);
  }, [selectedId, nodes]);

  useEffect(() => {
    apiRef.current?.setInsetRight(insetRight);
  }, [insetRight, nodes]);

  return (
    <div className="absolute inset-0">
      <div ref={mountRef} className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing" />
      <div ref={labelRef} className="absolute inset-0 pointer-events-none overflow-hidden" />
    </div>
  );
}