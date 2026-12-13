/* The game: loads every part in order, sends input to the seal rules and
   starts the frame loop. The page's own parts (spell bar, guide, menus) build
   themselves as they load. */
import { Input } from './core/input.js';
import { handleRequest } from './systems/sequence.js';
import './ui/hud.js';
import './ui/guide.js';
import './ui/controls.js';
import './ui/screens.js';
import { startLoop } from './loop.js';
import './api.js';

Input.onCast(handleRequest);
startLoop();
