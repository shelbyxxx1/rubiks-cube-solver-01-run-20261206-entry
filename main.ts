const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const faces = 'URFDLB';
const solvedText = Array.from(faces, face => face.repeat(9)).join('');
const cornerColors = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const edgeColors = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const cornerFacelets = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const edgeFacelets = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];
const basic = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] }
];

function identityCube() {
  return { cp: Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]), co: new Uint8Array(8), ep: Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), eo: new Uint8Array(12) };
}

function multiply(left, right) {
  const result = identityCube();
  for (let slot = 0; slot < 8; slot++) {
    result.cp[slot] = left.cp[right.cp[slot]];
    result.co[slot] = (left.co[right.cp[slot]] + right.co[slot]) % 3;
  }
  for (let slot = 0; slot < 12; slot++) {
    result.ep[slot] = left.ep[right.ep[slot]];
    result.eo[slot] = left.eo[right.ep[slot]] ^ right.eo[slot];
  }
  return result;
}

const moves = basic.flatMap(turn => {
  const twice = multiply(turn, turn);
  return [turn, twice, multiply(twice, turn)];
});

function inverseCube(cube) {
  const result = identityCube();
  for (let slot = 0; slot < 8; slot++) {
    result.cp[cube.cp[slot]] = slot;
    result.co[cube.cp[slot]] = (3 - cube.co[slot]) % 3;
  }
  for (let slot = 0; slot < 12; slot++) {
    result.ep[cube.ep[slot]] = slot;
    result.eo[cube.ep[slot]] = cube.eo[slot];
  }
  return result;
}

function parseCube(text) {
  if (!/^[URFDLB]{54}$/.test(text)) throw new Error('Invalid cube text');
  const cube = identityCube();
  for (let slot = 0; slot < 8; slot++) {
    let orientation = 0;
    while (orientation < 3 && !'UD'.includes(text[cornerFacelets[slot][orientation]])) orientation++;
    if (orientation === 3) throw new Error('Invalid corner');
    const colors = Array.from({ length: 3 }, (_, offset) => text[cornerFacelets[slot][(orientation + offset) % 3]]).join('');
    const piece = cornerColors.indexOf(colors);
    if (piece < 0) throw new Error('Unknown corner');
    cube.cp[slot] = piece;
    cube.co[slot] = orientation;
  }
  for (let slot = 0; slot < 12; slot++) {
    const colors = edgeFacelets[slot].map(index => text[index]).join('');
    let piece = edgeColors.indexOf(colors);
    if (piece < 0) {
      piece = edgeColors.indexOf(colors[1] + colors[0]);
      cube.eo[slot] = 1;
    }
    if (piece < 0) throw new Error('Unknown edge');
    cube.ep[slot] = piece;
  }
  if (new Set(cube.cp).size !== 8 || new Set(cube.ep).size !== 12) throw new Error('Repeated piece');
  return cube;
}

function cubeText(cube) {
  const output = Array.from(solvedText);
  for (let slot = 0; slot < 8; slot++) {
    for (let sticker = 0; sticker < 3; sticker++) output[cornerFacelets[slot][(sticker + cube.co[slot]) % 3]] = cornerColors[cube.cp[slot]][sticker];
  }
  for (let slot = 0; slot < 12; slot++) {
    for (let sticker = 0; sticker < 2; sticker++) output[edgeFacelets[slot][sticker ^ cube.eo[slot]]] = edgeColors[cube.ep[slot]][sticker];
  }
  return output.join('');
}

function isSolved(cube) {
  for (let slot = 0; slot < 8; slot++) if (cube.cp[slot] !== slot || cube.co[slot]) return false;
  for (let slot = 0; slot < 12; slot++) if (cube.ep[slot] !== slot || cube.eo[slot]) return false;
  return true;
}

const normals = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const geometry = [];
for (let face = 0; face < 6; face++) {
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      const position = [
        [column - 1, 1, row - 1], [1, 1 - row, 1 - column], [column - 1, 1 - row, 1],
        [column - 1, -1, 1 - row], [-1, 1 - row, column - 1], [1 - column, 1 - row, -1]
      ][face];
      geometry.push({ position, normal: normals[face] });
    }
  }
}
const geometryKey = (position, normal) => position.join(',') + ':' + normal.join(',');
const stickerLookup = new Map(geometry.map((sticker, index) => [geometryKey(sticker.position, sticker.normal), index]));
const dot = (left, right) => left[0] * right[0] + left[1] * right[1] + left[2] * right[2];

function clockwise(vector, normal) {
  const projection = dot(vector, normal);
  return [
    normal[0] * projection - normal[1] * vector[2] + normal[2] * vector[1],
    normal[1] * projection - normal[2] * vector[0] + normal[0] * vector[2],
    normal[2] * projection - normal[0] * vector[1] + normal[1] * vector[0]
  ];
}

const faceletMoves = [];
for (let face = 0; face < 6; face++) {
  let permutation = Uint8Array.from({ length: 54 }, (_, index) => index);
  for (let power = 0; power < 3; power++) {
    permutation = permutation.map(index => {
      const sticker = geometry[index];
      if (dot(sticker.position, normals[face]) !== 1) return index;
      return stickerLookup.get(geometryKey(clockwise(sticker.position, normals[face]), clockwise(sticker.normal, normals[face])));
    });
    faceletMoves.push(permutation);
  }
}

function applyFacelets(text, sequence) {
  let current = Array.from(text);
  for (const move of sequence) {
    const next = new Array(54);
    const permutation = faceletMoves[move];
    for (let index = 0; index < 54; index++) next[permutation[index]] = current[index];
    current = next;
  }
  return current.join('');
}

