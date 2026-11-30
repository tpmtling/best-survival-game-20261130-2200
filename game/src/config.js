// Emberwild — tuning constants. One place for every number the game balances on,
// so a later pass can retune the day length, the costs or the wolf pressure
// without hunting through the simulation.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2200;
export const WORLD_H = 1400;

// A full day is 120 seconds: dawn, a long day, a short dusk, then night.
export const DAY_LENGTH = 120;
export const DAWN_END = 10;
export const DAY_END = 70;
export const DUSK_END = 80;
// Night runs from DUSK_END to DAY_LENGTH.

export const PLAYER_SPEED = 210;
export const PLAYER_RADIUS = 18;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN = 0.5; // per second
export const STARVE_DPS = 2;
export const HEAL_NEAR_FIRE = 1.5; // hp per second inside a campfire's warmth
export const HEAL_NEAR_SHELTER = 2.5;

export const SWING_RANGE = 78;
export const SWING_ARC = 1.9; // radians either side of the aim direction
export const SWING_TIME = 0.32; // seconds a swing lasts
export const SWING_COOLDOWN = 0.42;
export const HATCHET_DAMAGE = 12;

// What each node gives, and how many hits it takes.
export const NODE_DEFS = {
  tree: { hits: 3, give: { wood: 2 }, respawn: 50 },
  rock: { hits: 3, give: { stone: 2 }, respawn: 60 },
  bush: { hits: 1, give: { berry: 3 }, respawn: 40 },
  grass: { hits: 1, give: { fiber: 2 }, respawn: 25 },
};

// Building costs and effects.
export const BUILD_DEFS = {
  campfire: { cost: { wood: 3, stone: 2 }, light: 260, warm: 200, name: 'Campfire' },
  shelter: { cost: { wood: 4, fiber: 2 }, light: 60, warm: 150, name: 'Lean-to' },
};
export const TORCH_COST = { wood: 1, fiber: 1 };
export const TORCH_LIGHT = 190;

export const BERRY_FOOD = 30;
export const MEAT_FOOD = 45;
export const MEAT_HEAL = 5;

// Wolves: one more each night, up to five.
export const WOLF_SPEED = 132;
export const WOLF_HP = 30;
export const WOLF_BITE = 8;
export const WOLF_BITE_COOLDOWN = 1.2;
export const WOLF_FEAR_RADIUS = 240; // how far a wolf keeps from a lit campfire

export const START_INVENTORY = { wood: 0, stone: 0, fiber: 0, berry: 2, meat: 0 };
export const NODE_COUNTS = { tree: 26, rock: 14, bush: 12, grass: 22 };

// Objective hints the HUD shows as the player progresses.
export const HINTS = [
  { until: (s) => s.player.inv.wood < 3, text: 'Chop a tree — click near it to gather wood' },
  { until: (s) => s.builds.length === 0, text: 'Build a campfire (press 3, then click) before night' },
  { until: (s) => s.player.inv.berry < 1 && s.player.hunger < 70, text: 'Pick berries from bushes — press E to eat' },
  { until: () => true, text: 'Survive the night — stay near firelight, wolves fear it' },
];
