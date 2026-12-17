// Marks every existing reference to a trainer as weak, so trainers can be deleted in Studio.
// Dry run by default. `--apply` needs SANITY_WRITE_TOKEN. Only adds `_weak: true`; deletes nothing.
import {createClient} from '@sanity/client';

const apply = process.argv.includes('--apply');
const token = process.env.SANITY_WRITE_TOKEN;
if (!token) { console.error('SANITY_WRITE_TOKEN is required (drafts are only visible with a token)'); process.exit(1); }

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || 'ctgwxc8c',
  dataset: process.env.VITE_SANITY_DATASET || 'production',
  apiVersion: '2023-05-03', useCdn: false, token,
});

const trainerIds = new Set(await client.fetch(`*[_type=="trainer"]._id`));
const docs = await client.fetch(`*[references(*[_type=="trainer"]._id)]`);

function find(node, path, out) {
  if (Array.isArray(node)) node.forEach((v, i) => find(v, v?._key ? `${path}[_key=="${v._key}"]` : `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    if (node._type === 'reference' && trainerIds.has(node._ref) && node._weak !== true) out.push(path);
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('_')) find(v, path ? `${path}.${k}` : k, out);
  }
}

let total = 0;
for (const doc of docs) {
  const paths = []; find(doc, '', paths);
  if (!paths.length) continue;
  total += paths.length;
  console.log(`${doc._id} (${doc._type}): ${paths.length} reference(s)`);
  if (apply) {
    await client.patch(doc._id).set(Object.fromEntries(paths.map(p => [`${p}._weak`, true]))).commit();
    console.log('  ✓ marked weak');
  }
}
console.log(`\n${total} strong trainer reference(s) ${apply ? 'updated' : 'found. Dry run only, nothing written'}.`);
