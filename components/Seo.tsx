import { useEffect } from 'react';
import { Platform } from 'react-native';
import { WEB_BASE_URL } from '../constants/config';

type SeoProps = {
  title: string;
  description?: string;
  /** Path beginning with `/`, combined with the public site origin. */
  path?: string;
  image?: string;
  noindex?: boolean;
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  const selector = `meta[${attr}="${key}"]`;
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/**
 * Sets document title, description, Open Graph, and canonical on web.
 * Native builds ignore it. Static landing and legal pages set their own tags in HTML.
 */
function fullDocumentTitle(title: string) {
  const trimmed = title.trim();
  if (/\|\s*sessly\s*$/i.test(trimmed)) return trimmed;
  return `${trimmed} | Sessly`;
}

export function Seo({ title, description, path, image, noindex }: SeoProps) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    const fullTitle = fullDocumentTitle(title);
    document.title = fullTitle;

    const url = path
      ? `${WEB_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
      : undefined;
    const ogImage = image && /^https?:\/\//i.test(image)
      ? image
      : `${WEB_BASE_URL}/brand/sessly-mark.png`;

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', 'pl_PL');
    upsertMeta('property', 'og:site_name', 'Sessly');
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:image', ogImage);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    if (url) {
      upsertMeta('property', 'og:url', url);
      let link = document.head.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', url);
    }
  }, [title, description, path, image, noindex]);

  return null;
}
