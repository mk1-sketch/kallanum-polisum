// 15 vibrant, uniquely styled toy-like characters for കള്ളനും പോലീസും (Kallanum Polisum)
// Each has distinct outfit, hair style, facial hair/accessory, headgear, and expression.

export const AVATARS = [
  { id: 'av1',  name: 'Rajan',    skin: '#d49566', shirt: '#e53935', hair: '#1d1512', accent: '#ffca28', hairStyle: 'spiky',     hat: null,       accessory: 'mustache',  expression: 'grin',  bg: '#ffebea', icon: '👨🏽' },
  { id: 'av2',  name: 'Meera',    skin: '#dfa475', shirt: '#2ca045', hair: '#1a120f', accent: '#ffd54f', hairStyle: 'long',      hat: null,       accessory: 'bindi',     expression: 'smile', bg: '#e6f7ea', icon: '👩🏽' },
  { id: 'av3',  name: 'Arun',     skin: '#c48356', shirt: '#1976d2', hair: '#231814', accent: '#ffffff', hairStyle: 'swoop',     hat: null,       accessory: 'glasses',   expression: 'smirk', bg: '#e6f2fe', icon: '🧑🏽' },
  { id: 'av4',  name: 'Anjali',   skin: '#e6af82', shirt: '#d81b60', hair: '#1b120e', accent: '#fff5d6', hairStyle: 'bun',       hat: 'mullapoo', accessory: 'earrings',  expression: 'smile', bg: '#fce4ec', icon: '👩🏽' },
  { id: 'av5',  name: 'Kiran',    skin: '#c9885a', shirt: '#f9a825', hair: '#1a120e', accent: '#fffdf8', hairStyle: 'wavy',      hat: null,       accessory: 'beard',     expression: 'laugh', bg: '#fff8e1', icon: '🧔🏽' },
  { id: 'av6',  name: 'Divya',    skin: '#dc9f70', shirt: '#0097a7', hair: '#1e1410', accent: '#ffca28', hairStyle: 'bob',       hat: null,       accessory: 'bindi',     expression: 'wink',  bg: '#e0f7fa', icon: '👩🏽' },
  { id: 'av7',  name: 'Vishnu',   skin: '#b8764a', shirt: '#ef6c00', hair: '#18110e', accent: '#ffd54f', hairStyle: 'short',     hat: 'turban',   accessory: 'mustache',  expression: 'grin',  bg: '#fff3e0', icon: '👳🏽' },
  { id: 'av8',  name: 'Lakshmi',  skin: '#e4ad80', shirt: '#f06292', hair: '#201510', accent: '#ffca28', hairStyle: 'twintails', hat: null,       accessory: 'flower',    expression: 'smile', bg: '#fce4ec', icon: '👧🏽' },
  { id: 'av9',  name: 'Sreejith', skin: '#c8875a', shirt: '#0288d1', hair: '#19120f', accent: '#ffca28', hairStyle: 'curly',     hat: null,       accessory: 'glasses',   expression: 'laugh', bg: '#e1f5fe', icon: '👨🏽' },
  { id: 'av10', name: 'Neha',     skin: '#e8b388', shirt: '#43a047', hair: '#251913', accent: '#fff8e1', hairStyle: 'long',      hat: null,       accessory: 'flower',    expression: 'smile', bg: '#e8f5e9', icon: '👩🏽' },
  { id: 'av11', name: 'Deepak',   skin: '#b57348', shirt: '#c62828', hair: '#16100d', accent: '#ffca28', hairStyle: 'short',     hat: 'cap',      accessory: 'none',      expression: 'grin',  bg: '#ffebee', icon: '👦🏽' },
  { id: 'av12', name: 'Kavya',    skin: '#d89b6c', shirt: '#7b1fa2', hair: '#1c120f', accent: '#ffd54f', hairStyle: 'ponytail',  hat: null,       accessory: 'bindi',     expression: 'smile', bg: '#f3e5f5', icon: '👩🏽' },
  { id: 'av13', name: 'Manu',     skin: '#cc8b5e', shirt: '#00897b', hair: '#1f1612', accent: '#ffc414', hairStyle: 'spiky',     hat: null,       accessory: 'shades',    expression: 'smirk', bg: '#e0f2f1', icon: '👨🏽' },
  { id: 'av14', name: 'Asha',     skin: '#e0a576', shirt: '#fb8c00', hair: '#1a110e', accent: '#fff5d6', hairStyle: 'bun',       hat: 'mullapoo', accessory: 'bindi',     expression: 'smile', bg: '#fff3e0', icon: '👩🏽' },
  { id: 'av15', name: 'Gokul',    skin: '#bd7c4e', shirt: '#3949ab', hair: '#18120f', accent: '#ffca28', hairStyle: 'short',     hat: 'cap',      accessory: 'beard',     expression: 'grin',  bg: '#e8eaf6', icon: '🧔🏽' }
];

export const AVATAR_MAP = Object.fromEntries(AVATARS.map((a) => [a.id, a]));

export const BOT_NAMES = [
  'Appu', 'Ammu', 'Kuttan', 'Chinnu', 'Unni',
  'Malu', 'Babu', 'Seetha', 'Raju', 'Paru',
  'Vinu', 'Gopi', 'Maya', 'Soman', 'Radha'
];
