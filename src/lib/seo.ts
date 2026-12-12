import { FaqItem, SITE_DOMAIN, SITE_NAME } from '../data/tools';

interface UpdateSeoOptions {
  title: string;
  description: string;
  path: string;
  faqs?: FaqItem[];
  includeWebAppSchema?: boolean;
}

function upsertMeta(selector: string, attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

export function updateRouteSeo({
  title,
  description,
  path,
  faqs,
  includeWebAppSchema = false,
}: UpdateSeoOptions) {
  const normalizedPath = path === '/' ? '/' : path.replace(/\/+$/, '');
  const canonicalUrl = `${SITE_DOMAIN}${normalizedPath}`;

  document.title = title;
  upsertMeta('meta[name="description"]', 'name', 'description', description);
  upsertCanonical(canonicalUrl);

  upsertMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  upsertMeta('meta[property="og:site_name"]', 'property', 'og:site_name', SITE_NAME);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);

  upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

  // Remove any previously injected JSON-LD blocks managed by router
  document
    .querySelectorAll('script[data-iff-jsonld="true"]')
    .forEach((node) => node.remove());

  if (includeWebAppSchema) {
    const webAppSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: SITE_DOMAIN,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires JavaScript and HTML5 Canvas',
      description:
        'Free client-side image converter, compressor, resizer, EXIF metadata remover, and PDF maker. All image processing happens locally inside your web browser; files are never uploaded.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.iffJsonld = 'true';
    script.textContent = JSON.stringify(webAppSchema);
    document.head.appendChild(script);
  }

  if (faqs && faqs.length > 0) {
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.iffJsonld = 'true';
    script.textContent = JSON.stringify(faqSchema);
    document.head.appendChild(script);
  }
}
