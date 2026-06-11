'use client';
import { useState, useRef, useEffect } from 'react';
import { registerOverlayPortal } from '@puckeditor/core';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, tog, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { ChevronDown } from 'lucide-react';

const SETTINGS = {
  title:         txt('Title', { def: 'Frequently Asked Questions', maxLength: 60 }),
  allowMultiple: tog('Allow multiple open', { def: false }),
  accentColor:   color('Accent color', { def: '#2899f9' }),
};

function FAQAccordionBlock({ variant, items, settings, style, puck }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const isEditor = puck?.isEditing;
  // First item open by default in the editor only.
  const [open, setOpen] = useState(() => (isEditor ? { 0: true } : {}));

  // Keep accordion toggles clickable beneath Puck's selection overlay.
  const listRef = useRef(null);
  useEffect(() => {
    if (!isEditor || !listRef.current) return;
    return registerOverlayPortal(listRef.current, { disableDrag: true });
  }, [isEditor]);

  const valid = (items ?? []).filter(i => i?.question);
  if (valid.length === 0) return null;

  const toggle = (i) => setOpen(prev => {
    const next = s.allowMultiple ? { ...prev } : {};
    next[i] = !prev[i];
    return next;
  });

  const bordered = variant !== 'minimal';

  return (
    <SectionWrapper style={style}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        {s.title && (
          <h2 style={{ margin: '0 0 22px', fontSize: 'clamp(1.2rem,2.4vw,1.6rem)', fontWeight: 800, textAlign: 'center', letterSpacing: '-0.02em' }}>
            {s.title}
          </h2>
        )}
        <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: bordered ? 10 : 0 }}>
          {valid.map((item, i) => {
            const isOpen = !!open[i];
            return (
              <div
                key={i}
                style={bordered ? {
                  borderStyle: 'solid',
                  borderWidth: 1,
                  borderColor: isOpen ? s.accentColor + '55' : 'hsl(var(--border))',
                  borderRadius: 12,
                  background: 'hsl(var(--card))',
                  overflow: 'hidden',
                  transition: 'border-color .15s',
                } : {
                  borderStyle: 'solid',
                  borderWidth: '0 0 1px 0',
                  borderColor: 'hsl(var(--border))',
                }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(i)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                    width: '100%', padding: bordered ? '14px 18px' : '14px 4px',
                    background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                    fontSize: 14, fontWeight: 600, color: 'hsl(var(--foreground))',
                  }}
                >
                  {item.question}
                  <ChevronDown
                    size={15}
                    style={{
                      flexShrink: 0, color: isOpen ? s.accentColor : 'hsl(var(--muted-foreground))',
                      transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .18s',
                    }}
                  />
                </button>
                {isOpen && item.answer && (
                  <div style={{ padding: bordered ? '0 18px 16px' : '0 4px 16px', fontSize: 13.5, lineHeight: 1.7, color: 'hsl(var(--muted-foreground))', whiteSpace: 'pre-line' }}>
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'FAQ Accordion',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'bordered', label: 'Bordered cards' },
        { value: 'minimal',  label: 'Minimal list' },
      ],
    },
    items: {
      type: 'array',
      label: 'Questions',
      max: 12,
      getItemSummary: (item, i) => item.question || `Question ${i + 1}`,
      defaultItemProps: { question: '', answer: '' },
      arrayFields: {
        question: { type: 'text',     label: 'Question' },
        answer:   { type: 'textarea', label: 'Answer' },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'bordered',
    items: [
      { question: 'How do I get my files after purchase?', answer: 'Your assets are available for instant download from your purchases page right after checkout.' },
      { question: 'Can I use these assets in commercial games?', answer: 'Yes — every purchase includes a commercial license unless stated otherwise on the product page.' },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <FAQAccordionBlock {...props} />,
};
