// Resolve every path from the repo root, so the scripts work from any cwd.
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIVE = path.join(ROOT, 'live');      // fetched page HTML: live/<handle>.html
export const CONFIG = path.join(ROOT, 'config');  // handles.txt, catalog.json
export const OUT = path.join(ROOT, 'out');        // generated snippets + reports

export const handles = (fs) =>
  fs.readFileSync(path.join(CONFIG, 'handles.txt'), 'utf8')
    .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));

export const pageHtml = (fs, handle) => fs.readFileSync(path.join(LIVE, `${handle}.html`), 'utf8');
export const pageExists = (fs, handle) => fs.existsSync(path.join(LIVE, `${handle}.html`));