function makeRotation(transform) {
  const permutation = geometry.map(sticker => stickerLookup.get(geometryKey(transform(sticker.position), transform(sticker.normal))));
  const faceMap = normals.map(normal => normals.findIndex(candidate => candidate.every((value, axis) => value === transform(normal)[axis])));
  const undoFaces = faceMap.map((_, target) => faceMap.indexOf(target));
  const cornerSlots = cornerFacelets.map(stickers => cornerFacelets.findIndex(candidate => candidate.includes(permutation[stickers[0]])));
  const edgeSlots = edgeFacelets.map(stickers => edgeFacelets.findIndex(candidate => candidate.includes(permutation[stickers[0]])));
  const cornerMap = new Uint8Array(8 * 24);
  const edgeMap = new Uint8Array(12 * 24);
  for (let slot = 0; slot < 8; slot++) {
    for (let piece = 0; piece < 8; piece++) {
      const colors = Array.from(cornerColors[piece], color => faces[faceMap[faces.indexOf(color)]]);
      const newPiece = cornerColors.findIndex(candidate => colors.every(color => candidate.includes(color)));
      const primary = colors.indexOf(cornerColors[newPiece][0]);
      for (let orientation = 0; orientation < 3; orientation++) {
        const targetSticker = permutation[cornerFacelets[slot][(primary + orientation) % 3]];
        cornerMap[slot * 24 + piece * 3 + orientation] = newPiece * 3 + cornerFacelets[cornerSlots[slot]].indexOf(targetSticker);
      }
    }
  }
  for (let slot = 0; slot < 12; slot++) {
    for (let piece = 0; piece < 12; piece++) {
      const colors = Array.from(edgeColors[piece], color => faces[faceMap[faces.indexOf(color)]]);
      const newPiece = edgeColors.findIndex(candidate => colors.every(color => candidate.includes(color)));
      const primary = colors.indexOf(edgeColors[newPiece][0]);
      for (let orientation = 0; orientation < 2; orientation++) {
        const targetSticker = permutation[edgeFacelets[slot][primary ^ orientation]];
        edgeMap[slot * 24 + piece * 2 + orientation] = newPiece * 2 + edgeFacelets[edgeSlots[slot]].indexOf(targetSticker);
      }
    }
  }
  return { permutation, faceMap, undoFaces, cornerSlots, edgeSlots, cornerMap, edgeMap };
}

const rotations = [makeRotation(vector => vector), makeRotation(([horizontal, vertical, depth]) => [horizontal, -depth, vertical]), makeRotation(([horizontal, vertical, depth]) => [vertical, -horizontal, depth])];

function rotateCube(cube, rotation) {
  const result = identityCube();
  for (let slot = 0; slot < 8; slot++) {
    const code = rotation.cornerMap[slot * 24 + cube.cp[slot] * 3 + cube.co[slot]];
    result.cp[rotation.cornerSlots[slot]] = (code / 3) | 0;
    result.co[rotation.cornerSlots[slot]] = code % 3;
  }
  for (let slot = 0; slot < 12; slot++) {
    const code = rotation.edgeMap[slot * 24 + cube.ep[slot] * 2 + cube.eo[slot]];
    result.ep[rotation.edgeSlots[slot]] = code >> 1;
    result.eo[rotation.edgeSlots[slot]] = code & 1;
  }
  return result;
}

const invertMoves = sequence => sequence.slice().reverse().map(move => ((move / 3) | 0) * 3 + 2 - move % 3);

function normalizeMoves(sequence) {
  const result = [];
  for (const move of sequence) {
    result.push(move);
    let position = result.length - 1;
    while (position > 0) {
      const face = (result[position] / 3) | 0;
      const previousFace = (result[position - 1] / 3) | 0;
      if (face === previousFace) {
        const power = (result[position] % 3 + result[position - 1] % 3 + 2) % 4;
        result.splice(position - 1, 2, ...(power ? [face * 3 + power - 1] : []));
        position = Math.min(position - 1, result.length - 1);
      } else if (face === previousFace - 3) {
        [result[position], result[position - 1]] = [result[position - 1], result[position]];
        position--;
      } else break;
    }
  }
  return result;
}

function verify(text, cube, sequence) {
  let result = cube;
  for (const move of sequence) result = multiply(result, moves[move]);
  return isSolved(result) && applyFacelets(text, sequence) === solvedText;
}

function testModel() {
  const identity = identityCube();
  for (let move = 0; move < 18; move++) {
    if (cubeText(moves[move]) !== applyFacelets(solvedText, [move])) throw new Error('Independent move models disagree');
  }
  const sequence = [3, 7, 0, 17, 13, 8, 10, 5, 2, 15, 6];
  let cube = identity;
  for (const move of sequence) cube = multiply(cube, moves[move]);
  for (const rotation of rotations) {
    const turned = rotateCube(cube, rotation);
    let replay = identity;
    for (const move of sequence) replay = multiply(replay, moves[rotation.faceMap[(move / 3) | 0] * 3 + move % 3]);
    if (cubeText(turned) !== cubeText(replay)) throw new Error('Cubie rotation disagrees with conjugation');
    const solution = invertMoves(sequence.map(move => rotation.faceMap[(move / 3) | 0] * 3 + move % 3));
    const originalSolution = solution.map(move => rotation.undoFaces[(move / 3) | 0] * 3 + move % 3);
    if (!verify(cubeText(cube), cube, originalSolution)) throw new Error('Rotation round trip failed');
    if (!isSolved(multiply(turned, inverseCube(turned)))) throw new Error('Inverse failed');
  }
}

const factorial = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

function permutationRank(permutation, size = permutation.length, offset = 0) {
  let rank = 0;
  for (let index = 0; index < size - 1; index++) {
    let smaller = 0;
    for (let next = index + 1; next < size; next++) if (permutation[next + offset] < permutation[index + offset]) smaller++;
    rank = rank * (size - index) + smaller;
  }
  return rank;
}

function permutationFromRank(rank, size) {
  const available = Array.from({ length: size }, (_, index) => index);
  const output = new Uint8Array(size);
  for (let slot = 0; slot < size; slot++) {
    const divisor = factorial[size - slot - 1];
    const choice = (rank / divisor) | 0;
    rank %= divisor;
    output[slot] = available.splice(choice, 1)[0];
  }
  return output;
}

function twistCoordinate(orientations) {
  let coordinate = 0;
  for (let slot = 0; slot < 7; slot++) coordinate = coordinate * 3 + orientations[slot];
  return coordinate;
}

function flipCoordinate(orientations) {
  let coordinate = 0;
  for (let slot = 0; slot < 11; slot++) coordinate = coordinate * 2 + orientations[slot];
  return coordinate;
}

const sliceIndex = new Int16Array(4096).fill(-1);
const sliceMasks = [];
for (let mask = 4095; mask >= 0; mask--) {
  let population = 0;
  for (let bits = mask; bits; bits &= bits - 1) population++;
  if (population === 4) {
    sliceIndex[mask] = sliceMasks.length;
    sliceMasks.push(mask);
  }
}

