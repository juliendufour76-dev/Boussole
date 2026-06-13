import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ArrowLeft, CheckCircle2, ListChecks, Calendar, BookOpen, HelpCircle, Users, LayoutGrid, FileText, Pencil, Inbox } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { getOrderedTiles, reindex } from '@/lib/bentoTiles';

/**
 * Affiche le plan généré par l'IA et permet à l'utilisateur de cocher
 * ce qu'il veut appliquer, puis crée les entités correspondantes.
 */
export default function QuickSetupReview({ plan, project, onBack, onApplied }) {
  const { toast } = useToast();
  const [applying, setApplying] = useState(false);

  // Sélections par défaut : tout coché
  const [selected, setSelected] = useState(() => ({
    project_updates: !!plan?.project_updates && Object.keys(plan.project_updates).length > 0,
    tasks: new Set((plan?.tasks || []).map((_, i) => i)),
    members: new Set((plan?.members || []).map((_, i) => i)),
    key_dates: new Set((plan?.key_dates || []).map((_, i) => i)),
    resources: new Set((plan?.resources || []).map((_, i) => i)),
    faqs: new Set((plan?.faqs || []).map((_, i) => i)),
    custom_tiles: new Set((plan?.custom_tiles || []).map((_, i) => i)),
  }));

  const toggle = (key, idx) => {
    setSelected((prev) => {
      const next = new Set(prev[key]);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return { ...prev, [key]: next };
    });
  };

  const counts = useMemo(() => ({
    tasks: selected.tasks.size,
    members: selected.members.size,
    key_dates: selected.key_dates.size,
    resources: selected.resources.size,
    faqs: selected.faqs.size,
    custom_tiles: selected.custom_tiles.size,
  }), [selected]);

  const apply = async () => {
    if (!project?.id) {
      toast({ title: 'Aucun projet à configurer', variant: 'destructive' });
      return;
    }
    setApplying(true);

    const projectUpdates = {};

    // Project updates
    if (selected.project_updates && plan.project_updates) {
      Object.entries(plan.project_updates).forEach(([k, v]) => {
        if (v && (project[k] == null || project[k] === '')) projectUpdates[k] = v;
      });
    }

    // Members (merge avec existants par email)
    if (selected.members.size > 0 && plan.members?.length) {
      const existing = Array.isArray(project.members) ? project.members : [];
      const byEmail = new Map(existing.map((m) => [(m.email || '').toLowerCase(), m]));
      plan.members.forEach((m, i) => {
        if (!selected.members.has(i)) return;
        const email = (m.email || '').toLowerCase();
        if (!email) return;
        if (!byEmail.has(email)) byEmail.set(email, { ...m, role: m.role || 'edit' });
      });
      projectUpdates.members = Array.from(byEmail.values());
    }

    // Key dates (append)
    if (selected.key_dates.size > 0 && plan.key_dates?.length) {
      const existing = Array.isArray(project.key_dates) ? project.key_dates : [];
      const additions = plan.key_dates.filter((_, i) => selected.key_dates.has(i));
      projectUpdates.key_dates = [...existing, ...additions];
    }

    // Custom tiles (append, en gardant les existantes)
    if (selected.custom_tiles.size > 0 && plan.custom_tiles?.length) {
      const tiles = getOrderedTiles(project);
      const additions = plan.custom_tiles
        .filter((_, i) => selected.custom_tiles.has(i))
        .map((t, i) => ({
          ...t,
          id: `tile_qs_${Date.now()}_${i}`,
          width: t.width || 1,
          system: false,
        }));
      projectUpdates.custom_tiles = reindex([...tiles, ...additions]);
    }

    // Sauvegarde projet
    if (Object.keys(projectUpdates).length > 0) {
      await base44.entities.Project.update(project.id, projectUpdates);
    }

    // Tasks
    if (selected.tasks.size > 0 && plan.tasks?.length) {
      const taskList = plan.tasks
        .filter((_, i) => selected.tasks.has(i))
        .map((t, i) => ({
          ...t,
          project_id: project.id,
          status: t.status || 'todo',
          priority: t.priority || 'medium',
          order: i,
        }));
      if (taskList.length > 0) {
        await base44.entities.Task.bulkCreate(taskList);
      }
    }

    // Resources
    if (selected.resources.size > 0 && plan.resources?.length) {
      const list = plan.resources
        .filter((_, i) => selected.resources.has(i))
        .map((r, i) => ({ ...r, project_id: project.id, order: i, type: r.type || 'link' }));
      if (list.length > 0) await base44.entities.Resource.bulkCreate(list);
    }

    // FAQs
    if (selected.faqs.size > 0 && plan.faqs?.length) {
      const list = plan.faqs
        .filter((_, i) => selected.faqs.has(i))
        .map((f, i) => ({ ...f, project_id: project.id, order: i }));
      if (list.length > 0) await base44.entities.FAQ.bulkCreate(list);
    }

    setApplying(false);
    toast({
      title: 'Configuration appliquée',
      description: `${counts.tasks} tâche(s), ${counts.key_dates} date(s) clé(s), ${counts.resources} ressource(s) ajoutée(s).`,
    });
    onApplied?.({ projectUpdates });
  };

  if (!plan) return null;

  const planHasContent =
    (plan.project_updates && Object.keys(plan.project_updates).length > 0) ||
    (plan.tasks?.length > 0) ||
    (plan.members?.length > 0) ||
    (plan.key_dates?.length > 0) ||
    (plan.resources?.length > 0) ||
    (plan.faqs?.length > 0) ||
    (plan.custom_tiles?.length > 0);

  const hasAnything =
    selected.project_updates ||
    counts.tasks > 0 ||
    counts.members > 0 ||
    counts.key_dates > 0 ||
    counts.resources > 0 ||
    counts.faqs > 0 ||
    counts.custom_tiles > 0;

  if (!planHasContent) {
    return (
      <div className="space-y-5">
        <div className="rounded-md bg-muted/60 border border-border p-6 text-center">
          <Inbox className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <div className="text-sm font-medium text-foreground mb-1">
            Aucune suggestion n'a pu être extraite
          </div>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {plan.summary ||
              "L'IA n'a pas trouvé d'éléments exploitables (tâches, dates, ressources…) dans le contenu fourni. Essayez avec un texte plus détaillé ou un autre document."}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <Button variant="ghost" onClick={onBack} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Modifier
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {plan.summary && (
        <div className="rounded-md bg-primary/5 border border-primary/20 p-3 text-sm text-foreground flex gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <span>{plan.summary}</span>
        </div>
      )}

      {/* Project updates */}
      {plan.project_updates && Object.keys(plan.project_updates).length > 0 && (
        <Section icon={Pencil} title="Infos du projet">
          <label className="flex items-start gap-2 p-2 rounded-md hover:bg-muted/40 cursor-pointer">
            <Checkbox
              checked={selected.project_updates}
              onCheckedChange={(v) => setSelected((p) => ({ ...p, project_updates: !!v }))}
              className="mt-0.5"
            />
            <div className="text-xs space-y-0.5 flex-1">
              {Object.entries(plan.project_updates).map(([k, v]) => (
                <div key={k}>
                  <span className="text-muted-foreground capitalize">{k.replace('_', ' ')} :</span>{' '}
                  <span className="text-foreground">{v}</span>
                </div>
              ))}
              <div className="text-[10px] text-muted-foreground italic mt-1">
                (Appliqué uniquement aux champs vides)
              </div>
            </div>
          </label>
        </Section>
      )}

      {/* Tasks */}
      {plan.tasks?.length > 0 && (
        <Section icon={ListChecks} title={`Tâches (${counts.tasks}/${plan.tasks.length})`}>
          <div className="space-y-1">
            {plan.tasks.map((t, i) => (
              <Item
                key={i}
                checked={selected.tasks.has(i)}
                onToggle={() => toggle('tasks', i)}
                title={t.title}
                meta={[t.section, t.priority, t.assignee_name, t.due_date].filter(Boolean).join(' · ')}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Key dates */}
      {plan.key_dates?.length > 0 && (
        <Section icon={Calendar} title={`Dates clés (${counts.key_dates}/${plan.key_dates.length})`}>
          <div className="space-y-1">
            {plan.key_dates.map((d, i) => (
              <Item
                key={i}
                checked={selected.key_dates.has(i)}
                onToggle={() => toggle('key_dates', i)}
                title={d.label}
                meta={`${d.date}${d.type ? ` · ${d.type}` : ''}`}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Members */}
      {plan.members?.length > 0 && (
        <Section icon={Users} title={`Membres (${counts.members}/${plan.members.length})`}>
          <div className="space-y-1">
            {plan.members.map((m, i) => (
              <Item
                key={i}
                checked={selected.members.has(i)}
                onToggle={() => toggle('members', i)}
                title={m.name || m.email}
                meta={`${m.email}${m.role ? ` · ${m.role}` : ''}`}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Resources */}
      {plan.resources?.length > 0 && (
        <Section icon={BookOpen} title={`Ressources (${counts.resources}/${plan.resources.length})`}>
          <div className="space-y-1">
            {plan.resources.map((r, i) => (
              <Item
                key={i}
                checked={selected.resources.has(i)}
                onToggle={() => toggle('resources', i)}
                title={r.title}
                meta={r.url || r.description}
              />
            ))}
          </div>
        </Section>
      )}

      {/* FAQ */}
      {plan.faqs?.length > 0 && (
        <Section icon={HelpCircle} title={`FAQ (${counts.faqs}/${plan.faqs.length})`}>
          <div className="space-y-1">
            {plan.faqs.map((f, i) => (
              <Item
                key={i}
                checked={selected.faqs.has(i)}
                onToggle={() => toggle('faqs', i)}
                title={f.question}
                meta={f.answer}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Custom tiles */}
      {plan.custom_tiles?.length > 0 && (
        <Section icon={LayoutGrid} title={`Tuiles (${counts.custom_tiles}/${plan.custom_tiles.length})`}>
          <div className="space-y-1">
            {plan.custom_tiles.map((t, i) => (
              <Item
                key={i}
                checked={selected.custom_tiles.has(i)}
                onToggle={() => toggle('custom_tiles', i)}
                title={t.label}
                meta={`${t.type}${t.url ? ` · ${t.url}` : ''}`}
              />
            ))}
          </div>
        </Section>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Modifier
        </Button>
        <Button onClick={apply} disabled={applying || !hasAnything} className="gap-2">
          {applying && <Loader2 className="w-4 h-4 animate-spin" />}
          Appliquer
        </Button>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2 text-sm font-medium text-foreground">
        <Icon className="w-4 h-4 text-muted-foreground" /> {title}
      </div>
      <div className="rounded-lg border border-border/60 bg-card/50 p-1">{children}</div>
    </div>
  );
}

function Item({ checked, onToggle, title, meta }) {
  return (
    <label className="flex items-start gap-2 p-2 rounded-md hover:bg-muted/40 cursor-pointer">
      <Checkbox checked={checked} onCheckedChange={onToggle} className="mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="text-sm text-foreground truncate">{title}</div>
        {meta && <div className="text-[11px] text-muted-foreground truncate">{meta}</div>}
      </div>
    </label>
  );
}