import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { plans } from './plans.mjs';
import { createBuilding } from './model.mjs';
import { kitchenClearHeight, storeyHeight } from './section.mjs';

export function startViewer() {
  const byId = id => document.getElementById(id);
  const viewport = byId('canvas-wrap');
  const scene = new T.Scene();
  scene.background = new T.Color(0xe6eae1);
  const building = createBuilding();
  scene.add(building.root);
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.setAttribute('aria-label', '可拖曳旋轉的四層住宅模型');
    viewport.appendChild(renderer.domElement);
  } catch (error) {
    byId('message').textContent = '無法啟動 WebGL。仍可下載 GLB 模型或查看平面圖。';
    byId('message').hidden = false;
    console.error(error);
  }

  scene.add(new T.HemisphereLight(0xf9fcff, 0xb2a393, 2.35));
  const sun = new T.DirectionalLight(0xfff3de, 2.7);
  sun.position.set(-8, 23, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left:-15, right:15, top:18, bottom:-18, near:0.1, far:58});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.018;
  scene.add(sun);

  const ground = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ color: 0xd1dbcf, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.28;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new T.GridHelper(60, 60, 0x93a897, 0x93a897);
  grid.position.y = -0.276;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);
  const datum = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(-4.2,0,-6.7), new T.Vector3(4.2,0,-6.7)]),
    new T.LineBasicMaterial({ color: 0x687c6c })
  );
  scene.add(datum);

  const camera = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 130);
  const controls = renderer && new OrbitControls(camera, renderer.domElement);
  if (controls) {
    controls.enableDamping = true;
    controls.dampingFactor = 0.14;
    controls.maxPolarAngle = Math.PI / 2;
    controls.minZoom = 0.55;
    controls.maxZoom = 5;
  }
  const state = { floor: -1, original: 0, exploded: true, cut: true, view: 'orbit' };
  const floorButtons = [];
  const planButtons = [];
  const originalLinks = plans.map(plan => {
    const jpeg = Uint8Array.from(atob(plan.preview.split(',')[1]), character => character.charCodeAt(0));
    return URL.createObjectURL(new Blob([jpeg], { type: 'image/jpeg' }));
  });

  function setOriginal(index) {
    state.original = index;
    const plan = plans[index];
    const [x,y,w,h] = plan.crop;
    const crop = byId('plan-crop');
    crop.style.aspectRatio = w + ' / ' + h;
    const image = byId('plan-image');
    image.src = plan.preview;
    image.alt = plan.id + ' 原始平面圖';
    image.style.width = (plan.imageWidth / w * 100) + '%';
    image.style.left = (-x / w * 100) + '%';
    image.style.top = (-y / h * 100) + '%';
    byId('plan-link').href = originalLinks[index];
    planButtons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  }

  function addButton(parent, text, action, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    if (typeof text === 'string') button.textContent = text;
    else button.append(...text);
    button.addEventListener('click', action);
    parent.append(button);
    return button;
  }

  for (const [index, label] of ['全棟總覽', ...plans.map(plan => plan.title)].entries()) {
    const number = document.createElement('span');
    number.className = 'number';
    number.textContent = index ? plans[index - 1].id : '▦';
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';
    floorButtons.push(addButton(byId('floors'), [number, document.createTextNode(label), arrow], () => {
      state.floor = index - 1;
      if (index) setOriginal(index - 1);
      update();
    }, 'floor'));
  }
  plans.forEach((plan, index) => {
    planButtons.push(addButton(byId('plan-tabs'), plan.id, () => setOriginal(index)));
  });

  byId('explode').onclick = () => {
    state.exploded = state.floor >= 0 || !state.exploded;
    state.floor = -1;
    state.view = 'orbit';
    if (state.exploded) state.cut = true;
    update();
  };
  byId('cutaway').onclick = () => { state.cut = !state.cut; update(false); };
  byId('top').onclick = () => {
    state.view = state.view === 'top' ? 'orbit' : 'top';
    if (state.view === 'top' && state.floor === -1) {
      state.floor = state.original;
      state.cut = true;
    }
    update();
  };
  byId('elevation').onclick = () => {
    if (state.view === 'elevation') {
      state.view = 'orbit';
    } else {
      state.floor = -1;
      state.exploded = false;
      state.cut = false;
      state.view = 'elevation';
    }
    update();
  };
  byId('reset').onclick = () => { state.view = 'orbit'; update(); };

  const visibleBounds = new T.Box3();
  function direction() {
    if (state.view === 'top') return new T.Vector3(0,1,0.0001);
    if (state.view === 'elevation') return new T.Vector3(0,0,-1);
    return new T.Vector3(0.95,0.89,-1.1);
  }

  function fit(resetCamera, resetZoom = resetCamera) {
    if (!renderer) return;
    const width = Math.max(1, viewport.clientWidth);
    const height = Math.max(1, viewport.clientHeight);
    renderer.setSize(width, height, false);
    if (visibleBounds.isEmpty()) return;
    const center = visibleBounds.getCenter(new T.Vector3());
    if (resetCamera) {
      controls.target.copy(center);
      camera.position.copy(center).addScaledVector(direction().normalize(), 36);
      if (resetZoom) camera.zoom = 1;
      controls.update();
    }
    const [min, max] = [visibleBounds.min, visibleBounds.max];
    camera.updateMatrixWorld();
    let halfW = 0;
    let halfH = 0;
    const localCenter = center.clone().applyMatrix4(camera.matrixWorldInverse);
    for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
      const point = new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
      halfW = Math.max(Math.abs(point.x - localCenter.x), halfW);
      halfH = Math.max(Math.abs(point.y - localCenter.y), halfH);
    }
    const aspect = width / height;
    const view = Math.max(halfH, halfW / aspect) * (width < 490 ? 1.27 : 1.16);
    Object.assign(camera, {left:-view * aspect, right:view * aspect, top:view, bottom:-view});
    camera.updateProjectionMatrix();
  }

  function update(resetCamera = true) {
    const showingAll = state.floor === -1;
    const elevation = state.view === 'elevation';
    const top = state.view === 'top';
    for (const [index, floor] of building.floors.entries()) {
      floor.group.visible = showingAll || index === state.floor;
      floor.group.position.y = showingAll ? index * (storeyHeight + (state.exploded ? 1.95 : 0)) : 0;
      for (const wallGroup of floor.walls) wallGroup.scale.y = state.cut ? 0.43 : 1;
      floor.roof.visible = showingAll && !state.cut && !state.exploded;
    }
    if (state.floor === 3) {
      // Show the actual incoming stairs through the 4F slab opening.
      building.root.add(building.floors[2].stairs);
      building.floors[2].stairs.position.y = -storeyHeight;
    } else {
      building.floors[2].group.add(building.floors[2].stairs);
      building.floors[2].stairs.position.y = 0;
    }
    const floorTitle = showingAll ? '全棟' : plans[state.floor].id + ' · ' + plans[state.floor].title;
    const viewTitle = elevation ? ' · 立面' : top ? ' · 俯視' : showingAll && state.exploded ? ' · 分層' : '';
    byId('viewport-title').textContent = floorTitle + viewTitle;
    byId('explode').setAttribute('aria-pressed', showingAll && state.exploded);
    byId('cutaway').setAttribute('aria-pressed', state.cut);
    byId('top').setAttribute('aria-pressed', top);
    byId('elevation').setAttribute('aria-pressed', elevation);
    if (controls) controls.enableRotate = !elevation;
    floorButtons.forEach((button, index) => button.setAttribute('aria-pressed', index - 1 === state.floor));
    scene.updateMatrixWorld(true);
    visibleBounds.makeEmpty();
    for (const floor of building.floors) if (floor.group.visible) visibleBounds.expandByObject(floor.group);
    ground.position.y = state.floor === 3 ? -3.12 : showingAll || state.floor === 0 ? -0.006 : -0.28;
    grid.position.y = ground.position.y + 0.004;
    ground.visible = grid.visible = showingAll && !state.cut && !state.exploded && !top && !elevation;
    datum.visible = elevation && (showingAll || state.floor === 0);
    byId('hint').textContent = datum.visible ? '入口 ±0.00 m · 右翼廚房 −1.50 m · 淨高 ' + kitchenClearHeight.toFixed(2) + ' m'
      : elevation ? '滾動縮放 · 右鍵拖曳平移' : '拖曳旋轉 · 滾動縮放 · 右鍵拖曳平移';
    fit(resetCamera);
  }

  setOriginal(0);
  update();
  if (renderer) {
    renderer.render(scene, camera);
    byId('message').hidden = true;
    new ResizeObserver(() => fit(false)).observe(viewport);
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });
  }
}
