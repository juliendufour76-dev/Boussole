import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, LogOut, Plus, Search, ArrowLeft, Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { isProjectManager } from '@/lib/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ClientCard from '@/components/clients/ClientCard';
import ClientFormDialog from '@/components/clients/ClientFormDialog';
import ClientImportDialog from '@/components/clients/ClientImportDialog';
import { useToast } from '@/components/ui/use-toast';

export default function Clients() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const canManage = isProjectManager(user);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      navigate('/connexion', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const load = async () => {
      setLoading(true);
      const [c, p] = await Promise.all([
        base44.entities.Client.list('-updated_date', 500),
        base44.entities.Project.list('-updated_date', 500),
      ]);
      setClients(c);
      setProjects(p);
      setLoading(false);
    };
    load();
  }, [isAuthenticated, user]);

  const handleSaved = (saved) => {
    setClients((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
  };

  const handleEdit = (client) => {
    setEditing(client);
    setDialogOpen(true);
  };

  const handleImported = (extracted) => {
    // Pré-remplit un nouveau client avec TOUS les champs extraits par l'IA.
    // On retire les champs méta non persistés en base (detected_competencies, confidence).
    const { detected_competencies, confidence, ...clientFields } = extracted || {};
    setEditing({
      ...clientFields,
      traffic_managers: [],
    });
    setDialogOpen(true);
    toast({
      title: '✨ Fiche pré-remplie',
      description: 'Vérifiez les informations dans chaque section avant d\'enregistrer.',
    });
  };

  const handleDelete = async (client) => {
    const linkedProjects = projects.filter((p) => p.client_id === client.id);
    if (linkedProjects.length > 0) {
      toast({
        title: 'Impossible de supprimer',
        description: `${linkedProjects.length} projet(s) sont rattaché(s) à ce client.`,
        variant: 'destructive',
      });
      return;
    }
    if (!confirm(`Supprimer le client « ${client.name} » ?`)) return;
    await base44.entities.Client.delete(client.id);
    setClients((prev) => prev.filter((c) => c.id !== client.id));
    toast({ title: 'Client supprimé' });
  };

  const filtered = clients.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.contact_name || '').toLowerCase().includes(q)
    );
  });

  const projectsCountByClient = projects.reduce((acc, p) => {
    if (p.client_id) acc[p.client_id] = (acc[p.client_id] || 0) + 1;
    return acc;
  }, {});

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 backdrop-blur bg-background/85">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-foreground">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight text-foreground">Clients</div>
              <div className="text-[11px] text-muted-foreground">
                {user?.full_name || user?.email}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate('/tools')}
              variant="ghost"
              size="sm"
              className="gap-2 rounded-full text-foreground"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Outils
            </Button>
            <Button
              onClick={() => logout()}
              variant="ghost"
              size="sm"
              className="gap-2 rounded-full text-foreground"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-2">
                Portefeuille
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Vos clients
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {clients.length} client{clients.length > 1 ? 's' : ''} enregistré
                {clients.length > 1 ? 's' : ''}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher…"
                  className="pl-9 h-10 rounded-xl border-0 w-64 bg-card text-foreground"
                />
              </div>
              {canManage && (
                <>
                  <Button
                    onClick={() => setImportOpen(true)}
                    variant="outline"
                    className="gap-2 rounded-xl"
                  >
                    <Sparkles className="w-4 h-4" /> Import IA
                  </Button>
                  <Button
                    onClick={() => {
                      setEditing(null);
                      setDialogOpen(true);
                    }}
                    className="gap-2 rounded-xl"
                  >
                    <Plus className="w-4 h-4" /> Nouveau client
                  </Button>
                </>
              )}
            </div>
          </div>
        </motion.div>

        {clients.length === 0 ? (
          <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center bg-background">
              <Building2 className="w-5 h-5 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-foreground">
              Aucun client pour le moment
            </h3>
            <p className="text-sm max-w-md mx-auto text-muted-foreground">
              Créez votre premier client pour pouvoir y rattacher des projets et des Traffic
              Managers.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl p-8 text-center text-muted-foreground">
            Aucun client ne correspond à « {search} ».
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                projectsCount={projectsCountByClient[client.id] || 0}
                onEdit={canManage ? handleEdit : null}
                onDelete={canManage ? handleDelete : null}
              />
            ))}
          </div>
        )}
      </main>

      <ClientFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        client={editing}
        onSaved={handleSaved}
      />

      <ClientImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onExtracted={handleImported}
      />
    </div>
  );
}