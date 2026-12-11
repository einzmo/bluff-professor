// Prints every line the professor can say (from the Lines bank in index.html) as JSON.
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/const Lines = \(\(\) => \{\s*const B = (\{[\s\S]*?\n  \});/);
if (!m) throw new Error('Could not find the Lines bank in index.html');
console.log(JSON.stringify(new Function('return (' + m[1] + ')')()));
