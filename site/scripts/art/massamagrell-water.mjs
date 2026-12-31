// Run after the terrain pass on this exact scene. See SOURCES.md for survey evidence.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/massamagrell/", import.meta.url);
const file = new URL("scene.json", root), metadata = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(metadata, "utf8"), place = JSON.parse(text);
const edits = {"center":[39.56391,-0.33529],"credits":[{"name":"Obra derivada de PNOA 2015, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of pool outlines and a small agricultural roof."},{"name":"Obra derivada de PNOA Máxima Actualidad, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities","used":"Outdoor pool rims and check for exposed water."},{"name":"Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025","license":"CC BY 4.0","url":"https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of pool outlines and a small agricultural roof."}],"roof":["w985549664",16,-1677,-8792,-1679,-8797,-1671,-8802,-1668,-8796],"counts":[2278,3002],"before":"PNOA laser surveys provide heights for 2273 buildings (2007 from 2023, 266 from 2009). Catastro supplies 27 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.","after":"PNOA laser surveys provide heights for 2274 buildings (2008 from 2023, 266 from 2009). Catastro supplies 27 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.","pools":{"11":{"before":[-3012,299,-3073,318,-3095,246,-3042,218,-3014,188,-2957,164,-2917,265],"after":[[-3078,241,-3047,231,-3033,277,-3062,286],[-3018,241,-3008,238,-3001,260,-3011,263]]},"68":{"before":[-189,4918,-167,4902,-106,4947,-141,4985,-207,4933],"after":[]}}};
assert.equal(place.id, "es/massamagrell");
assert.deepEqual(place.center, edits.center);
// Keep the buildings. Match only the water surface to the pool rims in PNOA.
for (const [i, change] of Object.entries(edits.pools)) assert.deepEqual(scene.water[i], change.before);
scene.water = scene.water.flatMap((row, i) => edits.pools[i]?.after ?? [row]);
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
    prior.used += " " + credit.used;
  } else place.sources.push(credit);
}
const updated = text.replace(/^  "(sources|counts|heights)": [\s\S]*?(?=,?\n(?:  "|}))/gm,
  (_, key) => JSON.stringify({ [key]: place[key] }, null, 2).slice(2, -2));
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(metadata, updated);
