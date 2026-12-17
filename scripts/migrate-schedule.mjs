// Migrates legacy free-text gym schedules to structured `slots`.
// Dry run by default. `--apply` needs SANITY_WRITE_TOKEN and never deletes legacy `schedule`.
// Run: npm run schedule:migrate   (Node >= 22.6, uses --experimental-strip-types via package.json)
import {createClient} from '@sanity/client';
import {parseLegacySchedule} from '../src/lib/schedule.ts';

const apply = process.argv.includes('--apply');
const token = process.env.SANITY_WRITE_TOKEN;
if (apply && !token) { console.error('--apply needs SANITY_WRITE_TOKEN'); process.exit(1); }

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || 'ctgwxc8c',
  dataset: process.env.VITE_SANITY_DATASET || 'production',
  apiVersion: '2023-05-03',
  useCdn: false,
  token,
});

const gyms = await client.fetch(`*[_type=="gym"]{_id,"slug":slug.current,name,slots,hasChildren,hasAdults,
  "children":schedule.children.times,"adults":schedule.adults.times}`);

for (const g of gyms) {
  const label = g.slug || g._id;
  if (g.slots?.length) { console.log(`${label}: already has ${g.slots.length} slots, skipped`); continue; }
  const parsed = [
    ...(g.hasChildren === false ? [] : parseLegacySchedule(g.children || '', 'children')),
    ...(g.hasAdults === false ? [] : parseLegacySchedule(g.adults || '', 'adults')),
  ];
  console.log(`\n${label}\n  children text: ${g.children ?? '—'}\n  adults text:   ${g.adults ?? '—'}`);
  if (!parsed.length) { console.log('  → left on legacy text (nothing parseable)'); continue; }
  for (const s of parsed) console.log(`  → ${s.audience}: ${s.days.join('/')} ${s.start}–${s.end}`);
  if (apply) {
    const slots = parsed.map((s, i) => ({_type: 'slot', _key: `${s.audience}-${i}`, ...s}));
    await client.patch(g._id).set({slots}).commit();
    console.log('  ✓ written');
  }
}
if (!apply) console.log('\nDry run only. Nothing was written.');
