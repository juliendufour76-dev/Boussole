import React, { useState } from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';

/**
 * Sélecteur de date de renouvellement plugin (calendrier au clic).
 * - value : 'yyyy-MM-dd' | ''
 * - onSelect(date: Date) : appelé à la sélection d'une date
 * - onClear() : appelé pour effacer la date
 */
export default function PluginRenewalDatePicker({ value, onSelect, onClear }) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(value) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="group inline-flex items-center justify-center gap-1 h-7 px-2 rounded-md border border-border/70 bg-card text-[10px] hover:bg-muted transition w-[124px] text-foreground"
        >
          <CalendarIcon className="w-3 h-3 text-muted-foreground shrink-0" />
          {value ? (
            <span className="truncate">{format(new Date(value), 'dd MMM yy', { locale: fr })}</span>
          ) : (
            <span className="text-muted-foreground truncate">Renouvellement</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="center">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            if (!d) return;
            onSelect(d);
            setOpen(false);
          }}
          locale={fr}
          initialFocus
        />
        {value && (
          <div className="p-2 border-t border-border/60 flex items-center justify-between gap-2">
            <span className="text-[10px] text-muted-foreground">
              {format(new Date(value), 'dd/MM/yyyy', { locale: fr })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1 text-destructive hover:text-destructive"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              <X className="w-3 h-3" /> Effacer
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}