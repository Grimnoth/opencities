/** How many trees are palms: more along the seafront, fewer under the shade trees of the inland streets. Nobody counted them: the shares are rough guesses. */
const palms = (lat) => (lat > 23.137 ? 0.35 : 0.25);

// Havana, on low terraces above the sea. `bare`: the usual heights count the towers of Vedado as ground, and a lower number would flatten the real slopes. `settle`: a few spots of seabed, 5 m down, would lift every shore above the water.
export default { box: [23.05, -82.46, 23.2, -82.28], bare: 40, palms, settle: (up) => up.map((v) => Math.max(v, 0)) };
