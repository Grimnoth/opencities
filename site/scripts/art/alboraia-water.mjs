// Run after the terrain pass on this exact scene. See SOURCES.md for survey evidence.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/alboraia/", import.meta.url);
const file = new URL("scene.json", root), metadata = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(metadata, "utf8"), place = JSON.parse(text);
const edits = {"center":[39.51,-0.342],"credits":[{"name":"Obra derivada de PNOA 2015, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of the small agricultural roof."},{"name":"Obra derivada de PNOA Máxima Actualidad, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of the small agricultural roof."},{"name":"Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025","license":"CC BY 4.0","url":"https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of the small agricultural roof."}],"roof":["w985549664",16,-525,3210,-528,3205,-519,3201,-517,3206],"counts":[2070,4289],"before":"PNOA laser surveys provide heights for 2067 buildings (1816 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 36 floor counts, 12 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction.","after":"PNOA laser surveys provide heights for 2068 buildings (1817 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 36 floor counts, 12 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction."};
assert.equal(place.id, "es/alboraia");
assert.deepEqual(place.center, edits.center);
// Recheck the roof if this building gains height or floor tags.
const rows = scene.buildings.filter(row => row[0] === edits.roof[0]);
assert.deepEqual(rows, [edits.roof]);
const facts = JSON.parse(readFileSync(new URL("facts.json", root)))[edits.roof[0]];
assert.ok(facts && facts.floors == null && facts.height == null);
assert.deepEqual([place.counts.recorded, place.counts.guessed], edits.counts);
assert.equal(place.heights, edits.before);
rows[0][1] = 6; // Three metres in half-metre units.
place.counts.recorded++;
place.counts.guessed--;
place.heights = edits.after;
for (const credit of edits.credits) {
  const prior = place.sources.find(row => row.url === credit.url);
  if (prior) {
    assert.equal(prior.license, credit.license);
    prior.used += (/[.!?]$/.test(prior.used) ? " " : ". ") + credit.used;
  } else place.sources.push(credit);
}
const updated = text.replace(/^  "(sources|counts|heights)": [\s\S]*?(?=,?\n(?:  "|}))/gm,
  (_, key) => JSON.stringify({ [key]: place[key] }, null, 2).slice(2, -2));
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(metadata, updated);
