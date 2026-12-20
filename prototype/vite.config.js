import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = import.meta.dirname;

// Pages, at the URLs they will have in Webflow (folder/index.html). A CMS
// template is built static from one real item, e.g.
// 'work/example-item/index.html'.
const pages = {
  home: 'index.html',
  ourApproach: 'our-approach/index.html',
  whatWeDo: 'what-we-do/index.html',
  service: 'what-we-do/construction-management/index.html',
  projects: 'projects/index.html',
  project: 'projects/empowerpharm-solid-dosage-manufacturing-facility/index.html',
  company: 'company/index.html',
  insights: 'insights/index.html',
  article: 'insights/early-contractor-involvement/index.html',
  contact: 'contact/index.html',
  notFound: '404/index.html',
  styleGuide: 'design/style-guide/index.html',
};

// <!-- @include partials/nav.html --> → that file's markup. Nav and Footer
// are one Webflow Component each; here they are one file each.
const includes = () => ({
  name: 'html-includes',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<!-- @include ([\w/.-]+) -->/g, (_, file) => readFileSync(resolve(root, file), 'utf8')),
  },
});

// Webflow URLs have no trailing slash: serve /about from about/index.html.
const cleanUrls = () => ({
  name: 'clean-urls',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query = ''] = req.url.split('?');
      if (path !== '/' && !path.includes('.') && existsSync(resolve(root, `.${path}/index.html`))) {
        req.url = `${path.replace(/\/$/, '')}/index.html${query ? `?${query}` : ''}`;
      }
      next();
    });
  },
});

// The hosted preview lives in a subfolder (PROTOTYPE_BASE, e.g.
// /wf-allyant/prototype/). Vite moves the assets there; page links stay as
// Webflow will have them in the source and get the folder here. The preview
// is kept out of search engines.
const base = process.env.PROTOTYPE_BASE || '/';
const hostedPreview = () => ({
  name: 'hosted-preview',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      base === '/'
        ? html
        : html
            .replace(/(<a\b[^>]*?\shref=")\/(?!\/)([^"]*)"/g, (all, start, path) =>
              `/${path}`.startsWith(base) ? all : `${start}${path ? base + path : base.slice(0, -1)}"`)
            .replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">'),
  },
});

export default defineConfig({
  base,
  plugins: [includes(), cleanUrls(), hostedPreview()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, resolve(root, v)])),
    },
  },
});
