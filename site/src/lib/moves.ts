/**
 * Every transition of the site, with how long it takes in milliseconds. A smaller number is faster, and 0 turns it off.
 * The page then changes at once, and looks the same when it is done.
 */
export const MOVES = {
  /** The side panel slides when someone presses the small arrow at its edge. */
  drawer: 180,
  /** A page in the side panel, such as Contribute or a building, comes in from its side. */
  page: 180,
  /** Explore flies out of the city to the globe, and back down when it closes. Without it, Explore fades as `globe` says. */
  flight: 750,
  /** The globe behind Contribute fades in and out, and so does Explore when it doesn't fly. */
  globe: 180,
  /** The card to choose an avatar rises when it opens and fades when it closes. */
  avatars: 180,
  /** The "Get around" menu does the same. */
  ways: 120,
  /** "Being built now" unfolds. */
  claims: 120,
  /** The small arrows on the avatar card and the "Get around" button turn over. */
  arrows: 120,
};

/** The same times for the styles, as `--move-drawer` and so on. */
export const moveStyles = Object.fromEntries(Object.entries(MOVES).map(([name, ms]) => [`--move-${name}`, `${ms}ms`])) as React.CSSProperties;
