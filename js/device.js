// Is this a computer with a mouse and a keyboard? The game is made for the phone, so whoever is in doubt gets the words for a phone.
export function isComputer(nav, match) {
  const ua = nav?.userAgent || ''; if (!match || !ua || /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk/i.test(ua) || /Mac/.test(ua) && nav.maxTouchPoints > 1) return false; // an iPad says it is a Mac
  return !!match('(hover:hover) and (pointer:fine)')?.matches;
}
export const computer = isComputer(globalThis.navigator, globalThis.matchMedia?.bind(globalThis));
// Words in index.html that are different on a computer carry them in data-pc
export function dress(root) { if (computer) for (const el of root.querySelectorAll('[data-pc]')) el.textContent = el.dataset.pc; }

// What the tutorial and the manual say, for someone with a keyboard: space is the thumb, the arrows are the swipes
export const KEY_WORDS = {
  'Hold to go faster. Lift your thumb at the red edge to jump.': 'Hold Space to go faster. Let go at the red edge to jump.',
  'Hold your thumb down to go faster': 'Hold Space to go faster',
  'Lift your thumb at the edge to jump': 'Let go of Space at the edge to jump',
  'Jump first. Then swipe sideways in the air.': 'Jump first. Then press the left or right arrow in the air.',
  'Jump, then swipe sideways': 'Jump, then press arrow left or right',
  'Jump first. Then swipe up in the air.': 'Jump first. Then press the up arrow in the air.',
  'Jump, then swipe up': 'Jump, then press arrow up',
  'Jump first. Then swipe down in the air.': 'Jump first. Then press the down arrow in the air.',
  'Jump, then swipe down': 'Jump, then press arrow down',
  'Two turns. Swipe sideways, and keep your thumb down until you have turned twice.': 'Two turns. Press the left or right arrow, and keep it down until you have turned twice.',
  'Swipe sideways and keep holding': 'Press arrow left or right and keep holding',
  'This one starts before the jump. Hold, swipe down, and lift at the edge.': 'This one starts before the jump. Hold Space, press the down arrow, and let go of Space at the edge.',
  'Hold, swipe down, lift at the edge': 'Hold Space, arrow down, let go at the edge',
  'The same, but the other way. Hold, swipe up, and lift at the edge.': 'The same, but the other way. Hold Space, press the up arrow, and let go of Space at the edge.',
  'Hold, swipe up, lift at the edge': 'Hold Space, arrow up, let go at the edge',
  'Hold, swipe towards the wall you ride to, and lift at the edge.': 'Hold Space, press the arrow towards the wall you ride to, and let go of Space at the edge.',
  'Hold, swipe towards the wall, lift': 'Hold Space, arrow towards the wall, let go',
  'Hold, swipe away from the wall you ride to, and lift at the edge.': 'Hold Space, press the arrow away from the wall you ride to, and let go of Space at the edge.',
  'Hold, swipe away from the wall, lift': 'Hold Space, arrow away from the wall, let go',
  "Don't swipe. Just lift your thumb": 'No arrows. Just let go of Space',
  "Don't swipe yet": 'No arrows yet',
  'Not yet. Swipe in the air': 'Not yet. Press the arrow in the air',
  // the sign in the tutorial
  'Hold': 'Hold Space', 'Lift thumb': 'Let go', 'Swipe up': 'Arrow up', 'Swipe down': 'Arrow down', 'Swipe left': 'Arrow left', 'Swipe right': 'Arrow right', 'Swipe sideways': 'Left or right', 'Swipe and hold': 'Press and hold',
  // the manual
  'Swipe up. Hold in the air for more. Three take a big jump.': 'Arrow up. Hold Space in the air for more. Three take a big jump.',
  'Swipe down. Hold in the air for more. Three take a big jump.': 'Arrow down. Hold Space in the air for more. Three take a big jump.',
  'Swipe up, then let go at the edge.': 'Arrow up, then let go of Space at the edge.',
  'Swipe down, then let go at the edge.': 'Arrow down, then let go of Space at the edge.',
  'Swipe to the wall. Hold to stay for up to 2 seconds.': 'Arrow towards the wall. Hold Space to stay for up to 2 seconds.',
  'Swipe away from the wall. You need good speed.': 'Arrow away from the wall. You need good speed.',
  'Swipe up. Add a 720 spin for a Tea Break 720!': 'Arrow up. Add a 720 spin for a Tea Break 720!',
  'Swipe up while you fly.': 'Arrow up while you fly.', 'Swipe down while you fly.': 'Arrow down while you fly.',
  'Swipe sideways. Hold to keep spinning, let go in time.': 'Arrow left or right. Hold it to keep spinning, let go in time.',
  'Hold, swipe, then let go at the edge.': 'Hold Space, press an arrow, then let go of Space at the edge.',
  'Swipe while you fly. Finish before you land.': 'Press an arrow while you fly. Finish before you land.',
  'The wall you ride to changes. So does the swipe.': 'The wall you ride to changes. So does the arrow.'
};
export const words = (text, pc = computer) => pc && KEY_WORDS[text] || text;
