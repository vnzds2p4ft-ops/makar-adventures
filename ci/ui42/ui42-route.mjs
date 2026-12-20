/** Native pixel coordinates hand-registered against the new Atlantis artwork.
 * Top-to-bottom array, but level 1 starts at the bottom. Never warp the map. */
export const ATLANTIS42_WIDTH=724, ATLANTIS42_HEIGHT=4304;
const points=[
 [367,90],[428,232],[475,374],[399,516],[249,659],[211,801],[308,943],[426,1085],[410,1228],[348,1370],[213,1512],[235,1654],[369,1796],[440,1939],[377,2081],
 [363,2223],[433,2366],[474,2508],[397,2650],[249,2792],[212,2935],[313,3077],[439,3219],[460,3361],[356,3504],[217,3646],[237,3788],[369,3930],[440,4072],[379,4214]
];
export const atlantis42Centers=Object.freeze(points.map(([x,y])=>Object.freeze([x/ATLANTIS42_WIDTH,y/ATLANTIS42_HEIGHT])));
