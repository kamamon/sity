import { serviceCoverage } from './simulation.mjs'
import { RESOURCES, SIZE, cityHall, citySize } from './scenarios.mjs'

const HALF_WIDTH = 23
const HALF_HEIGHT = 11.5
const TILE_WIDTH = HALF_WIDTH * 2
const TILE_HEIGHT = HALF_HEIGHT * 2
const TARGET_SCALE = 64 / TILE_WIDTH

const GRASS = ['#a9bd91', '#adbf96', '#a6ba8d', '#b1c39b', '#a4b88b', '#b4c69c']
const WATER = ['#6da9aa', '#72acad', '#70abad', '#75b0af', '#6da6a6', '#76adae']
const LAND_OVERVIEW = { rock: '#a3a28a', beach: '#d7ca9e', field: '#b3ab78', woods: '#8ea789' }
const LANDSCAPES = {
  harbor: {
    grass: ['#abc197', '#a7bc93', '#a3b894', '#b2c69d'],
    water: ['#6ca2a9', '#68a0a7', '#70a8ad', '#6c9fab'],
    sky: ['#e7ede5', '#dde9e2'],
  },
  mining: {
    grass: ['#b1b18e', '#b8b99a', '#adad8e', '#b5b494'],
    water: ['#799fa1', '#79a3a3', '#82abaa'],
    sky: ['#eeeae0', '#e9e5d7'],
  },
  tourism: {
    grass: ['#afc39a', '#b7c5a0', '#b5c7a1', '#aec49b'],
    water: ['#72adae', '#77b4b4', '#77b0b1', '#7db9b8'],
    sky: ['#f1eee3', '#e7edda'],
  },
  farmland: {
    grass: ['#b1c48e', '#b9c991', '#aebe89', '#b6c99a'],
    water: ['#7ca7a2', '#78a59f', '#7eaaa5'],
    sky: ['#f0efdf', '#e6ead3'],
  },
  lake: {
    grass: ['#9db596', '#a4be9d', '#a9c1a4', '#9eb89e'],
    water: ['#70a3b2', '#75a8b7', '#75a7b2', '#719fab'],
    sky: ['#e7eeee', '#dce9e6'],
  },
  logistics: {
    grass: ['#aab8a0', '#a9b69d', '#b1bca6', '#a5b39b'],
    water: ['#77a5a8', '#7ba4a8', '#78a9aa'],
    sky: ['#e8ebe7', '#dfe6de'],
  },
  heritage: {
    grass: ['#b1be92', '#afb992', '#b8c49f', '#aebe94'],
    water: ['#77a9a6', '#7faba8', '#79afa9'],
    sky: ['#eeeade', '#e7e9d9'],
  },
}
const RESOURCE_BORDERS = {
  harbor: '#2e6872', ore: '#665175', scenic: '#90611d', fertile: '#667236',
  freshwater: '#3a6b86', junction: '#7e552e', heritage: '#8b5144',
}
const ROCKS = {
  rock: ['#b3ac91', '#858978', '#9e9b83'],
  ridge: ['#b9af96', '#8e8d7d', '#aa9e86'],
  ore: ['#b7a18a', '#7f766d', '#978573'],
}
const ZONE_COLORS = {
  residential: '#49a278', commercial: '#428eae', industrial: '#c08841',
  park: '#779b4d', civicpark: '#779b4d', cityhall: '#eee2b4',
  clinic: '#a45b64', transit: '#4b799b', resilience: '#7a6886',
  policestation: '#4b6c8a', daycare: '#a98048', hospital: '#a45b64',
  vocational: '#56847a', library: '#92664e', wastewater: '#477e80',
}
const PUBLIC_BUILDINGS = new Set([
  'cityhall', 'clinic', 'transit', 'resilience', 'daycare', 'hospital',
  'policestation', 'vocational', 'library', 'wastewater',
])
const PROJECT_PHASES = {
  estimate: { label: '見積もり', symbol: '見', color: '#805c45' },
  review: { label: '審査中', symbol: '審', color: '#58677d' },
  decision: { label: '決裁待ち', symbol: '決', color: '#55694d' },
  construction: { label: '工事中', symbol: '工', color: '#8a642c' },
}
const WALLS = {
  chalk: ['#f1e7cf', '#c4b9a2', '#ded1b5'],
  stone: ['#dfd8be', '#a8ad9e', '#c6c6af'],
  sand: ['#e6d4ad', '#b7a17c', '#d0bb92'],
  brick: ['#ceab93', '#aa806a', '#bd957a'],
  blue: ['#aebfc0', '#617e82', '#88a2a3'],
  teal: ['#98b1a4', '#53766c', '#719788'],
  lavender: ['#c1b9b8', '#858d96', '#a9a9b0'],
}
const ROOFS = {
  clay: ['#9b7764', '#8c6554', '#b08971'],
  green: ['#739079', '#516f5a', '#88a184'],
  grey: ['#829394', '#637579', '#a0acab'],
}

function hash(x, y, salt = 0) {
  const bits = Math.imul(x + 19, 73856093) ^ Math.imul(y + 21, 19349663) ^ Math.imul(salt + 7, 83492791)
  return ((bits ^ (bits >>> 11)) >>> 0) / 4294967296
}

function pick(values, random) {
  return values[Math.floor(random * values.length)]
}

function project(x, y, z = 0) {
  return [(x - y) * HALF_WIDTH, (x + y) * HALF_HEIGHT - z]
}

function polygon(ctx, points, fill, stroke, lineWidth = 1) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}

function flat(ctx, x, y, w, d, fill, z = 0, stroke) {
  polygon(ctx, [project(x, y, z), project(x + w, y, z), project(x + w, y + d, z), project(x, y + d, z)], fill, stroke, 0.6)
}

