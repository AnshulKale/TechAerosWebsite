export const metadata = {
  title: 'License Terms | TechAeros',
  description: 'License terms for assets purchased on the TechAeros marketplace.',
};

const licenses = [
  {
    name: 'Personal License',
    badge: 'Included with every purchase',
    badgeColor: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    description:
      'For individual creators using assets in their own personal or hobby projects. No revenue generation or client work.',
    allowed: [
      'Use in your own personal Roblox games and hobby projects',
      'Modify and adapt the asset for personal use',
      'Use across unlimited personal projects you own',
      'Use in unmonetised games (no GamePasses, no DevProducts)',
    ],
    notAllowed: [
      'Use in games that generate any revenue (GamePasses, DevProducts, UGC)',
      'Use in work created for a client or employer',
      'Resell, redistribute, or share the raw files with anyone',
      'Include in any asset pack or bundle sold to others',
      'Claim authorship of the original asset',
    ],
  },
  {
    name: 'Commercial License',
    badge: 'Available on select products',
    badgeColor: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    description:
      'For creators whose games or projects generate revenue. Covers a single project or game owned by you.',
    allowed: [
      'Everything in the Personal License',
      'Use in monetised Roblox games (GamePasses, DevProducts, UGC items)',
      'Use in games with a paid entry or subscription',
      'One end product — the game or project you are building',
    ],
    notAllowed: [
      'Use in more than one commercial project (buy a license per project)',
      'Use in work built for a client or third party',
      'Resell or redistribute the raw asset files',
      'Include the raw files in any asset pack or toolkit sold to others',
      'Transfer the license to another person or entity',
      'Claim authorship of the original asset',
    ],
  },
  {
    name: 'Client / Freelance License',
    badge: 'Available on select products',
    badgeColor: 'bg-green-500/10 text-green-400 border border-green-500/20',
    description:
      'For freelancers and studios building games or projects on behalf of a paying client. The license covers one delivered project.',
    allowed: [
      'Everything in the Commercial License',
      'Use in a single project created for a paying client',
      'Deliver the final game or application to your client',
      'Client may use the delivered product without purchasing a separate license',
    ],
    notAllowed: [
      'Deliver the raw asset files directly to the client',
      'Reuse the asset in a second client project without a second license',
      'Sub-license or transfer the license to the client',
      'Resell or redistribute the raw files',
      'Claim authorship of the original asset',
    ],
  },
  {
    name: 'Multi-Project License',
    badge: 'Available on select products',
    badgeColor: 'bg-violet-500/10 text-violet-400 border border-violet-500/20',
    description:
      'For prolific developers who want to use an asset across multiple commercial projects without buying per-project.',
    allowed: [
      'Everything in the Commercial License',
      'Use across unlimited games and projects you own',
      'Use in non-Roblox commercial game projects',
      'Use in SaaS tools or applications you develop and sell',
    ],
    notAllowed: [
      'Share the license or raw files with other developers or studios',
      'Use in projects owned or co-owned by another entity',
      'Include raw files in any redistributable asset pack',
      'Claim authorship of the original asset',
    ],
  },
  {
    name: 'Extended / Studio License',
    badge: 'Available on select products',
    badgeColor: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
    description:
      'For professional studios and teams. Multiple developers within one organisation can use the asset. The widest coverage short of an exclusive deal.',
    allowed: [
      'Everything in the Multi-Project License',
      'Use by multiple developers within a single studio or organisation',
      'Include a modified version in a commercial toolkit (compiled/embedded only — not raw files)',
      'Use in physical products such as merchandise or printed artwork in limited quantities',
    ],
    notAllowed: [
      'Distribute or sell the original, unmodified raw files',
      'Re-license, sub-license, or resell the license to another studio',
      'Use by developers outside your organisation without purchasing their own license',
      'Claim authorship of the original asset',
    ],
  },
];

export default function LicensePage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-2">License Terms</h1>
      <p className="text-muted-foreground mb-4">Last updated: May 24, 2026</p>
      <p className="text-muted-foreground mb-12 max-w-2xl leading-relaxed">
        Every asset purchased on TechAeros comes with a license that defines how you can use it.
        The license type is shown on each product page before you buy. Read the terms for each license tier below.
      </p>

      <div className="space-y-8">
        {licenses.map((license) => (
          <div key={license.name} className="rounded-xl border bg-card p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
              <h2 className="text-2xl font-bold">{license.name}</h2>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium w-fit ${license.badgeColor}`}>
                {license.badge}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{license.description}</p>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-semibold text-emerald-400 uppercase tracking-wide mb-3">✓ Allowed</p>
                <ul className="space-y-2">
                  {license.allowed.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-sm font-semibold text-red-400 uppercase tracking-wide mb-3">✗ Not Allowed</p>
                <ul className="space-y-2">
                  {license.notAllowed.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-red-500 mt-0.5 shrink-0">✗</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-dashed p-6 text-center">
        <p className="font-semibold mb-1">Need a custom license?</p>
        <p className="text-sm text-muted-foreground mb-4">
          If your use case isn't covered by the tiers above, get in touch and we'll work something out.
        </p>
        <a
          href="mailto:support@techaeros.online"
          className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-5 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Contact Us
        </a>
      </div>

      <div className="mt-10 pt-8 border-t">
        <p className="text-xs text-muted-foreground leading-relaxed">
          These license terms apply to all assets purchased through TechAeros. The applicable license for any
          given product is the one displayed on the product listing at time of purchase. TechAeros reserves the
          right to update these terms; existing purchases retain the license terms in effect at time of purchase.
          For questions, contact{' '}
          <a href="mailto:support@techaeros.online" className="text-primary hover:underline">support@techaeros.online</a>.
        </p>
      </div>
    </div>
  );
}
