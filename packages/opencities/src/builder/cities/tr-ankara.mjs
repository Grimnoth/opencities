// OSM way 397750660 is a separate roof slab (22-25 m) over Anıtkabir (w28241512),
// so the contributed mausoleum file cannot replace it. Drop it whenever Ankara is built.
const STRAY_PARTS = new Set([397750660]);

function dropStrayParts(list) {
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i]?.type === "way" && STRAY_PARTS.has(list[i].id)) list.splice(i, 1);
  }
}

export default {
  box: [39.85, 32.78, 40.00, 32.93],
  async roofs(buildings, _box, { drawn = [] } = {}) {
    dropStrayParts(buildings);
    dropStrayParts(drawn);
    return 0;
  },
};
