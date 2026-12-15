// Bonus des chiffres de 1 à 9 (les « Prizes » de Baten Kaitos ; choix 4A de l'auteur, 15/12/2026 : le tableau tel quel,
// docs/REFERENCE_BATEN_KAITOS.md §4). Les chiffres des cartes d'un combo (ou des parades d'un tour de l'ennemi) font :
// - une suite : chiffres strictement à la suite, croissants ou décroissants, sans carte en trop (1-2-3 ; 5-4) ;
// - des groupes : chaque carte appartient à un groupe de chiffres identiques (paire, brelan…) ; plusieurs groupes
//   se cumulent (2 paires) ; une suite ne se cumule avec rien.
// « Avec 9 » : la figure contient un 9, plus forte. En attaque, % de dégâts en plus ; en défense, % de dégâts en moins.

// [attaque, défense] pour N cartes (index = N).
const GROUP = [null, null, [10, 9], [21, 17], [33, 24], [45, 31], [57, 36], [69, 40], [81, 44], [93, 48]];
const GROUP9 = [null, null, [15, 13], [31, 23], [49, 32], [67, 40], [85, 45], [103, 50], [121, 54], [139, 58]];
const STRAIGHT = [null, null, [13, 11], [28, 21], [45, 31], [64, 39], [86, 46], [111, 52], [139, 58], [255, 71]];
const STRAIGHT9 = [null, null, [19, 15], [42, 29], [67, 40], [96, 48], [129, 56], [166, 62], [208, 67], [306, 75]];
// Plusieurs groupes (tailles triées, ex. '2,2' : 2 paires) ; les autres mélanges ne sont pas dans le tableau.
const GROUPS = { '2,2': [13, 11], '2,2,2': [26, 20], '2,2,2,2': [40, 28], '3,3': [39, 28], '3,3,3': [65, 39], '4,4': [64, 39] };
const GROUP_NAME = [null, null, 'Paire', 'Brelan', 'Carré', 'Quinte', 'Sixte', 'Septuor', 'Huit pareils', 'Neuf pareils'];
const GROUPS_NAME = { '2,2': '2 paires', '2,2,2': '3 paires', '2,2,2,2': '4 paires', '3,3': '2 brelans', '3,3,3': '3 brelans', '4,4': '2 carrés' };

const isStraight = (nums) => nums.length >= 2 && [1, -1].some((d) => nums.every((n, i) => i === 0 || n - nums[i - 1] === d));

// nums : les chiffres dans l'ordre joué ; side : 'attaque' ou 'defense'. Renvoie { name, pct } ou null.
// pct : % de dégâts en plus (attaque) ou en moins (défense), toujours positif.
export function prizeOf(nums, side = 'attaque') {
  const list = nums.filter((n) => Number.isInteger(n) && n >= 1 && n <= 9);
  if (list.length < 2 || list.length !== nums.length) return null;
  const k = side === 'defense' ? 1 : 0;
  const nine = list.includes(9);
  if (isStraight(list)) {
    // 9 cartes (toujours avec un 9) : 1→9 rapporte plus que 9→1.
    const row = list.length === 9 ? (list[0] === 1 ? STRAIGHT9 : STRAIGHT)[9] : (nine ? STRAIGHT9 : STRAIGHT)[list.length];
    return { name: `Suite de ${list.length}`, pct: row[k] };
  }
  const count = new Map();
  for (const n of list) count.set(n, (count.get(n) ?? 0) + 1);
  const sizes = [...count.values()].sort((a, b) => a - b);
  if (sizes.some((s) => s < 2)) return null; // chaque carte doit appartenir à un groupe
  if (sizes.length === 1) return { name: GROUP_NAME[sizes[0]], pct: (nine ? GROUP9 : GROUP)[sizes[0]][k] };
  const key = sizes.join(',');
  return GROUPS[key] ? { name: GROUPS_NAME[key], pct: GROUPS[key][k] } : null;
}
