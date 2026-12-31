import assert from "node:assert/strict";
import test from "node:test";
import { pieceOf as built } from "../../packages/opencities/src/builder/about.mjs";
import { addressAs, mapPage, pieceOf, web } from "../src/lib/about.ts";

test("the site looks for a building in the piece the builder put it in", () => {
  for (const id of ["w5", "w123456", "r7833034", "w1415647781"]) assert.equal(pieceOf(id), built(id));
});

test("a website without http:// is still a link, and other text never is", () => {
  assert.equal(web("www.example.org/visit"), "http://www.example.org/visit");
  assert.equal(web("http://example.org;https://example.com/b"), "http://example.org");
  for (const same of ["https://example.org", "http://example.org:8080/a?b=c", "Http://www.example.org", "https://пример.рф/"]) assert.equal(web(same), same);
  for (const wrong of [undefined, "", "Baptist Church", "portico", "@name", "https://16", "htttp://example.org", "javascript:alert(1)", "www.example,.com/a"]) assert.equal(web(wrong), undefined);
});

test("a building's link opens the right kind of page on OpenStreetMap", () => {
  assert.equal(mapPage("n2179932702"), "https://www.openstreetmap.org/node/2179932702");
  assert.equal(mapPage("w67187268"), "https://www.openstreetmap.org/way/67187268");
  assert.equal(mapPage("r542980"), "https://www.openstreetmap.org/relation/542980");
});

test("an address is written the way people there do", () => {
  const all = { "de/dusseldorf": ["10 Berliner Allee", "Berliner Allee 10"], "pl/warsaw": ["5A Szczęsna", "Szczęsna 5A"], "it/rome": ["68 Via L'Aquila", "Via L'Aquila, 68"], "br/recife": ["43, 174 Rua Padre Floriano;Rua das Calçadas", "Rua Padre Floriano, 43, 174"], "il/tel-aviv": ["14 שפירא", "שפירא 14"], "kz/astana": ["27/1 Әл-Фараби даңғылы", "Әл-Фараби даңғылы, 27/1"], "kr/seoul": ["14 퇴계로30길", "퇴계로30길 14"] };
  for (const [place, [stored, written]] of Object.entries(all)) assert.equal(addressAs(stored, place), written);
  assert.equal(addressAs("1631 15th Avenue West", "us/seattle"), "1631 15th Avenue West");
  assert.equal(addressAs("11 Rue de Rome", "fr/paris"), "11 Rue de Rome");
  for (const unsure of [undefined, "46 1 Sierpnia", "15 A Calle Parral", "S/N Luelmo"]) assert.equal(addressAs(unsure, "pl/warsaw"), unsure);
});
