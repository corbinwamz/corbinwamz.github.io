window.createTexturedTrail = async function createTexturedTrail(stage, route) {
  const [T, { RoundedBoxGeometry }, { RoomEnvironment }] = await Promise.all([
    import("three"),
    import("three/addons/geometries/RoundedBoxGeometry.js"),
    import("three/addons/environments/RoomEnvironment.js"),
  ]);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .97;
  renderer.domElement.className = "textured-scenes";
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera();
  const focus = new T.Vector3();
  const { texture, random, standard, mesh, box, createVehicle } = window.createTrailModels(T, renderer, RoundedBoxGeometry);

  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(room, .06);
  scene.environment = reflections.texture;
  scene.environmentIntensity = .8;
  room.dispose();
  pmrem.dispose();

  const fill = new T.HemisphereLight("#eaf4ff", "#796246", 1.95);
  const sun = new T.DirectionalLight("#fff0d9", 3.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -470, right: 470, top: 470, bottom: -470, near: 1, far: 2700 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.0003;
  sun.shadow.normalBias = 1.35;
  scene.add(fill, sun, sun.target);
  const sunDay = new T.Color("#fff0d9");
  const sunDusk = new T.Color("#ffb274");
  const sunNight = new T.Color("#bdccef");

  const grain = texture("wood");
  const grainBump = grain.clone();
  grainBump.colorSpace = T.NoColorSpace;
  const waterMap = texture("water");
  waterMap.repeat.set(1.8, 2.2);
  const wood = standard({ map: grain, bumpMap: grainBump, bumpScale: .7, roughness: .83 });
  const timber = standard({ map: grain, color: "#a89382", roughness: .89 });
  const steel = standard({ color: "#657074", roughness: .48, metalness: .73 });
  const bank = standard({ map: texture("soil"), color: "#bbb796", roughness: .98 });
  const gravel = standard({ color: "#a5a895", roughness: 1 });
  const water = new T.MeshPhysicalMaterial({
    map: waterMap, roughness: .27, metalness: .16, clearcoat: .72, clearcoatRoughness: .28, envMapIntensity: 1.1,
  });
  const wade = standard({ color: "#739e91", roughness: .49 });
  const jacket = standard({ color: "#a8764e", roughness: .84 });
  const jeans = standard({ color: "#40585e", roughness: .9 });
  const boots = standard({ color: "#534339", roughness: .93 });
  const skin = standard({ color: "#bf9278", roughness: .78 });
  const hat = standard({ color: "#87734e", roughness: .93 });
  const bobberPaint = standard({ color: "#db7857", roughness: .28 });
  const fishingLine = new T.LineBasicMaterial({ color: "#e9ebe1", transparent: true, opacity: .73 });

  function tube(parent, start, finish, startRadius, endRadius, material) {
    const a = new T.Vector3(...start), b = new T.Vector3(...finish);
    const vector = b.clone().sub(a);
    const middle = a.clone().add(b).multiplyScalar(.5);
    const model = mesh(new T.CylinderGeometry(endRadius, startRadius, vector.length(), 10), material, parent, ...middle.toArray());
    model.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector.normalize());
  }

  function shoreline(rx, rz) {
    const points = Array.from({ length: 68 }, (_, i) => {
      const angle = i * Math.PI * 2 / 68;
      const roughness = 1 + .06 * Math.sin(angle * 5) + .025 * Math.cos(angle * 8);
      return new T.Vector2(Math.cos(angle) * rx * roughness, -Math.sin(angle) * rz * roughness);
    });
    return new T.Shape(points.reverse());
  }

  function horizontalGeometry(shape, rx, rz) {
    const geometry = new T.ShapeGeometry(shape);
    const positions = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < positions.count; i++) {
      uv.setXY(i, .5 + positions.getX(i) / (2 * rx), .5 + positions.getY(i) / (2 * rz));
    }
    return geometry;
  }

  function castShadowOnGround(group, width, depth, opacity) {
    const catcher = mesh(new T.PlaneGeometry(width, depth), new T.ShadowMaterial({ opacity, depthWrite: false }), group, 0, -.65, 0);
    catcher.rotation.x = -Math.PI / 2;
    catcher.castShadow = false;
    catcher.renderOrder = 1;
  }

  const { pathX, surface, groundWidth, waypoints, mountainRelief, rockyTerrain, trailWidth,
    summitPosition, hikeStart, rockTrailPoint, rockTrailStart, rockTrailEnd, snowCover, snowDepth } = route;
  const firstZ = -215;
  const lastZ = waypoints[4] + 230;
  function terrainHeight(x, z) {
    const distance = Math.abs(x - pathX(z));
    const alongEdge = Math.max(0, (distance - 18) / Math.max(1, groundWidth(z) - 18));
    const dune = (Math.sin(z * .041 + x * .052) * 5 + Math.cos(x * .075 - z * .023) * 4) * alongEdge;
    const lakeLevel = Math.max(0, Math.min(1, (208 - Math.abs(z + 18)) / 50));
    const creekZ = waypoints[1];
    const creekLevel = Math.max(0, Math.min(1, (61 - Math.abs(z - creekZ)) / 18));
    const campZ = waypoints[4];
    const campLevel = Math.max(0, Math.min(1, (104 - Math.abs(z - campZ - 19)) / 39));
    return (surface(z) + dune + mountainRelief(x, z)) * (1 - lakeLevel - creekLevel - campLevel) +
      (surface(-18) - 1.1) * lakeLevel + (surface(creekZ) - 1.5) * creekLevel + surface(campZ) * campLevel;
  }

  function landscapeMaterial(kind, color = "#fff") {
    const map = texture(kind);
    const bump = map.clone();
    bump.colorSpace = T.NoColorSpace;
    return standard({ color, map, bumpMap: bump, bumpScale: 2.2, roughness: .98, side: T.DoubleSide });
  }

  const rows = [];
  for (let z = firstZ; z < lastZ; z += 10) rows.push(z);
  rows.push(lastZ);

  function ribbon(across, pointsForRow, uvForVertex, run = rows) {
    const xyz = [], uv = [], index = [];
    for (const [row, z] of run.entries()) {
      for (let col = 0; col <= across; col++) {
        const fraction = col / across;
        xyz.push(...pointsForRow(z, fraction));
        uv.push(...uvForVertex(z, fraction));
        if (row && col) {
          const b = row * (across + 1) + col, a = b - across - 2;
          index.push(a, b - 1, b, a, b, a + 1);
        }
      }
    }
    const model = new T.BufferGeometry();
    model.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    model.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    model.setIndex(index);
    model.computeVertexNormals();
    return model;
  }

  const ground = landscapeMaterial("terrain", "#54b64a");
  const rock = landscapeMaterial("alpine-rock", "#d8d2c9");
  rock.bumpScale = 5.9;
  const cutEarth = landscapeMaterial("soil", "#d1beab");
  cutEarth.vertexColors = true;
  const sand = landscapeMaterial("path");
  const acrossGround = (z, fraction) => pathX(z) + groundWidth(z) * (fraction * 2 - 1);
  const cutDepth = z => 21 + surface(z) * .26;
  const cutInset = z => Math.min(groundWidth(z) * .55, 6 + cutDepth(z) * .23);
  const groundColumns = 56;
  const groundGeometry = ribbon(groundColumns, (z, fraction) => {
    const x = acrossGround(z, fraction);
    return [x, terrainHeight(x, z), z];
  }, (z, fraction) => [acrossGround(z, fraction) / 87, z / 95]);
  const positions = groundGeometry.attributes.position;
  const groundUV = groundGeometry.attributes.uv;
  const snowAmounts = [];
  const color = new T.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    groundUV.setXY(i, (x + y * .28) / 87, (z + y * .40) / 95);
    snowAmounts.push(snowCover(x, z, y));
  }
  // Assign whole faces one material each to keep the vegetation boundary sharp.
  const groundIndex = groundGeometry.index.array;
  const grassFaces = [], rockFaces = [];
  for (let i = 0; i < groundIndex.length; i += 3) {
    const a = groundIndex[i], b = groundIndex[i + 1], c = groundIndex[i + 2];
    const x = (positions.getX(a) + positions.getX(b) + positions.getX(c)) / 3;
    const z = (positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3;
    const faces = rockyTerrain(x, z) ? rockFaces : grassFaces;
    faces.push(a, b, c);
  }
  groundGeometry.setIndex(grassFaces.concat(rockFaces));
  groundGeometry.addGroup(0, grassFaces.length, 0);
  groundGeometry.addGroup(grassFaces.length, rockFaces.length, 1);
  mesh(groundGeometry, [ground, rock], scene);

  // Build a rounded cap and close its raised edge against the underlying rock.
  const packedSnow = [], snowBed = [], snowUV = [], snowIndex = [], rimEdges = [];
  const snowVertices = new Map();
  const seam = .13;
  function snowVertex(a, b = a) {
    const key = a === b ? a : a < b ? `${a}:${b}` : `${b}:${a}`;
    if (snowVertices.has(key)) return snowVertices.get(key);
    const fraction = a === b ? 0 : (seam - snowAmounts[a]) / (snowAmounts[b] - snowAmounts[a]);
    const { lerp } = T.MathUtils;
    const x = lerp(positions.getX(a), positions.getX(b), fraction);
    const z = lerp(positions.getZ(a), positions.getZ(b), fraction);
    const coverage = lerp(snowAmounts[a], snowAmounts[b], fraction);
    const floor = lerp(positions.getY(a), positions.getY(b), fraction);
    const y = floor + snowDepth(x, z, coverage);
    const index = packedSnow.length / 3;
    packedSnow.push(x, y, z);
    snowBed.push(floor);
    snowUV.push((x + y * .31) / 72, (z + y * .42) / 77);
    snowVertices.set(key, index);
    return index;
  }
  for (let i = 0; i < groundIndex.length; i += 3) {
    const triangle = [groundIndex[i], groundIndex[i + 1], groundIndex[i + 2]];
    const face = [], boundary = [];
    for (let j = 0; j < 3; j++) {
      const a = triangle[j], b = triangle[(j + 1) % 3];
      const inside = snowAmounts[a] > seam;
      if (inside) face.push(snowVertex(a));
      if (inside !== (snowAmounts[b] > seam)) {
        const edgeVertex = snowVertex(a, b);
        face.push(edgeVertex);
        boundary.push(edgeVertex);
      }
    }
    for (let j = 1; j < face.length - 1; j++) snowIndex.push(face[0], face[j], face[j + 1]);
    if (boundary.length === 2) {
      const [a, b] = boundary;
      if (face[(face.indexOf(a) + 1) % face.length] === b) rimEdges.push([a, b]);
      else rimEdges.push([b, a]);
    }
  }
  const rimIndex = [], rimFeet = new Map();
  function rimFoot(top) {
    if (rimFeet.has(top)) return rimFeet.get(top);
    const bottom = packedSnow.length / 3;
    packedSnow.push(packedSnow[top * 3], snowBed[top] - .22, packedSnow[top * 3 + 2]);
    snowUV.push(snowUV[top * 2], snowUV[top * 2 + 1] - .035);
    rimFeet.set(top, bottom);
    return bottom;
  }
  for (const [a, b] of rimEdges) {
    const lowerA = rimFoot(a), lowerB = rimFoot(b);
    rimIndex.push(a, lowerA, lowerB, a, lowerB, b);
  }
  const snowGeometry = new T.BufferGeometry();
  snowGeometry.setAttribute("position", new T.Float32BufferAttribute(packedSnow, 3));
  snowGeometry.setAttribute("uv", new T.Float32BufferAttribute(snowUV, 2));
  snowGeometry.setIndex(snowIndex.concat(rimIndex));
  snowGeometry.addGroup(0, snowIndex.length, 0);
  snowGeometry.addGroup(snowIndex.length, rimIndex.length, 1);
  snowGeometry.computeVertexNormals();
  const snowMaterial = landscapeMaterial("snow", "#f4f8ff");
  snowMaterial.bumpScale = .48;
  snowMaterial.roughness = .88;
  const snowRim = snowMaterial.clone();
  snowRim.color.set("#d1e1f4");
  mesh(snowGeometry, [snowMaterial, snowRim], scene);

  function groundContact(x, z) {
    // Sample the same triangles for the trail surface and for planted boots.
    const row = Math.min(rows.length - 2, Math.floor((z - firstZ) / 10));
    const along = (z - rows[row]) / (rows[row + 1] - rows[row]);
    const a = row * (groundColumns + 1), b = a + groundColumns + 1;
    const lerp = T.MathUtils.lerp;
    const edgeX = lerp(positions.getX(a), positions.getX(b), along);
    const farX = lerp(positions.getX(a + groundColumns), positions.getX(b + groundColumns), along);
    const col = Math.max(0, Math.min(groundColumns - 1, Math.floor(groundColumns * (x - edgeX) / (farX - edgeX))));
    const leftX = lerp(positions.getX(a + col), positions.getX(b + col), along);
    const rightX = lerp(positions.getX(a + col + 1), positions.getX(b + col + 1), along);
    const diagonalX = lerp(positions.getX(a + col), positions.getX(b + col + 1), along);
    const leftY = lerp(positions.getY(a + col), positions.getY(b + col), along);
    const rightY = lerp(positions.getY(a + col + 1), positions.getY(b + col + 1), along);
    const diagonalY = lerp(positions.getY(a + col), positions.getY(b + col + 1), along);
    if (x <= leftX) return leftY;
    if (x >= rightX) return rightY;
    if (x < diagonalX) return lerp(leftY, diagonalY, (x - leftX) / (diagonalX - leftX));
    return lerp(rightY, diagonalY, (rightX - x) / (rightX - diagonalX));
  }
  const soilTint = new T.Color("#b99d91");
  const cliffTint = new T.Color("#c2ddff");
  function paintCut(geometry) {
    const position = geometry.attributes.position;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const z = position.getZ(i), y = position.getY(i);
      const alpine = Number(rockyTerrain(position.getX(i), z));
      color.lerpColors(soilTint, cliffTint, alpine);
      color.multiplyScalar(1 - alpine * .14 * Math.sin(y * .054 + z * .083) ** 2);
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    mesh(geometry, cutEarth, scene);
  }
  for (const edge of [0, 1]) {
    paintCut(ribbon(5, (z, depth) => {
      const x = acrossGround(z, edge);
      return [x - (edge * 2 - 1) * depth * cutInset(z), terrainHeight(x, z) - depth * cutDepth(z), z];
    }, (z, depth) => [depth * .35, z / 105]));
  }
  for (const z of [firstZ, lastZ]) {
    const geometry = new T.BufferGeometry();
    const left = acrossGround(z, 0), right = acrossGround(z, 1);
    geometry.setAttribute("position", new T.Float32BufferAttribute([
      left, terrainHeight(left, z), z, right, terrainHeight(right, z), z,
      right - cutInset(z), terrainHeight(right, z) - cutDepth(z), z,
      left + cutInset(z), terrainHeight(left, z) - cutDepth(z), z,
    ], 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute([0,0,1,0,1,1,0,1], 2));
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    paintCut(geometry);
  }
  for (const run of [rows.filter(z => z <= rockTrailStart + 42), rows.filter(z => z >= rockTrailEnd - 42)]) {
    mesh(ribbon(4, (z, fraction) => {
      const width = (11 + Math.sin(z * .075) * 1.3) * trailWidth(z);
      const x = pathX(z) + width * (fraction * 2 - 1);
      return [x, groundContact(x, z) + .85, z];
    }, (z, fraction) => [fraction * .65, z / 58], run), sand, scene);
  }

  const trailRows = Array.from({ length: 590 }, (_, i) => T.MathUtils.lerp(rockTrailStart, rockTrailEnd, i / 589));
  const trailDistances = new Map();
  let walked = 0, previous = rockTrailPoint(rockTrailStart, 0);
  for (const z of trailRows) {
    const current = rockTrailPoint(z, 0);
    walked += Math.hypot(current.x - previous.x, current.z - previous.z);
    trailDistances.set(z, walked);
    previous = current;
  }
  const gravelMaterial = rock.clone();
  gravelMaterial.color.set("#c5b39e");
  gravelMaterial.bumpScale = 1.7;
  const gravelTrail = mesh(ribbon(6, (along, fraction) => {
    const { x, z } = rockTrailPoint(along, fraction * 2 - 1);
    return [x, groundContact(x, z) + .65, z];
  }, (z, fraction) => [fraction * .73, trailDistances.get(z) / 20], trailRows), gravelMaterial, scene);
  gravelTrail.castShadow = false;
  const gravelRows = trailRows.filter((_, i) => i > 13 && i < 575 && i % 3 === 0);
  const gravelBits = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0),
    standard({ color: "#978677", roughness: .98 }), gravelRows.length);
  const pebble = new T.Object3D();
  gravelRows.forEach((along, i) => {
    const side = i % 2 ? 1 : -1;
    const { x, z } = rockTrailPoint(along, side * (.55 + .43 * Math.sin(i * 3.17) ** 2));
    const size = .48 + .82 * Math.sin(i * 1.28) ** 2;
    pebble.position.set(x, groundContact(x, z) + .86, z);
    pebble.rotation.set(.2, i * 2.4, .3);
    pebble.scale.set(size * 1.42, size * .64, size);
    pebble.updateMatrix();
    gravelBits.setMatrixAt(i, pebble.matrix);
  });
  gravelBits.receiveShadow = true;
  scene.add(gravelBits);

  const shadowGround = ribbon(1, (z, fraction) => [
    pathX(z) + (groundWidth(z) + 130) * (fraction * 2 - 1),
    surface(z) - cutDepth(z) - 5,
    z,
  ], (z, fraction) => [fraction, z / 100]);
  const outsideShade = mesh(shadowGround, new T.ShadowMaterial({ opacity: .17, depthWrite: false }), scene);
  outsideShade.castShadow = false;
  outsideShade.renderOrder = 1;

  const treePositions = [];
  for (let z = firstZ + 12; z < lastZ - 12; z += 36) {
    for (const side of [-1, 1]) {
      const width = groundWidth(z);
      const lakeSide = Math.abs(z + 18) < 159 && side > 0;
      const landmark = Math.abs(z - waypoints[1]) < 61 ||
        (side > 0 && [waypoints[2], waypoints[3], waypoints[4]].some(stop => Math.abs(z - stop) < 102));
      if (landmark || lakeSide || random() < .19) continue;
      const x = pathX(z) + side * (22 + random() * (width - 29));
      if (!rockyTerrain(x, z) && mountainRelief(x, z) < 55) {
        treePositions.push({ x, z, size: 13 + random() * 20, rotation: random() * 6.28 });
      }
    }
  }
  const treeTrunks = new T.InstancedMesh(new T.CylinderGeometry(.9, 1.8, 9, 6), standard({ color: "#705842", roughness: .89 }), treePositions.length);
  const needles = new T.InstancedMesh(new T.ConeGeometry(1, 1, 7, 1), standard({ roughness: .91 }), treePositions.length * 3);
  const instance = new T.Object3D();
  for (const [i, tree] of treePositions.entries()) {
    const y = terrainHeight(tree.x, tree.z);
    instance.position.set(tree.x, y + tree.size * .185, tree.z);
    instance.scale.set(1, tree.size / 23, 1);
    instance.rotation.set(0, tree.rotation, 0);
    instance.updateMatrix();
    treeTrunks.setMatrixAt(i, instance.matrix);
    const color = tree.z > 4200 ? ["#172f2b", "#25453b", "#315241"] : ["#16321f", "#234327", "#2a4b2c"];
    for (let layer = 0; layer < 3; layer++) {
      instance.position.y = y + tree.size * (.43 + layer * .235);
      instance.scale.set(tree.size * (.4 - layer * .072), tree.size * .69, tree.size * (.4 - layer * .072));
      instance.rotation.y += .68;
      instance.updateMatrix();
      needles.setMatrixAt(i * 3 + layer, instance.matrix);
      needles.setColorAt(i * 3 + layer, new T.Color(color[layer]));
    }
  }
  for (const set of [treeTrunks, needles]) {
    set.castShadow = true;
    set.receiveShadow = true;
    scene.add(set);
  }

  const lake = new T.Group();
  scene.add(lake);
  castShadowOnGround(lake, 276, 330, .21);
  const shore = mesh(new T.ExtrudeGeometry(shoreline(110, 150), {
    depth: 5, bevelEnabled: true, bevelThickness: 2, bevelSize: 2.5, bevelSegments: 2, steps: 1,
  }), bank, lake, 0, -5, 0);
  shore.rotation.x = -Math.PI / 2;
  const shallows = mesh(horizontalGeometry(shoreline(102, 144), 102, 144), wade, lake, 0, 2.6, 0);
  shallows.rotation.x = -Math.PI / 2;
  const pool = mesh(horizontalGeometry(shoreline(94, 134), 94, 134), water, lake, 4, 3, -4);
  pool.rotation.x = -Math.PI / 2;
  pool.castShadow = false;
  const stone = new T.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 34; i++) {
    const angle = i * Math.PI * 2 / 34 + (random() - .5) * .12;
    const size = 2 + random() * 4.8;
    const rock = mesh(stone, gravel, lake, Math.cos(angle) * 104, 1, Math.sin(angle) * 144);
    rock.scale.set(size * (1 + random() * .55), size * .58, size);
    rock.rotation.set(random(), random() * 6.2, random());
  }

  const dock = new T.Group();
  dock.position.set(-103, 0, 24);
  lake.add(dock);
  for (let i = 0; i < 7; i++) box(dock, [6, 3.8, 25], [i * 6, 10, 0], wood, .45);
  for (const x of [2, 34]) {
    for (const z of [-10, 10]) box(dock, [2.7, 11, 2.7], [x, 5, z], timber, .35);
  }
  tube(dock, [27, 18, 2], [36, 15, -2], 3.6, 3, jeans);
  tube(dock, [29, 18, 6], [39, 14, 7], 3.6, 2.8, jeans);
  tube(dock, [36, 15, -2], [39, 6, -3], 2.9, 2.3, jeans);
  tube(dock, [39, 14, 7], [41, 6, 9], 2.8, 2.2, jeans);
  box(dock, [5.4, 3.8, 4.4], [41, 5.5, -3], boots, 1);
  box(dock, [5.4, 3.8, 4.4], [43, 5.5, 9], boots, 1);
  const torso = mesh(new T.SphereGeometry(1, 20, 14), jacket, dock, 28, 23, 3);
  torso.scale.set(5.2, 8, 6.1);
  mesh(new T.SphereGeometry(4.6, 20, 14), skin, dock, 30, 34, 2);
  mesh(new T.CylinderGeometry(4, 4.2, 2.5, 20), hat, dock, 29.5, 37, 2);
  mesh(new T.CylinderGeometry(6, 6.4, .8, 24), hat, dock, 30.4, 35.8, 2);
  const fishingRig = new T.Group();
  fishingRig.position.set(31, 27, 2);
  dock.add(fishingRig);
  tube(fishingRig, [0, 0, -3], [8, -6, -7], 2.4, 1.75, jacket);
  tube(fishingRig, [8, -6, -7], [15, -1, -12], 1.65, 1.05, skin);
  const rod = new T.CatmullRomCurve3([[12, -2, -10], [19, 2, -15], [34, 11, -24], [52, 14, -34]].map(point => new T.Vector3(...point)));
  mesh(new T.TubeGeometry(rod, 22, .62, 7, false), timber, fishingRig);
  const lineGeometry = new T.BufferGeometry().setFromPoints([new T.Vector3(52, 14, -34), new T.Vector3(55, -7, -39), new T.Vector3(58, -23, -45)]);
  fishingRig.add(new T.Line(lineGeometry, fishingLine));
  const bobber = mesh(new T.SphereGeometry(1.3, 14, 10), bobberPaint, lake, -14, 4, -19);

  const bridge = new T.Group();
  scene.add(bridge);
  castShadowOnGround(bridge, 112, 136, .23);
  const creekOutline = new T.Shape([
    [-129, 23], [-71, 27], [-20, 24], [41, 15], [111, 12], [129, -27], [66, -38], [2, -28], [-63, -19], [-127, -14],
  ].map(([x, y]) => new T.Vector2(x, y)));
  const creek = mesh(horizontalGeometry(creekOutline, 130, 40), water, bridge, 0, .1, 0);
  creek.rotation.x = -Math.PI / 2;
  creek.castShadow = false;
  for (const x of [-15, 15]) box(bridge, [5, 7, 93], [x, 3.4, 0], timber, .65);
  for (let i = 0; i < 14; i++) {
    box(bridge, [46, 3.6, 5.8], [0, 8.4, -41.5 + i * 6.3], i % 4 === 1 ? timber : wood, .63);
  }
  for (const side of [-1, 1]) {
    for (const z of [-39, -13, 13, 39]) {
      box(bridge, [3.8, 22, 3.8], [side * 21, 18.2, z], timber, .42);
      mesh(new T.SphereGeometry(.78, 8, 6), steel, bridge, side * 21, 28.5, z);
    }
    box(bridge, [3, 3.5, 85], [side * 21, 28, 0], wood, .56);
    box(bridge, [2.2, 2.4, 81], [side * 21, 19.5, 0], timber, .37);
  }

  const pack = standard({ color: "#415648", roughness: .87 });
  const shell = standard({ color: "#b66f45", roughness: .83 });
  const strap = standard({ color: "#383d36", roughness: .9 });
  function createHiker(parent) {
    const model = new T.Group();
    parent.add(model);
    const body = new T.Group();
    body.position.y = 16;
    model.add(body);
    box(body, [10, 13, 6], [0, 5, 0], shell, 2.2);
    box(body, [10, 11, 4.8], [0, 5.8, -4.8], pack, 1.4);
    box(body, [8, 5, 2.7], [0, 5, -7], pack, .9);
    for (const x of [-2.9, 2.9]) {
      box(body, [1.15, 10, .7], [x, 5.8, 3.05], strap, .3);
    }
    mesh(new T.SphereGeometry(3.6, 18, 12), skin, body, 0, 15, .7);
    mesh(new T.CylinderGeometry(3.55, 3.9, 2.4, 18), hat, body, 0, 17.1, .55);
    mesh(new T.CylinderGeometry(4.55, 4.55, .68, 18), hat, body, 0, 16.2, 1.1);
    const limbs = [-1, 1].map(side => {
      const hip = new T.Group(), knee = new T.Group(), shoulder = new T.Group();
      hip.position.set(side * 2.6, 16, 0);
      knee.position.y = -7;
      shoulder.position.set(side * 6, 9.5, 0);
      model.add(hip);
      hip.add(knee);
      body.add(shoulder);
      tube(hip, [0, .3, 0], [0, -7.2, 0], 2.05, 1.55, jeans);
      tube(knee, [0, 0, 0], [0, -7.1, 0], 1.63, 1.25, jeans);
      box(knee, [3.25, 2.1, 5], [0, -7.85, 1.15], boots, .52);
      const elbow = new T.Group();
      elbow.position.set(side * .85, -5.5, 0);
      shoulder.add(elbow);
      tube(shoulder, [0, .3, 0], elbow.position.toArray(), 1.7, 1.35, shell);
      const wrist = [side * .25, -4.85, 1.15];
      tube(elbow, [0, 0, 0], wrist, 1.32, 1, shell);
      mesh(new T.SphereGeometry(1.16, 10, 8), skin, elbow, ...wrist);
      return { side, hip, knee, shoulder };
    });
    return { model, body, limbs };
  }

  function poseHiker(hiker, phase, stride, lean) {
    const step = Math.sin(phase) * stride;
    const lift = Math.sin(phase * 2) ** 2 * stride;
    hiker.model.position.y += lift * .9;
    hiker.body.rotation.x = lean;
    hiker.body.rotation.y = step * .11;
    for (const { side, hip, knee, shoulder } of hiker.limbs) {
      hip.rotation.x = -step * side * .52;
      knee.rotation.x = Math.max(0, -step * side) * .6;
      shoulder.rotation.x = step * side * .46 - lean * .4;
    }
  }

  const crossingHiker = createHiker(bridge);
  const summitHiker = createHiker(scene);
  const climberScale = 1.3;
  summitHiker.model.scale.setScalar(climberScale);
  const down = new T.Vector3(0, -1, 0);
  const summitStrides = 46;

  function aimLimb(upper, lower, worldTarget, bend, upperLength, lowerLength) {
    const target = upper.parent.worldToLocal(worldTarget.clone()).sub(upper.position);
    const axis = target.clone().normalize();
    const distance = T.MathUtils.clamp(target.length(), Math.abs(upperLength - lowerLength) + .08, upperLength + lowerLength - .08);
    const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
    const normal = bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const joint = axis.clone().multiplyScalar(along)
      .addScaledVector(normal, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
    upper.quaternion.setFromUnitVectors(down, joint.clone().normalize());
    const endDirection = axis.multiplyScalar(distance).sub(joint).applyQuaternion(upper.quaternion.clone().invert()).normalize();
    lower.quaternion.setFromUnitVectors(down, endDirection);
  }

  function bootContact(progress, side) {
    const offset = side > 0 ? .5 : 0;
    const beat = progress * summitStrides + offset;
    const step = Math.floor(beat);
    const release = T.MathUtils.smoothstep(beat - step, .60, 1);
    const placement = index => {
      const p = T.MathUtils.clamp((index - offset + .28) / summitStrides, hikeStart, 1);
      const { x, z } = summitPosition(p);
      const ahead = summitPosition(Math.min(1, p + .025));
      const behind = summitPosition(Math.max(0, p - .025));
      const dx = ahead.x - behind.x, dz = ahead.z - behind.z;
      const reach = 3.25 * side;
      const tangentLength = Math.hypot(dx, dz);
      const px = x + dz * reach / tangentLength, pz = z - dx * reach / tangentLength;
      return new T.Vector3(px, groundContact(px, pz) + 2.7 * climberScale, pz);
    };
    const target = placement(step).lerp(placement(step + 1), release);
    target.y = Math.max(target.y, groundContact(target.x, target.z) + 2.7 * climberScale);
    target.y += Math.sin(release * Math.PI) * 3.5 * T.MathUtils.smoothstep(progress, hikeStart, hikeStart + .012) *
      (1 - T.MathUtils.smoothstep(progress, .965, 1));
    return target;
  }

  function walkToOverlook(summit) {
    const { x, z, progress } = summit;
    const { model, body, limbs } = summitHiker;
    const ahead = summitPosition(Math.min(1, progress + .008));
    const behind = summitPosition(Math.max(0, progress - .008));
    const forward = new T.Vector3(ahead.x - behind.x, 0, ahead.z - behind.z).normalize();
    const lateral = new T.Vector3(forward.z, 0, -forward.x);
    const moving = T.MathUtils.smoothstep(progress, hikeStart, hikeStart + .018) * (1 - T.MathUtils.smoothstep(progress, .975, 1));
    const phase = progress * Math.PI * 2 * summitStrides;
    const weight = Math.sin(phase) * moving;
    const floor = groundContact(x, z);
    const ledge = groundContact(x + forward.x * 9, z + forward.z * 9);
    const hipY = floor + climberScale * (15.4 + .34 * Math.cos(phase * 2) * moving);
    model.position.set(x + lateral.x * weight, hipY - climberScale * 16, z + lateral.z * weight);
    model.rotation.y = Math.atan2(forward.x, forward.z);
    body.rotation.set(.045 + moving * (.08 + Math.min(.12, Math.max(0, ledge - floor) * .035)), weight * .075, weight * .03);
    model.updateMatrixWorld(true);
    for (const { side, hip, knee, shoulder } of limbs) {
      const foot = bootContact(progress, side);
      aimLimb(hip, knee, foot, new T.Vector3(side * .18, 0, 1), 7, 8);
      shoulder.rotation.x = .29 * weight * side - .08;
    }
  }

  const { car, cream, tail } = createVehicle();
  scene.add(car);
  car.scale.setScalar(23);
  car.rotation.y = 1.52;
  castShadowOnGround(car, 4.5, 6.8, .34);

  const switchZ = waypoints[2];
  const switchX = pathX(switchZ) + 37;
  const switchY = terrainHeight(switchX, switchZ);
  for (const side of [-1, 1]) {
    box(scene, [3, 11, 11], [switchX + side * 14, switchY + 5.2, switchZ], steel, .5);
  }
  for (let i = 0; i < 3; i++) {
    box(scene, [37, 2.8, 4.2], [switchX, switchY + 11.7, switchZ - 5 + i * 4.4], wood, .45);
    box(scene, [37, 3.2, 2.5], [switchX, switchY + 15 + i * 3.5, switchZ - 6.5], timber, .45);
  }
  for (const side of [-1, 1]) box(scene, [2.7, 13, 2.7], [switchX + side * 14, switchY + 16, switchZ - 7], steel, .45);
  const seatedHiker = createHiker(scene);
  const seatTop = switchY + 11.7 + 2.8 / 2;
  const footGround = terrainHeight(switchX, switchZ + 12);
  seatedHiker.model.position.set(switchX, seatTop + 2 - 16, switchZ + 4.5);
  seatedHiker.body.rotation.x = .06;
  for (const { hip, knee, shoulder } of seatedHiker.limbs) {
    hip.rotation.x = -Math.PI / 2;
    knee.rotation.x = Math.PI / 2;
    knee.scale.y = (seatTop + 2 - footGround) / 8.9;
    shoulder.rotation.x = -.56;
  }
  const stars = new T.Group();
  const skyScene = new T.Scene();
  skyScene.environment = reflections.texture;
  skyScene.environmentIntensity = .6;
  skyScene.add(stars, new T.AmbientLight("#fff2d7", 1.2));
  const starOutline = new T.Shape(Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    const radius = i % 2 === 0 ? 1 : .28;
    return new T.Vector2(Math.sin(angle) * radius, Math.cos(angle) * radius);
  }));
  const starGeometry = new T.ExtrudeGeometry(starOutline, {
    depth: .46, bevelEnabled: true, bevelThickness: .13, bevelSize: .095, bevelSegments: 2, steps: 1,
  });
  starGeometry.center();
  const gold = standard({ color: "#fbd48c", emissive: "#bb7032", emissiveIntensity: .68, roughness: .34, metalness: .21 });
  const silverStar = standard({ color: "#ddefff", emissive: "#8bb2d2", emissiveIntensity: .75, roughness: .32, metalness: .16, transparent: true });
  const projectStars = Array.from({ length: route.projectStarCount }, () => {
    const model = new T.Mesh(starGeometry, gold.clone());
    stars.add(model);
    return model;
  });
  const backgroundStars = Array.from({ length: 23 }, (_, i) => {
    const model = new T.Mesh(starGeometry, silverStar);
    const entry = { model, x: .08 + random() * .88, y: .08 + random() * .83, depth: 165 + 13 * i, size: .75 + random() * 1.9, phase: random() * 6.28 };
    stars.add(model);
    return entry;
  });
  stage.append(renderer.domElement);

  return {
    dispose() {
      for (const model of projectStars) model.material.dispose();
      gold.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
    draw(view) {
      if (renderer.getContext().isContextLost()) throw new Error("The 3D context was lost");
      const { width, height, unit, centerX, centerY, terrainTop, x, z, elevation, pitch, yaw, lakeAt, bridgeAt, carAt,
        darkness, sunset, ratio, projectPoints, skyHeight, skyOffset, time, bridgeWalk, summit, cast, lakeInFrame } = view;
      if (!width || !height || !unit) return;
      if (renderer.domElement.width !== width || renderer.domElement.height !== height) renderer.setSize(width, height, false);

      lake.position.set(...lakeAt);
      bridge.position.set(...bridgeAt);
      car.position.set(...carAt);
      car.visible = Math.abs(carAt[2] - z) < 580;
      if (lakeInFrame) {
        waterMap.offset.set(time * .000012 % 1, .047 * Math.sin(time * .00073));
        fishingRig.rotation.z = .019 * Math.sin(time * .0018);
        bobber.position.y = 4.12 + .42 * Math.sin(time * .004);
      }
      crossingHiker.model.visible = cast.crossing;
      if (cast.crossing) {
        crossingHiker.model.position.set(0, 10.2, -35 + 70 * bridgeWalk);
        poseHiker(crossingHiker, bridgeWalk * Math.PI * 8, time && bridgeWalk < 1 ? Math.sin(Math.PI * bridgeWalk) ** .4 : 0, .04);
      }
      seatedHiker.model.visible = cast.seated;
      summitHiker.model.visible = cast.summit;
      if (cast.summit) walkToOverlook(summit);
      sun.color.lerpColors(sunDay, sunDusk, sunset).lerp(sunNight, darkness);
      renderer.toneMappingExposure = .97 + .16 * darkness;
      sun.intensity = 2.72 - 1.54 * darkness;
      fill.intensity = 1.47 - .53 * darkness;
      scene.environmentIntensity = .8 - .42 * darkness;
      cream.emissiveIntensity = .09 + .9 * darkness;
      tail.emissiveIntensity = .12 + .46 * darkness;
      sun.target.position.set(x, elevation, z);
      const sunAngle = sunset * (1 - darkness);
      sun.position.set(x - 490 + 1250 * sunAngle, elevation + 890 - 635 * sunAngle, z - 400 + 100 * sunAngle);
      focus.set(x, elevation, z);
      const horizontal = 2200 * Math.cos(pitch);
      camera.position.set(x - horizontal * Math.sin(yaw), elevation + 2200 * Math.sin(pitch), z + horizontal * Math.cos(yaw));
      camera.lookAt(focus);
      Object.assign(camera, {
        left: -centerX / unit, right: (width - centerX) / unit,
        top: centerY / unit, bottom: (centerY - height) / unit, near: 1, far: 7600,
      });
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      function placeStar(model, screenX, screenY, distance) {
        model.position.set(2 * screenX / width - 1, 1 - 2 * screenY / height, -.89 + distance / 2500).unproject(camera);
      }
      stars.visible = darkness > .5;
      if (stars.visible) {
        silverStar.opacity = Math.min(1, (darkness - .5) * 2.4);
        for (const { model, x: across, y: down, depth: distance, size, phase } of backgroundStars) {
          const bounce = Math.sin(time * .00084 + phase) * 3.5 * ratio;
          placeStar(model, width * across, skyOffset + skyHeight * down + bounce, distance);
          model.scale.setScalar(size * ratio / unit);
          model.rotation.set(.35, Math.sin(time * .00055 + phase) * .74, phase);
        }
        for (const [index, model] of projectStars.entries()) {
          const point = projectPoints[index];
          model.visible = Boolean(point);
          if (!point) continue;
          placeStar(model, point[0], point[1], 292);
          model.material.emissiveIntensity += ((point[2] ? 1.55 : .68) - model.material.emissiveIntensity) * .28;
          model.scale.setScalar((index % 2 ? 8.5 : 10.5) * ratio / unit);
          model.quaternion.copy(camera.quaternion);
          model.rotateY(Math.sin(time * .00125 + index * .67) * .54);
          model.rotateZ(Math.sin(time * .0007 + index * .87) * .12);
        }
      }
      renderer.clear();
      renderer.setScissor(0, 0, width, height - terrainTop);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      if (stars.visible) renderer.render(skyScene, camera);
    },
  };
};
