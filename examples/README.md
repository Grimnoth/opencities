# Examples

Small projects to copy, all with the [opencities package](https://www.npmjs.com/package/opencities).

| Folder | What it shows | How to run it |
| --- | --- | --- |
| [three](three) | Downtown Chicago in your own three.js scene, with an object of your own and names when you click | Put `index.html` on any web server, such as `npx serve examples/three` |
| [react](react) | A `<City>` component for react-three-fiber, with San Francisco | Copy both files into a React project, and run `npm install opencities three @react-three/fiber @react-three/drei` |
| [cesium](cesium) | Chicago on a CesiumJS globe, as a glTF model | Put `index.html` on any web server, such as `npx serve examples/cesium` |

Whatever you make, [keep the credit](../ATTRIBUTION.md) where people can see it. Every example shows how.

Two experiments use the engine in this repository rather than the npm package: [the Bay Area](bay/README.md) and [HDR reflections in Chicago](hdr-glints/README.md).