function sliceCoordinate(edges) {
  let mask = 0;
  for (let slot = 0; slot < 12; slot++) if (edges[slot] >= 8) mask |= 1 << slot;
  return sliceIndex[mask];
}

const phase2Moves = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];
const moveFaces = Uint8Array.from({ length: 18 }, (_, move) => (move / 3) | 0);
const phase2Faces = phase2Moves.map(move => moveFaces[move]);
let twistMove, flipMove, sliceMove, cornerMove, edgeMove, middleMove, allCornerMove, goalCornerPrune;
let twistPrune, flipPrune, slicePrune, cornerPrune, edgePrune, middlePrune;
let twistSlicePrune, flipSlicePrune, cornerMiddlePrune, edgeMiddlePrune;
let symmetryClass, symmetryFrame, symmetryTwist, subgroupPrune;
let cornerClass, cornerFrame;
const subgroupRadius = 8;

function pruningTable(first, firstSize, width, second = null, secondSize = 1) {
  const size = firstSize * secondSize;
  const depths = new Uint8Array(size).fill(255);
  const queue = new Uint32Array(size);
  let head = 0;
  let tail = 1;
  depths[0] = 0;
  while (head < tail) {
    const coordinate = queue[head++];
    const firstBase = ((coordinate / secondSize) | 0) * width;
    const secondBase = (coordinate % secondSize) * width;
    const depth = depths[coordinate] + 1;
    for (let move = 0; move < width; move++) {
      const next = first[firstBase + move] * secondSize + (second ? second[secondBase + move] : 0);
      if (depths[next] !== 255) continue;
      depths[next] = depth;
      queue[tail++] = next;
    }
  }
  return depths;
}

function initTables() {
  twistMove = new Uint16Array(2187 * 18);
  flipMove = new Uint16Array(2048 * 18);
  sliceMove = new Uint16Array(495 * 18);
  cornerMove = new Uint16Array(40320 * 10);
  allCornerMove = new Uint16Array(40320 * 18);
  edgeMove = new Uint16Array(40320 * 10);
  middleMove = new Uint8Array(24 * 10);
  const orientations = new Uint8Array(12);
  const next = new Uint8Array(12);
  for (let coordinate = 0; coordinate < 2187; coordinate++) {
    let remainder = coordinate;
    let sum = 0;
    for (let slot = 6; slot >= 0; slot--) {
      orientations[slot] = remainder % 3;
      sum += orientations[slot];
      remainder = (remainder / 3) | 0;
    }
    orientations[7] = (3 - sum % 3) % 3;
    for (let move = 0; move < 18; move++) {
      for (let slot = 0; slot < 8; slot++) next[slot] = (orientations[moves[move].cp[slot]] + moves[move].co[slot]) % 3;
      twistMove[coordinate * 18 + move] = twistCoordinate(next);
    }
  }
  for (let coordinate = 0; coordinate < 2048; coordinate++) {
    let remainder = coordinate;
    let parity = 0;
    for (let slot = 10; slot >= 0; slot--) {
      orientations[slot] = remainder & 1;
      parity ^= orientations[slot];
      remainder >>= 1;
    }
    orientations[11] = parity;
    for (let move = 0; move < 18; move++) {
      for (let slot = 0; slot < 12; slot++) next[slot] = orientations[moves[move].ep[slot]] ^ moves[move].eo[slot];
      flipMove[coordinate * 18 + move] = flipCoordinate(next);
    }
  }
  for (let coordinate = 0; coordinate < 495; coordinate++) {
    for (let move = 0; move < 18; move++) {
      let mask = 0;
      for (let slot = 0; slot < 12; slot++) if (sliceMasks[coordinate] & (1 << moves[move].ep[slot])) mask |= 1 << slot;
      sliceMove[coordinate * 18 + move] = sliceIndex[mask];
    }
  }
  for (let coordinate = 0; coordinate < 40320; coordinate++) {
    const permutation = permutationFromRank(coordinate, 8);
    for (let move = 0; move < 18; move++) {
      for (let slot = 0; slot < 8; slot++) next[slot] = permutation[moves[move].cp[slot]];
      allCornerMove[coordinate * 18 + move] = permutationRank(next, 8);
    }
    for (let index = 0; index < 10; index++) {
      const turn = moves[phase2Moves[index]];
      for (let slot = 0; slot < 8; slot++) next[slot] = permutation[turn.cp[slot]];
      cornerMove[coordinate * 10 + index] = permutationRank(next, 8);
      for (let slot = 0; slot < 8; slot++) next[slot] = permutation[turn.ep[slot]];
      edgeMove[coordinate * 10 + index] = permutationRank(next, 8);
    }
  }
  for (let coordinate = 0; coordinate < 24; coordinate++) {
    const permutation = permutationFromRank(coordinate, 4);
    for (let index = 0; index < 10; index++) {
      for (let slot = 0; slot < 4; slot++) next[slot] = permutation[moves[phase2Moves[index]].ep[slot + 8] - 8];
      middleMove[coordinate * 10 + index] = permutationRank(next, 4);
    }
  }
  twistPrune = pruningTable(twistMove, 2187, 18);
  flipPrune = pruningTable(flipMove, 2048, 18);
  slicePrune = pruningTable(sliceMove, 495, 18);
  cornerPrune = pruningTable(cornerMove, 40320, 10);
  edgePrune = pruningTable(edgeMove, 40320, 10);
  middlePrune = pruningTable(middleMove, 24, 10);
  twistSlicePrune = pruningTable(twistMove, 2187, 18, sliceMove, 495);
  flipSlicePrune = pruningTable(flipMove, 2048, 18, sliceMove, 495);
  cornerMiddlePrune = pruningTable(cornerMove, 40320, 10, middleMove, 24);
  edgeMiddlePrune = pruningTable(edgeMove, 40320, 10, middleMove, 24);
  initSymmetryPruning();
}


function initSymmetryPruning() {
  const symmetries = [];
  for (let swap = 0; swap < 2; swap++) {
    for (const horizontalSign of [1, -1]) {
      for (const verticalSign of [1, -1]) {
        for (const depthSign of [1, -1]) {
          symmetries.push(makeRotation(vector => [horizontalSign * vector[swap ? 2 : 0], verticalSign * vector[1], depthSign * vector[swap ? 0 : 2]]));
        }
      }
    }
  }
  symmetryTwist = new Uint16Array(2187 * 16);
  const flipSymmetry = new Uint16Array(2048 * 16);
  const sliceSymmetry = new Uint16Array(495 * 16);
  const flipCorrection = new Uint16Array(495 * 16);
  for (let coordinate = 0; coordinate < 2187; coordinate++) {
    const cube = identityCube();
    let remainder = coordinate;
    let sum = 0;
    for (let slot = 6; slot >= 0; slot--) {
      cube.co[slot] = remainder % 3;
      sum += cube.co[slot];
      remainder = (remainder / 3) | 0;
    }
    cube.co[7] = (3 - sum % 3) % 3;
    for (let frame = 0; frame < 16; frame++) symmetryTwist[coordinate * 16 + frame] = twistCoordinate(rotateCube(cube, symmetries[frame]).co);
  }
  initCornerSymmetry(symmetries);
  for (let coordinate = 0; coordinate < 2048; coordinate++) {
    const orientations = new Uint8Array(12);
    let remainder = coordinate;
    let parity = 0;
    for (let slot = 10; slot >= 0; slot--) {
      orientations[slot] = remainder & 1;
      parity ^= orientations[slot];
      remainder >>= 1;
    }
    orientations[11] = parity;
    for (let frame = 0; frame < 16; frame++) {
      const result = new Uint8Array(12);
      for (let slot = 0; slot < 12; slot++) result[symmetries[frame].edgeSlots[slot]] = orientations[slot];
      flipSymmetry[coordinate * 16 + frame] = flipCoordinate(result);
    }
  }
  for (let coordinate = 0; coordinate < 495; coordinate++) {
    const cube = identityCube();
    let ordinary = 0;
    let middle = 8;
    for (let slot = 0; slot < 12; slot++) cube.ep[slot] = sliceMasks[coordinate] & (1 << slot) ? middle++ : ordinary++;
    for (let frame = 0; frame < 16; frame++) {
      const result = rotateCube(cube, symmetries[frame]);
      sliceSymmetry[coordinate * 16 + frame] = sliceCoordinate(result.ep);
      flipCorrection[coordinate * 16 + frame] = flipCoordinate(result.eo);
    }
  }
  const rawSize = 2048 * 495;
  symmetryClass = new Uint32Array(rawSize).fill(0xffffffff);
  symmetryFrame = new Uint8Array(rawSize);
  const representatives = [];
  const stabilizers = [];
  for (let raw = 0; raw < rawSize; raw++) {
    if (symmetryClass[raw] !== 0xffffffff) continue;
    const flip = (raw / 495) | 0;
    const slice = raw % 495;
    const orbit = [];
    let stabilizer = 0;
    for (let frame = 0; frame < 16; frame++) {
      const changed = (flipSymmetry[flip * 16 + frame] ^ flipCorrection[slice * 16 + frame]) * 495 + sliceSymmetry[slice * 16 + frame];
      orbit.push(changed);
      if (changed === raw) stabilizer |= 1 << frame;
    }
    const classIndex = representatives.length;
    representatives.push(raw);
    stabilizers.push(stabilizer);
    for (const changed of orbit) {
      if (symmetryClass[changed] !== 0xffffffff) continue;
      symmetryClass[changed] = classIndex;
      const changedFlip = (changed / 495) | 0;
      const changedSlice = changed % 495;
      for (let frame = 0; frame < 16; frame++) {
        const back = (flipSymmetry[changedFlip * 16 + frame] ^ flipCorrection[changedSlice * 16 + frame]) * 495 + sliceSymmetry[changedSlice * 16 + frame];
        if (back === raw) {
          symmetryFrame[changed] = frame;
          break;
        }
      }
    }
  }
  const classMove = new Uint32Array(representatives.length * 18);
  const frameMove = new Uint8Array(representatives.length * 18);
  for (let classIndex = 0; classIndex < representatives.length; classIndex++) {
    const raw = representatives[classIndex];
    const flip = (raw / 495) | 0;
    const slice = raw % 495;
    for (let move = 0; move < 18; move++) {
      const next = flipMove[flip * 18 + move] * 495 + sliceMove[slice * 18 + move];
      classMove[classIndex * 18 + move] = symmetryClass[next] * 2187;
      frameMove[classIndex * 18 + move] = symmetryFrame[next];
    }
  }
  subgroupPrune = new Uint8Array(representatives.length * 2187).fill(subgroupRadius + 1);
  const queue = new Uint32Array(16000000);
  let head = 0;
  let tail = 1;
  subgroupPrune[0] = 0;
  for (let depth = 1; depth <= subgroupRadius; depth++) {
    const end = tail;
    while (head < end) {
      const coordinate = queue[head++];
      const classIndex = (coordinate / 2187) | 0;
      const twist = coordinate % 2187;
      const classBase = classIndex * 18;
      const twistBase = twist * 18;
      for (let move = 0; move < 18; move++) {
        const nextClassBase = classMove[classBase + move];
        const nextTwist = symmetryTwist[twistMove[twistBase + move] * 16 + frameMove[classBase + move]];
        const next = nextClassBase + nextTwist;
        if (subgroupPrune[next] <= depth) continue;
        const mask = stabilizers[(nextClassBase / 2187) | 0];
        for (let frame = 0; frame < 16; frame++) {
          if (!(mask & (1 << frame))) continue;
          const equivalent = nextClassBase + symmetryTwist[nextTwist * 16 + frame];
          if (subgroupPrune[equivalent] <= depth) continue;
          subgroupPrune[equivalent] = depth;
          if (depth < subgroupRadius) {
            if (tail === queue.length) throw new Error('Pruning frontier overflow');
            queue[tail++] = equivalent;
          }
        }
      }
    }
  }
}

function subgroupDepth(twist, flip, slice) {
  const raw = flip * 495 + slice;
  return subgroupPrune[symmetryClass[raw] * 2187 + symmetryTwist[twist * 16 + symmetryFrame[raw]]];
}

