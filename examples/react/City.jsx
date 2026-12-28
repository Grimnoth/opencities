// A city for react-three-fiber. Put <City> inside your own <Canvas>.
// npm install opencities three @react-three/fiber
import { useEffect, useState } from "react";
import { loadCity } from "opencities/three";

/** Give `at` as two numbers, `lat` and `lon`, so React only loads the city again when they change. */
export function City({ place, lat, lon, radius, onLoad, onPick }) {
  const [city, setCity] = useState(null);
  useEffect(() => {
    let gone = false, mine = null;
    loadCity(place, { at: lat === undefined ? undefined : [lat, lon], radius }).then((loaded) => {
      if (gone) return loaded.dispose();
      mine = loaded;
      setCity(loaded);
      onLoad?.(loaded);
    }, console.error);
    return () => { gone = true; setCity(null); mine?.dispose(); };
  }, [place, lat, lon, radius]);
  return city && <primitive object={city.group} onClick={(e) => { e.stopPropagation(); onPick?.(city.buildingAt(e.point)); }} />;
}
