import { makeEnemies, makeInitialState, makeMap } from '../src/components/minigames/CrishdoomGame';

const map = makeMap();
const assert: (condition: unknown, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new Error(message);
};

function canReach(grid: number[][], targetX: number, targetY: number) {
  const start: [number, number] = [2, 3];
  const queue: [number, number][] = [start];
  const visited = new Set([`${start[0]},${start[1]}`]);
  for (let index = 0; index < queue.length; index++) {
    const [x, y] = queue[index];
    if (x === targetX && y === targetY) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key) || grid[ny]?.[nx] !== 0) continue;
      visited.add(key);
      queue.push([nx, ny]);
    }
  }
  return false;
}

assert(map.length === 19 && map.every((row) => row.length === 30), 'O mapa deve manter a grelha 30×19.');
assert(map[3][22] === 3, 'A porta dourada tem de ser a entrada do salão do Zelador.');
assert(map[7][26] === 4, 'A terceira área secreta tem de ficar escondida dentro do castelo.');
assert(map.flat().filter((tile) => tile === 4).length === 3, 'O mapa tem de conter três portas secretas.');
assert(canReach(map, 21, 3), 'A rota inicial tem de chegar à porta dourada.');
assert(!canReach(map, 26, 3), 'O Zelador não pode ser alcançado antes de abrir a porta dourada.');

const afterGoldDoor = map.map((row) => [...row]);
afterGoldDoor[3][22] = 0;
assert(canReach(afterGoldDoor, 26, 3), 'A chave dourada tem de abrir o percurso até ao Zelador.');

for (const [doorX, doorY, roomX, roomY] of [[3, 6, 2, 8], [7, 16, 5, 16], [26, 7, 26, 11]]) {
  const opened = afterGoldDoor.map((row) => [...row]);
  opened[doorY][doorX] = 0;
  assert(canReach(opened, roomX, roomY), `A área secreta em ${roomX},${roomY} tem de ser alcançável após abrir a porta.`);
}

const enemies = makeEnemies();
const keeper = enemies.find((enemy) => enemy.kind === 'keeper');
assert(keeper && Math.floor(keeper.x / 64) === 26 && Math.floor(keeper.y / 64) === 3, 'O Zelador tem de estar na sala depois da porta dourada.');
const initial = makeInitialState();
assert(initial.pickups.some((pickup) => pickup.kind === 'chaingun' && Math.floor(pickup.x / 64) === 26 && Math.floor(pickup.y / 64) === 12), 'A metralhadora tem de estar escondida na terceira área secreta.');
assert(initial.pickups.some((pickup) => pickup.kind === 'superShotgun'), 'A super caçadeira tem de estar espalhada pelo castelo.');
assert(initial.pickups.filter((pickup) => pickup.kind === 'health').length >= 5, 'Os kits de vida devem estar distribuídos pelo castelo e pelos segredos.');
assert(initial.pickups.some((pickup) => pickup.kind === 'health' && Math.floor(pickup.x / 64) === 2 && Math.floor(pickup.y / 64) === 8), 'O primeiro esconderijo deve recompensar a exploração com vida.');
assert(initial.explored[3][2], 'O automapa deve começar por revelar a sala de entrada.');
assert(!initial.explored[8][2], 'O automapa não deve revelar o interior da área secreta antes de a descobrir.');

console.log('Crishdoom validado: rota, porta dourada, Zelador, três segredos, armas e itens.');