function initCornerSymmetry(symmetries) {
  cornerClass = new Uint16Array(40320).fill(65535);
  cornerFrame = new Uint8Array(40320);
  const transformed = new Uint16Array(40320 * 16);
  for (let coordinate = 0; coordinate < 40320; coordinate++) {
    const cube = identityCube();
    cube.cp.set(permutationFromRank(coordinate, 8));
    for (let frame = 0; frame < 16; frame++) transformed[coordinate * 16 + frame] = permutationRank(rotateCube(cube, symmetries[frame]).cp);
  }
  const representatives = [];
  const stabilizers = [];
  for (let coordinate = 0; coordinate < 40320; coordinate++) {
    if (cornerClass[coordinate] !== 65535) continue;
    const classIndex = representatives.length;
    let mask = 0;
    representatives.push(coordinate);
    for (let frame = 0; frame < 16; frame++) {
      const changed = transformed[coordinate * 16 + frame];
      if (changed === coordinate) mask |= 1 << frame;
      if (cornerClass[changed] !== 65535) continue;
      cornerClass[changed] = classIndex;
      for (let undo = 0; undo < 16; undo++) {
        if (transformed[changed * 16 + undo] === coordinate) {
          cornerFrame[changed] = undo;
          break;
        }
      }
    }
    stabilizers.push(mask);
  }
  const classMove = new Uint32Array(representatives.length * 18);
  const frameMove = new Uint8Array(representatives.length * 18);
  for (let classIndex = 0; classIndex < representatives.length; classIndex++) {
    for (let move = 0; move < 18; move++) {
      const next = allCornerMove[representatives[classIndex] * 18 + move];
      classMove[classIndex * 18 + move] = cornerClass[next] * 2187;
      frameMove[classIndex * 18 + move] = cornerFrame[next];
    }
  }
  goalCornerPrune = new Uint8Array(representatives.length * 2187).fill(255);
  const queue = new Uint32Array(goalCornerPrune.length);
  let head = 0;
  let tail = 1;
  goalCornerPrune[0] = 0;
  while (head < tail) {
    const coordinate = queue[head++];
    const classBase = ((coordinate / 2187) | 0) * 18;
    const twistBase = (coordinate % 2187) * 18;
    const nextDepth = goalCornerPrune[coordinate] + 1;
    for (let move = 0; move < 18; move++) {
      const targetBase = classMove[classBase + move];
      const twist = symmetryTwist[twistMove[twistBase + move] * 16 + frameMove[classBase + move]];
      if (goalCornerPrune[targetBase + twist] <= nextDepth) continue;
      const mask = stabilizers[(targetBase / 2187) | 0];
      for (let frame = 0; frame < 16; frame++) {
        if (!(mask & (1 << frame))) continue;
        const next = targetBase + symmetryTwist[twist * 16 + frame];
        if (goalCornerPrune[next] <= nextDepth) continue;
        goalCornerPrune[next] = nextDepth;
        queue[tail++] = next;
      }
    }
  }
}

function cornerDepth(corner, twist) {
  return goalCornerPrune[cornerClass[corner] * 2187 + symmetryTwist[twist * 16 + cornerFrame[corner]]];
}

let kernel = null;
let activeSearch = null;

