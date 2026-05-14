import React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/**
 * Champ de formulaire générique utilisé dans la fiche client.
 * Tous les champs sont optionnels.
 */
export default function FormField({
  label,
  hint,
  type = 'text',
  value,
  onChange,
  placeholder,
  options,
  className = '',
}) {
  return (
    <div className={className}>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {hint && <div className="text-[10px] text-muted-foreground/70 mb-1">{hint}</div>}

      {type === 'textarea' ? (
        <Textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 min-h-[70px] text-sm"
          placeholder={placeholder}
        />
      ) : type === 'select' ? (
        <Select value={value || ''} onValueChange={onChange}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder={placeholder || 'Sélectionner…'} />
          </SelectTrigger>
          <SelectContent>
            {options?.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          type={type}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1"
          placeholder={placeholder}
        />
      )}
    </div>
  );
}