// What this player has done. Everything lives in this browser.
export const KEY = 'oneminutepipe'; // never change this, not even if the game gets a new name: everyone would lose what they have
export const RULES = 3; // raise it when scores stop being comparable: the best score then starts afresh
export function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }
