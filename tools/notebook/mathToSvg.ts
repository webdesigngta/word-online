import { mathjax } from 'mathjax-full/js/mathjax.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { SVG } from 'mathjax-full/js/output/svg.js';

let convert: ((tex: string, display: boolean) => string) | undefined;

function prepare() {
  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);
  const page = mathjax.document('', {
    InputJax: new TeX({ packages: AllPackages.filter((name) => name !== 'bussproofs') }),
    OutputJax: new SVG({ fontCache: 'none' }),
  });
  return (tex: string, display: boolean) => adaptor.innerHTML(page.convert(tex, { display }));
}

/** Draws a formula as a picture, so it prints the same everywhere. */
export function mathImage(tex: string, display: boolean): string {
  convert ??= prepare();
  const svg = convert(tex, display).match(/<svg[\s\S]*<\/svg>/)?.[0] ?? '';
  const size = (name: string) => new RegExp(`^<svg[^>]*\\s${name}="([\\d.]+)ex"`).exec(svg)?.[1];
  // Formulas with a \tag number stretch to the page width, and give their real width as min-width.
  const width = size('width') ?? /min-width:\s*([\d.]+)ex/.exec(svg)?.[1];
  const height = size('height');
  if (!svg || !width || !height || svg.includes('data-mjx-error')) throw new Error('This formula could not be drawn');
  const align = /vertical-align:\s*(-?[\d.]+)ex/.exec(svg)?.[1] ?? '0';
  const image = svg.replace(/currentColor/g, '#111');
  const style = `width:${width}ex;height:${height}ex;max-width:100%;${display ? 'display:block;margin:10px auto' : `vertical-align:${align}ex`}`;
  return `<img alt="" style="${style}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(image)}">`;
}
