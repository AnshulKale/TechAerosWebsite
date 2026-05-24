export const metadata = {
  title: 'License Terms | TechAeros',
  description: 'License terms for assets purchased on the TechAeros marketplace.',
};

const licenses = [
  {
    name: 'Personal License',
    badge: 'Included with every purchase',
    badgeColor: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    allowed: [
      'Use the asset in your own Roblox games and personal projects',
      'Modify the asset for your own use',
      'Use in unlimited personal projects',
    ],
    notAllowed: [
      'Resell or redistribute the asset as a standalone file',
      'Include in a commercial asset pack sold to others',
      'Claim authorship of the original asset',
      'Share the raw files with third parties',
    ],
  },
  {
    name: 'Commercial License',
    badge: 'Available on select products',
    badgeColor: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    allowed: [
      'Everything in the Personal License',
      'Use in commercial Roblox games that generate revenue (GamePass, DevProducts)',
      'Use in client work / games built for others',
      'Use in games with paying players',
    ],
    notAllowed: [
      'Resell or redistribute the raw asset files',
      'Include the raw files in an asset pack sold to others',
      'Transfer the license to another person or entity',
      'Claim authorship of the original asset',
    ],
  },
  {
    name: 'Extended License',
    badge: 'Available on select products',
    badgeColor: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
    allowed: [
      'Everything in the Commercial License',
      'Use across multiple studios or organisations',
      'Include modified versions in commercial toolkits (final product only, not raw files)',
      'Use in non-Roblox commercial projects',
    ],
    notAllowed: [
      'Resell or redistribute the original, unmodified raw files',
      'Re-license the asset to others',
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
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
              <h2 className="text-2xl font-bold">{license.name}</h2>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium w-fit ${license.badgeColor}`}>
                {license.badge}
              </span>
            </div>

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
          href="mailto:support@techaeros.com"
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
          <a href="mailto:support@techaeros.com" className="text-primary hover:underline">support@techaeros.com</a>.
        </p>
      </div>
    </div>
  );
}
