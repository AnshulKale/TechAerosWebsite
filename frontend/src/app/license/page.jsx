export const metadata = {
  title: 'License Terms | TechAeros',
  description: 'License terms for assets purchased on the TechAeros marketplace.',
};

const licenses = [
  {
    name: 'Standard License',
    tag: 'Included with every purchase',
    tagColor: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
    price: 'Base price',
    priceNote: null,
    accentColor: 'border-sky-500/30',
    headerColor: 'from-sky-500/10 to-transparent',
    description:
      'For creators building their own Roblox games and projects. Covers unlimited personal and commercial use across all projects you own — no per-project restrictions.',
    concept: 'The asset must be incorporated (embedded) into your game or project. You may not distribute the raw files.',
    allowed: [
      'Use in any number of your own Roblox games and projects',
      'Use in monetised games — GamePasses, DevProducts, UGC items, paid access',
      'Modify, adapt, or customise the asset for your needs',
      'Earn Robux or real-money revenue from projects that include the asset',
      'Use personally for as long as you like — the license never expires',
    ],
    notAllowed: [
      'Use in a game or project built for a paying client (requires Commercial License)',
      'Include in game starter kits, templates, or asset packs sold to other developers (requires Developer License)',
      'Redistribute, share, or resell the raw downloaded files in any form',
      'Claim authorship or original ownership of the asset',
    ],
  },
  {
    name: 'Commercial License',
    tag: 'Available on select products',
    tagColor: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    price: '~3–5× base price',
    priceNote: 'Exact price set by the seller',
    accentColor: 'border-amber-500/30',
    headerColor: 'from-amber-500/10 to-transparent',
    description:
      'Everything in the Standard License, plus the right to use the asset in work you build for clients or employers. The delivered end-product is covered — the raw files are not.',
    concept: 'Your client receives the finished game or application. They do not receive the raw asset files, and they do not receive a separate license.',
    allowed: [
      'Everything included in the Standard License',
      'Use in a project you are building for a paying client or employer',
      'Deliver the fully integrated end-product (the game) to your client',
      'Use in multiple client projects — no per-project limit',
    ],
    notAllowed: [
      'Deliver or share the raw asset files with your client',
      'Include in redistributable game templates or asset packs sold to developers (requires Developer License)',
      'Sub-license or transfer the license to the client',
      'Redistribute or resell the raw files',
      'Claim authorship or original ownership of the asset',
    ],
  },
  {
    name: 'Developer License',
    tag: 'Available on select products',
    tagColor: 'bg-violet-500/10 text-violet-400 border border-violet-500/20',
    price: '~8–10× base price',
    priceNote: 'Exact price set by the seller',
    accentColor: 'border-violet-500/30',
    headerColor: 'from-violet-500/10 to-transparent',
    description:
      'The widest scope available. Includes everything in the Commercial License, plus the ability to incorporate the asset into game templates, starter kits, or engine packs that you sell to other developers.',
    concept: 'Buyers of your pack receive Standard License rights for that incorporated asset. The raw file itself must never be exposed or sold standalone.',
    allowed: [
      'Everything included in the Commercial License',
      'Incorporate the asset into a game starter kit, template, or engine pack that you sell',
      'Sell that pack to other developers — they receive Standard License rights for the incorporated asset',
      'Use across an unlimited number of your own projects and client projects',
    ],
    notAllowed: [
      'Sell or distribute the raw asset file by itself, outside a fully integrated product',
      'Grant buyers of your pack rights beyond the Standard License (they cannot resell or repackage the asset)',
      'Sub-license, resell, or transfer this Developer License to another person',
      'Claim authorship or original ownership of the asset',
    ],
  },
];

const whatIsIncorporated = [
  'The asset is embedded inside your Roblox game, engine pack, or application.',
  'End-users or clients interact with the asset only through the finished product.',
  'The raw source files (FBX, OBJ, WAV, PNG, etc.) are never exposed, shared, or distributed.',
  'The asset cannot be extracted from the finished product and re-used by someone else.',
];