function initKernel() {
  const tables = { twistMove, flipMove, sliceMove, allCornerMove, twistSlicePrune, flipSlicePrune, subgroupPrune, symmetryClass, symmetryFrame, symmetryTwist, cornerClass, cornerFrame, goalCornerPrune };
  const offsets = {};
  let bytes = 0;
  for (const [name, table] of Object.entries(tables)) {
    bytes = (bytes + 3) & ~3;
    offsets[name] = bytes;
    bytes += table.byteLength;
  }
  const pathOffset = (bytes + 3) & ~3;
  const pages = Math.ceil((pathOffset + 64) / 65536);
  const memory = new WebAssembly.Memory({ initial: pages });
  const copied = {};
  for (const [name, table] of Object.entries(tables)) {
    copied[name] = new table.constructor(memory.buffer, offsets[name], table.length);
    copied[name].set(table);
  }
  const unsigned = value => {
    const output = [];
    do {
      const byte = value & 127;
      value >>>= 7;
      output.push(byte | (value ? 128 : 0));
    } while (value);
    return output;
  };
  const signed = value => {
    const output = [];
    for (;;) {
      const byte = value & 127;
      value >>= 7;
      const done = (value === 0 && !(byte & 64)) || (value === -1 && (byte & 64));
      output.push(byte | (done ? 0 : 128));
      if (done) return output;
    }
  };
  const nameBytes = name => [name.length, ...Array.from(name, character => character.charCodeAt(0))];
  const section = (kind, content) => [kind, ...unsigned(content.length), ...content];
  const constant = value => [0x41, ...signed(value)];
  const local = index => [0x20, index];
  const set = (index, value) => [...value, 0x21, index];
  const global = index => [0x23, index];
  const globalSet = (index, value) => [...value, 0x24, index];
  const operation = (opcode, left, right) => [...left, ...right, opcode];
  const add = (left, right) => operation(0x6a, left, right);
  const subtract = (left, right) => operation(0x6b, left, right);
  const times = (left, right) => operation(0x6c, left, right);
  const equal = (left, right) => operation(0x46, left, right);
  const greater = (left, right) => operation(0x4b, left, right);
  const either = (left, right) => operation(0x72, left, right);
  const both = (left, right) => operation(0x71, left, right);
  const when = (condition, body) => [...condition, 0x04, 0x40, ...body, 0x0b];
  const returnZero = [...constant(0), 0x0f];
  const load = (name, index) => {
    const width = tables[name].BYTES_PER_ELEMENT;
    const address = add(constant(offsets[name]), width === 1 ? index : times(index, constant(width)));
    return [...address, width === 1 ? 0x2d : width === 2 ? 0x2f : 0x28, width === 1 ? 0 : width === 2 ? 1 : 2, 0];
  };
  const next = (name, base, target) => set(target, load(name, add(local(base), local(14))));
  const heuristic = (name, first, width, second) => load(name, add(times(local(first), constant(width)), local(second)));
  const skip = condition => when(condition, [0x0c, 1]);
  const subgroupCheck = [
    ...set(19, add(times(local(17), constant(495)), local(15))),
    ...set(20, add(times(load('symmetryClass', local(19)), constant(2187)), load('symmetryTwist', add(times(local(16), constant(16)), load('symmetryFrame', local(19)))))),
    ...when(greater(load('subgroupPrune', local(20)), local(10)), [0x0c, 2])
  ];
  const cornerCheck = [
    ...set(18, load('allCornerMove', add(times(local(3), constant(18)), local(14)))),
    ...set(20, add(times(load('cornerClass', local(18)), constant(2187)), load('symmetryTwist', add(times(local(16), constant(16)), load('cornerFrame', local(18)))))),
    ...skip(greater(load('goalCornerPrune', local(20)), subtract(subtract(global(2), local(6)), constant(1))))
  ];
  const body = [
    ...when(either(greater(global(0), global(1)), greater(local(6), global(2))), returnZero),
    ...when(equal(local(4), constant(0)), [
      ...when(equal(either(either(local(0), local(1)), local(2)), constant(0)), [...local(5), 0x10, 0, 0x0f]),
      ...returnZero
    ]),
    ...when(both(equal(either(either(local(0), local(1)), local(2)), constant(0)), operation(0x49, local(4), constant(5))), returnZero),
    ...set(7, times(local(0), constant(18))),
    ...set(8, times(local(1), constant(18))),
    ...set(9, times(local(2), constant(18))),
    ...set(10, subtract(local(4), constant(1))),
    ...set(11, constant(0)),
    0x03, 0x40,
      ...set(12, operation(0x70, add(local(11), global(3)), constant(6))),
      ...when(equal(either(equal(local(12), local(5)), equal(local(12), subtract(local(5), constant(3)))), constant(0)), [
        ...set(13, constant(0)),
        0x03, 0x40,
          0x02, 0x40,
            ...globalSet(0, add(global(0), constant(1))),
            ...when(greater(global(0), global(1)), returnZero),
          ...set(14, add(times(local(12), constant(3)), local(13))),
          ...when(equal(local(6), constant(0)), [
            ...set(14, [...add(constant(pathOffset + 32), add(times(local(11), constant(3)), local(13))), 0x2d, 0, 0]),
            ...set(12, operation(0x6e, local(14), constant(3)))
          ]),
            ...next('sliceMove', 9, 15),
            ...next('twistMove', 7, 16),
            ...skip(greater(heuristic('twistSlicePrune', 16, 495, 15), local(10))),
            ...next('flipMove', 8, 17),
            ...skip(greater(heuristic('flipSlicePrune', 17, 495, 15), local(10))),
            ...when(operation(0x4d, local(10), constant(subgroupRadius)), subgroupCheck),
            ...cornerCheck,
            ...add(constant(pathOffset), local(6)), ...local(14), 0x3a, 0, 0,
            ...when([...local(16), ...local(17), ...local(15), ...local(18), ...local(10), ...local(12), ...add(local(6), constant(1)), 0x10, 1], [...constant(1), 0x0f]),
            ...when(greater(global(0), global(1)), returnZero),
          0x0b,
          ...set(13, add(local(13), constant(1))),
          ...operation(0x49, local(13), constant(3)), 0x0d, 0,
        0x0b
      ]),
      ...set(11, add(local(11), constant(1))),
      ...operation(0x49, local(11), constant(6)), 0x0d, 0,
    0x0b,
    ...constant(0), 0x0b
  ];
  const functionBody = [1, 14, 0x7f, ...body];
  const binary = new Uint8Array([
    0, 97, 115, 109, 1, 0, 0, 0,
    ...section(1, [2, 0x60, 1, 0x7f, 1, 0x7f, 0x60, 7, ...new Array(7).fill(0x7f), 1, 0x7f]),
    ...section(2, [2, ...nameBytes('env'), ...nameBytes('finish'), 0, 0, ...nameBytes('env'), ...nameBytes('memory'), 2, 0, ...unsigned(pages)]),
    ...section(3, [1, 1]),
    ...section(6, [4, ...Array.from({ length: 4 }, () => [0x7f, 1, 0x41, 0, 0x0b]).flat()]),
    ...section(7, [5, ...nameBytes('search'), 0, 1, ...['nodes', 'budget', 'total', 'order'].flatMap((name, index) => [...nameBytes(name), 3, index])]),
    ...section(10, [1, ...unsigned(functionBody.length), ...functionBody])
  ]);
  const instance = new WebAssembly.Instance(new WebAssembly.Module(binary), { env: { memory, finish: lastFace => {
    activeSearch.nodes = kernel.nodes.value;
    activeSearch.validDepth = 0;
    const result = activeSearch.finish(lastFace);
    kernel.nodes.value = activeSearch.nodes;
    kernel.total.value = activeSearch.total;
    return result ? 1 : 0;
  } } });
  kernel = { ...instance.exports, path: new Uint8Array(memory.buffer, pathOffset, 32), rootOrder: new Uint8Array(memory.buffer, pathOffset + 32, 18) };
  ({ twistMove, flipMove, sliceMove, allCornerMove, twistSlicePrune, flipSlicePrune, subgroupPrune, symmetryClass, symmetryFrame, symmetryTwist, cornerClass, cornerFrame, goalCornerPrune } = copied);
}

class Search {
  constructor(cube, total, budget, first, order, maxPhase1 = 12, minPhase1 = 0) {
    this.cube = cube;
    this.total = total;
    this.budget = budget;
    this.first = first;
    this.nodes = 0;
    this.result = null;
    this.path = kernel ? kernel.path : new Uint8Array(32);
    this.depth1 = 0;
    this.maxPhase1 = maxPhase1;
    this.minPhase1 = minPhase1;
    this.validDepth = 0;
    this.corners = Array.from({ length: 19 }, () => new Uint8Array(8));
    this.edges = Array.from({ length: 19 }, () => new Uint8Array(12));
    this.corners[0].set(cube.cp);
    this.edges[0].set(cube.ep);
    this.faceOrder = Array.from({ length: 6 }, (_, face) => (face + order) % 6);
    this.rootOrder = this.faceOrder.flatMap(face => [face * 3, face * 3 + 1, face * 3 + 2]);
    this.debugDepths = [];
    this.arrivals = 0;
    this.phase2Nodes = 0;
  }

