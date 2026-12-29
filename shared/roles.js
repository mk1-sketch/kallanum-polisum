// Shared role hierarchy for കള്ളനും പോലീസും (Kallanum Polisum)
// Up to 15 players. Police & Thief are always included; remaining slots fill from the top down.

export const SPECIAL_ROLES = {
  police: {
    id: 'police',
    nameEn: 'Police',
    nameMl: 'പോലീസ്',
    emoji: '👮',
    defaultPoints: 150,
    minPoints: 100,
    maxPoints: 200,
    color: '#1976d2',
    accent: '#42a5f5',
    descEn: 'Tell your team you are the Police, then tap the Thief’s face!',
    descMl: 'നിങ്ങൾ പോലീസ് ആണെന്ന് ടീമിനോട് പറയുക, എന്നിട്ട് കള്ളന്റെ മുഖത്ത് ക്ലിക്ക് ചെയ്യുക!'
  },
  thief: {
    id: 'thief',
    nameEn: 'Thief',
    nameMl: 'കള്ളൻ',
    emoji: '🥷',
    defaultPoints: 0,
    color: '#e53935',
    accent: '#ff6f60',
    descEn: 'Stay calm and blend in! If the Police guesses wrong, you steal their points.',
    descMl: 'ശാന്തനായി അഭിനയിക്കൂ! പോലീസ് തെറ്റായി ഊഹിച്ചാൽ ആ പോയിന്റ് നിങ്ങൾക്ക് കിട്ടും.'
  }
};

// Ordered strictly from highest hierarchy to lowest (13 roles + Police + Thief = 15 total)
// Balanced competitive 250 → 100 curve so Police (100–200), Thief escapes, and +10 crowd votes swing rankings!
export const HIERARCHY_ROLES = [
  {
    id: 'king',
    nameEn: 'King',
    nameMl: 'രാജാവ്',
    emoji: '👑',
    defaultPoints: 250,
    color: '#a36b13',
    accent: '#e3a936',
    descEn: 'Highest royal rank. Safe and proud!',
    descMl: 'ഏറ്റവും ഉയർന്ന പദവി. സുരക്ഷിതൻ!'
  },
  {
    id: 'queen',
    nameEn: 'Queen',
    nameMl: 'രാജ്ഞി',
    emoji: '👸',
    defaultPoints: 230,
    color: '#8f2d56',
    accent: '#cf4c80',
    descEn: 'Second in command in the palace.',
    descMl: 'കൊട്ടാരത്തിലെ രണ്ടാം സ്ഥാനം.'
  },
  {
    id: 'minister',
    nameEn: 'Minister',
    nameMl: 'മന്ത്രി',
    emoji: '📜',
    defaultPoints: 210,
    color: '#1e5078',
    accent: '#3b82b8',
    descEn: 'Wise advisor to the throne.',
    descMl: 'രാജ്യത്തിന്റെ ജ്ഞാനിയായ ഉപദേശകൻ.'
  },
  {
    id: 'general',
    nameEn: 'General',
    nameMl: 'സേനാപതി',
    emoji: '⚔️',
    defaultPoints: 195,
    color: '#5c3c1e',
    accent: '#9a6838',
    descEn: 'Protector of the kingdom.',
    descMl: 'രാജ്യരക്ഷകനായ സേനാനായകൻ.'
  },
  {
    id: 'judge',
    nameEn: 'Judge',
    nameMl: 'ജഡ്ജി',
    emoji: '⚖️',
    defaultPoints: 180,
    color: '#2c4c5b',
    accent: '#4a7d94',
    descEn: 'Upholder of justice in court.',
    descMl: 'നീതിന്യായ കോടതിയിലെ ന്യായാധിപൻ.'
  },
  {
    id: 'merchant',
    nameEn: 'Merchant',
    nameMl: 'വ്യാപാരി',
    emoji: '🪙',
    defaultPoints: 170,
    color: '#8a5a19',
    accent: '#c98a2e',
    descEn: 'Prosperous trader of spices and silk.',
    descMl: 'പട്ടും സുഗന്ധവ്യഞ്ജനങ്ങളും കച്ചവടം ചെയ്യുന്ന വ്യാപാരി.'
  },
  {
    id: 'doctor',
    nameEn: 'Doctor',
    nameMl: 'ഡോക്ടർ',
    emoji: '🩺',
    defaultPoints: 160,
    color: '#186a5e',
    accent: '#28a391',
    descEn: 'Trusted healer of the village.',
    descMl: 'നാട്ടുകാരുടെ പ്രിയപ്പെട്ട വൈദ്യൻ.'
  },
  {
    id: 'teacher',
    nameEn: 'Teacher',
    nameMl: 'അധ്യാപകൻ',
    emoji: '📚',
    defaultPoints: 150,
    color: '#345a3d',
    accent: '#548c61',
    descEn: 'Guiding young minds with wisdom.',
    descMl: 'അറിവ് പകർന്നു നൽകുന്ന ഗുരുനാഥൻ.'
  },
  {
    id: 'farmer',
    nameEn: 'Farmer',
    nameMl: 'കർഷകൻ',
    emoji: '🌾',
    defaultPoints: 140,
    color: '#5f6f23',
    accent: '#8ca334',
    descEn: 'Tending lush green paddy fields.',
    descMl: 'പച്ചപ്പ് നിറഞ്ഞ വയലുകളിൽ പണിയെടുക്കുന്ന കർഷകൻ.'
  },
  {
    id: 'artisan',
    nameEn: 'Artisan',
    nameMl: 'ശിൽപി',
    emoji: '🏺',
    defaultPoints: 130,
    color: '#7d4430',
    accent: '#b8684b',
    descEn: 'Master craftsperson of wood and clay.',
    descMl: 'മരത്തിലും കളിമണ്ണിലും അത്ഭുതം തീർക്കുന്ന ശിൽപി.'
  },
  {
    id: 'coolie',
    nameEn: 'Coolie',
    nameMl: 'കൂലി',
    emoji: '🧺',
    defaultPoints: 120,
    color: '#6b4c35',
    accent: '#9c7150',
    descEn: 'Hardworking soul earning every coin honestly.',
    descMl: 'അധ്വാനിച്ച് ജീവിക്കുന്ന സത്യസന്ധനായ തൊഴിലാളി.'
  },
  {
    id: 'guard',
    nameEn: 'Guard',
    nameMl: 'കാവൽക്കാരൻ',
    emoji: '🛡️',
    defaultPoints: 110,
    color: '#465362',
    accent: '#6f8296',
    descEn: 'Watching over the gates night and day.',
    descMl: 'രാപ്പകൽ കാവൽ നിൽക്കുന്ന കാവൽക്കാരൻ.'
  },
  {
    id: 'helper',
    nameEn: 'Helper',
    nameMl: 'സഹായി',
    emoji: '🤝',
    defaultPoints: 100,
    color: '#5c5548',
    accent: '#8c816d',
    descEn: 'Always ready to lend a helping hand.',
    descMl: 'എല്ലാവർക്കും സഹായവുമായെത്തുന്ന നല്ല സുഹൃത്ത്.'
  }
];

