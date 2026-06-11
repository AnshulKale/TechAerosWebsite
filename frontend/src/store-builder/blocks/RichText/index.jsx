'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, align, color, slider, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

/**
 * RichText — uses Puck 0.21's native `richtext` field (TipTap).
 * `contentEditable: true` lets sellers edit text directly on the canvas,
 * Notion-style, in addition to the sidebar editor.
 */
const APPEARANCE = {
  align:     align('Align', { def: 'left', withJustify: true }),
  textColor: color('Text color', { def: '#cbd5e1' }),
  fontSize:  slider('Font size', 13, 22, 1),
  maxWidth:  slider('Text width', 320, 1200, 20),
};

function RichTextBlock({ body, appearance, style }) {
  const a = gv(appearance, defaultsFor(APPEARANCE));
  if (!body) return null;

  return (
    <SectionWrapper style={style}>
      <div
        className="ta-richtext"
        style={{
          maxWidth: a.maxWidth,
          marginLeft: a.align === 'center' ? 'auto' : 0,
          marginRight: a.align === 'center' ? 'auto' : undefined,
          textAlign: a.align,
          color: a.textColor,
          fontSize: a.fontSize,
          lineHeight: 1.65,
        }}
      >
        <style>{`
          .ta-richtext p { margin: 0 0 0.9em; }
          .ta-richtext p:last-child { margin-bottom: 0; }
          .ta-richtext h3 { font-size: 1.25em; font-weight: 700; margin: 1.2em 0 0.5em; }
          .ta-richtext ul, .ta-richtext ol { padding-left: 1.4em; margin: 0 0 0.9em; }
          .ta-richtext a { color: #2899f9; text-decoration: underline; }
          .ta-richtext blockquote { border-left: 3px solid rgba(148,163,184,.35); margin: 0 0 .9em; padding-left: 1em; opacity: .85; }
        `}</style>
        {body}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Rich Text',
  fields: {
    body: {
      type: 'richtext',
      label: 'Text',
      contentEditable: true,
    },
    appearance: group('Appearance', APPEARANCE),
    style:      group('Style', styleSpecs({ maxWidth: false }), { defaultOpen: false }),
  },
  defaultProps: {
    body: '<p>Tell your story…</p>',
    appearance: defaultsFor(APPEARANCE),
    style: styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <RichTextBlock {...props} />,
};
