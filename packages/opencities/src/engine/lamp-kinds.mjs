// Which street lamps a place is known for, and where in it. The builder, the checks and the viewer share this list, as with postbox-kinds.mjs.
// A place or street that isn't here keeps the generic lamp, because we never make a local design up.
// This says what a lamp on a named street looks like, never where lamps stand or how many there are:
// spots still come from the street layout, so a registry entry cannot invent a position or a count.

/** What a street lamp is. "generic" is the ordinary arm-over-the-road lamp every place gets. */
export const KINDS = ["generic", "falques-lluis-companys"];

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
  ],
};

/** The kind of lamp on a street of a place, or "generic" when nothing is known about it. */
export const kindOf = (place, street) => LAMPED[place]?.find((entry) => street && entry.street.test(street))?.kind ?? "generic";
