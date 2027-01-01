window.createTrailModels = function createTrailModels(T, renderer, RoundedBoxGeometry) {
  let seed = 17239;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function rockHash(x, y, period, salt) {
    const column = (x + period) % period, row = (y + period) % period;
    let value = Math.imul(column + salt, 0x9e3779b1) ^ Math.imul(row - salt, 0x85ebca77);
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
  }

  function rockNoise(u, v, cells, salt) {
    const x = u * cells, y = v * cells;
    const column = Math.floor(x), row = Math.floor(y);
    const dx = x - column, dy = y - row;
    const sx = dx * dx * (3 - 2 * dx), sy = dy * dy * (3 - 2 * dy);
    const a = rockHash(column, row, cells, salt), b = rockHash(column + 1, row, cells, salt);
    const c = rockHash(column, row + 1, cells, salt), d = rockHash(column + 1, row + 1, cells, salt);
    const top = a + (b - a) * sx, bottom = c + (d - c) * sx;
    return top + (bottom - top) * sy;
  }

  function fracturedRock(u, v, grain) {
    const fields = rockNoise(u, v, 7, 29);
    const chips = rockNoise(u, v, 29, 11);
    const grains = rockNoise(u, v, 94, 53);
    const cells = 17;
    const x = u * cells + .38 * (chips - .5);
    const y = v * cells + .43 * (fields - .5);
    const column = Math.floor(x), row = Math.floor(y);
    let closest = Infinity, runnerUp = Infinity, fragment = 0;
    for (let j = row - 1; j <= row + 1; j++) {
      for (let i = column - 1; i <= column + 1; i++) {
        const dx = x - i - (.12 + .76 * rockHash(i, j, cells, 7));
        const dy = y - j - (.12 + .76 * rockHash(i, j, cells, 19));
        const distance = dx * dx + dy * dy;
        if (distance < closest) {
          runnerUp = closest;
          closest = distance;
          fragment = rockHash(i, j, cells, 43);
        } else {
          runnerUp = Math.min(runnerUp, distance);
        }
      }
    }
    const crack = Math.max(0, 1 - (runnerUp - closest) / (.032 + .10 * chips)) * (.23 + .77 * fields);
    const minerals = Math.max(0, (grains - .69) * 3.2) * 21;
    const stone = 178 + 39 * (fields - .5) + 34 * (fragment - .5) + 26 * (chips - .5) +
      19 * (grains - .5) + 15 * (grain - .5) - 46 * crack + minerals;
    return [stone + 3 + 5 * fields, stone + 1, stone - 4 + 5 * chips];
  }

  function texture(kind) {
    const canvas = document.createElement("canvas");
    const size = canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const index = (y * size + x) * 4;
        const noise = random(), band = Math.sin(x * .076) * Math.cos(y * .037);
        let rgb;
        if (kind === "paint") {
          const tint = noise * 12 + band * 7;
          const dust = Math.pow(y / size, 5) * 19 + Math.sin(x * .025) * 3;
          rgb = [151 + tint + dust, 158 + tint + dust * .55, 128 + tint + dust * .62];
        } else if (kind === "rubber") {
          const speck = 26 + noise * 20 + band * 6;
          rgb = [speck, speck + 1, speck];
          } else if (kind === "wood") {
            const grain = Math.sin(x * .34 + Math.sin(y * .021) * 1.7) * 11;
            const detail = Math.sin(x * 1.56 + Math.sin(y * .071)) * 3 + noise * 9;
            rgb = [136 + grain + detail, 104 + grain + detail, 71 + grain + detail * .8];
          } else if (kind === "water") {
            const bands = Math.sin(y * .24 + Math.sin(x * .027) * 2.6) * 8;
            const flecks = Math.sin(x * .013 + y * .051) * 7 + noise * 4;
            rgb = [51 + bands + flecks, 112 + bands + flecks, 127 + bands + flecks];
          } else if (kind === "alpine-rock") {
            rgb = fracturedRock(x / size, y / size, noise);
          } else if (kind === "snow") {
            const powder = 224 + noise * 23 + band * 3;
            rgb = [powder, powder + 2, powder + 5];
          } else if (kind === "terrain" || kind === "path") {
            const stone = (Math.sin(x * .047 + Math.sin(y * .03) * 2) + 1) * 5;
            const flecks = noise * 34 + stone;
            const grain = 166 + flecks;
            rgb = kind === "terrain" ? [grain, grain, grain] : [149 + flecks, 123 + flecks, 86 + flecks];
          } else {
          const grit = noise * 35 + band * 17;
          rgb = [127 + grit, 113 + grit, 89 + grit];
        }
        for (let channel = 0; channel < 3; channel++) image.data[index + channel] = rgb[channel];
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (kind === "soil") {
      for (let i = 0; i < 2400; i++) {
        const light = random() > .48;
        ctx.fillStyle = light ? "#d2b79566" : "#4a413536";
        ctx.beginPath();
        ctx.ellipse(random() * size, random() * size, .65 + random() * 3.3, .5 + random() * 1.9, random() * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  const standard = parameters => new T.MeshStandardMaterial(parameters);
  function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, size, position, material, bevel = .04) {
    return mesh(new RoundedBoxGeometry(...size, 2, bevel), material, parent, ...position);
  }

  function createVehicle() {
    const bodyPaint = new T.MeshPhysicalMaterial({ map: texture("paint"), roughness: .48, metalness: .3, clearcoat: .28, clearcoatRoughness: .34 });
    const tread = standard({ map: texture("rubber"), roughness: .91 });
    const dark = standard({ color: "#252d2c", roughness: .7 });
    const silver = standard({ color: "#9ba4a2", metalness: .78, roughness: .28 });
    const glass = new T.MeshPhysicalMaterial({ color: "#1a3540", roughness: .16, metalness: .3, clearcoat: .85 });
    const cream = standard({ color: "#f1e5bd", emissive: "#ffce6c", emissiveIntensity: .1, roughness: .23 });
    const tail = standard({ color: "#a73326", emissive: "#db3823", emissiveIntensity: .12, roughness: .26 });
    const hood = standard({ color: "#353c36", roughness: .64 });
    const car = new T.Group();


    function loft(sections, material) {
      const points = [], uvs = [];
      const ring = ([z, w, y, h]) => [
        [-w * .86, y, z], [w * .86, y, z], [w, y + .13, z],
        [w, h - .08, z], [w * .9, h, z], [-w * .9, h, z],
        [-w, h - .08, z], [-w, y + .13, z],
      ];
      function triangle(a, b, c, ta, tb, tc) {
        points.push(...a, ...b, ...c);
        uvs.push(...ta, ...tb, ...tc);
      }
      for (let i = 1; i < sections.length; i++) {
        const a = ring(sections[i - 1]), b = ring(sections[i]);
        for (let j = 0; j < a.length; j++) {
          const k = (j + 1) % a.length;
          const u0 = (j % 2) * .08, u1 = 1 - u0;
          const v0 = (sections[i - 1][0] + 2.65) / 5.3, v1 = (sections[i][0] + 2.65) / 5.3;
          triangle(a[j], b[j], b[k], [u0,v0], [u0,v1], [u1,v1]);
          triangle(a[j], b[k], a[k], [u0,v0], [u1,v1], [u1,v0]);
        }
      }
      for (const section of [sections[0], sections[sections.length - 1]]) {
        const end = ring(section);
        for (let i = 1; i < end.length - 1; i++) {
          const vertices = section === sections[0] ? [end[0],end[i + 1],end[i]] : [end[0],end[i],end[i + 1]];
          triangle(...vertices, [0,0], [.5,1], [1,0]);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      material.side = T.DoubleSide;
      return mesh(geometry, material, car);
    }

    loft([[-2.61,.88,.57,1.31],[-2.42,1.02,.49,1.45],[-1.62,1.04,.52,1.54],[.35,1.05,.55,1.56],
      [2.2,1.01,.55,1.52],[2.52,.94,.59,1.42]], bodyPaint);
    loft([[-1.32,.95,1.43,1.59],[-.73,.91,1.48,2.19],[-.52,.90,1.47,2.24],
      [1.82,.87,1.47,2.22],[2.18,.91,1.49,1.75],[2.23,.93,1.48,1.63]], glass);
    box(car, [1.76,.10,2.51], [0,2.23,.59], bodyPaint, .06);
    box(car, [1.95,.23,.29], [0,.70,-2.55], dark);
    box(car, [1.89,.21,.27], [0,.72,2.52], dark);
    box(car, [1.13,.42,.045], [0,1.11,-2.627], dark, .07);
    for (let i = 0; i < 5; i++) box(car, [1.01,.021,.035], [0,.98 + i * .055,-2.659], silver, .005);
    box(car, [.44,.18,.039], [0,.78,-2.709], hood, .015);
    box(car, [.46,.19,.035], [0,1.09,2.54], hood, .01);
    for (const side of [-1,1]) {
      box(car, [.42,.19,.085], [side * .735,1.22,-2.584], cream);
      box(car, [.19,.30,.075], [side * .781,1.27,2.529], tail);
      box(car, [.11,.14,2.88], [side * 1.015,.64,.35], dark);
      for (const z of [-.19, .84, 1.65]) {
        const pillar = box(car,[.055,.67,.105],[side * .905,1.85,z],dark,.013);
        pillar.rotation.z = side * .08;
      }
      for (const z of [-.40,.71]) box(car,[.043,.045,.21],[side * 1.039,1.334,z],dark,.018);
      box(car,[.18,.11,.19],[side * 1.044,1.64,-.84],dark);
      box(car,[.28,.14,.18],[side * 1.17,1.668,-.84],bodyPaint,.04);
      box(car,[.055,.08,2.39],[side*.73,2.345,.58],dark,.018);
      for (const z of [-.49,.28,1.11,1.67]) box(car,[1.51,.065,.09],[0,2.354,z],dark,.016);
    }

    for (const side of [-1, 1]) {
      for (const z of [-1.63,1.58]) {
        const wheel = new T.Group();
        wheel.position.set(side * 1.025, .564, z);
        wheel.rotation.z = Math.PI / 2 * side;
        car.add(wheel);
        mesh(new T.CylinderGeometry(.55,.55,.36,48,1),tread,wheel);
        mesh(new T.TorusGeometry(.45,.104,14,48),tread,wheel,0,.17,0).rotation.x = Math.PI / 2;
        mesh(new T.CylinderGeometry(.34,.34,.08,32),silver,wheel,0,.204,0);
        mesh(new T.CylinderGeometry(.283,.283,.088,32),dark,wheel,0,.215,0);
        mesh(new T.CylinderGeometry(.112,.112,.126,24),silver,wheel,0,.228,0);
        const lugGeometry = new RoundedBoxGeometry(.066,.024,.234,1,.006);
        const blocks = new RoundedBoxGeometry(.105,.115,.085,1,.011);
        for (let i = 0; i < 8; i++) {
          const angle = Math.PI * 2 * i / 8;
          const spoke = mesh(lugGeometry,silver,wheel,Math.sin(angle)*.18,.272,Math.cos(angle)*.18);
          spoke.rotation.y = angle;
        }
        for (let i = 0; i < 36; i++) {
          const angle = Math.PI * 2 * i / 36;
          for (const row of [-1,1]) {
            const stagger = angle + row * .037;
            const lug = mesh(blocks,tread,wheel,Math.sin(stagger)*.556,row*.105,Math.cos(stagger)*.556);
            lug.rotation.y = stagger + row * .16;
          }
        }
      }
    }

    const jacket = standard({ color: "#9e6740", roughness: .94 });
    const jeans = standard({ color: "#435866", roughness: .95 });
    const boots = standard({ color: "#514038", roughness: .9 });
    const skin = standard({ color: "#c69471", roughness: .87 });
    const cap = standard({ color: "#9c8b62", roughness: .82 });
    function limb(a,b,r,material) {
      const start = new T.Vector3(...a), end = new T.Vector3(...b);
      const axis = end.clone().sub(start);
      const center = start.clone().add(end).multiplyScalar(.5);
      const part = mesh(new T.CapsuleGeometry(r,Math.max(.04,axis.length()-2*r),5,12),material,car,...center.toArray());
      part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    }
    const torso = mesh(new T.SphereGeometry(1,24,14),jacket,car,-.06,2.47,.38);
    torso.scale.set(.23,.13,.39);
    limb([-.17,2.46,.65],[-.24,2.46,1.01],.108,jeans);
    limb([.09,2.46,.66],[.20,2.46,1.02],.107,jeans);
    limb([-.24,2.46,1.04],[-.21,2.45,1.32],.085,jeans);
    limb([.20,2.46,1.04],[.16,2.46,1.35],.085,jeans);
    box(car,[.16,.145,.24],[-.21,2.48,1.39],boots,.035);
    box(car,[.16,.145,.24],[.16,2.48,1.41],boots,.035);
    limb([-.23,2.46,.23],[-.4,2.45,-.02],.065,jacket);
    limb([.12,2.47,.23],[.22,2.46,-.018],.065,jacket);
    limb([-.4,2.45,-.02],[-.22,2.47,-.24],.057,jacket);
    limb([.22,2.46,-.018],[.05,2.48,-.24],.057,jacket);
    const head = mesh(new T.SphereGeometry(.127,24,16),skin,car,-.08,2.48,-.09);
    head.scale.z = 1.23;
    const hat = mesh(new T.SphereGeometry(.13,24,16,0,Math.PI*2,0,Math.PI*.53),cap,car,-.08,2.492,-.12);
    hat.rotation.x = -.5;
    hat.scale.z = 1.25;

    return { car, cream, tail };
  }

  return { texture, random, standard, mesh, box, createVehicle };
};