  phase2(corners, edges, middle, remaining, lastFace, depth) {
    if ((corners | edges | middle) === 0) {
      this.result = Array.from(this.path.subarray(0, depth));
      this.total = depth - 1;
      return true;
    }
    if (remaining === 0) return false;
    const cornerBase = corners * 10;
    const edgeBase = edges * 10;
    const middleBase = middle * 10;
    const nextRemaining = remaining - 1;
    for (let index = 0; index < 10; index++) {
      const face = phase2Faces[index];
      if (face === lastFace || face === lastFace - 3) continue;
      if (++this.nodes > this.budget) return false;
      const nextMiddle = middleMove[middleBase + index];
      const nextCorner = cornerMove[cornerBase + index];
      if (cornerMiddlePrune[nextCorner * 24 + nextMiddle] > nextRemaining) continue;
      const nextEdge = edgeMove[edgeBase + index];
      if (edgeMiddlePrune[nextEdge * 24 + nextMiddle] > nextRemaining) continue;
      this.path[depth] = phase2Moves[index];
      if (this.phase2(nextCorner, nextEdge, nextMiddle, nextRemaining, face, depth + 1)) return true;
      if (this.nodes > this.budget) return false;
    }
    return false;
  }

  finish(lastFace) {
    this.arrivals++;
    if (this.depth1 && (lastFace === 0 || lastFace === 3 || this.path[this.depth1 - 1] % 3 === 1)) return false;
    for (let depth = this.validDepth; depth < this.depth1; depth++) {
      const turn = moves[this.path[depth]];
      for (let slot = 0; slot < 8; slot++) this.corners[depth + 1][slot] = this.corners[depth][turn.cp[slot]];
      for (let slot = 0; slot < 12; slot++) this.edges[depth + 1][slot] = this.edges[depth][turn.ep[slot]];
    }
    this.validDepth = this.depth1;
    const corners = permutationRank(this.corners[this.depth1], 8);
    const middle = permutationRank(this.edges[this.depth1], 4, 8);
    let lower = cornerMiddlePrune[corners * 24 + middle];
    const upper = Math.min(18, this.total - this.depth1);
    if (lower > upper) return false;
    const edges = permutationRank(this.edges[this.depth1], 8);
    lower = Math.max(lower, edgeMiddlePrune[edges * 24 + middle]);
    for (let depth2 = lower; depth2 <= upper; depth2++) {
      const before = this.nodes;
      const found = this.phase2(corners, edges, middle, depth2, lastFace, this.depth1);
      this.phase2Nodes += this.nodes - before;
      if (found) return this.first;
      if (this.nodes > this.budget) return false;
    }
    return false;
  }

  phase1(twist, flip, slice, corner, remaining, lastFace, depth) {
    if (this.nodes > this.budget || depth > this.total) return false;
    if (remaining === 0) return (twist | flip | slice) === 0 && this.finish(lastFace);
    if ((twist | flip | slice) === 0 && remaining < 5) return false;
    const twistBase = twist * 18;
    const flipBase = flip * 18;
    const sliceBase = slice * 18;
    const nextRemaining = remaining - 1;
    let rootIndex = 0;
    for (const faceChoice of this.faceOrder) {
      if (faceChoice === lastFace || faceChoice === lastFace - 3) continue;
      for (let power = 0; power < 3; power++) {
        if (++this.nodes > this.budget) return false;
        const move = depth === 0 ? this.rootOrder[rootIndex++] : faceChoice * 3 + power;
        const face = moveFaces[move];
        const nextSlice = sliceMove[sliceBase + move];
        const nextTwist = twistMove[twistBase + move];
        if (twistSlicePrune[nextTwist * 495 + nextSlice] > nextRemaining) continue;
        const nextFlip = flipMove[flipBase + move];
        if (flipSlicePrune[nextFlip * 495 + nextSlice] > nextRemaining) continue;
        if (nextRemaining <= subgroupRadius && subgroupDepth(nextTwist, nextFlip, nextSlice) > nextRemaining) continue;
        const nextCorner = allCornerMove[corner * 18 + move];
        if (cornerDepth(nextCorner, nextTwist) > this.total - depth - 1) continue;
        this.path[depth] = move;
        if (this.validDepth > depth) this.validDepth = depth;
        if (this.phase1(nextTwist, nextFlip, nextSlice, nextCorner, nextRemaining, face, depth + 1)) return true;
        if (this.nodes > this.budget) return false;
      }
    }
    return false;
  }

  run() {
    const twist = twistCoordinate(this.cube.co);
    const flip = flipCoordinate(this.cube.eo);
    const slice = sliceCoordinate(this.cube.ep);
    const corner = permutationRank(this.cube.cp);
    if (tuning.rootSort) {
      const costs = this.rootOrder.map(move => {
        const nextTwist = twistMove[twist * 18 + move];
        return { move, cost: 2 * cornerDepth(allCornerMove[corner * 18 + move], nextTwist) + subgroupDepth(nextTwist, flipMove[flip * 18 + move], sliceMove[slice * 18 + move]) };
      });
      costs.sort((left, right) => left.cost - right.cost);
      this.rootOrder = costs.map(entry => entry.move);
    }
    const lower = Math.max(twistPrune[twist], flipPrune[flip], slicePrune[slice], twistSlicePrune[twist * 495 + slice], flipSlicePrune[flip * 495 + slice], subgroupDepth(twist, flip, slice));
    const fullBudget = this.budget;
    for (this.depth1 = Math.max(lower, this.minPhase1); this.depth1 <= Math.min(this.maxPhase1, this.total); this.depth1++) {
      const before = this.nodes;
      let found;
      if (kernel) {
        activeSearch = this;
        kernel.nodes.value = this.nodes;
        kernel.budget.value = this.budget;
        kernel.total.value = this.total;
        kernel.order.value = this.faceOrder[0];
        kernel.rootOrder.set(this.rootOrder);
        found = kernel.search(twist, flip, slice, corner, this.depth1, -1, 0);
        this.nodes = kernel.nodes.value;
        this.total = kernel.total.value;
      } else found = this.phase1(twist, flip, slice, corner, this.depth1, -1, 0);
      this.debugDepths.push({ depth: this.depth1, nodes: this.nodes - before });
      if (found) break;
      if (this.nodes > fullBudget) break;
    }
    return this.result;
  }
}

const tuning = {};
const initialBudget = 4000000;
const shorteningBudgets = [1000000, 2000000];
const premoveBudget = 150000;
const doublePremoveBudget = 24000;
const fallbackBudget = 20000000;

