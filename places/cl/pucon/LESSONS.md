# Pucón

## Rebuilding the lakeshore

```sh
npm run new -- "Pucón, Chile" "--at=-39.276,-71.964" --reach 2550
npm run check -- places/cl/pucon
npm run neighbors -- cl/pucon
```

Keep the map center east of the old town to include the neighborhoods along
the road inland. The camera targets Santa Cruz separately. A bearing of
164 degrees keeps Villarrica to the right of the tour menu. The summit lies about 16 km south
of town, so it needs the outer mountain grid and the 30 km visibility
setting. Keep the lake level when rebuilding the terrain.

The two beyond textures are illustrative relief colors derived from the
Mapzen elevation grid credited in place.json. They show no current snow
conditions. Interpolate the outer grid north to south at 1024 px, blending
forest into stone from 730 to 1350 m above the grid datum and stone into
snow from about 1510 to 1890 m. Leave more rock showing on steep slopes.
The smaller texture is a 512 px copy.

## Choosing tour stops

[Casa Museo Padre Pancho](https://www.openstreetmap.org/node/8699391954)
falls inside [way 396967186](https://www.openstreetmap.org/way/396967186)
(checked 2026-12-30). Its name comes from the node. Check the name after
regenerating building facts. The museum and Santa Cruz are just 33 m apart,
so a visit can count for both. The lakeshore stop keeps the tour spread out.

## Landmark scale

Only 46 of the 4,276 buildings in the first import had floor counts to
estimate height from. Neither the church nor the municipal model claims a
measured height. Their section heights and roof pitches are estimates from
the photos linked in each building file.
