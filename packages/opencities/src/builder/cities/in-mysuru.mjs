const PALACE_TOWER = {
  name: "Dr. MCR HRD Institute of Telangana",
  license: "Published height measurement",
  url: "https://www.mcrhrdi.gov.in/2024/aso2024/Bharath%20Darshan%20Reports/A05.pdf#page=22",
  used: "Height of Mysuru Palace's central tower",
};

// The mapped shaft, dome, collar and crown of the palace's central tower.
const TOWER = new Map([[366263601, 32], [366263594, 35], [366263627, 36.5], [366263592, 40]]);

function roofs(_buildings, _box, { drawn }) {
  const parts = drawn.filter((part) => part.type === "way" && TOWER.has(part.id));
  if (parts.length !== TOWER.size || parts.some((part) => Number(part.tags?.height) !== TOWER.get(part.id))) return null;
  // Raise the cap assembly as a unit, extending the shaft below it and keeping the mapped roof rises.
  for (const { id, tags } of parts) {
    tags.height = String(TOWER.get(id) + 4);
    if (tags.min_height !== undefined) tags.min_height = String(Number(tags.min_height) + 4);
  }
  return 1;
}

export default {
  box: [12.26, 76.61, 12.35, 76.705],
  roofs,
  source: PALACE_TOWER,
};
