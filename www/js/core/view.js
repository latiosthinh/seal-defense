/* The battlefield canvas and its size. The game works in units 400 wide
   (VW); VH grows with the screen's height. S is units to CSS pixels and DPR
   the device pixel ratio. wallY is the top of the Ancient's wall, HZ the
   horizon, HX/HY where the hero stands. */
export const cvs = document.querySelector('#game'), ctx = cvs.getContext('2d');
export const VW = 400;
export let VH = 700, S = 1, DPR = 1, wallY = 640;
export const HX = 200, HY = () => wallY - 6, HZ = 68;
/* the road the creeps walk: its middle and half width at height y */
export const roadX = y => 200 + Math.sin(y / 95 + 1) * 34 * (1 - y / VH), roadW = y => 38 + y / VH * 50;

/** Fit the canvas to its box; returns false while the box has no size. */
export function fitView() {
  const r = cvs.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return false;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = Math.round(r.width * DPR); cvs.height = Math.round(r.height * DPR);
  S = r.width / VW; VH = r.height / S; wallY = VH - 58;
  return true;
}
