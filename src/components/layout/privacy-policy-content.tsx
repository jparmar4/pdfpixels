import Link from 'next/link';
import { CookieSettingsButton } from '@/components/ads/cookie-consent';
import { CookieActions, LegalMetaRow, LegalPageLayout } from '@/components/layout/legal-page-layout';
import { allTools, isHybridClientTool } from '@/lib/tools-data';

export function PrivacyPolicyContent() {
  const updatedAt = 'December 31, 2026';
  const clientTools = allTools.filter((t) => t.processing === 'client' && !isHybridClientTool(t.slug));
  const hybridTools = allTools.filter((t) => isHybridClientTool(t.slug));
  const serverTools = allTools.filter((t) => t.processing !== 'client');

  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="How PdfPixels handles uploads, analytics, advertising, cookies, and user privacy rights (GDPR & CCPA) across the platform."
      updatedAt={updatedAt}
      iconName="shield"
      actions={
        <>
          <LegalMetaRow updatedAt={updatedAt} />
          <CookieActions />
        </>
      }
    >
      <section>
        <h2>1. Introduction</h2>
        <p>
          Welcome to PdfPixels (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy and handling personal information responsibly. This Privacy Policy explains how we collect, use, disclose, and safeguard information when you use pdfpixels.com and related services.
        </p>
        <p>
          By using the Service, you agree to the practices described in this policy. If you do not agree, please do not use the Service.
        </p>
      </section>

      <section>
        <h2>2. Information We Collect</h2>
        <h3>2.1 Files You Upload &amp; Data Handling</h3>
        <p>When you use image or PDF tools on PdfPixels, we strictly prioritize your document privacy through minimal, temporary processing:</p>
        <ul>
          <li><strong>Client-Side Processing (Zero Server Transmission):</strong> The majority of our browser tools (such as image cropping, resizing, canvas filtering, rotation, and client-side PDF utilities) execute entirely inside your local web browser via HTML5 Canvas and WebAssembly. Your files stay on your local device and are never transmitted to or processed by our servers.</li>
          <li><strong>Server-Side Processing:</strong> For advanced workflows that require backend computing (such as HEIC photo decoding, optical character recognition (OCR), or complex multi-page PDF rendering), files are transmitted to our secure servers solely to complete the requested operation.</li>
          <li><strong>Zero Permanent Storage (60-Minute Purge SLA):</strong> Files uploaded for server processing are stored in isolated, temporary volatile storage for the duration of your session. Temporary files are automatically deleted immediately upon task completion or purged by automated cleanup cycles within 60 minutes. We never store, archive, or retain your files permanently.</li>
          <li><strong>Optional On-Device Recent Files Vault:</strong> After downloading an output, your browser can keep up to 6 recent outputs (each ≤ 15 MB) locally inside your browser&apos;s <code>IndexedDB</code> for 7 days so you can re-download or send them to another tool. These copies stay 100% on your device, are never uploaded to our servers, and can be paused or wiped at any time from the &quot;My Files&quot; menu in the header.</li>
          <li><strong>Offline Service Worker Cache:</strong> Our service worker caches only public static assets (icons, scripts, styles, and pdf.js worker files) so browser-native tools keep working offline. It never caches uploaded user documents or <code>/api/</code> responses.</li>
          <li><strong>Anonymous Tool Quality Ratings:</strong> When you rate a tool output (1–5 stars with an optional issue tag), we store the score alongside a one-way salted SHA-256 hash to prevent duplicate voting. Raw IP addresses and file contents are never stored with ratings.</li>
          <li><strong>No Content Inspection or Indexing:</strong> We do not inspect, read, sell, share, or use your uploaded files or document contents for artificial intelligence training, search engine indexing, or public distribution.</li>
          <li><strong>Encrypted in Transit:</strong> All data transmitted between your browser and our servers is protected using industry-standard TLS 1.3 / HTTPS encryption.</li>
        </ul>

        <h3>2.2 Automatically Collected Information</h3>
        <p>We may automatically collect limited technical and usage information, including:</p>
        <ul>
          <li><strong>Device information:</strong> browser, operating system, and device type.</li>
          <li><strong>Usage data:</strong> pages visited, tools used, and interaction timing.</li>
          <li><strong>IP address:</strong> used for security, performance, and analytics.</li>
          <li><strong>Cookies and similar technologies:</strong> as outlined below.</li>
        </ul>

        <h3>2.3 Third-Party Information</h3>
        <p>
          We may receive aggregated reporting from analytics and advertising providers to measure performance and help keep tools free without charging subscriptions.
        </p>
      </section>

      <section id="processing-matrix">
        <h2>2.4 Live Tool Processing Map (Browser vs. Server)</h2>
        <p>
          Transparency matters. Below is the live directory of all <strong>{allTools.length}</strong> PdfPixels tools grouped by whether files stay inside your browser memory, run in the browser with an optional server step, or use ephemeral TLS-encrypted server processing:
        </p>
        <div className="not-prose mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4">
            <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              100% Browser-Native · Zero Upload ({clientTools.length} tools)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Processed locally in browser memory via Canvas / WebAssembly. Standard PDF, JPG, PNG, and WebP files never leave your device. (If you drop an Apple HEIC photo into a canvas image tool, it is decoded to JPEG via our ephemeral server endpoint first.)
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {clientTools.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="inline-block rounded-full border border-emerald-500/25 bg-background/85 px-2.5 py-0.5 text-[11px] font-medium text-foreground hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.06] p-4">
            <h3 className="text-sm font-bold text-sky-800 dark:text-sky-300">
              Ephemeral Server Processing · TLS 1.3 ({serverTools.length} tools)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Powered by Ghostscript, LibreOffice, Sharp, ONNX, or Tesseract. Temporary files are deleted immediately after the response completes, and always within 60 minutes.
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {serverTools.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="inline-block rounded-full border border-sky-500/25 bg-background/85 px-2.5 py-0.5 text-[11px] font-medium text-foreground hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {hybridTools.length > 0 && (
          <div className="not-prose mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
            <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">
              Browser-First · Optional Server Step ({hybridTools.length} tools)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Core processing runs in your browser. Image to Text (OCR) uploads only when a HEIC photo must be converted first; contrast cleanup for High Accuracy runs in the browser. HTML to PDF uploads only when fetching a public webpage URL. Local HTML files and pasted markup stay on your device.
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {hybridTools.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="inline-block rounded-full border border-amber-500/25 bg-background/85 px-2.5 py-0.5 text-[11px] font-medium text-foreground hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-300"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <h2>3. How We Use Information</h2>
        <ul>
          <li>To provide, maintain, and improve image and PDF workflows.</li>
          <li>To analyze usage patterns and improve user experience when analytics consent is granted.</li>
          <li>To detect abuse, fraud, and security risks.</li>
          <li>To display non-intrusive display or native advertisements through Google AdSense or Adsterra when advertising consent is permitted.</li>
          <li>To communicate about service updates when you contact us.</li>
          <li>To comply with legal obligations.</li>
        </ul>
      </section>

      <section>
        <h2>4. Advertising, Consent &amp; Third-Party Vendors</h2>
        <p>
          To keep PdfPixels free to use, we display limited, static-height display advertisements via third-party advertising networks, including Adsterra and Google AdSense. Ads are labeled, kept apart from upload and download controls, and can include a dismissible sticky banner at the bottom of the screen. Advertising partners never access your uploaded PDF or image file contents, and we do not use popunders, forced redirects, or misleading download-button ads.
        </p>
        <p>
          Depending on your consent selection, third-party vendors may use cookies, web beacons, or non-personally identifiable browser signals (such as viewport size, referrer URL, and approximate IP region) to deliver and measure advertisements.
        </p>
        <h3>4.1 Google AdSense &amp; Google DoubleClick Cookie</h3>
        <p>
          When Google AdSense is enabled, Google acts as a third-party vendor using cookies to serve ads based on your prior visits to this website and other websites on the Internet. Users may opt out of personalized advertising by visiting{' '}
          <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
            Google Advertising Privacy &amp; Terms
          </a>.
        </p>
        <p>
          You can customize or disable personalized ads at any time via{' '}
          <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">
            Google Ads Settings
          </a>
          , review{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
            How Google uses information from sites or apps that use our services
          </a>
          , or use industry opt-out tools:
        </p>
        <ul>
          <li><a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a></li>
          <li><a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google Partner Sites Policy</a></li>
          <li><a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">Digital Advertising Alliance (DAA) Opt-Out</a></li>
          <li><a href="https://www.networkadvertising.org/choices/" target="_blank" rel="noopener noreferrer">Network Advertising Initiative (NAI) Opt-Out</a></li>
        </ul>
        <p>
          You may withdraw or customize your advertising consent at any time using our Cookie Preferences controls below or in the site footer. We also honor browser Global Privacy Control (GPC) opt-out signals automatically.
        </p>
      </section>

      <section id="cookies">
        <h2>5. Cookies and Tracking Technologies</h2>
        <p>We use cookies and local browser storage strictly according to your consent selection:</p>
        <ul>
          <li><strong>Strictly Necessary Cookies:</strong> Required for core UI functionality and saving your consent choices.</li>
          <li><strong>Analytics Cookies (Optional):</strong> Help us understand aggregate tool usage without accessing any file contents.</li>
          <li><strong>Advertising Cookies (Optional):</strong> Used by ad partners when advertising consent is enabled.</li>
        </ul>
        <p>
          You can update or reset your consent choices at any time below, or control cookies directly through your browser settings.
        </p>
        <div className="mt-4 not-prose">
          <CookieSettingsButton />
        </div>
      </section>

      <section>
        <h2>6. Data Security</h2>
        <p>We use reasonable technical and organizational measures to protect information, including:</p>
        <ul>
          <li><strong>TLS 1.3 Transport Encryption:</strong> End-to-end cryptographic protection for all browser-to-server data transfers.</li>
          <li><strong>Ephemeral Processing:</strong> In-memory and volatile execution environments where files are automatically expunged after processing.</li>
          <li><strong>Automated 60-Minute Purge:</strong> Scheduled cleanup processes that scrub all temporary directories on backend servers every hour.</li>
          <li><strong>Restricted Infrastructure Access:</strong> Principle of least privilege, strict network firewalls, and comprehensive intrusion monitoring.</li>
          <li><strong>Zero Persistent Storage:</strong> No permanent relational database or object bucket storage of customer file payloads.</li>
        </ul>
        <p>
          While no digital transmission or electronic storage method can guarantee 100% absolute security, we engineer our pipelines with security-by-default and zero-retention principles to minimize risk.
        </p>
      </section>

      <section>
        <h2>7. Third-Party Services</h2>
        <p>
          The Service may integrate with or link to third-party services such as analytics providers, advertising platforms, and infrastructure vendors. Their privacy practices are governed by their own policies.
        </p>
      </section>

      <section>
        <h2>8. Children&apos;s Privacy</h2>
        <p>
          The Service is not intended for children under 13. We do not knowingly collect personal information from children under 13.
        </p>
      </section>

      <section>
        <h2>9. Your Privacy Rights (GDPR, UK GDPR, CCPA/CPRA)</h2>
        <h3>9.1 European Economic Area (EEA) and UK Residents (GDPR)</h3>
        <p>If you are an EEA or UK resident, you have the following data protection rights under the General Data Protection Regulation (GDPR):</p>
        <ul>
          <li><strong>Right of Access:</strong> Request a copy of personal information we maintain.</li>
          <li><strong>Right to Rectification:</strong> Request correction of inaccurate personal data.</li>
          <li><strong>Right to Erasure:</strong> Request deletion of your personal information.</li>
          <li><strong>Right to Restrict or Object:</strong> Object to processing or request restricted handling.</li>
          <li><strong>Right to Withdraw Consent:</strong> Select &quot;Essential Only&quot; or withdraw cookie consent at any time using the Cookie Preferences manager.</li>
        </ul>

        <h3>9.2 California Residents (CCPA / CPRA)</h3>
        <p>
          Under the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA), California consumers have specific rights:
        </p>
        <ul>
          <li><strong>Right to Know:</strong> Know what categories of personal information are collected and how they are used.</li>
          <li><strong>Right to Delete:</strong> Request deletion of personal information collected from you.</li>
          <li><strong>Do Not Sell or Share My Personal Information:</strong> We do not sell user personal data or file contents. Third-party advertising partners may process pseudonymous browsing identifiers only when advertising consent is permitted. You can opt out at any time via our Cookie Preferences manager or by enabling your browser&apos;s Global Privacy Control (GPC) signal, which PdfPixels honors automatically.</li>
          <li><strong>Non-Discrimination:</strong> We will not discriminate against you for exercising your privacy rights.</li>
        </ul>
        <p>To exercise any of these rights, contact us at <a href="mailto:support@pdfpixels.com">support@pdfpixels.com</a>.</p>
      </section>

      <section>
        <h2>10. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. Changes become effective when posted on this page with an updated revision date.
        </p>
      </section>

      <section>
        <h2>11. Contact</h2>
        <div className="legal-callout">
          <p><strong>Email:</strong> <a href="mailto:support@pdfpixels.com">support@pdfpixels.com</a></p>
          <p><strong>Phone:</strong> <a href="tel:+917926580100">+91-79-2658-0100</a></p>
          <p><strong>Contact page:</strong> <a href="https://www.pdfpixels.com/contact">https://www.pdfpixels.com/contact</a></p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