function testKernel() {
  const compiled = kernel;
  let cube = identityCube();
  for (const move of [3, 0, 7, 11, 14, 17]) cube = multiply(cube, moves[move]);
  for (const order of [0, 3]) {
    kernel = null;
    const reference = new Search(cube, 18, 1800, false, order);
    const expected = reference.run();
    kernel = compiled;
    const accelerated = new Search(cube, 18, 1800, false, order);
    const actual = accelerated.run();
    if (JSON.stringify(actual) !== JSON.stringify(expected) || reference.nodes !== accelerated.nodes || reference.total !== accelerated.total) throw new Error('Search kernel disagrees with JavaScript');
  }
}


function solve(text, cube) {
  if (isSolved(cube)) return [];
  const views = [];
  const inverse = inverseCube(cube);
  for (let inverted = 0; inverted < 2; inverted++) {
    for (const rotation of rotations) views.push({ cube: rotateCube(inverted ? inverse : cube, rotation), rotation, inverted });
  }
  let best = null;
  const accept = (candidate, view) => {
    if (candidate === null) return;
    const turnedSequence = view.premoves === undefined ? candidate : candidate.concat(view.premoves);
    let sequence = turnedSequence.map(move => view.rotation.undoFaces[moveFaces[move]] * 3 + move % 3);
    if (view.inverted) sequence = invertMoves(sequence);
    sequence = normalizeMoves(sequence);
    if (sequence.length <= 22 && (!best || sequence.length < best.length) && verify(text, cube, sequence)) best = sequence;
  };
  const attempt = (search, view, label) => {
    accept(search.run(), view);
    return search.nodes;
  };
  let remaining = initialBudget;
  for (let total = 16; total <= 22 && !best && remaining > 0; total++) {
    for (let depth = 0; depth <= (tuning.initialDepth ?? 14) && remaining > 0 && !best; depth++) {
      for (let index = 0; index < views.length && remaining > 0; index++) {
        const search = new Search(views[index].cube, total, remaining, true, 0, depth, depth);
        remaining -= attempt(search, views[index], `initial-${total}-depth${depth}-view${index}`);
      }
    }
  }
  for (let pass = 0; pass < shorteningBudgets.length; pass++) {
    for (let index = 0; index < views.length; index++) {
      const view = views[(index + pass * 3) % views.length];
      const search = new Search(view.cube, best ? best.length - 1 : 22, shorteningBudgets[pass], false, pass * 3, tuning.maxDepth ?? 14, tuning.minDepth?.[pass] ?? 0);
      attempt(search, view, `shorten-${pass}-view${(index + pass * 3) % views.length}`);
    }
  }
  for (const order of tuning.premoveOrders ?? [0]) {
  for (const premove of [3, 6, 12, 15]) {
    for (const base of views) {
      const view = { ...base, cube: multiply(moves[premove], base.cube), premoves: [premove] };
      const search = new Search(view.cube, best ? best.length - (tuning.premoveMargin ?? 1) : 22, premoveBudget, false, order, tuning.premoveDepth?.[1] ?? 12, tuning.premoveDepth?.[0] ?? 0);
      attempt(search, view, `premove-${premove}-view${views.indexOf(base)}-order${order}`);
    }
  }
  }
  for (const order of tuning.doubleOrders ?? [0]) {
  for (const first of [3, 5, 6, 8, 12, 14, 15, 17]) {
    for (let second = 0; second < 18; second++) {
      if (moveFaces[first] === moveFaces[second] || moveFaces[second] === moveFaces[first] - 3) continue;
      const prefix = multiply(moves[first], moves[second]);
      for (const base of views) {
        if (tuning.stopAt && best && best.length <= tuning.stopAt) break;
        const view = { ...base, cube: multiply(prefix, base.cube), premoves: [first, second] };
        const budget = tuning.hardDouble && (!best || best.length > 18) ? tuning.hardDouble : doublePremoveBudget;
        const search = new Search(view.cube, tuning.doubleTotal ?? (best ? best.length - (tuning.doubleMargin ?? 2) : 21), budget, tuning.doubleFirst ?? true, order, tuning.doubleDepth?.[1] ?? 12, tuning.doubleDepth?.[0] ?? 0);
        attempt(search, view, `double-${first}-${second}-view${views.indexOf(base)}-order${order}`);
      }
    }
  }
  }
  if (tuning.triple) {
    for (const first of [3, 6, 12, 15]) {
      for (let second = 0; second < 18; second++) {
        if (moveFaces[first] === moveFaces[second] || moveFaces[second] === moveFaces[first] - 3) continue;
        const pair = multiply(moves[first], moves[second]);
        for (let third = 0; third < 18; third++) {
          if (moveFaces[second] === moveFaces[third] || moveFaces[third] === moveFaces[second] - 3) continue;
          const prefix = multiply(pair, moves[third]);
          for (const base of views) {
            if (best && best.length <= (tuning.tripleTarget ?? 16)) break;
            const view = { ...base, cube: multiply(prefix, base.cube), premoves: [first, second, third] };
            const total = (tuning.tripleTarget ?? 16) - 3;
            const search = new Search(view.cube, total, tuning.triple, true, 0, tuning.tripleDepth?.[1] ?? total, tuning.tripleDepth?.[0] ?? 12);
            attempt(search, view, `triple-${first}-${second}-${third}-view${views.indexOf(base)}`);
          }
        }
      }
    }
  }
  if (!best) {
    for (let rescueAttempt = 0; !best; rescueAttempt++) {
      const view = views[rescueAttempt % 6];
      const search = new Search(view.cube, 22, fallbackBudget * (1 + ((rescueAttempt / 6) | 0)), true, 0);
      attempt(search, view, `rescue-view${rescueAttempt % 6}`);
    }
  }
  if (!verify(text, cube, best)) throw new Error('Solution failed dual verification');
  return best;
}

function main() {
  testModel();
  initTables();
  initKernel();
  testKernel();
  const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  for (let index = 1; index <= 10; index++) {
    const id = 'i' + String(index).padStart(3, '0');
    const text = readFileSync(join(input, id, 'cube.txt'), 'utf8').trim();
    const cube = parseCube(text);
    const sequence = solve(text, cube);
    const answer = sequence.map(move => faces[moveFaces[move]] + ['', '2', "'"][move % 3]).join(' ') + '\n';
    mkdirSync(join(output, id), { recursive: true });
    writeFileSync(join(output, id, 'solution.txt'), answer);
  }
}

main();
