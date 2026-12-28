// The measured shape of the Kansas City Missouri Temple, shared by its models. Meters from the middle of the building, east +x, north +y,
// and 0 is the ground beside its walls. The plan follows OpenStreetMap, and every height the public 2020 USGS laser scan.
export const TOP = { side: 16, middle: 18.3, shaft: 21, lower: 25, upper: 29.5, spire: 40.9 };
/** The two towers: where the middle of each stands, and half their widths at the shaft, the two steps and the foot of the spire. */
export const TOWERS = [{ x: 17.1, east: true }, { x: -13.5, east: false }];
export const HALF = { shaft: 4.9, lower: 4.0, upper: 3.0, spire: 2.2 };
/** The long hall's two parts: the lower wings along both sides, and the raised middle. [x0, y0, x1, y1] */
export const HALL = [-18.4, -11.9, 19, 11.5];
export const MIDDLE = [-17.5, -6.2, 19.4, 6.2];
export const LOW = -5;
