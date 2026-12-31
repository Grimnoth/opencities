// Which street lamps a place is known for, and where in it. The builder, the checks and the viewer share this list, as with postbox-kinds.mjs.
// A place or street that isn't here keeps the generic lamp, because we never make a local design up.
// LAMPED says what a lamp on a named street looks like, never where lamps stand or how many
// there are: spots still come from the street layout, so a street entry cannot invent a
// position or a count. PLACED is the narrow exception for a lamp that is itself a monument:
// each entry is one mapped lamp, by its OpenStreetMap node, so its position is recorded, not
// invented, and no other lamp of that kind is ever added.

/** What a street lamp is. "generic" is the ordinary arm-over-the-road lamp every place gets. */
export const KINDS = ["generic", "falques-lluis-companys", "falques-passeig-de-gracia", "gaudi-placa-reial"];

/** Places with a lamp of their own, by the street it stands on. `street` must match the whole name the map gives the road.
 * @type {Record<string, { kind: string, street: RegExp, source: string }[]>} */
export const LAMPED = {
  "es/barcelona": [
    {
      kind: "falques-lluis-companys",
      street: /^Passeig de Lluís Companys$/,
      // Pere Falqués, 1906: pale painted iron on a stone volute bench, fluted stone column,
      // two lattice arms with a globe lantern each and a central mast with a pinecone finial.
      // Drawn from these Wikimedia Commons photos, so the sources travel with the lamp:
      // - "Fanal Falqués Companys.jpg" by Canaan, CC BY-SA 4.0
      //   https://commons.wikimedia.org/wiki/File:Fanal_Falqu%C3%A9s_Companys.jpg
      // - "Fanals passeig Lluís Companys P1140155.JPG" by Pere López, CC BY-SA 3.0
      //   https://commons.wikimedia.org/wiki/File:Fanals_passeig_Llu%C3%ADs_Companys_P1140155.JPG
      // - "052 Passeig de Lluís Companys (Barcelona), fanal de Pere Falqués, al fons l'Arc de Triomf.jpg"
      //   by Enric, CC BY-SA 4.0
      //   https://commons.wikimedia.org/wiki/File:052_Passeig_de_Llu%C3%ADs_Companys_(Barcelona),_fanal_de_Pere_Falqu%C3%A9s,_al_fons_l%27Arc_de_Triomf.jpg
      // Distinct from his Passeig de Gràcia bench-lamps (trencadís-clad), which this kind must
      // not be used for.
      // Sources disagree on the count (eleven in the street-furniture survey, about twenty elsewhere),
      // so no count or position is recorded here.
      source: "https://ca.wikipedia.org/wiki/Mobiliari_urb%C3%A0_de_Barcelona",
    },
    {
      kind: "falques-passeig-de-gracia",
      street: /^Passeig de Gràcia$/,
      // Pere Falqués, 1906: thirty-two bench-lamps between Plaça de Catalunya and the Cinc
      // d'Oros, a white trencadís bench with near-black wrought iron rising from its back, an
      // inverted-L arm over the central roadway and a lower lantern on a spiral scroll arm over
      // the sidewalk, with the city shield, crown and bat at the top corner (checked against
      // Wikimedia Commons photos). Often misattributed to Gaudí. The whole-name match is the
      // central roadway only: the lateral service roads ("Passeig de Gràcia (lateral Besòs)"
      // and "(lateral Llobregat)") keep the generic lamp, as the bench-lamps stand on the
      // sidewalk strips beside the central roadway, not on the laterals. Procedural spots on
      // the named segments number about forty-two against the real thirty-two, so no count or
      // position is recorded here.
      source: "https://ca.wikipedia.org/wiki/Bancs-fanals_del_passeig_de_Gr%C3%A0cia",
    },
  ],
};

/** The kind of lamp on a street of a place, or "generic" when nothing is known about it. */
export const kindOf = (place, street) => LAMPED[place]?.find((entry) => street && entry.street.test(street))?.kind ?? "generic";

/** Lamps that are monuments in their own right, each at its mapped spot. `at` is the
 * OpenStreetMap node's latitude and longitude, `facing` the degrees clockwise from north
 * its shield faces, and `node` the map id, so the spot can be checked and corrected on
 * OpenStreetMap. A kind here is never used for a street, and a street kind is never placed.
 * @type {Record<string, { kind: string, node: string, at: [number, number], facing: number, source: string }[]>} */
export const PLACED = {
  "es/barcelona": [
    // Antoni Gaudí's six-armed candelabra in Plaça Reial (designed 1878, installed
    // 24 September 1879), a pair flanking the Fountain of the Three Graces on the square's
    // transverse axis. The square has no named road segments, so LAMPED cannot place them.
    // Each shield faces the fountain. Height is estimated: sources say about 3 m of ironwork
    // on a marble plinth about 1 m tall, so the drawing is about 4 m overall.
    { kind: "gaudi-placa-reial", node: "n3302698064", at: [41.3801849, 2.1751556], facing: 136, source: "https://en.wikipedia.org/wiki/Lampposts_of_Pla%C3%A7a_Reial" },
    { kind: "gaudi-placa-reial", node: "n3302698065", at: [41.3799842, 2.1753985], facing: 320, source: "https://en.wikipedia.org/wiki/Lampposts_of_Pla%C3%A7a_Reial" },
  ],
};

/** The placed monument lamps of a place, or none. */
export const placedOf = (place) => PLACED[place] ?? [];
