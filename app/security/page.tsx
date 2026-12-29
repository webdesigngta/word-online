import { InformationPage } from '@/components/InformationPage';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Security and Privacy: What Happens to Your Files | Doc321',
  description: 'Doc321 works on your files inside your own browser. See what stays on your device, what is saved, and the few tools that use an outside service.',
  path: '/security',
});

export default function SecurityPage() {
  return (
    <InformationPage
      path="/security"
      eyebrow="Security and privacy"
      title="Your files stay on your device"
      description="Most file websites send your document to a server, change it there and send it back. Doc321 does the work inside your browser instead, so your document is not uploaded to us."
      sections={[
        {
          title: 'What happens when you choose a file',
          body: 'Your browser opens the file and the tool runs on your own computer or phone. The finished file goes straight to your downloads.',
          items: [
            'We never receive a copy, so there is nothing for us to store or delete.',
            'You do not need an account or an email address.',
            'Closing or refreshing the page clears the file from the tool.',
          ],
        },
        {
          title: 'Tools that use an outside service',
          body: 'A few features depend on something outside Doc321. We would rather you knew before you used them.',
          items: [
            'Speech to Text uses the speech service built into your browser. Some browsers, including Chrome, send the sound to their own servers to turn it into text.',
            'Translate PDF downloads a language model the first time you use it. The translation itself runs on your device.',
            'Reading scans in a language other than English downloads that language first. English is already included.',
          ],
        },
        {
          title: 'What your browser remembers',
          body: 'The Word editor and the notepad save your work in your browser, so a closed tab does not mean lost writing.',
          items: [
            'These drafts stay on the device you used. Nobody else can see them unless they use the same browser.',
            'On a shared computer, clear the browser data for this site when you finish.',
            'A draft in your browser is not a backup. Download a copy of anything important.',
          ],
        },
        {
          title: 'Opening files from other people',
          body: 'Web pages and documents can carry scripts. The editor removes scripts, embedded frames and forms from HTML before it shows the page.',
        },
        {
          title: 'What we do not promise',
          body: 'Doc321 has no security certification such as ISO 27001 or SOC 2, and we do not claim HIPAA compliance. If your workplace needs one of those, check with them before you use any online tool.',
        },
      ]}
      related={[
        { label: 'Protect a PDF with a password', href: '/protect-pdf' },
        { label: 'Remove hidden Word details', href: '/remove-word-metadata' },
        { label: 'Redact a Word document', href: '/redact-word-document' },
        { label: 'Supported formats', href: '/supported-formats' },
      ]}
    />
  );
}
