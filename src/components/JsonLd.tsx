import { useEffect } from 'react';

interface JsonLdProps<T = unknown> {
  data: T;
  id?: string;
}

function schemaKey(data: unknown, explicitId?: string): string {
  if (explicitId) return explicitId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (data && typeof data === 'object') {
    const type = (data as Record<string, unknown>)['@type'];
    const id = (data as Record<string, unknown>)['@id'];
    const raw = Array.isArray(type) ? type.join('-') : typeof type === 'string' ? type : typeof id === 'string' ? id : 'schema';
    return raw.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
  return 'schema';
}

// Injects JSON-LD into <head> and replaces a prerendered/static script with
// the same schema key. This keeps structured data available without JS while
// avoiding duplicate schema after React hydration.
const JsonLd = <T,>({ data, id }: JsonLdProps<T>) => {
  const key = schemaKey(data, id);
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  useEffect(() => {
    document
      .querySelectorAll(`script[type="application/ld+json"][data-schema-key="${key}"]`)
      .forEach((element) => element.remove());

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-schema-key', key);
    script.text = json;
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, [key, json]);

  return null;
};

export default JsonLd;
