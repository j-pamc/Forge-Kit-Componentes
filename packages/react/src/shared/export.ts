/** Shared export helpers: file names, downloads and the standalone svg of a drawing (Charts, Diagram). */

export const slug = (text: string): string => {
  const value = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return value || 'chart';
};

/** Starts a browser download of text; a no-op outside the browser. */
export const downloadText = (name: string, text: string, mime: string): void => {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
};

const STYLE_PROPERTIES = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-family', 'font-weight', 'text-anchor'];

const TRANSPARENT = /^(transparent|rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\))$/;

/** The first opaque background colour found on the svg or an ancestor, or null. */
const backgroundBehind = (node: Element): string | null => {
  for (let current: Element | null = node; current; current = current.parentElement) {
    const color = getComputedStyle(current).backgroundColor;
    if (color && !TRANSPARENT.test(color.trim())) return color;
  }
  return null;
};

/** Serialises an svg with the computed paint written inline, so the file looks right outside the page. */
export const serializeSvg = (svg: SVGSVGElement): string => {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const source = [svg, ...Array.from(svg.querySelectorAll('*'))];
  const target = [clone, ...Array.from(clone.querySelectorAll('*'))];
  source.forEach((node, index) => {
    const computed = getComputedStyle(node);
    const parts = STYLE_PROPERTIES.map((name) => {
      const value = computed.getPropertyValue(name);
      return value ? `${name}:${value}` : '';
    }).filter(Boolean);
    if (parts.length > 0 && target[index]) target[index]!.setAttribute('style', parts.join(';'));
  });
  clone.removeAttribute('role');
  clone.removeAttribute('class');
  const box = (svg.getAttribute('viewBox') ?? '').split(/\s+/);
  if (box.length === 4) {
    clone.setAttribute('width', box[2]!);
    clone.setAttribute('height', box[3]!);
  }
  clone.querySelectorAll('[tabindex]').forEach((node) => node.removeAttribute('tabindex'));
  // The text colours belong to the page theme, so the file carries the background they were drawn on.
  const background = backgroundBehind(svg);
  if (background && box.length === 4) {
    const rect = clone.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', box[2]!);
    rect.setAttribute('height', box[3]!);
    rect.setAttribute('style', `fill:${background}`);
    clone.insertBefore(rect, clone.firstChild);
  }
  const text = new XMLSerializer().serializeToString(clone);
  return text.includes('xmlns=') ? text : text.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
};

/** Rasterises an svg to a PNG blob at twice its viewBox size; resolves null when the browser cannot. */
export const rasterizeSvg = (svg: SVGSVGElement): Promise<Blob | null> =>
  new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const box = (svg.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
    const width = (box[2] || 300) * 2;
    const height = (box[3] || 150) * 2;
    const url = URL.createObjectURL(new Blob([serializeSvg(svg)], { type: 'image/svg+xml' }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        resolve(null);
        return;
      }
      context.drawImage(image, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    image.src = url;
  });

/** Starts a browser download of a blob. */
export const downloadBlob = (name: string, blob: Blob): void => {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
};
