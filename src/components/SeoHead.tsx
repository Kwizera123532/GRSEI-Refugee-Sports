import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SeoHeadProps {
  title: string;
  description: string;
  keywords?: string;
  structuredData?: Record<string, unknown>;
}

export function SeoHead({ title, description, keywords, structuredData }: SeoHeadProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    const fullTitle = title.includes('GRSEI') ? title : `${title} | GRSEI`;
    document.title = fullTitle;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', description);
    if (keywords) {
      setMeta('meta[name="keywords"]', 'name', 'keywords', keywords);
    }
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    const isProdDomain =
      window.location.hostname === 'grseirefugeesports.org' ||
      window.location.hostname === 'www.grseirefugeesports.org';
    const canonicalOrigin = isProdDomain
      ? 'https://www.grseirefugeesports.org'
      : window.location.origin;
    const canonicalUrl = `${canonicalOrigin}${pathname === '/' ? '/' : pathname}`;
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const scriptId = 'grsei-page-structured-data';
    const existingScript = document.getElementById(scriptId);
    if (structuredData) {
      const ldScript =
        existingScript instanceof HTMLScriptElement
          ? existingScript
          : document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      ldScript.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(ldScript);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const s = document.getElementById(scriptId);
      if (s && structuredData) {
        s.remove();
      }
    };
  }, [title, description, keywords, structuredData, pathname]);

  return null;
}
