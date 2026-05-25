export const metadata = {
  title: 'Terms & Conditions | TechAeros',
  description: 'Terms and Conditions for using the TechAeros marketplace.',
};

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-3xl">
      <h1 className="text-4xl font-bold mb-2">Terms &amp; Conditions</h1>
      <p className="text-muted-foreground mb-10">Last updated: May 25, 2026</p>

      <div className="prose prose-invert max-w-none space-y-8 text-foreground">

        <section>
          <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
          <p className="text-muted-foreground leading-relaxed">
            By accessing or using TechAeros ("the Platform", "we", "us", "our"), you agree to be bound by
            these Terms &amp; Conditions and all policies incorporated by reference. If you do not agree, do not
            use the Platform. These terms apply to all visitors, buyers, sellers, and other users of the Platform.
            You represent that you are at least 13 years old. If you are between 13 and 18, you confirm that you
            have your parent or guardian's permission to use the Platform.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. The Platform</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros is a digital marketplace for game development assets including 3D models, audio files,
            graphics, visual effects, animations, scripts, and related content — with a primary focus on the
            Roblox development community. The Platform facilitates transactions between independent sellers
            and buyers. TechAeros is not the creator of third-party content, does not endorse any particular
            seller or product, and is not responsible for assets uploaded by sellers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
          <p className="text-muted-foreground leading-relaxed">
            You must create an account to buy or sell on TechAeros. You are responsible for maintaining the
            confidentiality of your login credentials and for all activity that occurs under your account.
            You must provide accurate and complete information when registering and keep it up to date.
            Accounts are for individual use only and may not be shared, sold, or transferred to another person.
            You may not create multiple accounts to circumvent a suspension or to abuse any promotional feature.
            We reserve the right to verify your identity and to request additional information at any time.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. Buying &amp; Digital Goods</h2>
          <p className="text-muted-foreground leading-relaxed">
            All sales on TechAeros are for digital goods delivered electronically. Because digital files can be
            downloaded immediately upon purchase, <strong>all sales are final</strong> and we do not offer
            refunds for purchases where the file has been downloaded or accessed. If a product materially does
            not match its description (e.g. the files are corrupt, empty, or completely different from what was
            advertised), contact us at{' '}
            <a href="mailto:support@techaeros.online" className="text-primary hover:underline">
              support@techaeros.online
            </a>{' '}
            within 7 days of purchase and we will investigate. We do not offer refunds for change of mind,
            incompatibility with your project, or dissatisfaction with artistic style after download.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Chargebacks &amp; Payment Disputes</h2>
          <p className="text-muted-foreground leading-relaxed">
            If you initiate a chargeback or payment dispute with your bank or payment provider without first
            contacting us in good faith to resolve the issue, we reserve the right to immediately suspend or
            terminate your account and to contest the dispute. Fraudulent chargebacks on valid purchases
            constitute a breach of these Terms. If a chargeback results in a reversal of payment, TechAeros
            reserves the right to pursue recovery of the disputed amount through all available legal means.
            Always contact us first — we are responsive and aim to resolve genuine issues quickly.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Seller Responsibilities</h2>
          <p className="text-muted-foreground leading-relaxed">
            Sellers are solely responsible for all content they upload. By listing a product, you confirm
            that: (a) you own the content or hold all rights necessary to sell it; (b) it does not infringe
            any third-party intellectual property, copyright, trademark, or trade secret; (c) it complies
            with Roblox's Terms of Use and Community Standards where applicable; (d) it is accurately described
            including all limitations and system requirements; and (e) you will provide reasonable support to
            buyers who encounter genuine issues with your product. Misrepresenting a product is grounds for
            immediate removal and account suspension.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">7. Prohibited Content &amp; Conduct</h2>
          <p className="text-muted-foreground leading-relaxed">
            You may not upload, sell, distribute, or engage in the following:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-muted-foreground mt-3 leading-relaxed">
            <li>Content that infringes any third-party copyright, trademark, or intellectual property right</li>
            <li>Assets ripped, extracted, or reverse-engineered from other games or software without explicit permission from the rights holder</li>
            <li>Malicious code, or scripts designed to exploit, crash, or harm games or players</li>
            <li>Content that is unlawful, defamatory, obscene, or harmful to minors</li>
            <li>Content that violates Roblox's Community Standards</li>
            <li>Misleading listings, fake reviews, or any form of review manipulation</li>
            <li>Using bots, scrapers, or automated tools to access or interact with the Platform</li>
            <li>Attempting to circumvent any security measure, rate limit, or access control</li>
            <li>Harassing, threatening, or abusing other users</li>
            <li>Attempting to transact outside of the Platform to avoid fees</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">8. DMCA &amp; Copyright Takedowns</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros respects intellectual property rights. If you believe a listing infringes your copyright,
            send a written notice to{' '}
            <a href="mailto:support@techaeros.online" className="text-primary hover:underline">
              support@techaeros.online
            </a>{' '}
            including: (1) identification of the copyrighted work claimed to be infringed; (2) identification
            of the infringing material and its location on the Platform; (3) your contact information; (4) a
            statement that you have a good-faith belief the use is not authorised; and (5) a statement, under
            penalty of perjury, that the information is accurate and you are the rights holder or authorised
            to act on their behalf.
          </p>
          <p className="text-muted-foreground leading-relaxed mt-3">
            Upon receipt of a valid notice, we will remove the content and notify the seller. Sellers who
            believe their content was wrongly removed may submit a counter-notice to the same address. Repeat
            infringers will have their accounts terminated.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">9. Payments &amp; Fees</h2>
          <p className="text-muted-foreground leading-relaxed">
            Payments are processed by PayPal. TechAeros retains a platform fee on each sale; the specifics are
            displayed in your seller dashboard. Fees are subject to change with at least 14 days' notice to
            active sellers. TechAeros is not responsible for fees charged by PayPal or your financial institution.
            Sellers are solely responsible for any taxes applicable to their earnings, including VAT, GST, or
            income tax in their jurisdiction. TechAeros does not withhold or remit taxes on behalf of sellers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">10. Intellectual Property</h2>
          <p className="text-muted-foreground leading-relaxed">
            The TechAeros name, logo, design, interface, and Platform code are the intellectual property of
            TechAeros and may not be copied, reproduced, or distributed without prior written consent.
            Purchased assets are licensed — not sold — to buyers, subject to the license terms in effect at
            the time of purchase as described on our{' '}
            <a href="/license" className="text-primary hover:underline">License page</a>.
            Purchasing an asset does not transfer copyright ownership of that asset to the buyer.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">11. Roblox Verification</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros offers an optional Roblox account verification feature. Linking your Roblox account is
            voluntary and requires completing a verification step on the Roblox platform. Each Roblox account
            may only be linked to one TechAeros account. A permanent audit log of all link and unlink events
            is retained for security purposes and cannot be deleted. You may unlink your Roblox account at any
            time from account settings.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">12. Content Moderation &amp; Reporting</h2>
          <p className="text-muted-foreground leading-relaxed">
            Users may report listings, reviews, or accounts that violate these Terms using the report function
            on the Platform. We investigate all reports and reserve the right to remove content, issue warnings,
            or suspend accounts at our sole discretion. We are not obligated to disclose the outcome of a
            moderation review to the reporting party. Submitting false or bad-faith reports is itself a
            violation of these Terms.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">13. Limitation of Liability</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros is provided "as is" without warranties of any kind, express or implied. To the maximum
            extent permitted by applicable law, TechAeros, its owners, employees, and agents shall not be liable
            for any indirect, incidental, special, consequential, or punitive damages arising out of your use of
            or inability to use the Platform, including but not limited to loss of profits, loss of data, loss
            of goodwill, or business interruption, even if TechAeros has been advised of the possibility of such
            damages. Our total liability to you for any claim arising from your use of the Platform shall not
            exceed the amount you paid to TechAeros in the 12 months preceding the claim.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">14. Termination &amp; Suspension</h2>
          <p className="text-muted-foreground leading-relaxed">
            We reserve the right to suspend or terminate your account at any time, with or without notice, for
            any violation of these Terms, fraudulent activity, or at our sole discretion. Upon termination, your
            right to access or use the Platform ceases immediately and active listings will be removed. If you
            believe your account was suspended in error, contact us at{' '}
            <a href="mailto:support@techaeros.online" className="text-primary hover:underline">
              support@techaeros.online
            </a>{' '}
            and we will review your case. We are not obligated to restore any account.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">15. Governing Law &amp; Disputes</h2>
          <p className="text-muted-foreground leading-relaxed">
            These Terms are governed by and construed in accordance with applicable law. Any dispute arising
            from these Terms or your use of the Platform shall first be attempted to be resolved through
            good-faith negotiation by contacting us at the address below. If a dispute cannot be resolved
            informally, you agree that it shall be resolved through binding arbitration rather than in court,
            except that either party may seek injunctive or equitable relief in a court of competent
            jurisdiction for matters involving intellectual property infringement.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">16. Changes to Terms</h2>
          <p className="text-muted-foreground leading-relaxed">
            We may update these Terms at any time. We will update the "Last updated" date at the top of this
            page and make reasonable efforts to notify users of material changes. Continued use of the Platform
            after changes are posted constitutes your acceptance of the revised Terms.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">17. Contact</h2>
          <p className="text-muted-foreground leading-relaxed">
            For any questions about these Terms, contact us at{' '}
            <a href="mailto:support@techaeros.online" className="text-primary hover:underline">
              support@techaeros.online
            </a>.
          </p>
        </section>

      </div>
    </div>
  );
}
