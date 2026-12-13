/* The page elements the game uses often. */
export const $ = s => document.querySelector(s);
export const ui = {
  wave: $('#wave'), score: $('#score'), hpfill: $('#hpfill'), hptxt: $('#hptxt'), toast: $('#toast'),
  start: $('#start'), paused: $('#paused'), upgrade: $('#upgrade'), over: $('#over'), blesslist: $('#blesslist'),
  mute: $('#mute'), pause: $('#pause'), bestline: $('#bestline'), guide: $('#guide')
};
