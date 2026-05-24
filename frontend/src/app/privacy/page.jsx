export const metadata = {
  title: 'Privacy Policy | TechAeros',
  description: 'Privacy Policy for the TechAeros marketplace.',
};

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-3xl">
      <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
      <p className="text-muted-foreground mb-10">Last updated: May 24, 2026</p>

      <div className="prose prose-invert max-w-none space-y-8 text-foreground">

        <section>
          <h2 className="text-xl font-semibold mb-3">1. Introduction</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros ("we", "us", "our") is committed to protecting your privacy. This Privacy Policy explains
            what information we collect, how we use it, and your rights regarding it. By using the Platform,
            you agree to the practices described in this policy.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. Information We Collect</h2>
          <p className="text-muted-foreground leading-relaxed mb-3">
            We collect the following categories of information:
          </p>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground">
            <li><strong className="text-foreground">Account information:</strong> name, username, email address, and password (stored as a hashed value — we never store your plain-text password).</li>
            <li><strong className="text-foreground">Profile information:</strong> bio, avatar image, social media links, and optionally your linked Roblox username.</li>
            <li><strong className="text-foreground">Transaction data:</strong> order history, products purchased, purchase amounts, and payment confirmation identifiers. We do not store full credit card or bank account details — payments are handled by PayPal.</li>
            <li><strong className="text-foreground">Seller data:</strong> store name, product listings, payout information.</li>
            <li><strong className="text-foreground">Usage data:</strong> pages visited, actions taken on the Platform, and browser/device information collected automatically via server logs.</li>
            <li><strong className="text-foreground">Roblox data:</strong> if you link your Roblox account, we store your Roblox user ID, username, and a cached avatar image. A record of link and unlink events is kept permanently for security.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. How We Use Your Information</h2>
          <p className="text-muted-foreground leading-relaxed mb-3">We use the information we collect to:</p>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground">
            <li>Create and manage your account</li>
            <li>Process purchases and facilitate transactions between buyers and sellers</li>
            <li>Display your public profile and store pages</li>
            <li>Send transactional notifications (e.g. purchase confirmations)</li>
            <li>Detect and prevent fraud and policy violations</li>
            <li>Improve and maintain the Platform</li>
            <li>Comply with legal obligations</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed mt-3">
            We do not sell your personal data to third parties. We do not serve advertisements.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. Cookies &amp; Authentication</h2>
          <p className="text-muted-foreground leading-relaxed">
            We use HTTP-only cookies to manage your login session. These cookies store encrypted authentication
            tokens — they are not accessible by JavaScript and cannot be read by third-party scripts.
            We use a short-lived access token (15 minutes) and a longer-lived refresh token (7 days).
            These are the only cookies we set. We do not use tracking cookies or advertising cookies.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Third-Party Services</h2>
          <p className="text-muted-foreground leading-relaxed">
            We use the following third-party services, each with their own privacy policies:
          </p>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-3">
            <li><strong className="text-foreground">PayPal</strong> — for payment processing. When you make a purchase, your payment details are handled directly by PayPal under their{' '}
              <a href="https://www.paypal.com/us/legalhub/privacy-full" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Privacy Policy</a>.</li>
            <li><strong className="text-foreground">Cloudflare R2</strong> — for secure file storage (product assets, avatars, banners).</li>
            <li><strong className="text-foreground">Roblox Public API</strong> — used only when you choose to link your Roblox account, to verify your username and fetch your public avatar.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Public Information</h2>
          <p className="text-muted-foreground leading-relaxed">
            Your username, display name, bio, avatar, public store pages, and linked Roblox username
            (if verified) are visible to all visitors of the Platform. Do not include information
            in your public profile that you wish to keep private.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">7. Data Retention</h2>
          <p className="text-muted-foreground leading-relaxed">
            We retain your account data for as long as your account is active. Transaction records are
            kept for a minimum of 7 years for legal and accounting compliance. Roblox link/unlink audit
            records are retained indefinitely for security purposes. You may request deletion of your
            account by contacting us — note that transaction records required by law cannot be deleted.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">8. Security</h2>
          <p className="text-muted-foreground leading-relaxed">
            We implement industry-standard security measures including password hashing (bcrypt),
            HTTP-only authentication cookies, HTTPS-only communication, and server-side payment verification.
            No system is 100% secure; if you believe your account has been compromised, contact us immediately
            at <a href="mailto:support@techaeros.com" className="text-primary hover:underline">support@techaeros.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">9. Children's Privacy</h2>
          <p className="text-muted-foreground leading-relaxed">
            TechAeros is not directed at children under 13. We do not knowingly collect personal
            information from children under 13. If you believe a child has provided us with personal
            information, please contact us and we will delete it.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">10. Your Rights</h2>
          <p className="text-muted-foreground leading-relaxed">
            Depending on your location, you may have the right to access, correct, or delete your personal
            data; withdraw consent; or lodge a complaint with a data protection authority. To exercise these
            rights, contact us at{' '}
            <a href="mailto:support@techaeros.com" className="text-primary hover:underline">support@techaeros.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">11. Changes to This Policy</h2>
          <p className="text-muted-foreground leading-relaxed">
            We may update this Privacy Policy from time to time. We will notify users of material changes
            by updating the "Last updated" date above. Continued use of the Platform after changes constitutes
            acceptance of the revised policy.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">12. Contact</h2>
          <p className="text-muted-foreground leading-relaxed">
            For any privacy-related questions or requests, contact us at{' '}
            <a href="mailto:support@techaeros.com" className="text-primary hover:underline">support@techaeros.com</a>.
          </p>
        </section>

      </div>
    </div>
  );
}