export default function LicensePage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-2">License Terms</h1>
      <p className="text-muted-foreground mb-4">Last updated: May 26, 2026</p>
      <p className="text-muted-foreground mb-12 max-w-2xl leading-relaxed">
        Every asset purchased on TechAeros comes with a license that defines exactly how you can use it.
        The license type available for each product is shown on the product page before you buy.
      </p>

      {/* Incorporated Asset Concept */}
      <div className="rounded-xl border border-dashed bg-muted/30 p-6 mb-12">
        <p className="text-sm font-semibold uppercase tracking-wide mb-2 text-foreground">
          The &quot;Incorporated Asset&quot; Rule — applies to all licenses
        </p>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          All TechAeros licenses are built on one core principle: a purchased asset must be <strong className="text-foreground">incorporated</strong> (embedded and integrated) into your final product. You are licensing the right to use it in your work — not the right to distribute the file itself. Specifically:
        </p>
        <ul className="space-y-2">
          {whatIsIncorporated.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="text-sky-400 mt-0.5 shrink-0">→</span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* License Cards */}
      <div className="space-y-8">
        {licenses.map((license) => (
          <div key={license.name} className={`rounded-xl border ${license.accentColor} bg-card overflow-hidden`}>
            <div className={`bg-gradient-to-r ${license.headerColor} px-6 pt-6 pb-5 border-b border-border/50`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold">{license.name}</h2>
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium w-fit ${license.tagColor}`}>
                  {license.tag}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-sm font-semibold text-foreground">{license.price}</span>
                {license.priceNote && (
                  <span className="text-xs text-muted-foreground">— {license.priceNote}</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{license.description}</p>
            </div>

            <div className="px-6 py-5">
              {/* Incorporated asset note for this tier */}
              <div className="rounded-lg bg-muted/40 px-4 py-3 mb-5 border border-border/40">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground">Key rule: </span>
                  {license.concept}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wide mb-3">✓ Allowed</p>
                  <ul className="space-y-2.5">
                    {license.allowed.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground leading-snug">
                        <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-3">✗ Not Allowed</p>
                  <ul className="space-y-2.5">
                    {license.notAllowed.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground leading-snug">
                        <span className="text-red-500 mt-0.5 shrink-0">✗</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Table */}
      <div className="mt-14 mb-12">
        <h2 className="text-xl font-semibold mb-5">Quick Comparison</h2>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Use Case</th>
                <th className="text-center px-4 py-3 font-medium text-sky-400">Standard</th>
                <th className="text-center px-4 py-3 font-medium text-amber-400">Commercial</th>
                <th className="text-center px-4 py-3 font-medium text-violet-400">Developer</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[
                ['Your own Roblox games (any revenue)', '✓', '✓', '✓'],
                ['Unlimited projects you own', '✓', '✓', '✓'],
                ['Modify and adapt the asset', '✓', '✓', '✓'],
                ['Client / commissioned game builds', '✗', '✓', '✓'],
                ['Include in game templates / packs for sale', '✗', '✗', '✓'],
                ['Distribute raw source files', '✗', '✗', '✗'],
                ['Resell raw asset standalone', '✗', '✗', '✗'],
              ].map(([use, std, com, dev]) => (
                <tr key={use} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 text-muted-foreground">{use}</td>
                  <td className={`px-4 py-3 text-center font-semibold ${std === '✓' ? 'text-emerald-400' : 'text-red-400/60'}`}>{std}</td>
                  <td className={`px-4 py-3 text-center font-semibold ${com === '✓' ? 'text-emerald-400' : 'text-red-400/60'}`}>{com}</td>
                  <td className={`px-4 py-3 text-center font-semibold ${dev === '✓' ? 'text-emerald-400' : 'text-red-400/60'}`}>{dev}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Seller Licenses */}
      <div className="mt-14 mb-2">
        <h2 className="text-xl font-semibold mb-3">Custom Seller Licenses</h2>
        <p className="text-muted-foreground leading-relaxed mb-4">
          Some sellers on TechAeros choose to write their own license terms instead of using one of the platform tiers above. This is fully permitted — as the copyright holders of their assets, sellers have the right to define their own usage conditions.
        </p>
        <p className="text-muted-foreground leading-relaxed mb-4">
          When you purchase a product with a custom license, the exact text of that license is attached to your purchase receipt and visible on your{' '}
          <a href="/purchases" className="text-primary hover:underline">My Purchases</a>{' '}
          page. The license you see there is a permanent snapshot — it reflects the terms that were in effect at the exact moment you bought the product. Even if the seller later changes the license, your snapshot is preserved.
        </p>
        <div className="rounded-xl border bg-muted/30 p-5 space-y-2 text-sm text-muted-foreground">
          <p><strong className="text-foreground">Key rules that apply to all custom licenses:</strong></p>
          <p>→ Custom licenses are written by the individual seller — TechAeros does not review, endorse, or guarantee them. If a custom license is unclear or seems unreasonable, contact the seller before purchasing.</p>
          <p>→ No custom license can grant rights that exceed what the seller themselves holds. A seller cannot license you rights they do not own (e.g. they cannot grant you rights over a third-party mesh they do not control).</p>
          <p>→ Where a custom license is silent on a restriction, the most restrictive reasonable interpretation applies — e.g. no mention of client work means client work is not permitted.</p>
          <p>→ Regardless of any custom license text, the core <strong className="text-foreground">Incorporated Asset</strong> rule always applies: the asset must be embedded in your end product — you may never redistribute the raw downloaded files.</p>
        </div>
      </div>

      {/* Contact */}
      <div className="mt-8 rounded-xl border border-dashed p-6 text-center">
        <p className="font-semibold mb-1">Need a custom arrangement?</p>
        <p className="text-sm text-muted-foreground mb-4">
          If none of the tiers above fits your use case — exclusive rights, white-label deals, or enterprise use — reach out and we&apos;ll discuss.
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
          These license terms apply to all assets purchased through TechAeros. The license available for any
          given product is displayed on the product listing at time of purchase. Purchasing an asset grants you
          a non-exclusive, non-transferable license under the applicable tier — it does not transfer copyright
          ownership to you. TechAeros reserves the right to update these terms; purchases retain the license
          terms in effect at the time of purchase. For questions, contact{' '}
          <a href="mailto:support@techaeros.online" className="text-primary hover:underline">support@techaeros.online</a>.
        </p>
      </div>
    </div>
  );
}
