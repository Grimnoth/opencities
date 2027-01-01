// Run after the terrain pass on this exact scene. See SOURCES.md for survey evidence.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/pucol/", import.meta.url);
const file = new URL("scene.json", root), metadata = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(metadata, "utf8"), place = JSON.parse(text);
const edits = {"center":[39.60484,-0.31871],"credits":[{"name":"Obra derivada de PNOA 2015, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of pool outlines."},{"name":"Obra derivada de PNOA Máxima Actualidad, CC BY 4.0 scne.es","license":"CC BY 4.0","url":"https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities","used":"Outdoor pool rims and check for exposed water."},{"name":"Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025","license":"CC BY 4.0","url":"https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities","used":"Check of pool outlines."}],"pools":{"34":{"before":[-5854,-8813,-5915,-8795,-5937,-8867,-5884,-8895,-5856,-8925,-5800,-8949,-5760,-8848],"after":[[-5920,-8872,-5889,-8882,-5875,-8836,-5905,-8826],[-5861,-8872,-5850,-8875,-5843,-8852,-5854,-8849]]},"99":{"before":[-3033,-4194,-3011,-4211,-2950,-4165,-2985,-4128,-3051,-4179],"after":[]},"73":{"before":[7152,-4964,7124,-4965,7098,-4973,7081,-4986,7118,-5027,7134,-5012,7169,-5015,7172,-4965],"after":[[7114,-4991,7124,-4991,7124,-4996,7162,-4998,7163,-4984,7114,-4982]]}}};
assert.equal(place.id, "es/pucol");
assert.deepEqual(place.center, edits.center);
// Keep the buildings. Match only the water surface to the pool rims in PNOA.
for (const [i, change] of Object.entries(edits.pools)) assert.deepEqual(scene.water[i], change.before);
scene.water = scene.water.flatMap((row, i) => edits.pools[i]?.after ?? [row]);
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
