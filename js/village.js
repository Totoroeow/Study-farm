// village.js — the people who live in the village. Their words are in i18n.js
// (keys like "npc_salem_1"), so they speak Arabic and English.
// x / y is where their feet stand. "patrol" makes them walk back and forth.

export const NPCS = [
  { id: 'salem', sprite: 'npc-salem', x: 426, y: 92, lines: 3 },                    // runs the plant shop
  { id: 'khaled', sprite: 'npc-khaled', x: 474, y: 92, lines: 3 },                  // teacher at the school
  { id: 'noura', sprite: 'npc-noura', x: 458, y: 142, lines: 2 },
  { id: 'reem', sprite: 'npc-reem', x: 516, y: 140, lines: 2 },
  { id: 'fahad', sprite: 'npc-fahad', x: 440, y: 172, patrol: [440, 530], lines: 2 },
  { id: 'yousef', sprite: 'npc-yousef', x: 604, y: 124, lines: 2 },
];