function line(ctx, ax, ay, bx, by, color, width = 1, z = 0) {
  ctx.beginPath()
  ctx.moveTo(...project(ax, ay, z))
  ctx.lineTo(...project(bx, by, z))
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function dot(ctx, x, y, rx, ry, fill, z = 0) {
  const [px, py] = project(x, y, z)
  ctx.beginPath()
  ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

function box(ctx, x, y, w, d, z, height, palette, hits) {
  const top = [project(x, y, z + height), project(x + w, y, z + height), project(x + w, y + d, z + height), project(x, y + d, z + height)]
  const far = project(x + w, y, z)
  const near = project(x + w, y + d, z)
  const left = project(x, y + d, z)
  const east = [top[1], far, near, top[2]]
  const south = [top[3], top[2], near, left]
  polygon(ctx, east, palette[1])
  polygon(ctx, south, palette[2])
  polygon(ctx, top, palette[0])
  if (hits) hits.push(east, south, top)
}

function windows(ctx, x, y, w, d, base, height, columns, floors, glass, density = 1) {
  for (let floor = 0; floor < floors; floor++) {
    const bottom = base + height * (floor + .29) / floors
    const top = bottom + Math.min(5.9, height * .53 / floors)
    for (let col = 0; col < columns; col++) {
      const start = (col + .26) / columns
      const end = (col + .77) / columns
      if ((floor * 3 + col * 7) % 11 < density * 11) {
        polygon(ctx, [
          project(x + w * start, y + d, top), project(x + w * end, y + d, top),
          project(x + w * end, y + d, bottom), project(x + w * start, y + d, bottom),
        ], glass[0])
      }
      if ((floor * 5 + col * 7) % 11 < density * 11) {
        polygon(ctx, [
          project(x + w, y + d * start, top), project(x + w, y + d * end, top),
          project(x + w, y + d * end, bottom), project(x + w, y + d * start, bottom),
        ], glass[1])
      }
    }
  }
}

function tree(ctx, x, y, seed, size = 1) {
  const [px, py] = project(x, y)
  const height = (7 + seed * 7) * size
  const radius = (3.3 + seed * 2.2) * size
  dot(ctx, x + .12, y, radius * 1.38, radius * .47, '#233d3226')
  ctx.fillStyle = '#807352'
  ctx.fillRect(px - .65, py - height * .72, 1.3, height * .76)
  const leaves = seed > .55 ? ['#557454', '#75915e', '#88a374'] : ['#496e5c', '#64886c', '#799779']
  dot(ctx, x, y, radius, radius * .95, leaves[0], height * .63)
  dot(ctx, x - .035, y + .01, radius * .85, radius * .78, leaves[1], height * .83)
  dot(ctx, x - .035, y + .02, radius * .56, radius * .43, leaves[2], height * 1.05)
}

function roadConnections(tiles, size, x, y) {
  const isRoad = (col, row) => col >= 0 && col < size && row >= 0 && row < size && tiles[row * size + col]?.type === 'road'
  return {
    north: isRoad(x, y - 1), south: isRoad(x, y + 1),
    west: isRoad(x - 1, y), east: isRoad(x + 1, y),
  }
}

function road(ctx, tiles, size, x, y, isBridge) {
  const { north, south, west, east } = roadConnections(tiles, size, x, y)
  const vertical = north || south
  const horizontal = west || east || !vertical
  const connections = Number(north) + Number(south) + Number(west) + Number(east)
  const curb = '#c1bfb1'
  const asphalt = hash(x, y, 2) < .5 ? '#646f69' : '#626d68'
  const fromX = west || !connections ? 0 : .2
  const toX = east || !connections ? 1 : .8
  const fromY = north ? 0 : .2
  const toY = south ? 1 : .8
  if (horizontal) flat(ctx, fromX, .13, toX - fromX, .74, curb)
  if (vertical) flat(ctx, .13, fromY, .74, toY - fromY, curb)
  if (horizontal) flat(ctx, fromX, .235, toX - fromX, .53, asphalt)
  if (vertical) flat(ctx, .235, fromY, .53, toY - fromY, asphalt)
  if (horizontal && vertical) {
    flat(ctx, .235, .235, .53, .53, asphalt)
    for (const v of [.31, .42, .53, .64]) {
      if (east) flat(ctx, .82, v, .07, .045, '#e4ddc1')
      if (south) flat(ctx, v, .82, .045, .07, '#e4ddc1')
    }
  } else if (horizontal) {
    line(ctx, .35, .5, .62, .5, '#e2d8a8', .8)
  } else {
    line(ctx, .5, .35, .5, .62, '#e2d8a8', .8)
  }
  if (isBridge) {
    const rails = '#e8debb'
    for (const side of [.14, .86]) {
      if (horizontal) {
        line(ctx, 0, side, 1, side, '#495f5d', 1.9)
        line(ctx, 0, side, 1, side, rails, 1.35, 3.5)
        for (const p of [.13, .56, .88]) {
          const [px, py] = project(p, side)
          ctx.fillStyle = rails
          ctx.fillRect(px - .6, py - 3.5, 1.2, 3.5)
        }
      } else {
        line(ctx, side, 0, side, 1, '#495f5d', 1.9)
        line(ctx, side, 0, side, 1, rails, 1.35, 3.5)
        for (const p of [.13, .56, .88]) {
          const [px, py] = project(side, p)
          ctx.fillStyle = rails
          ctx.fillRect(px - .6, py - 3.5, 1.2, 3.5)
        }
      }
    }
  }
}

function drawWater(ctx, tiles, size, x, y, saltwater) {
  const isWater = (col, row) => {
    const tile = col >= 0 && col < size && row >= 0 && row < size ? tiles[row * size + col] : null
    return !tile || tile.type === 'water' || tile.terrain === 'water'
  }
  const shore = saltwater ? '#c7d6b4' : '#bad1b1'
  if (!isWater(x - 1, y)) line(ctx, .025, 0, .025, 1, shore, 2)
  if (!isWater(x + 1, y)) line(ctx, .975, 0, .975, 1, shore, 2)
  if (!isWater(x, y - 1)) line(ctx, 0, .025, 1, .025, shore, 2)
  if (!isWater(x, y + 1)) line(ctx, 0, .975, 1, .975, shore, 2)
  const ripple = hash(x, y, 5)
  if (ripple < .64) line(ctx, .09 + ripple, .24, .28 + ripple, .24, '#c4e0d47d', .65)
  if (ripple > .24) line(ctx, .42, .62, .77, .62, '#c4e0d479', .65)
  if (saltwater && ripple >= .44 && ripple <= .7) line(ctx, .24, .75, .48, .75, '#e0ead673', .7)
}

function garden(ctx, x, y, civic) {
  flat(ctx, .05, .05, .9, .9, '#93ac76', 0, '#ced1a9')
  flat(ctx, .42, .07, .16, .86, '#d8cbb0')
  flat(ctx, .07, .42, .86, .16, '#d8cbb0')
  tree(ctx, .21, .21, hash(x, y, 11), .95)
  tree(ctx, .76, .23, hash(x, y, 12), 1.1)
  tree(ctx, .22, .73, hash(x, y, 13), .88)
  if (civic) {
    dot(ctx, .53, .54, 5, 2.5, '#dedbc1')
    dot(ctx, .53, .54, 3.65, 1.75, '#7ab3ae', .6)
    dot(ctx, .53, .54, 1.4, .95, '#e2e6cf', 2.6)
  } else {
    box(ctx, .71, .71, .13, .12, 0, 1.6, ['#ad8f68', '#896f53', '#9c7d5b'])
  }
}

function house(ctx, x, y, w, d, height, walls, roof, hits) {
  box(ctx, x, y, w, d, 0, height, walls, hits)
  windows(ctx, x, y, w, d, 0, height, 2, height >= 13 ? 2 : 1, ['#7a8c81', '#587177'])
  const frontLeft = project(x - .025, y + d + .025, height)
  const backLeft = project(x - .025, y - .025, height)
  const frontRight = project(x + w + .025, y + d + .025, height)
  const ridgeFront = project(x + w / 2, y + d + .025, height + 4.5)
  const ridgeBack = project(x + w / 2, y - .025, height + 4.5)
  const backRight = project(x + w + .025, y - .025, height)
  const front = [frontLeft, ridgeFront, frontRight]
  const right = [frontRight, ridgeFront, ridgeBack, backRight]
  const top = [frontLeft, ridgeFront, ridgeBack, backLeft]
  polygon(ctx, front, roof[1])
  polygon(ctx, right, roof[0])
  polygon(ctx, top, roof[2])
  hits.push(front, right, top)
}

function residential(ctx, seed, level, hits) {
  const wall = pick([WALLS.chalk, WALLS.stone, WALLS.sand, WALLS.brick], seed)
  flat(ctx, .09, .09, .82, .82, '#aeb9a0')
  flat(ctx, .62, .09, .12, .82, '#d4c7a5')
  if (level > 2 || (level >= 2 && seed > .55)) {
    flat(ctx, .09, .09, .72, .72, '#d1c8ad')
    const height = level * 8 + 3
    box(ctx, .16, .16, .64, .64, 0, height, wall, hits)
    windows(ctx, .16, .16, .64, .64, 1, height - 3, 3, level + 1, ['#879d94', '#6e8984'], .88)
    box(ctx, .27, .25, .22, .2, height, 3.8, WALLS.stone, hits)
    tree(ctx, .84, .88, seed, .64)
  } else {
    house(ctx, .15, .16, .45, .42, 8 + seed * 6, wall, pick(Object.values(ROOFS), seed), hits)
    if (seed < .51) {
      house(ctx, .2, .65, .35, .24, 5.3, WALLS.chalk, ROOFS.grey, hits)
    }
    tree(ctx, .78, .72, seed, .76)
  }
}

function commercial(ctx, seed, level, hits) {
  const walls = pick([WALLS.blue, WALLS.teal, WALLS.lavender, WALLS.stone], seed)
  const tower = level > 1 || seed > .81
  const height = tower ? 17 + level * 9 + seed * 11 : 13 + seed * 8
  flat(ctx, .04, .04, .92, .92, '#c2c2ab')
  if (tower) {
    box(ctx, .11, .12, .76, .72, 0, 5.8, WALLS.stone, hits)
    box(ctx, .18, .19, .61, .58, 5.8, height, walls, hits)
    windows(ctx, .18, .19, .61, .58, 6.6, height - 2.7, 3, 2 + level * 2, ['#648783', '#415f66'], .94)
    flat(ctx, .235, .24, .485, .47, '#e1ded35e', height + 5.8)
    box(ctx, .26, .29, .27, .26, height + 5.8, 4 + seed * 3, WALLS.stone, hits)
    if (seed > .43) {
      const [px, py] = project(.39, .42, height + 11)
      ctx.fillStyle = '#48645e'
      ctx.fillRect(px, py - 6, 1, 6)
    }
  } else {
    box(ctx, .11, .15, .74, .64, 0, height, walls, hits)
    windows(ctx, .11, .15, .74, .64, 0, height, 3, 2, ['#71918c', '#59777a'])
    flat(ctx, .19, .22, .57, .46, '#d6dbcc', height)
    const awning = pick(['#b7836c', '#c1a46e', '#6b9385'], seed)
    flat(ctx, .12, .79, .7, .13, awning, 4.4)
  }
}

function industrial(ctx, seed, level, hits) {
  flat(ctx, .025, .025, .95, .95, '#b0b0a0')
  flat(ctx, .62, .03, .31, .91, '#9d9e8d')
  const walls = pick([WALLS.sand, WALLS.brick, WALLS.stone], seed)
  const roof = pick([ROOFS.grey, ROOFS.clay, ROOFS.green], seed)
  const height = 6 + level * 3
  box(ctx, .09, .12, .63, .66, 0, height, walls, hits)
  windows(ctx, .09, .12, .63, .66, 0, height, 3, 1, ['#7e8879', '#616f69'])
  for (const y of [.155, .355, .555]) {
    box(ctx, .11, y, .59, .174, height, 3.4, roof, hits)
    line(ctx, .11, y + .06, .7, y + .06, '#c1c4b680', .7, height + 3.45)
  }
  if (seed > .42) {
    box(ctx, .72, .27, .115, .115, 0, 19 + level * 3, WALLS.brick, hits)
    box(ctx, .709, .259, .137, .137, 17 + level * 3, 2.7, ['#ad8a76', '#7d6d61', '#8f7566'], hits)
  } else {
    box(ctx, .76, .63, .12, .25, 0, 3.3, WALLS.blue, hits)
  }
}

function publicBuilding(ctx, type, hits) {
  flat(ctx, .045, .035, .91, .93, '#d8ccb0', 0, '#e4dabd')
  if (type === 'cityhall') {
    box(ctx, .12, .18, .76, .63, 0, 4, WALLS.stone, hits)
    box(ctx, .16, .21, .68, .49, 4, 14, WALLS.chalk, hits)
    windows(ctx, .16, .21, .68, .49, 4.7, 12.1, 4, 3, ['#6e8f86', '#526e6d'])
    box(ctx, .29, .29, .43, .32, 18, 9.4, WALLS.chalk, hits)
    windows(ctx, .29, .29, .43, .32, 18.3, 8, 3, 2, ['#6e8f86', '#526e6d'])
    box(ctx, .39, .34, .2, .18, 27.4, 4.3, WALLS.teal, hits)
    flat(ctx, .39, .68, .2, .17, '#81978b', 8)
    flat(ctx, .39, .76, .2, .095, '#d5c7a7', 2)
    const [px, py] = project(.48, .43, 31.7)
    ctx.fillStyle = '#6e7d6d'
    ctx.fillRect(px, py - 10, 1, 10)
    polygon(ctx, [[px + 1, py - 10], [px + 9, py - 9], [px + 8, py - 5], [px + 1, py - 6]], '#b78266')
    tree(ctx, .18, .86, .5, .64)
    tree(ctx, .82, .87, .8, .62)
  } else if (type === 'daycare') {
    flat(ctx, .2, .45, .61, .39, '#a6ae7f')
    house(ctx, .15, .16, .58, .35, 8.6, WALLS.sand, ROOFS.clay, hits)
    tree(ctx, .18, .73, .68, .68)
    box(ctx, .57, .62, .08, .19, 0, 4.3, WALLS.teal, hits)
    box(ctx, .54, .65, .29, .07, 3.5, 1.5, ['#ca9361', '#976d4b', '#b47d55'], hits)
  } else if (type === 'hospital') {
    box(ctx, .11, .16, .75, .68, 0, 19, WALLS.chalk, hits)
    windows(ctx, .11, .16, .75, .68, .5, 17.5, 4, 3, ['#6e8f86', '#526e6d'])
    box(ctx, .2, .23, .55, .33, 19, 9.5, WALLS.stone, hits)
    windows(ctx, .2, .23, .55, .33, 19.5, 8.4, 4, 2, ['#6e8f86', '#526e6d'])
    flat(ctx, .4, .28, .15, .23, '#b76563', 28.5)
    flat(ctx, .35, .335, .25, .12, '#b76563', 28.5)
    box(ctx, .35, .74, .26, .13, 5.6, 1.7, WALLS.blue, hits)
  } else if (type === 'policestation') {
    box(ctx, .13, .14, .72, .67, 0, 13.6, WALLS.blue, hits)
    windows(ctx, .13, .14, .72, .67, 1, 11.3, 3, 2, ['#d4ddd1', '#a3b6ad'])
    box(ctx, .18, .18, .63, .51, 13.6, 2.4, ROOFS.grey, hits)
    flat(ctx, .38, .31, .19, .16, '#d6c881', 16.1)
    box(ctx, .36, .69, .22, .16, 4.8, 2, WALLS.stone, hits)
  } else if (type === 'vocational') {
    box(ctx, .105, .15, .8, .59, 0, 12, WALLS.teal, hits)
    windows(ctx, .105, .15, .8, .59, 1, 10, 4, 2, ['#d4e1d0', '#acc5bd'])
    for (const x of [.21, .47, .73]) {
      box(ctx, x, .25, .13, .37, 12, 2.2, WALLS.blue, hits)
    }
    box(ctx, .54, .71, .27, .18, 0, 6.3, WALLS.chalk, hits)
    line(ctx, .56, .89, .79, .89, '#757b6c', .8, 4.6)
    line(ctx, .56, .89, .79, .89, '#757b6c', .8, 2.7)
  } else if (type === 'library') {
    box(ctx, .115, .14, .78, .62, 0, 14.6, WALLS.brick, hits)
    windows(ctx, .115, .14, .78, .62, .4, 12.9, 4, 2, ['#8fa7a0', '#668783'])
    box(ctx, .09, .12, .825, .655, 14.6, 2.1, WALLS.chalk, hits)
    box(ctx, .38, .72, .25, .17, 0, 2, WALLS.stone, hits)
    box(ctx, .31, .71, .045, .045, 1, 8.1, WALLS.chalk, hits)
    box(ctx, .65, .71, .045, .045, 1, 8.1, WALLS.chalk, hits)
    box(ctx, .29, .7, .437, .1, 9.1, 2, WALLS.chalk, hits)
    tree(ctx, .82, .82, .74, .74)
  } else if (type === 'wastewater') {
    flat(ctx, .07, .06, .86, .9, '#afb8a4')
    for (const x of [.29, .68]) {
      dot(ctx, x, .68, 8, 4.5, '#526865')
      dot(ctx, x, .68, 7.6, 4.05, '#cfccb1', 2.6)
      dot(ctx, x, .68, 5.95, 3.1, '#649c9b', 2.7)
      line(ctx, x - .14, .68, x + .14, .68, '#d2dad0', 1, 2.9)
    }
    box(ctx, .15, .16, .49, .27, 0, 7.7, WALLS.stone, hits)
    windows(ctx, .15, .16, .49, .27, 0, 7.2, 3, 1, ['#819997', '#6d8886'])
    box(ctx, .76, .23, .09, .09, 0, 11, WALLS.blue, hits)
  } else {
    const palette = type === 'clinic' ? WALLS.chalk : type === 'transit' ? WALLS.blue : WALLS.stone
    box(ctx, .14, .15, .68, .64, 0, 13, palette, hits)
    windows(ctx, .14, .15, .68, .64, 1, 10, 4, 2, ['#6e8f86', '#526e6d'])
    box(ctx, .23, .22, .5, .45, 13, 2, palette, hits)
    if (type === 'clinic') {
      flat(ctx, .42, .33, .11, .25, '#b76563', 15)
      flat(ctx, .35, .4, .25, .11, '#b76563', 15)
    } else {
      flat(ctx, .28, .27, .4, .35, '#78978d', 15)
      if (type === 'transit') box(ctx, .23, .78, .52, .12, 0, 3.4, WALLS.chalk, hits)
    }
  }
}

function peak(ctx, x, y, width, height, palette, offset) {
  const shape = [
    project(x, y + width * .28), project(x + width * .53, y, height * .14),
    project(x + width, y + width * .18), project(x + width * .9, y + width * .77),
    project(x + width * .38, y + width), project(x + width * offset, y + width * .48, height),
  ]
  polygon(ctx, [shape[0], shape[1], shape[5], shape[4]], palette[0])
  polygon(ctx, [shape[1], shape[2], shape[3], shape[5]], palette[1])
  polygon(ctx, [shape[3], shape[4], shape[5]], palette[2])
}

function field(ctx, x, y, seed, worked = false) {
  const earth = worked ? '#998868' : '#c2b17b'
  flat(ctx, x, y, .77, .74, earth, 0, '#c8c391')
  for (let i = 0; i < 5; i++) {
    const rowColor = pick(worked
      ? ['#65864e', '#799158', '#819951', '#91a15d']
      : ['#a1a568', '#b0ad73', '#9ea56d'], (seed + i * .21) % 1)
    flat(ctx, x + .067 + i * .135, y + .05, .08, .64, rowColor, .4)
  }
}

function landFeatures(ctx, tile, x, y) {
  const seed = hash(x, y, 3)
  if (tile.landscape === 'rock') {
    flat(ctx, .035, .025, .94, .95, '#a6a38abd')
    peak(ctx, .05, .02, .88, 13 + seed * 17, seed > .5 ? ROCKS.rock : ROCKS.ridge, .28 + seed * .36)
    if (seed < .77) peak(ctx, .48, .54, .43, 5 + seed * 6, ROCKS.ridge, .35)
    return
  }
  if (tile.landscape === 'field') {
    field(ctx, .11, .13, seed)
    return
  }
  if (tile.landscape === 'beach') {
    flat(ctx, .05, .05, .9, .9, '#d7ca9e')
    dot(ctx, .4 + seed * .31, .55, 3.3, 1, '#b8b9927a')
    if (seed < .28) tree(ctx, .75, .72, .6, .62)
    return
  }
  if (tile.landscape === 'woods') {
    flat(ctx, .04, .04, .92, .92, '#8da8846e')
    tree(ctx, .24, .21, seed, .92)
    tree(ctx, .7, .41, hash(x, y, 12), .87)
    tree(ctx, .39, .76, hash(x, y, 23), 1.06)
    return
  }
  if (seed < .29) {
    tree(ctx, .32 + seed, .27 + seed * 1.12, hash(x, y, 17), .54 + seed)
    if (seed < .145) tree(ctx, .69, .63, hash(x, y, 27), .62)
  } else if (seed < .83) {
    dot(ctx, .22 + seed * .55, .24 + (1 - seed) * .71, 2.6, .85, '#dce1b473')
  }
}

function port(ctx, tiles, size, x, y, developed, hits) {
  flat(ctx, .07, .07, .86, .86, '#b9b8a0', 0, '#d1ccb2')
  const water = (xx, yy) => xx >= 0 && yy >= 0 && xx < size && yy < size
    && tiles[yy * size + xx]?.terrain === 'water'
  const east = water(x + 1, y)
  const west = water(x - 1, y)
  const north = water(x, y - 1)
  const south = water(x, y + 1)
  if (east || west) box(ctx, east ? .8 : -.22, .39, .42, .23, 0, 2.4, WALLS.sand, hits)
  if (north || south) box(ctx, .38, north ? -.22 : .8, .24, .42, 0, 2.4, WALLS.sand, hits)
  box(ctx, .23, .28, .53, .42, 0, developed ? 8.5 : 3.4, developed ? WALLS.blue : WALLS.sand, hits)
  if (!developed) return
  const containers = [['#aa7d68', '#8a6655', '#9c705c'], ['#73978a', '#557971', '#69877b']]
  box(ctx, .17, .63, .25, .15, 0, 4.8, containers[0], hits)
  box(ctx, .17, .79, .25, .13, 0, 4.8, containers[1], hits)
  box(ctx, .57, .36, .08, .08, 8.5, 12, WALLS.sand, hits)
  box(ctx, .54, .35, .35, .09, 19, 2.8, WALLS.sand, hits)
}

function mine(ctx, developed, hits) {
  flat(ctx, .04, .04, .91, .92, '#ab9982')
  peak(ctx, .08, .05, developed ? .61 : .83, developed ? 20 : 25, ROCKS.ore, .39)
  if (!developed) {
    peak(ctx, .46, .53, .41, 7, ROCKS.ridge, .51)
    return
  }
  box(ctx, .29, .49, .48, .28, 0, 9.7, WALLS.sand, hits)
  box(ctx, .31, .47, .45, .33, 8.9, 2.9, ROOFS.grey, hits)
  box(ctx, .42, .76, .21, .04, 0, 5.8, ['#756f5b', '#665e54', '#584e49'], hits)
  line(ctx, .45, .79, .45, 1, '#645f55', .8)
  line(ctx, .57, .79, .57, 1, '#645f55', .8)
}

function resort(ctx, developed, hits) {
  flat(ctx, .08, .08, .84, .84, '#d6c89d')
  tree(ctx, .28, .28, .38, .97)
  tree(ctx, .72, .63, .57, .74)
  if (developed) {
    house(ctx, .27, .22, .48, .4, 14, WALLS.chalk, ROOFS.clay, hits)
    flat(ctx, .31, .68, .32, .16, '#faf1d4', 1.6)
    return
  }
  box(ctx, .35, .34, .38, .32, 0, 2.1, WALLS.sand, hits)
  const [px, py] = project(.61, .59, 2.2)
  ctx.fillStyle = '#647967'
  ctx.fillRect(px, py - 10, 1.1, 10)
  polygon(ctx, [[px, py - 10], [px + 8, py - 8], [px, py - 5]], '#b57862')
}

function waterworks(ctx, developed, hits) {
  flat(ctx, .11, .11, .78, .78, '#9eaf93', 0, '#c5c6a2')
  dot(ctx, .44, .45, 10.8, 5.4, '#d0d0b1')
  dot(ctx, .44, .45, 8.1, 3.75, '#78a7ae', .3)
  if (!developed) return
  const tank = ['#b8d2ce', '#708f93', '#88a8a9']
  box(ctx, .19, .22, .39, .34, 0, 13.6, tank, hits)
  box(ctx, .16, .19, .45, .4, 12.4, 2.7, WALLS.blue, hits)
  box(ctx, .59, .51, .24, .25, 0, 6.2, WALLS.chalk, hits)
}

function terminal(ctx, developed, hits) {
  flat(ctx, .035, .035, .93, .93, '#a6aca0')
  for (const x of [.22, .44, .66]) line(ctx, x, .45, x, .87, '#e7d9a7', .8)
  if (!developed) {
    flat(ctx, .32, .33, .37, .36, '#737f77')
    line(ctx, .41, .51, .62, .51, '#ded1a7', .8)
    return
  }
  box(ctx, .17, .12, .7, .43, 0, 12, WALLS.stone, hits)
  box(ctx, .14, .1, .75, .48, 10, 3.8, ROOFS.grey, hits)
  box(ctx, .46, .61, .19, .27, 0, 4.8, WALLS.blue, hits)
  box(ctx, .45, .86, .2, .09, 0, 3.7, WALLS.chalk, hits)
}

function shrine(ctx, developed, hits) {
  flat(ctx, .06, .06, .88, .88, '#c3be9e')
  tree(ctx, .21, .25, .27, .95)
  tree(ctx, .78, .4, .58, .9)
  if (developed) house(ctx, .27, .14, .44, .39, 12, WALLS.chalk, ROOFS.green, hits)
  const vermilion = ['#b87d66', '#8c5246', '#a36a55']
  box(ctx, .33, .69, .075, .075, 0, 9.8, vermilion, hits)
  box(ctx, .63, .69, .075, .075, 0, 9.8, vermilion, hits)
  box(ctx, .27, .67, .5, .119, 9.5, 2.2, vermilion, hits)
}

function resourceAsset(ctx, tiles, size, tile, x, y, hits) {
  const developed = tile.type === 'resource'
  switch (tile.resource) {
    case 'harbor':
      port(ctx, tiles, size, x, y, developed, hits)
      break
    case 'ore':
      mine(ctx, developed, hits)
      break
    case 'scenic':
      resort(ctx, developed, hits)
      break
    case 'fertile':
      field(ctx, .105, .125, hash(x, y, 7), developed)
      if (developed) house(ctx, .57, .12, .27, .26, 8, WALLS.sand, ROOFS.clay, hits)
      break
    case 'freshwater':
      waterworks(ctx, developed, hits)
      break
    case 'junction':
      terminal(ctx, developed, hits)
      break
    case 'heritage':
      shrine(ctx, developed, hits)
      break
  }
}

function assetAt(ctx, tiles, size, tile, x, y, hits) {
  if (tile.resource && (tile.type === 'grass' || tile.type === 'resource')) {
    resourceAsset(ctx, tiles, size, tile, x, y, hits)
    return
  }
  const seed = hash(x, y, 4)
  const level = Math.max(1, tile.level)
  if (tile.type === 'residential') residential(ctx, seed, level, hits)
  if (tile.type === 'commercial') commercial(ctx, seed, level, hits)
  if (tile.type === 'industrial') industrial(ctx, seed, level, hits)
  if (tile.type === 'park' || tile.type === 'civicpark') garden(ctx, x, y, tile.type === 'civicpark')
  if (PUBLIC_BUILDINGS.has(tile.type)) {
    publicBuilding(ctx, tile.type, hits)
  }
  if (tile.type === 'grass') landFeatures(ctx, tile, x, y)
}

function overviewAsset(ctx, tile, hits) {
  if (tile.type === 'park' || tile.type === 'civicpark') {
    flat(ctx, .08, .08, .84, .84, '#829c73')
    return
  }
  const palette = tile.type === 'commercial' ? WALLS.teal
    : tile.type === 'industrial' ? WALLS.brick : tile.type === 'resource' ? WALLS.blue : WALLS.chalk
  const height = tile.type === 'commercial' ? 13 + tile.level * 7 : 10
  box(ctx, .17, .17, .66, .66, 0, height, palette, hits)
}

function drawConstruction(ctx, hits) {
  flat(ctx, .09, .09, .82, .82, '#d9c299', 0, '#ede1b8')
  flat(ctx, .19, .24, .54, .48, '#a8926c')
  box(ctx, .22, .27, .48, .42, 0, 2.9, WALLS.sand, hits)
  box(ctx, .55, .32, .09, .09, 2.9, 20, ['#d5af61', '#ae893d', '#c4a354'], hits)
  box(ctx, .44, .31, .45, .11, 21, 2, ['#e3bc6c', '#ae893d', '#c4a354'], hits)
  const [px, py] = project(.82, .36, 21)
  ctx.fillStyle = '#746e58'
  ctx.fillRect(px, py, .8, 8)
}

function reservedParcel(ctx, phase) {
  ctx.save()
  ctx.setLineDash([2.3, 1.6])
  flat(ctx, .065, .065, .87, .87, '#efe0ab9c', 0, phase.color)
  ctx.restore()
}

function projectMarker(ctx, work, scale, expanded) {
  const { x, y, status } = work
  const { label, symbol, color } = PROJECT_PHASES[status]
  const origin = project(x + .5, y + .51, status === 'construction' ? 26 : 8)
  const name = expanded ? label : scale >= .42 ? symbol : ''
  const radius = name ? 8 : Math.max(2.5, scale * 10)
  const pin = Math.min(3, radius * .4)
  ctx.save()
  ctx.translate(...origin)
  ctx.scale(1 / scale, 1 / scale)
  ctx.font = '650 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const width = name ? Math.max(16, ctx.measureText(name).width + 10) : radius * 2
  ctx.fillStyle = color
  ctx.strokeStyle = '#f6edcc'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(-width / 2, -radius, width, 2 * radius, Math.min(4, radius))
  ctx.fill()
  ctx.stroke()
  polygon(ctx, [[-2.5, radius - .5], [2.5, radius - .5], [0, radius + pin]], color)
  if (name) {
    ctx.fillStyle = '#fff8e8'
    ctx.fillText(name, 0, .4)
  }
  ctx.restore()
  const side = width / (2 * scale)
  const top = -radius / scale
  const bottom = (radius + pin) / scale
  return { x, y, origin, hits: [[[-side, top], [side, top], [side, bottom], [-side, bottom]]] }
}

function hallLabel(ctx, x, y, scale) {
  const [px, py] = project(x + .48, y + .43, 45)
  ctx.save()
  ctx.translate(px, py)
  ctx.scale(1 / scale, 1 / scale)
  ctx.fillStyle = '#f5f4e8'
  ctx.strokeStyle = '#526a56'
  ctx.lineWidth = .8
  ctx.beginPath()
  ctx.roundRect(-24, -21, 48, 18, 4)
  ctx.fill()
  ctx.stroke()
  polygon(ctx, [[-2.5, -3.5], [2.5, -3.5], [0, 1]], '#526a56')
  ctx.font = '600 10px system-ui, sans-serif'
  ctx.fillStyle = '#344f3a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('市役所', 0, -11.5)
  ctx.restore()
}

function resourceSymbol(ctx, resource) {
  const trace = (...points) => {
    ctx.moveTo(...points[0])
    for (const p of points.slice(1)) ctx.lineTo(...p)
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#faf3df'
  ctx.lineWidth = 1.35
  ctx.beginPath()
  switch (resource) {
    case 'harbor':
      ctx.arc(0, -4, 1.3, 0, 2 * Math.PI)
      trace([0, -2.5], [0, 4.2])
      trace([-2.7, -.5], [2.7, -.5])
      trace([-4.5, 1], [-3, 3.4], [0, 4.2], [3, 3.4], [4.5, 1])
      break
    case 'ore':
      trace([-3.5, 4.2], [2, -2.2])
      trace([-3, -2], [-1, -3.8], [2, -3], [4.5, -.4])
      break
    case 'scenic':
      trace([-5, 3.6], [-1.9, -2.9], [.65, 1], [2.3, -1.6], [5, 3.6], [-5, 3.6])
      trace([3.4, -4.5], [3.4, -4.2])
      break
    case 'fertile':
      ctx.ellipse(.8, -.65, 4.5, 2.6, -.66, 0, Math.PI * 2)
      trace([-4.3, 3.6], [2, -1.9])
      break
    case 'freshwater':
      trace([0, -5], [-3.55, .35])
      ctx.quadraticCurveTo(-4.8, 4, 0, 4.45)
      ctx.quadraticCurveTo(4.8, 4, 3.55, .35)
      ctx.lineTo(0, -5)
      break
    case 'junction':
      trace([-4.5, -1.9], [4.5, -1.9], [2.4, -4])
      trace([4.5, 1.9], [-4.5, 1.9], [-2.4, 4])
      break
    case 'heritage':
      trace([-5.2, -3.7], [-3.8, -2.7], [3.8, -2.7], [5.2, -3.7])
      trace([-4.8, -.2], [4.8, -.2])
      trace([-2.85, -2.5], [-2.85, 4.3])
      trace([2.85, -2.5], [2.85, 4.3])
      break
  }
  ctx.stroke()
}

function resourceOrigin(tile, x, y) {
  const height = tile.resource === 'ore' || tile.type === 'resource' ? 28 : 16
  return project(x + .49, y + .52, height)
}

function resourceMarker(ctx, { resource, x, y, origin }, scale, showName) {
  const color = RESOURCE_BORDERS[resource]
  const radius = showName ? 9 : clamp(18 * scale, 2.5, 8)
  const pin = Math.min(4, radius * .5)
  let hitWidth = radius
  ctx.save()
  ctx.translate(...origin)
  ctx.scale(1 / scale, 1 / scale)
  ctx.fillStyle = color
  ctx.strokeStyle = '#f6f1d9'
  ctx.lineWidth = 1
  ctx.beginPath()
  if (showName) {
    ctx.font = '650 10px system-ui, sans-serif'
    const label = RESOURCES[resource].label
    const labelWidth = ctx.measureText(label).width
    hitWidth = radius + labelWidth + 9
    ctx.roundRect(-radius, -radius, radius + hitWidth, radius * 2, radius)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#faf3df'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, radius + 3, .5)
  } else {
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  const tipWidth = Math.min(2.5, radius * .56)
  polygon(ctx, [[-tipWidth, radius - .4], [tipWidth, radius - .4], [0, radius + pin]], color)
  if (radius >= 6) resourceSymbol(ctx, resource)
  ctx.restore()
  return {
    x, y, origin,
    hits: [[[-radius / scale, -radius / scale], [hitWidth / scale, -radius / scale],
      [hitWidth / scale, (radius + pin) / scale], [-radius / scale, (radius + pin) / scale]]],
  }
}

function drawResources(ctx, tiles, size, scale, showOverlay, showLabels) {
  const sites = []
  tiles.forEach((tile, index) => {
    const { resource } = tile
    const color = RESOURCE_BORDERS[resource]
    if (!color) return
    const x = index % size
    const y = Math.floor(index / size)
    sites.push({ resource, x, y, origin: resourceOrigin(tile, x, y) })
    if (showOverlay) flat(ctx, x, y, 1, 1, color + '34', 0, color)
  })
  return sites.map(site => {
    const [x, y] = site.origin
    const labelWidth = RESOURCES[site.resource].label.length * 10 + 26
    const collision = sites.some(other => {
      const [dx, dy] = [(other.origin[0] - x) * scale, (other.origin[1] - y) * scale]
      return other !== site && Math.abs(dy) < 23 && dx > -18 && dx < labelWidth
    })
    return resourceMarker(ctx, site, scale, showLabels && !collision)
  })
}

function paintBase(ctx, width, height, landscape) {
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, landscape?.sky[0] ?? '#e8ece0')
  sky.addColorStop(1, landscape?.sky[1] ?? '#dfe7d7')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#74876c17'
  for (let y = 12; y < height; y += 17) {
    for (let x = 12; x < width; x += 17) ctx.fillRect(x, y, 1, 1)
  }
}

function pointInPolygon(x, y, points) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function sameTile(a, b) {
  return a === b || (a && b && a.x === b.x && a.y === b.y)
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(value, high))
}

function fractionalTile(x, y) {
  return [(x / HALF_WIDTH + y / HALF_HEIGHT) / 2, (y / HALF_HEIGHT - x / HALF_WIDTH) / 2]
}

function visibleParcels(size, left, top, right, bottom) {
  // Include a tile of side clearance and room above the tallest buildings.
  const minDepth = Math.max(0, Math.ceil((top - TILE_HEIGHT) / HALF_HEIGHT))
  const maxDepth = Math.min((size - 1) * 2, Math.floor((bottom + 90) / HALF_HEIGHT))
  const minDiagonal = (left - TILE_WIDTH) / HALF_WIDTH
  const maxDiagonal = (right + TILE_WIDTH) / HALF_WIDTH
  const parcels = []
  for (let depth = minDepth; depth <= maxDepth; depth++) {
    const firstX = Math.max(0, depth - size + 1, Math.ceil((minDiagonal + depth) / 2))
    const lastX = Math.min(depth, size - 1, Math.floor((maxDiagonal + depth) / 2))
    for (let x = firstX; x <= lastX; x++) {
      const y = depth - x
      parcels.push({ x, y, index: y * size + x, origin: project(x, y) })
    }
  }
  return parcels
}

function pinchGeometry(pointers) {
  const [first, second] = pointers.values()
  if (!second) return null
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    span: Math.max(18, Math.hypot(second.x - first.x, second.y - first.y)),
  }
}

export function createMap(canvas, { onSelect }) {
  const ctx = canvas.getContext('2d')
  const backdrop = document.createElement('canvas')
  const scene = backdrop.getContext('2d')
  const isCompactLandscape = window.matchMedia('(orientation: landscape) and (max-height: 580px) and (max-width: 1100px)')
  const hasCoarsePointer = window.matchMedia('(pointer: coarse)')
  let city
  let size = SIZE
  let mapWidth = size * TILE_WIDTH
  let mapHeight = size * TILE_HEIGHT
  let display = {}
  let width = 1
  let height = 1
  let dpr = 1
  let scale = 1
  let centerX = 0
  let centerY = 0
  let fitScale = 1
  let homeScale = 1
  let viewX = 0
  let viewY = mapHeight / 2
  let viewMode = 'home'
  let focusRequest = null
  let zoomFactor = 1
  let cachedServices = null
  let projectedHits = []
  let resourceHits = []
  let hover = null
  let cursor = null
  const pointers = new Map()
  let tapStart = null
  let needsScene = true
  let frame = 0

  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '都市の地図。矢印キーで区画を選び、Enterで決定。')
  if (!canvas.title) canvas.title = 'ドラッグで移動、ピンチで拡大・縮小。矢印キーで区画を選択できます'
  canvas.style.touchAction = 'none'

  function measure() {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return false
    width = Math.max(1, rect.width)
    height = Math.max(1, rect.height)
    dpr = Math.min(2, window.devicePixelRatio || 1)
    const pixelWidth = Math.round(width * dpr)
    const pixelHeight = Math.round(height * dpr)
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
      backdrop.width = pixelWidth
      backdrop.height = pixelHeight
    }
    const pad = width >= 560 ? 26 : 10
    fitScale = Math.max(.03, Math.min((width - pad * 2) / mapWidth, (height - 65) / mapHeight))
    const compactLandscape = isCompactLandscape.matches
    const compactTouch = hasCoarsePointer.matches && width < 580
    const minimumHomeScale = compactLandscape ? 1.18 : compactTouch ? .93 : size > SIZE ? .86 : 0
    homeScale = Math.max(fitScale, minimumHomeScale)
    if (viewMode === 'home') {
      if (compactLandscape || compactTouch || size > SIZE) {
        const hall = cityCenter()
        const [homeX, homeY] = project(hall.x + .5, hall.y + .5)
        viewX = homeX
        viewY = homeY
      } else {
        viewX = 0
        viewY = mapHeight / 2 - 9 / homeScale
      }
    } else if (viewMode === 'fit') {
      viewX = 0
      viewY = mapHeight / 2 - 9 / fitScale
    } else if (focusRequest) {
      const focus = focusRequest
      const [x, y] = project(focus.x + .5, focus.y + .5)
      viewX = x
      viewY = y
      zoomFactor = Math.max(scale, focus.zoom ? TARGET_SCALE : fitScale) / homeScale
      focusRequest = null
    }
    updateCamera()
    return true
  }

  function cityCenter() {
    const hall = city?.tiles.findIndex(tile => tile.type === 'cityhall') ?? -1
    return hall < 0 ? cityHall(size) : { x: hall % size, y: Math.floor(hall / size) }
  }

  function limitScale(next) {
    return clamp(next, fitScale * .85, Math.max(homeScale * 2.7, 2.25))
  }

  function updateCamera() {
    scale = viewMode === 'fit' ? fitScale : limitScale(homeScale * zoomFactor)
    const midpoint = mapHeight / 2
    const travelX = Math.max(0, mapWidth / 2 - (width / 2 - 34) / scale)
    const travelY = Math.max(14 / scale, midpoint - (height / 2 - 45) / scale)
    viewX = clamp(viewX, -travelX, travelX)
    viewY = clamp(viewY, midpoint - travelY, midpoint + travelY)
    const [col, row] = fractionalTile(viewX, viewY)
    const [clampedX, clampedY] = project(clamp(col, 0, size), clamp(row, 0, size))
    viewX = clampedX
    viewY = clampedY
    centerX = width / 2 - viewX * scale
    centerY = height / 2 - viewY * scale
  }

  function world(ctx) {
    ctx.translate(centerX, centerY)
    ctx.scale(scale, scale)
  }

  function drawScene() {
    const landscape = LANDSCAPES[city?.scenario]
    scene.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintBase(scene, width, height, landscape)
    projectedHits = []
    resourceHits = []
    if (!city) return
    scene.save()
    world(scene)
    const shadow = [project(0, 0, -13), project(size, 0, -13), project(size, size, -13), project(0, size, -13)]
    scene.save()
    scene.shadowColor = '#3d574140'
    scene.shadowBlur = 18 * scale
    scene.shadowOffsetY = 8 * scale
    polygon(scene, shadow, '#829273')
    scene.restore()
    const leftSide = [project(0, size), project(size, size), project(size, size, -12), project(0, size, -12)]
    const rightSide = [project(size, 0), project(size, size), project(size, size, -12), project(size, 0, -12)]
    polygon(scene, leftSide, '#778b65')
    polygon(scene, rightSide, '#6c825e')
    const works = city.projects?.filter(work => Object.hasOwn(PROJECT_PHASES, work.status)) ?? []
    const projectTiles = new Map(works.map(work => [work.y * size + work.x, work]))
    const tint = display.overlay === 'zones'
    const showResources = display.overlay === 'resources'
    const services = display.overlay === 'services' ? (cachedServices ??= serviceCoverage(city)) : null
    const detailed = scale >= .42
    const showGrid = detailed && display.tool !== 'inspect'
    const saltwater = city.scenario === 'harbor' || city.scenario === 'tourism'
    const { tiles } = city
    const parcels = visibleParcels(size, -centerX / scale, -centerY / scale, (width - centerX) / scale, (height - centerY) / scale)

    for (const { x, y, index, origin } of parcels) {
      const tile = tiles[index]
      if (!tile) continue
      const isWater = tile.type === 'water' || tile.terrain === 'water'
      const colors = isWater ? landscape?.water ?? WATER : landscape?.grass ?? GRASS
      const terrainTint = !detailed && !isWater && LAND_OVERVIEW[tile.landscape]
      scene.save()
      scene.translate(...origin)
      flat(scene, 0, 0, 1, 1, terrainTint || pick(colors, hash(x, y)))
      if (isWater && detailed) drawWater(scene, tiles, size, x, y, saltwater)
      if (tile.type === 'road') road(scene, tiles, size, x, y, isWater)
      if (tint && ZONE_COLORS[tile.type]) flat(scene, .02, .02, .96, .96, ZONE_COLORS[tile.type] + 'a6')
      if (services && !isWater && tile.type !== 'road') {
        const coverage = services[index]
        const shade = coverage >= 55 ? '#36886496' : coverage >= 43 ? '#d6b7549c' : '#ad795f83'
        flat(scene, .02, .02, .96, .96, shade)
      }
      if (showGrid && !isWater && tile.type !== 'road') flat(scene, 0, 0, 1, 1, null, 0, '#687d5950')
      scene.restore()
    }

    for (const { x, y, index, origin } of parcels) {
      const tile = tiles[index]
      if (!tile) continue
      const work = projectTiles.get(index)
      if (!work && (tile.type === 'water' || tile.type === 'road' || !detailed && tile.type === 'grass')) continue
      const hits = []
      scene.save()
      scene.translate(...origin)
      if (work?.status === 'construction') {
        drawConstruction(scene, hits)
      } else if (work) {
        reservedParcel(scene, PROJECT_PHASES[work.status])
      } else if (detailed) {
        if (tile.type !== 'grass' && tile.type !== 'park' && tile.type !== 'civicpark') {
          flat(scene, .28, .06, .68, .88, '#283e342a')
        }
        assetAt(scene, tiles, size, tile, x, y, hits)
      } else {
        overviewAsset(scene, tile, hits)
      }
      if (detailed && tint && ZONE_COLORS[tile.type]) flat(scene, .04, .77, .17, .17, ZONE_COLORS[tile.type], 0, '#f2efda')
      scene.restore()
      if (hits.length) projectedHits.push({ x, y, origin, hits })
    }
    if (width > 450 && display.tool === 'inspect') {
      const hall = city.tiles.findIndex(tile => tile.type === 'cityhall')
      if (hall !== -1) hallLabel(scene, hall % size, Math.floor(hall / size), scale)
    }
    resourceHits = drawResources(scene, tiles, size, scale, showResources, showResources && width >= 620 && scale >= .65)
    if (display.tool === 'inspect' && !showResources) {
      let selectedWork
      for (const work of works) {
        if (sameTile(work, display.selected)) selectedWork = work
        else projectedHits.push(projectMarker(scene, work, scale, false))
      }
      if (selectedWork) projectedHits.push(projectMarker(scene, selectedWork, scale, true))
    }
    scene.restore()
  }

  function outline(tile, fill, stroke, lineWidth) {
    if (!tile) return
    const { x, y } = tile
    polygon(ctx, [project(x, y), project(x + 1, y), project(x + 1, y + 1), project(x, y + 1)], fill, stroke, lineWidth / scale)
  }

  function draw() {
    frame = 0
    if (needsScene) {
      needsScene = false
      if (!measure()) return
      drawScene()
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(backdrop, 0, 0)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.save()
    world(ctx)
    outline(display.selected, null, '#395342a0', 3.7)
    outline(display.selected, '#f5e39d55', '#f9edb3', 2)
    if (!sameTile(hover, display.selected)) outline(hover, '#ffffff34', '#f8f6dc', 1.4)
    if (tapStart?.input === 'touch') {
      outline(tapStart.tile, null, '#fbf7dc', 4)
      outline(tapStart.tile, '#f5e39d63', '#284b38', 2.1)
    }
    outline(cursor, null, '#fbf7dc', 4.3)
    outline(cursor, '#f8f6dc3d', '#284b38', 2.4)
    ctx.restore()
  }

  function requestDraw(rebuild = false) {
    needsScene ||= rebuild
    if (!frame) frame = window.requestAnimationFrame(draw)
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function validParcel(x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size
  }

  function tileFromPoint(point) {
    const sx = (point.x - centerX) / scale
    const sy = (point.y - centerY) / scale
    const targets = display.tool === 'inspect' ? [...projectedHits, ...resourceHits]
      : display.tool === 'resource' ? resourceHits : []
    if (targets.length) {
      for (let i = targets.length - 1; i >= 0; i--) {
        const { x, y, origin, hits } = targets[i]
        if (hits.some(polygon => pointInPolygon(sx - origin[0], sy - origin[1], polygon))) return { x, y }
      }
    }
    const [x, y] = fractionalTile(sx, sy).map(Math.floor)
    return validParcel(x, y) ? { x, y } : null
  }

  function pan(dx, dy) {
    if (!dx && !dy) return
    tapStart = null
    zoomFactor = scale / homeScale
    viewMode = 'custom'
    viewX -= dx / scale
    viewY -= dy / scale
    updateCamera()
    requestDraw(true)
  }

  function zoomAt(factor, from, to = from) {
    tapStart = null
    const anchorX = (from.x - centerX) / scale
    const anchorY = (from.y - centerY) / scale
    const next = limitScale(scale * factor)
    zoomFactor = next / homeScale
    viewMode = 'custom'
    viewX = anchorX + (width / 2 - to.x) / next
    viewY = anchorY + (height / 2 - to.y) / next
    updateCamera()
    requestDraw(true)
  }

  function setPointerCursor() {
    canvas.style.cursor = pointers.size && !tapStart
      ? 'grabbing'
      : display.tool === 'inspect' ? 'grab' : 'crosshair'
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.has(event.pointerId)) return
    const point = { ...pointerPosition(event), input: event.pointerType || 'mouse' }
    if (pointers.size && (point.input !== 'touch' || [...pointers.values()].some(pointer => pointer.input !== 'touch'))) return
    tapStart = city && !pointers.size ? { ...point, tile: tileFromPoint(point) } : null
    pointers.set(event.pointerId, point)
    cursor = null
    hover = null
    canvas.setPointerCapture(event.pointerId)
    setPointerCursor()
    requestDraw()
  })
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId)
    if (previous) {
      const point = pointerPosition(event)
      const from = pinchGeometry(pointers)
      const slop = previous.input === 'touch' ? 9 : 5
      if (tapStart && Math.hypot(point.x - tapStart.x, point.y - tapStart.y) < slop) return
      tapStart = null
      pointers.set(event.pointerId, { ...point, input: previous.input })
      const to = pinchGeometry(pointers)
      if (from && to) {
        zoomAt(to.span / from.span, from, to)
      } else {
        pan(point.x - previous.x, point.y - previous.y)
      }
      setPointerCursor()
      return
    }
    if (pointers.size || !city || event.pointerType === 'touch') return
    const tile = tileFromPoint(pointerPosition(event))
    if (!sameTile(tile, hover)) {
      hover = tile
      requestDraw()
    }
  })
  function endPointer(event, allowTap) {
    if (!pointers.delete(event.pointerId)) return
    const start = tapStart
    tapStart = null
    setPointerCursor()
    if (start) requestDraw()
    if (allowTap && city && start?.tile && !pointers.size) {
      const end = pointerPosition(event)
      const slop = start.input === 'touch' ? 9 : 5
      if (Math.hypot(end.x - start.x, end.y - start.y) < slop) {
        onSelect(start.tile.x, start.tile.y, { input: start.input, needsZoom: TILE_WIDTH * scale < 44 })
      }
    }
  }
  canvas.addEventListener('pointerup', event => endPointer(event, true))
  canvas.addEventListener('pointercancel', event => endPointer(event, false))
  canvas.addEventListener('lostpointercapture', event => endPointer(event, false))
  canvas.addEventListener('pointerleave', () => {
    hover = null
    requestDraw()
  })
  canvas.addEventListener('keydown', event => {
    const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
    if (!city || (!arrows[event.key] && event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    cursor ??= display.selected ?? cityCenter()
    if (arrows[event.key]) {
      const [dx, dy] = arrows[event.key]
      cursor = {
        x: clamp(cursor.x + dx, 0, size - 1),
        y: clamp(cursor.y + dy, 0, size - 1),
      }
      revealCursor()
    } else {
      onSelect(cursor.x, cursor.y, { input: 'keyboard' })
    }
    requestDraw()
  })
  function revealCursor() {
    const [px, py] = project(cursor.x + .5, cursor.y + .5)
    const sx = centerX + px * scale
    const sy = centerY + py * scale
    pan(clamp(sx, 28, width - 28) - sx, clamp(sy, 28, height - 28) - sy)
  }
  canvas.addEventListener('focus', () => {
    if (!pointers.size && city && canvas.matches(':focus-visible')) {
      cursor = display.selected ?? cityCenter()
      revealCursor()
      requestDraw()
    }
  })
  canvas.addEventListener('blur', () => {
    cursor = null
    requestDraw()
  })

  const resize = new ResizeObserver(() => requestDraw(true))
  resize.observe(canvas)

  return {
    render(nextCity, options = {}) {
      const nextSize = citySize(nextCity)
      if (nextCity !== city || nextSize !== size) {
        hover = null
        cursor = null
        tapStart = null
        pointers.clear()
      }
      if (nextSize !== size) {
        size = nextSize
        mapWidth = size * TILE_WIDTH
        mapHeight = size * TILE_HEIGHT
        viewMode = 'home'
        zoomFactor = 1
        focusRequest = null
      }
      city = nextCity
      display = { tool: 'inspect', overlay: 'normal', ...options }
      if (!validParcel(display.selected?.x, display.selected?.y)) display.selected = null
      cachedServices = null
      setPointerCursor()
      requestDraw(true)
    },
    zoom(delta) {
      zoomAt(1.18 ** delta, { x: width / 2, y: height / 2 })
    },
    focusTile(x, y, { zoom = false } = {}) {
      if (!validParcel(x, y)) return
      tapStart = null
      viewMode = 'custom'
      focusRequest = { x, y, zoom }
      requestDraw(true)
    },
    fitView() {
      tapStart = null
      viewMode = 'fit'
      focusRequest = null
      requestDraw(true)
    },
    resetView() {
      tapStart = null
      zoomFactor = 1
      viewMode = 'home'
      focusRequest = null
      requestDraw(true)
    },
    pan,
  }
}
