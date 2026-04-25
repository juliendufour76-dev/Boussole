import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export default function FAQSection({ faqs }) {
  if (!faqs.length) return null;
  return (
    <div>
      <h2 className="font-serif text-2xl text-foreground mb-1">Questions fréquentes</h2>
      <p className="text-sm text-muted-foreground mb-5">Quelques réponses pour vous accompagner.</p>
      <Accordion type="single" collapsible className="bg-card border border-border rounded-2xl px-5">
        {faqs.map((f) => (
          <AccordionItem key={f.id} value={f.id} className="border-b border-border last:border-b-0">
            <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline py-5">
              {f.question}
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
              {f.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}