export const ALL_ROLES = [
  ...HIERARCHY_ROLES,
  SPECIAL_ROLES.police,
  SPECIAL_ROLES.thief
];

export const ROLE_MAP = Object.fromEntries(ALL_ROLES.map((r) => [r.id, r]));

export function getRoleName(roleId, lang = 'en') {
  const role = ROLE_MAP[roleId];
  if (!role) return roleId;
  return lang === 'ml' ? role.nameMl : role.nameEn;
}

export function getRoleDesc(roleId, lang = 'en') {
  const role = ROLE_MAP[roleId];
  if (!role) return '';
  return lang === 'ml' ? role.descMl : role.descEn;
}

/**
 * Compute the exact Police points for a round.
 * mode: 'fixed' (150), 'custom' (100..200), or 'random' (100..200 step 10)
 */
export function resolvePolicePoints(settings = {}) {
  const mode = settings.policePointsMode || 'fixed';
  if (mode === 'random') {
    const steps = 11; // 100, 110, ..., 200
    return 100 + Math.floor(Math.random() * steps) * 10;
  }
  const fixed = Number(settings.policePointsValue ?? 150);
  if (Number.isFinite(fixed)) {
    return Math.min(200, Math.max(100, Math.round(fixed / 10) * 10));
  }
  return 150;
}

/**
 * Build the deck of role assignments for `playerCount` players (3..15).
 */
export function buildRoundDeck(playerCount, policePoints = 150) {
  const clamped = Math.max(3, Math.min(15, playerCount));
  const hierarchyCount = clamped - 2;
  const deck = [
    ...HIERARCHY_ROLES.slice(0, hierarchyCount).map((r) => ({
      roleId: r.id,
      points: r.defaultPoints
    })),
    { roleId: 'police', points: policePoints },
    { roleId: 'thief', points: 0 }
  ];
  return deck;
}

export function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
