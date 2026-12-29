import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AVATAR_MAP } from '/shared/avatars.js';
import { ROLE_MAP } from '/shared/roles.js';
import {
  createWoodTexture,
  createFeltTexture,
  createFloorTexture,
  createPaperSlipTexture,
  createRevealedCardTexture,
  createAvatarFaceTexture,
  createNameplateTexture
} from './textures.js';

const TABLE_RADIUS = 3.55;
const FELT_RADIUS = 3.0;
const SEAT_RADIUS = 4.45;
const TABLE_TOP_Y = 0.25;

export class KallanumScene3D {
  constructor(container, { onSlipClick, onSeatClick } = {}) {
    this.container = container;
    this.onSlipClick = onSlipClick || (() => {});
    this.onSeatClick = onSeatClick || (() => {});

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#3b9be8');
    this.scene.fog = new THREE.Fog('#3b9be8', 22, 52);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 85);
    this.camera.position.set(0, 7.6, 11.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.target.set(0, 0.4, 0);
    this.controls.update();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    // Shared reusable textures
    this.paperTex = createPaperSlipTexture();

    // State caches
    this.seats = new Map(); // playerId -> seatObj
    this.slips = new Map(); // slipIndex -> slipObj
    this.particles = [];
    this.currentDealId = null;
    this.interactiveMode = 'none'; // 'none' | 'pick' | 'hunt'
    this.hoveredSlipIndex = null;
    this.hoveredSeatId = null;
    this.youId = null;
    this.phase = 'HOME';
    this.lang = 'en';
    this.cameraLerp = null;
    this.autoOrbit = true;
    this.spotlightTargetId = null;
    this.spotlightActive = false;
    this.spotlightShake = 0;
    this.sirenMeshes = [];
    this.jailDrops = [];
    this.clock = new THREE.Clock();
    this.lastState = null;

    this._setupLights();
    this._setupEnvironment();
    this._bindEvents();

    this.rafId = requestAnimationFrame(this._animate);
  }

  _setupLights() {
    // Warm sunlit veranda hemisphere fill
    const hemi = new THREE.HemisphereLight('#fff6e0', '#8f6c47', 1.1);
    hemi.position.set(0, 14, 0);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    // Golden-hour key sunlight
    const key = new THREE.DirectionalLight('#fff0cf', 1.55);
    key.position.set(7.5, 13, 6.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 32;
    const d = 8.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);
    this.keyLight = key;

    // Soft cool-teal bounce rim light from opposite side for depth
    const rim = new THREE.DirectionalLight('#c4ebe2', 0.55);
    rim.position.set(-8, 6, -7);
    this.scene.add(rim);
    this.rimLight = rim;

    // Dramatic Arrest Spotlight (activated only during SPOTLIGHT drumroll phase)
    const spot = new THREE.SpotLight('#fff1ba', 0, 28, Math.PI * 0.14, 0.52, 0.8);
    spot.position.set(0, 8.8, 0);
    spot.castShadow = false;
    this.scene.add(spot);
    this.scene.add(spot.target);
    this.spotlight = spot;

    const coneGeo = new THREE.ConeGeometry(1.75, 8.6, 32, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#ffe89a',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, 4.1, 0);
    cone.visible = false;
    this.scene.add(cone);
    this.spotlightCone = cone;
  }

  _setupEnvironment() {
    const woodTex = createWoodTexture();
    const feltTex = createFeltTexture();
    const floorTex = createFloorTexture();

    // Courtyard Athangudi-inspired floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(30, 64),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.78,
        metalness: 0.04
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle circular carved teak table group
    const tableGroup = new THREE.Group();

    // Thick teak table base disc
    const tableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(TABLE_RADIUS, TABLE_RADIUS * 0.96, 0.44, 64),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.45,
        metalness: 0.06
      })
    );
    tableTop.position.y = 0.0;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Raised beveled wooden rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(TABLE_RADIUS - 0.25, 0.22, 18, 64),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.36,
        metalness: 0.08
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.16;
    rim.castShadow = true;
    rim.receiveShadow = true;
    tableGroup.add(rim);

    // Inlaid Kerala temple brass trim ring
    const brassRing = new THREE.Mesh(
      new THREE.TorusGeometry(FELT_RADIUS + 0.03, 0.048, 16, 64),
      new THREE.MeshStandardMaterial({
        color: '#dca84c',
        roughness: 0.26,
        metalness: 0.85
      })
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = TABLE_TOP_Y + 0.015;
    tableGroup.add(brassRing);

    // Outer decorative brass inlay ring
    const outerBrass = new THREE.Mesh(
      new THREE.TorusGeometry(TABLE_RADIUS + 0.02, 0.035, 12, 64),
      new THREE.MeshStandardMaterial({
        color: '#c99438',
        roughness: 0.32,
        metalness: 0.82
      })
    );
    outerBrass.rotation.x = Math.PI / 2;
    outerBrass.position.y = 0.02;
    tableGroup.add(outerBrass);

    // Peacock teal woven linen center
    const felt = new THREE.Mesh(
      new THREE.CylinderGeometry(FELT_RADIUS, FELT_RADIUS, 0.06, 64),
      new THREE.MeshStandardMaterial({
        map: feltTex,
        roughness: 0.88,
        metalness: 0.02
      })
    );
    felt.position.y = TABLE_TOP_Y - 0.015;
    felt.receiveShadow = true;
    tableGroup.add(felt);

    // Carved wooden pedestal column
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.92, 2.2, 24),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.5,
        metalness: 0.05
      })
    );
    pedestal.position.y = -1.2;
    pedestal.castShadow = true;
    tableGroup.add(pedestal);

    // Pedestal brass collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.07, 12, 32),
      new THREE.MeshStandardMaterial({
        color: '#d4a24c',
        roughness: 0.28,
        metalness: 0.82
      })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -1.95;
    tableGroup.add(collar);

    // Pedestal foot base
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.9, 0.3, 32),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.52,
        metalness: 0.05
      })
    );
    foot.position.y = -2.08;
    foot.receiveShadow = true;
    tableGroup.add(foot);

    this.scene.add(tableGroup);

    // Subtle deep-blue contact shadow under the sunlit table
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.9, 48),
      new THREE.MeshBasicMaterial({
        color: '#0e4c8a',
        transparent: true,
        opacity: 0.22
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -2.19;
    this.scene.add(shadowDisc);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.autoOrbit = false;
      this.cameraLerp = null;
    };

    this._onPointerMove = (e) => {
      this._updatePointer(e);
      this._updateHover();
    };

    this._onPointerUp = (e) => {
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      // Generous tolerance so slight thumb wobble on mobile never cancels a slip/face tap
      if (dist > 22) return;
      this._updatePointer(e);
      this._handleClick();
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);
  }

  _updatePointer(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _updateHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    let cursor = 'grab';
    this.hoveredSlipIndex = null;
    this.hoveredSeatId = null;

    if (this.interactiveMode === 'pick') {
      const pickables = [];
      for (const s of this.slips.values()) {
        if (!s.pickedBy) pickables.push(s.hitMesh);
      }
      const hits = this.raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        this.hoveredSlipIndex = hits[0].object.userData.slipIndex;
        cursor = 'pointer';
      }
    } else if (this.interactiveMode === 'hunt') {
      const pickables = [];
      for (const seat of this.seats.values()) {
        if (seat.playerId !== this.youId) pickables.push(seat.hitMesh);
      }
      const hits = this.raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        this.hoveredSeatId = hits[0].object.userData.playerId;
        cursor = 'crosshair';
      }
    }

    this.renderer.domElement.style.cursor = cursor;
  }

  _handleClick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.interactiveMode === 'pick') {
      const pickables = [];
      for (const s of this.slips.values()) {
        if (!s.pickedBy) pickables.push(s.hitMesh);
      }
      const hits = this.raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        this.onSlipClick(hits[0].object.userData.slipIndex);
      }
    } else if (this.interactiveMode === 'hunt') {
      const pickables = [];
      for (const seat of this.seats.values()) {
        if (seat.playerId !== this.youId) pickables.push(seat.hitMesh);
      }
      const hits = this.raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        this.onSeatClick(hits[0].object.userData.playerId);
      }
    }
  }

  /**
   * Show a calm welcoming preview table on the landing screen before joining a room.
   */
  showPreviewTable() {
    this.clearSpotlight();
    this.clearSeats();
    this.clearSlips();
    this.phase = 'HOME';
    this.interactiveMode = 'none';
    this.autoOrbit = true;

    const demoPlayers = [
      { id: 'd1', name: 'Rajan', avatarId: 'av1', score: 250, seatIndex: 0 },
      { id: 'd2', name: 'Meera', avatarId: 'av2', score: 230, seatIndex: 1 },
      { id: 'd3', name: 'Arun', avatarId: 'av3', score: 210, seatIndex: 2 },
      { id: 'd4', name: 'Anjali', avatarId: 'av4', score: 180, seatIndex: 3 },
      { id: 'd5', name: 'Kiran', avatarId: 'av5', score: 150, seatIndex: 4 },
      { id: 'd6', name: 'Divya', avatarId: 'av6', score: 0, seatIndex: 5 }
    ];
    this._syncSeats(demoPlayers, { showPickedDot: false, revealedResult: null, accusedId: null });

    // Place a handful of folded paper slips playfully on the felt
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.3;
      const r = i % 2 === 0 ? 0.9 : 1.55;
      const mesh = this._createSlipMesh(i);
      mesh.group.position.set(Math.cos(a) * r, TABLE_TOP_Y + 0.06, Math.sin(a) * r);
      mesh.group.rotation.y = a * 1.7;
      mesh.settled = true;
      mesh.targetPos.copy(mesh.group.position);
      this.scene.add(mesh.group);
      this.slips.set(i, mesh);
    }

    this._setCameraTarget(new THREE.Vector3(0, 6.8, 10.2), new THREE.Vector3(0, 0.3, 0));
  }

  setSpotlight(accusedId) {
    this.spotlightTargetId = accusedId;
    this.spotlightActive = true;
    this.autoOrbit = false;
    this.spotlightShake = 0;

    const seat = this.seats.get(accusedId);
    if (!seat) return;

    const tx = seat.basePos.x;
    const tz = seat.basePos.z;
    this.spotlight.position.set(tx, 9.2, tz);
    this.spotlight.target.position.set(tx, 0.85, tz);
    this.spotlightCone.position.set(tx, 4.15, tz);
    this.spotlightCone.visible = true;

    // Swing camera dramatically in front of the accused figurine (looking from table center side)
    const radial = new THREE.Vector3(tx, 0, tz).normalize();
    const side = new THREE.Vector3(-radial.z, 0, radial.x);
    const k = this._aspectScale();
    const dist = Math.min(4.6, 3.6 * Math.min(k, 1.35));
    const camPos = new THREE.Vector3(tx, 0, tz)
      .addScaledVector(radial, -dist)
      .addScaledVector(side, 1.05);
    camPos.y = 2.65;
    this._setCameraTarget(camPos, new THREE.Vector3(tx, 1.1, tz));
  }

  triggerSpotlightVerdict(caught) {
    this.spotlightShake = 0.22;
    this.spotlightCone.material.color.set(caught ? '#ff5f52' : '#57e396');
    this.spotlight.color.set(caught ? '#ffb3aa' : '#b7ffd4');
  }

  clearSpotlight() {
    this.spotlightActive = false;
    this.spotlightTargetId = null;
    this.spotlightShake = 0;
    if (this.spotlightCone) {
      this.spotlightCone.visible = false;
      this.spotlightCone.material.opacity = 0;
      this.spotlightCone.material.color.set('#ffe89a');
    }
    if (this.spotlight) {
      this.spotlight.intensity = 0;
      this.spotlight.color.set('#fff1ba');
    }
  }

  updateState(state, lang = 'en') {
    if (!state) {
      this.showPreviewTable();
      return;
    }

    const prevPhase = this.phase;
    this.phase = state.phase;
    this.lang = lang;
    this.youId = state.youId;
    this.lastState = state;

    const isPolice = state.myAssignment?.roleId === 'police';
    const hasPicked = Boolean(state.myAssignment);
    const isReveal = state.phase === 'REVEAL' || state.phase === 'FINISHED';
    const revealedResult = isReveal ? state.round?.result : null;
    const accusedHighlightId =
      (state.phase === 'CROWD_VOTE' || state.phase === 'SPOTLIGHT')
        ? state.round?.crowdAccusedId || null
        : null;

    if (state.phase === 'PICKING' && !hasPicked && state.round?.pickMode === 'manual') {
      this.interactiveMode = 'pick';
    } else if (state.phase === 'DISCUSSION' && isPolice) {
      this.interactiveMode = 'hunt';
    } else {
      this.interactiveMode = 'none';
    }

    // Clear spotlight automatically when exiting SPOTLIGHT phase
    if (state.phase !== 'SPOTLIGHT' && this.spotlightActive) {
      this.clearSpotlight();
    }

    // Sync seated players
    this._syncSeats(state.players, {
      showPickedDot: state.phase === 'PICKING',
      revealedResult,
      accusedId: accusedHighlightId
    });

    // Sync slips when round exists
    if (!state.round || state.phase === 'LOBBY') {
      this.clearSlips();
      this.currentDealId = null;
    } else {
      const isNewDeal = state.round.dealId !== this.currentDealId;
      if (isNewDeal) {
        this.currentDealId = state.round.dealId;
        this._spawnNewSlips(state.round.slips);
      } else {
        this._syncSlips(state.round.slips, state.players);
      }
    }

    // Aspect-aware camera choreography across phones, tablets, laptops & TVs
    if (prevPhase !== state.phase) {
      const k = this._aspectScale();
      const seatBoost = state.players.length > 10 ? 1.12 : 1.0;
      const s = k * seatBoost;

      if (state.phase === 'LOBBY') {
        this.autoOrbit = true;
        this._setCameraTarget(new THREE.Vector3(0, 7.6 * s, 12.2 * s), new THREE.Vector3(0, 0.2, 0));
      } else if (state.phase === 'PICKING') {
        this.autoOrbit = false;
        this._setCameraTarget(new THREE.Vector3(0, 10.6 * k, 5.2 * k), new THREE.Vector3(0, 0.2, 0.25));
      } else if (state.phase === 'DISCUSSION') {
        this.autoOrbit = false;
        this._focusFromSeat(state.youId, 11.4 * s, 6.4 * s);
      } else if (state.phase === 'CROWD_VOTE') {
        this.autoOrbit = false;
        this._setCameraTarget(new THREE.Vector3(0, 8.8 * s, 13.8 * s), new THREE.Vector3(0, 0.6, 0));
      } else if (state.phase === 'SPOTLIGHT') {
        this.autoOrbit = false;
        if (state.round?.crowdAccusedId) {
          this.setSpotlight(state.round.crowdAccusedId);
        }
      } else if (state.phase === 'REVEAL' || state.phase === 'FINISHED') {
        this.autoOrbit = false;
        this._setCameraTarget(new THREE.Vector3(0, 9.2 * s, 15.8 * s), new THREE.Vector3(0, 0.6, 0));
        if (revealedResult && prevPhase !== 'REVEAL' && prevPhase !== 'FINISHED') {
          this.triggerRevealEffect(revealedResult.caught);
        }
      }
    }
  }

  _aspectScale() {
    const aspect = this.camera.aspect || 1.33;
    // Pull back proportionally on narrow portrait viewports so all outer seats & role cards fit inside
    if (aspect < 0.65) return 1.92;
    if (aspect < 0.9) return 1.52;
    if (aspect < 1.2) return 1.22;
    return 1.0;
  }

  _setCameraTarget(pos, lookAt) {
    this.cameraLerp = { pos, lookAt, t: 0 };
  }

  _focusFromSeat(playerId, distance = 9.5, height = 5.4) {
    const seat = this.seats.get(playerId);
    if (!seat) {
      this._setCameraTarget(new THREE.Vector3(0, height + 1, distance), new THREE.Vector3(0, 0.5, 0));
      return;
    }
    const dir = new THREE.Vector3(seat.basePos.x, 0, seat.basePos.z).normalize();
    const pos = dir.multiplyScalar(distance).add(new THREE.Vector3(0, height, 0));
    this._setCameraTarget(pos, new THREE.Vector3(0, 0.6, 0));
  }

  _syncSeats(players, { showPickedDot = false, revealedResult = null, accusedId = null } = {}) {
    const activeIds = new Set(players.map((p) => p.id));

    // Remove departed seats
    for (const [id, seat] of this.seats.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(seat.group);
        this.seats.delete(id);
      }
    }

    const total = Math.max(1, players.length);
    const radius = total > 10 ? 4.72 : SEAT_RADIUS;

    players.forEach((p, idx) => {
      const angle = (idx / total) * Math.PI * 2;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;

      let seat = this.seats.get(p.id);
      if (!seat) {
        seat = this._createSeat(p);
        this.scene.add(seat.group);
        this.seats.set(p.id, seat);
      }

      seat.basePos.set(x, 0, z);
      seat.group.position.set(x, 0, z);
      seat.group.lookAt(0, 0, 0);
      seat.phaseOffset = idx * 0.7;
      seat.player = p;

      // Update nameplate sprite texture cleanly
      const nameTex = createNameplateTexture({
        name: p.name,
        score: p.score,
        isYou: p.id === this.youId,
        isHost: Boolean(p.isHost),
        hasPicked: Boolean(p.hasPicked),
        showPickedDot,
        policeAnnounced: Boolean(p.policeAnnounced),
        isBot: Boolean(p.isBot)
      });
      if (seat.nameSprite.material.map) seat.nameSprite.material.map.dispose();
      seat.nameSprite.material.map = nameTex;
      seat.nameSprite.material.needsUpdate = true;

      // Update revealed role card sprite + 3D reveal props if round is revealed
      if (revealedResult && revealedResult.rolesByPlayer?.[p.id]) {
        const roleId = revealedResult.rolesByPlayer[p.id];
        const role = ROLE_MAP[roleId];
        const pts = revealedResult.pointsByPlayer[p.id] ?? 0;

        let badge = null;
        if (!revealedResult.caught && (roleId === 'police' || roleId === 'thief')) {
          badge = {
            text: this.lang === 'ml' ? 'കൈമാറി!' : 'SWAPPED!',
            bg: '#b83227'
          };
        } else if (revealedResult.caught && roleId === 'thief') {
          badge = {
            text: this.lang === 'ml' ? 'പിടികൂടി!' : 'CAUGHT!',
            bg: '#b83227'
          };
        } else if (revealedResult.caught && roleId === 'police') {
          badge = {
            text: this.lang === 'ml' ? 'വിജയം!' : 'NICE!',
            bg: '#0f6b5b'
          };
        } else if (!revealedResult.caught && revealedResult.accusedId === p.id) {
          badge = {
            text: this.lang === 'ml' ? 'നിരപരാധി' : 'INNOCENT',
            bg: '#5c4128'
          };
        } else if ((revealedResult.crowdBonusByPlayer?.[p.id] || 0) > 0) {
          badge = {
            text: '+10 VOTE',
            bg: '#1976d2'
          };
        }

        const cardTex = createRevealedCardTexture({
          role,
          points: pts,
          lang: this.lang,
          badge
        });
        if (seat.roleSprite.material.map) seat.roleSprite.material.map.dispose();
        seat.roleSprite.material.map = cardTex;
        seat.roleSprite.material.needsUpdate = true;
        seat.roleSprite.visible = true;

        this._updateSeatProp(seat, roleId, revealedResult.caught);
      } else {
        seat.roleSprite.visible = false;
        this._updateSeatProp(seat, null, null);
      }

      // Highlight ring state
      const isSpotlightAccused = accusedId && accusedId === p.id;
      const isAccused = revealedResult && revealedResult.accusedId === p.id;
      const isThiefRevealed = revealedResult && revealedResult.thiefId === p.id;
      if (isSpotlightAccused) {
        seat.ring.material.color.set('#e53935');
        seat.ring.material.opacity = 0.96;
      } else if (isThiefRevealed) {
        seat.ring.material.color.set('#e04335');
        seat.ring.material.opacity = 0.9;
      } else if (isAccused) {
        seat.ring.material.color.set('#f0cb78');
        seat.ring.material.opacity = 0.85;
      } else if (p.policeAnnounced) {
        seat.ring.material.color.set('#18a088');
        seat.ring.material.opacity = 0.85;
      } else if (p.id === this.youId) {
        seat.ring.material.color.set('#f0cb78');
        seat.ring.material.opacity = 0.58;
      } else {
        seat.ring.material.opacity = 0;
      }
    });
  }

  _updateSeatProp(seat, roleId, caught) {
    const sig = roleId ? `${roleId}:${caught ? '1' : '0'}` : 'none';
    if (seat.propSignature === sig) return;
    seat.propSignature = sig;

    // Clean old prop meshes from seat
    while (seat.headPropGroup.children.length > 0) {
      seat.headPropGroup.remove(seat.headPropGroup.children[0]);
    }
    while (seat.seatPropGroup.children.length > 0) {
      seat.seatPropGroup.remove(seat.seatPropGroup.children[0]);
    }
    this.sirenMeshes = this.sirenMeshes.filter((s) => s.seatId !== seat.playerId);
    this.jailDrops = this.jailDrops.filter((j) => j.seatId !== seat.playerId);

    if (!roleId) return;

    if (roleId === 'king') {
      // 3D Royal Golden Crown with colored jewel spheres
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#ffca28',
        emissive: '#6e4500',
        emissiveIntensity: 0.22,
        roughness: 0.2,
        metalness: 0.88
      });
      const crown = new THREE.Group();
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.16, 20), goldMat);
      crown.add(band);

      const gemColors = ['#e53935', '#2ca045', '#1976d2', '#ff6d00', '#9c27b0'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 6), goldMat);
        spike.position.set(Math.sin(a) * 0.23, 0.15, Math.cos(a) * 0.23);
        crown.add(spike);

        const tip = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 10, 10),
          new THREE.MeshStandardMaterial({
            color: gemColors[i % gemColors.length],
            emissive: gemColors[i % gemColors.length],
            emissiveIntensity: 0.25,
            roughness: 0.15,
            metalness: 0.4
          })
        );
        tip.position.set(Math.sin(a) * 0.23, 0.24, Math.cos(a) * 0.23);
        crown.add(tip);
      }
      crown.position.y = 0.43;
      seat.headPropGroup.add(crown);
    } else if (roleId === 'queen') {
      // 3D Rose-Gold Tiara with crystal crest
      const roseMat = new THREE.MeshStandardMaterial({
        color: '#f4a9b8',
        emissive: '#6e2236',
        emissiveIntensity: 0.16,
        roughness: 0.2,
        metalness: 0.86
      });
      const tiara = new THREE.Group();
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.032, 10, 24, Math.PI * 1.15),
        roseMat
      );
      arch.rotation.z = -Math.PI * 0.075;
      arch.rotation.x = -0.35;
      tiara.add(arch);

      const centerGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        new THREE.MeshStandardMaterial({
          color: '#e0f7fa',
          emissive: '#4dd0e1',
          emissiveIntensity: 0.35,
          roughness: 0.1,
          metalness: 0.5
        })
      );
      centerGem.position.set(0, 0.28, 0.12);
      tiara.add(centerGem);

      [-0.14, 0.14].forEach((gx) => {
        const sideGem = new THREE.Mesh(
          new THREE.SphereGeometry(0.035, 10, 10),
          new THREE.MeshStandardMaterial({ color: '#ec407a', emissive: '#ec407a', emissiveIntensity: 0.3, roughness: 0.15 })
        );
        sideGem.position.set(gx, 0.21, 0.15);
        tiara.add(sideGem);
      });
      tiara.position.y = 0.25;
      seat.headPropGroup.add(tiara);
    } else if (roleId === 'police') {
      // 3D Navy Police Cap + Pulsing Red/Blue Siren Beacon
      const capMat = new THREE.MeshStandardMaterial({ color: '#114488', roughness: 0.38, metalness: 0.12 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#ffca28', roughness: 0.24, metalness: 0.85 });

      const capGroup = new THREE.Group();
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.29, 0.16, 20), capMat);
      capTop.position.y = 0.06;
      capGroup.add(capTop);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.06, 20), goldMat);
      band.position.y = -0.01;
      capGroup.add(band);

      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.03, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
        new THREE.MeshStandardMaterial({ color: '#0d223c', roughness: 0.3, metalness: 0.25 })
      );
      visor.position.set(0, -0.03, 0.22);
      visor.rotation.x = 0.24;
      capGroup.add(visor);

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldMat);
      star.position.set(0, 0.07, 0.33);
      capGroup.add(star);

      // Pulsing Red/Blue Police Siren Beacon mounted on cap top
      const sirenRedMat = new THREE.MeshBasicMaterial({ color: '#ff2b2b' });
      const sirenBlueMat = new THREE.MeshBasicMaterial({ color: '#2b8cff' });
      const sirenBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 14), new THREE.MeshStandardMaterial({ color: '#222b38', roughness: 0.4 }));
      sirenBase.position.y = 0.16;
      capGroup.add(sirenBase);

      const redBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10, 0, Math.PI), sirenRedMat);
      redBulb.position.set(0, 0.19, 0);
      capGroup.add(redBulb);

      const blueBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10, Math.PI, Math.PI), sirenBlueMat);
      blueBulb.position.set(0, 0.19, 0);
      capGroup.add(blueBulb);

      capGroup.position.y = 0.38;
      seat.headPropGroup.add(capGroup);
      this.sirenMeshes.push({ seatId: seat.playerId, redMat: sirenRedMat, blueMat: sirenBlueMat });
    } else if (roleId === 'thief' && caught) {
      // 3D Iron Jail Bars Cage dropping dramatically around the caught Thief!
      const ironMat = new THREE.MeshStandardMaterial({ color: '#2c3745', roughness: 0.42, metalness: 0.78 });
      const cage = new THREE.Group();
      const cageR = 0.62;
      const cageH = 1.95;

      const topRing = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.045, 10, 24), ironMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = cageH;
      cage.add(topRing);

      const botRing = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.045, 10, 24), ironMat);
      botRing.rotation.x = Math.PI / 2;
      botRing.position.y = 0.0;
      cage.add(botRing);

      const barGeo = new THREE.CylinderGeometry(0.032, 0.032, cageH, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bar = new THREE.Mesh(barGeo, ironMat);
        bar.position.set(Math.sin(a) * cageR, cageH / 2, Math.cos(a) * cageR);
        cage.add(bar);
      }

      // Drop animation starts above the character and slams down!
      cage.position.y = 3.2;
      seat.seatPropGroup.add(cage);
      this.jailDrops.push({ seatId: seat.playerId, mesh: cage, targetY: -0.08, vy: 0 });
    } else if (roleId === 'thief' && !caught) {
      // 3D Golden Loot Money Bag beside the escaping Thief!
      const bagMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.62, metalness: 0.08 });
      const tieMat = new THREE.MeshStandardMaterial({ color: '#e53935', roughness: 0.4 });
      const coinMat = new THREE.MeshStandardMaterial({ color: '#ffd54f', roughness: 0.2, metalness: 0.88 });

      const bag = new THREE.Group();
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), bagMat);
      sack.scale.set(1.0, 1.12, 0.92);
      sack.position.y = 0.24;
      sack.castShadow = true;
      bag.add(sack);

      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), tieMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.y = 0.47;
      bag.add(neck);

      const topFrill = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 10, 1, true), bagMat);
      topFrill.position.y = 0.56;
      topFrill.rotation.x = Math.PI;
      bag.add(topFrill);

      // Shiny gold coin stack right next to the sack
      for (let i = 0; i < 4; i++) {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16), coinMat);
        coin.position.set(0.24, 0.02 + i * 0.03, 0.12);
        bag.add(coin);
      }

      bag.position.set(0.58, -0.07, 0.26);
      bag.rotation.y = -0.35;
      seat.seatPropGroup.add(bag);
    }
  }

  _createSeat(player) {
    const avatar = AVATAR_MAP[player.avatarId] || AVATAR_MAP.av1;
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: avatar.skin, roughness: 0.56, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: avatar.hair, roughness: 0.62, metalness: 0.04 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: avatar.shirt, roughness: 0.42, metalness: 0.06 });
    const accentMat = new THREE.MeshStandardMaterial({ color: avatar.accent, roughness: 0.36, metalness: 0.18 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.35, metalness: 0.05 });

    // Vibrant Ludo pawn pedestal base matching player's outfit + crisp white rim stripe
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.54, 0.22, 28),
      shirtMat
    );
    stool.position.y = -0.18;
    stool.castShadow = true;
    stool.receiveShadow = true;
    group.add(stool);

    const baseStripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.50, 0.042, 10, 28),
      whiteMat
    );
    baseStripe.rotation.x = Math.PI / 2;
    baseStripe.position.y = -0.09;
    group.add(baseStripe);

    // Selection/status ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.052, 12, 32),
      new THREE.MeshBasicMaterial({ color: '#ffc414', transparent: true, opacity: 0 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.04;
    group.add(ring);

    // Dark slate trouser/shoe materials for crisp contrast with vibrant Ludo shirts
    const pantsColor = new THREE.Color(avatar.shirt).multiplyScalar(0.38);
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.58, metalness: 0.04 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#1b2838', roughness: 0.32, metalness: 0.14 });
    const buckleMat = new THREE.MeshStandardMaterial({ color: '#ffca28', roughness: 0.24, metalness: 0.85 });

    // Body group (gentle breathing + hover bounce)
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    // Sculpted 3D Legs + cute rounded shoes with white soles planted on pedestal (y = -0.07)
    [-0.155, 0.155].forEach((lx) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(lx, 0, 0);

      // Rounded leg / trouser column
      const leg = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.105, 0.22, 8, 14),
        pantsMat
      );
      leg.position.y = 0.16;
      leg.castShadow = true;
      legGroup.add(leg);

      // Glossy rounded shoe toe
      const shoe = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 16, 12),
        shoeMat
      );
      shoe.scale.set(0.95, 0.58, 1.38);
      shoe.position.set(0, 0.005, 0.07);
      shoe.castShadow = true;
      legGroup.add(shoe);

      // Crisp white sneaker sole resting right on pedestal top
      const sole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.125, 0.036, 16),
        whiteMat
      );
      sole.scale.set(0.96, 1.0, 1.34);
      sole.position.set(0, -0.052, 0.07);
      legGroup.add(sole);

      bodyGroup.add(legGroup);
    });

    // Cute rounded hips/shorts joining both legs cleanly to the torso
    const hips = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.30, 0.18, 24),
      pantsMat
    );
    hips.position.y = 0.32;
    hips.castShadow = true;
    bodyGroup.add(hips);

    // Rounded bell/vinyl-toy torso raised cleanly above legs
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.56, 28),
      shirtMat
    );
    torso.position.y = 0.62;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Waist belt + tiny golden buckle
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.325, 0.036, 8, 24),
      shoeMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.39;
    bodyGroup.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.075, 0.045), buckleMat);
    buckle.position.set(0, 0.39, 0.335);
    bodyGroup.add(buckle);

    // Soft rounded shoulder dome
    const shoulders = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 24, 16),
      shirtMat
    );
    shoulders.scale.set(1.12, 0.54, 0.90);
    shoulders.position.y = 0.87;
    shoulders.castShadow = true;
    bodyGroup.add(shoulders);

    // Collar / Kasavu shawl accent
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.048, 10, 24),
      accentMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.94;
    bodyGroup.add(collar);

    // Small decorative shirt button stripe on front (+Z)
    for (let i = 0; i < 2; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), whiteMat);
      btn.position.set(0, 0.77 - i * 0.16, 0.27 + i * 0.03);
      bodyGroup.add(btn);
    }

    // Articulated 3D arms (upper sleeve + forearm + cuff + hand with thumb!)
    const buildArm = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.33, 0.82, 0.02);

      // Upper shirt sleeve
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.16, 8, 12), shirtMat);
      upper.position.set(side * 0.05, -0.09, 0.0);
      upper.rotation.z = side * -0.34;
      upper.castShadow = true;
      armGroup.add(upper);

      // White sleeve cuff trim
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 8, 14), whiteMat);
      cuff.position.set(side * 0.10, -0.19, 0.02);
      cuff.rotation.x = Math.PI / 2 + 0.32;
      armGroup.add(cuff);

      // Skin-tone forearm reaching slightly forward (+Z)
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 8, 12), skinMat);
      forearm.position.set(side * 0.13, -0.28, 0.07);
      forearm.rotation.x = 0.55;
      forearm.rotation.z = side * -0.16;
      forearm.castShadow = true;
      armGroup.add(forearm);

      // Cute rounded palm/hand
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), skinMat);
      hand.scale.set(0.95, 1.0, 1.15);
      hand.position.set(side * 0.15, -0.36, 0.14);
      armGroup.add(hand);

      // Tiny thumb angled inward toward body
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.042, 6, 8), skinMat);
      thumb.position.set(side * 0.085, -0.34, 0.165);
      thumb.rotation.z = side * 0.85;
      thumb.rotation.x = 0.35;
      armGroup.add(thumb);

      return armGroup;
    };

    const leftArmGroup = buildArm(-1);
    const rightArmGroup = buildArm(1);
    bodyGroup.add(leftArmGroup);
    bodyGroup.add(rightArmGroup);

    // Cute rounded 3D Head!
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.32;
    bodyGroup.add(headGroup);

    const headSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 32, 24),
      skinMat
    );
    headSphere.castShadow = true;
    headGroup.add(headSphere);

    // Cute 3D ears
    const earGeo = new THREE.SphereGeometry(0.095, 14, 12);
    const leftEar = new THREE.Mesh(earGeo, skinMat);
    leftEar.position.set(-0.37, -0.02, -0.02);
    leftEar.scale.set(0.75, 1.0, 0.65);
    headGroup.add(leftEar);
    const rightEar = new THREE.Mesh(earGeo, skinMat);
    rightEar.position.set(0.37, -0.02, -0.02);
    rightEar.scale.set(0.75, 1.0, 0.65);
    headGroup.add(rightEar);

    // Gold jhumka earrings for Anjali
    if (avatar.accessory === 'earrings') {
      const goldMat = new THREE.MeshStandardMaterial({ color: '#ffc414', roughness: 0.25, metalness: 0.85 });
      const lGem = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), goldMat);
      lGem.position.set(-0.39, -0.14, 0.0);
      headGroup.add(lGem);
      const rGem = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), goldMat);
      rGem.position.set(0.39, -0.14, 0.0);
      headGroup.add(rGem);
    }

    // Crisp painted front face seamlessly fitted onto front (+Z) of head
    const faceTex = createAvatarFaceTexture(avatar);
    const facePlate = new THREE.Mesh(
      new THREE.SphereGeometry(0.394, 28, 20, Math.PI * 0.5 - Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.22, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.55,
        metalness: 0.01
      })
    );
    headGroup.add(facePlate);

    // Real 3D hair & headgear sculpted per character!
    if (avatar.hat === 'turban') {
      // Regal golden layered turban + emerald jewel brooch (Vishnu!)
      const turbanMat = new THREE.MeshStandardMaterial({ color: avatar.accent, roughness: 0.42, metalness: 0.16 });
      const turbanMain = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), turbanMat);
      turbanMain.scale.set(1.06, 0.72, 1.08);
      turbanMain.position.set(0, 0.22, -0.02);
      turbanMain.castShadow = true;
      headGroup.add(turbanMain);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.068, 10, 24), turbanMat);
      band.rotation.x = Math.PI / 2 - 0.18;
      band.position.set(0, 0.17, 0.02);
      headGroup.add(band);

      const jewel = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshStandardMaterial({ color: '#2ca045', roughness: 0.18, metalness: 0.65 })
      );
      jewel.position.set(0, 0.27, 0.40);
      headGroup.add(jewel);
    } else if (avatar.hat === 'cap') {
      // Sporty baseball cap + visor (Deepak, Gokul!)
      const capCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.41, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        shirtMat
      );
      capCrown.position.y = 0.07;
      capCrown.castShadow = true;
      headGroup.add(capCrown);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
        shirtMat
      );
      brim.position.set(0, 0.11, 0.24);
      brim.rotation.x = 0.18;
      headGroup.add(brim);

      const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), accentMat);
      capBtn.position.set(0, 0.47, 0);
      headGroup.add(capBtn);
    } else {
      // Back hair dome covering back/top of head naturally
      const backHair = new THREE.Mesh(
        new THREE.SphereGeometry(0.405, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.68),
        hairMat
      );
      backHair.rotation.x = -0.36;
      backHair.position.set(0, 0.03, -0.04);
      backHair.castShadow = true;
      headGroup.add(backHair);

      if (avatar.hairStyle === 'spiky') {
        const spikeGeo = new THREE.ConeGeometry(0.11, 0.28, 8);
        [[-0.14, 0.42, 0.08, 0.25], [0, 0.46, 0.1, 0], [0.14, 0.42, 0.08, -0.25]].forEach(([x, y, z, rz]) => {
          const sp = new THREE.Mesh(spikeGeo, hairMat);
          sp.position.set(x, y, z);
          sp.rotation.set(0.35, 0, rz);
          headGroup.add(sp);
        });
      } else if (avatar.hairStyle === 'swoop' || avatar.hairStyle === 'wavy') {
        const swoop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hairMat);
        swoop.scale.set(1.35, 0.55, 0.9);
        swoop.position.set(0.05, 0.36, 0.16);
        swoop.rotation.z = -0.22;
        headGroup.add(swoop);
      } else if (avatar.hairStyle === 'curly') {
        [[-0.22, 0.33, 0.12], [0, 0.39, 0.08], [0.22, 0.33, 0.12], [-0.28, 0.22, -0.08], [0.28, 0.22, -0.08], [0, 0.32, -0.22]].forEach(([x, y, z]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat);
          puff.position.set(x, y, z);
          headGroup.add(puff);
        });
      } else if (avatar.hairStyle === 'bun') {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), hairMat);
        bun.position.set(0, 0.06, -0.44);
        bun.castShadow = true;
        headGroup.add(bun);

        // Iconic white Kerala mullapoo jasmine garland around the bun!
        if (avatar.hat === 'mullapoo') {
          const jasmineMat = new THREE.MeshStandardMaterial({ color: '#fffde7', roughness: 0.45 });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), jasmineMat);
            petal.position.set(Math.cos(a) * 0.21, 0.06 + Math.sin(a) * 0.21, -0.35);
            headGroup.add(petal);
          }
        }
      } else if (avatar.hairStyle === 'ponytail') {
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 8, 16), accentMat);
        tie.position.set(0, 0.08, -0.4);
        headGroup.add(tie);
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 8, 12), hairMat);
        tail.position.set(0, -0.1, -0.5);
        tail.rotation.x = 0.45;
        tail.castShadow = true;
        headGroup.add(tail);
      } else if (avatar.hairStyle === 'twintails') {
        [-1, 1].forEach((side) => {
          const bow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), accentMat);
          bow.position.set(side * 0.37, 0.14, -0.1);
          headGroup.add(bow);
          const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 8, 12), hairMat);
          tail.position.set(side * 0.46, -0.02, -0.12);
          tail.rotation.z = side * -0.3;
          headGroup.add(tail);
        });
      } else if (avatar.hairStyle === 'long') {
        const drape = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.32, 10, 16), hairMat);
        drape.scale.set(1.12, 1.0, 0.56);
        drape.position.set(0, -0.18, -0.26);
        drape.castShadow = true;
        headGroup.add(drape);
      } else if (avatar.hairStyle === 'bob') {
        const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.38, 22, 1, false, Math.PI * 0.55, Math.PI * 0.9), hairMat);
        bob.rotation.y = Math.PI / 2;
        bob.position.set(0, -0.08, -0.06);
        headGroup.add(bob);
      }
    }

    // 3D Reveal Props containers (Crown/Tiara/Police Cap on head, Jail Bars/Money Bag on pedestal)
    const headPropGroup = new THREE.Group();
    headGroup.add(headPropGroup);

    const seatPropGroup = new THREE.Group();
    group.add(seatPropGroup);

    // Nameplate sprite above head
    const nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false })
    );
    nameSprite.scale.set(1.72, 0.53, 1);
    nameSprite.position.y = 2.28;
    nameSprite.renderOrder = 5;
    group.add(nameSprite);

    // Revealed role card sprite hovering cleanly above seat on REVEAL
    const roleSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false })
    );
    roleSprite.scale.set(1.24, 1.54, 1);
    roleSprite.position.set(0, 3.26, 0);
    roleSprite.visible = false;
    roleSprite.renderOrder = 8;
    group.add(roleSprite);

    // Generous invisible hit target for easy mobile tapping / desktop clicking
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.66, 2.35, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.02;
    hitMesh.userData.playerId = player.id;
    group.add(hitMesh);

    return {
      playerId: player.id,
      player,
      group,
      bodyGroup,
      headGroup,
      headPropGroup,
      seatPropGroup,
      propSignature: 'none',
      leftArmGroup,
      rightArmGroup,
      ring,
      nameSprite,
      roleSprite,
      hitMesh,
      basePos: new THREE.Vector3(),
      phaseOffset: 0
    };
  }

  _createSlipMesh(index) {
    const group = new THREE.Group();

    // Sunny-yellow glow halo ring underneath (lights up when it's your turn to pick!)
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 28),
      new THREE.MeshBasicMaterial({
        color: '#ffd64f',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = -0.025;
    group.add(glowRing);

    // Bigger, chunkier folded cream paper chit body
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.08, 0.56),
      new THREE.MeshStandardMaterial({
        map: this.paperTex,
        roughness: 0.65,
        metalness: 0.02
      })
    );
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Lifted folded upper flap for unmistakable 3D chit silhouette
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.03, 0.28),
      new THREE.MeshStandardMaterial({
        color: '#fff9ec',
        roughness: 0.68
      })
    );
    flap.position.set(0, 0.056, -0.12);
    flap.rotation.x = 0.16;
    flap.castShadow = true;
    group.add(flap);

    // Bold cherry-red glossy wax seal dot
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.036, 18),
      new THREE.MeshStandardMaterial({ color: '#e53935', roughness: 0.28, metalness: 0.08 })
    );
    seal.position.set(0, 0.068, 0.06);
    group.add(seal);

    // Very generous invisible tap hitbox (easy on small phone screens!)
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.68, 0.86),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.24;
    hitMesh.userData.slipIndex = index;
    group.add(hitMesh);

    return {
      index,
      group,
      base,
      glowRing,
      hitMesh,
      pickedBy: null,
      settled: false,
      velocity: new THREE.Vector3(),
      spinY: 0,
      targetPos: new THREE.Vector3(),
      flyStart: null,
      flyFrom: null,
      flyTo: null,
      delay: 0
    };
  }

  _spawnNewSlips(slipsData) {
    this.clearSlips();
    slipsData.forEach((s, i) => {
      const slip = this._createSlipMesh(s.index);
      // Drop from above the center like hand-tossed chits!
      const scatterX = (Math.random() - 0.5) * 0.9;
      const scatterZ = (Math.random() - 0.5) * 0.9;
      slip.group.position.set(scatterX, 3.8 + i * 0.18, scatterZ);
      slip.group.rotation.set(Math.random() * 2, Math.random() * Math.PI, Math.random() * 2);
      slip.targetPos.set(s.pos.x, TABLE_TOP_Y + 0.045, s.pos.z);
      slip.targetRotY = s.pos.rotY;
      slip.delay = i * 0.045;
      slip.t = 0;
      slip.tossFrom = slip.group.position.clone();
      slip.settled = false;
      slip.pickedBy = s.pickedBy;

      this.scene.add(slip.group);
      this.slips.set(s.index, slip);
    });
  }

  _syncSlips(slipsData, players) {
    slipsData.forEach((s) => {
      let slip = this.slips.get(s.index);
      if (!slip) {
        slip = this._createSlipMesh(s.index);
        slip.group.position.set(s.pos.x, TABLE_TOP_Y + 0.045, s.pos.z);
        slip.group.rotation.y = s.pos.rotY;
        slip.settled = true;
        this.scene.add(slip.group);
        this.slips.set(s.index, slip);
      }

      if (s.pickedBy && slip.pickedBy !== s.pickedBy) {
        slip.pickedBy = s.pickedBy;
        slip.settled = true;
        const seat = this.seats.get(s.pickedBy);
        if (seat) {
          const dir = new THREE.Vector3(seat.basePos.x, 0, seat.basePos.z).normalize();
          const dest = dir.multiplyScalar(2.65).add(new THREE.Vector3(0, TABLE_TOP_Y + 0.06, 0));
          slip.flyStart = performance.now();
          slip.flyFrom = slip.group.position.clone();
          slip.flyTo = dest;
        }
      }
    });

    // If players array changed size in a weird edge case, keep clean
    void players;
  }

  clearSlips() {
    for (const s of this.slips.values()) {
      this.scene.remove(s.group);
    }
    this.slips.clear();
  }

  clearSeats() {
    for (const s of this.seats.values()) {
      this.scene.remove(s.group);
    }
    this.seats.clear();
  }

  resetCamera() {
    if (!this.lastState) {
      this._setCameraTarget(new THREE.Vector3(0, 6.8, 11.2), new THREE.Vector3(0, 0.3, 0));
      return;
    }
    const k = this._aspectScale();
    const s = k * (this.lastState.players.length > 10 ? 1.12 : 1.0);
    this.autoOrbit = false;
    if (this.phase === 'PICKING') {
      this._setCameraTarget(new THREE.Vector3(0, 10.6 * k, 5.2 * k), new THREE.Vector3(0, 0.2, 0.25));
    } else if (this.phase === 'DISCUSSION') {
      this._focusFromSeat(this.youId, 11.4 * s, 6.4 * s);
    } else if (this.phase === 'CROWD_VOTE') {
      this._setCameraTarget(new THREE.Vector3(0, 8.8 * s, 13.8 * s), new THREE.Vector3(0, 0.6, 0));
    } else if (this.phase === 'SPOTLIGHT' && this.spotlightTargetId) {
      this.setSpotlight(this.spotlightTargetId);
    } else if (this.phase === 'REVEAL' || this.phase === 'FINISHED') {
      this._setCameraTarget(new THREE.Vector3(0, 9.2 * s, 15.8 * s), new THREE.Vector3(0, 0.6, 0));
    } else {
      this.autoOrbit = true;
    }
  }

  triggerRevealEffect(caught) {
    const colors = caught
      ? ['#e53935', '#ffc414', '#2ca045', '#1976d2', '#ffffff']
      : ['#e53935', '#ffc414', '#12263f', '#ff7043'];

    const count = caught ? 90 : 48;
    const geo = new THREE.PlaneGeometry(0.16, 0.22);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 2.2,
        1.8 + Math.random() * 1.5,
        (Math.random() - 0.5) * 2.2
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          2.8 + Math.random() * 4.2,
          (Math.random() - 0.5) * 4.5
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8
        ),
        life: 2.6 + Math.random() * 1.0
      });
    }
  }

  _animate = () => {
    this.rafId = requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smoothly dim scene lighting during Spotlight Arrest Reveal & restore bright Ludo lighting afterward
    if (this.hemiLight && this.keyLight && this.rimLight) {
      const targetHemi = this.spotlightActive ? 0.22 : 1.1;
      const targetKey = this.spotlightActive ? 0.26 : 1.55;
      const targetRim = this.spotlightActive ? 0.14 : 0.55;
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemi, 0.12);
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, targetKey, 0.12);
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, targetRim, 0.12);

      const targetBg = this.spotlightActive ? new THREE.Color('#0c2240') : new THREE.Color('#3b9be8');
      this.scene.background.lerp(targetBg, 0.1);
      if (this.scene.fog) this.scene.fog.color.lerp(targetBg, 0.1);
    }
    if (this.spotlight && this.spotlightCone) {
      const targetSpot = this.spotlightActive ? 3.8 : 0;
      const targetCone = this.spotlightActive ? 0.20 + Math.sin(elapsed * 8) * 0.03 : 0;
      this.spotlight.intensity = THREE.MathUtils.lerp(this.spotlight.intensity, targetSpot, 0.15);
      this.spotlightCone.material.opacity = THREE.MathUtils.lerp(this.spotlightCone.material.opacity, targetCone, 0.15);
    }

    // Gentle camera orbit on home & lobby screens (aspect-aware for portrait phones)
    if (this.autoOrbit) {
      const k = this._aspectScale();
      const speed = this.phase === 'HOME' ? 0.14 : 0.10;
      const dist = (this.phase === 'HOME' ? 11.2 : 12.2) * k;
      const height = (this.phase === 'HOME' ? 6.8 : 7.4) * Math.min(k, 1.35);
      const a = elapsed * speed;
      this.camera.position.set(Math.sin(a) * dist, height, Math.cos(a) * dist);
      this.camera.lookAt(0, 0.35, 0);
    } else if (this.cameraLerp) {
      this.cameraLerp.t = Math.min(1, this.cameraLerp.t + dt * 1.8);
      const ease = 1 - Math.pow(1 - this.cameraLerp.t, 3);
      this.camera.position.lerp(this.cameraLerp.pos, ease * 0.16);
      this.controls.target.lerp(this.cameraLerp.lookAt, ease * 0.16);
      if (this.cameraLerp.t >= 1) this.cameraLerp = null;
    }

    if (this.spotlightShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.spotlightShake;
      this.camera.position.y += (Math.random() - 0.5) * this.spotlightShake;
      this.spotlightShake *= 0.86;
    }

    // Animate pulsing red/blue Police sirens on REVEAL
    if (this.sirenMeshes.length) {
      const redOn = Math.sin(elapsed * 12) > 0;
      for (const s of this.sirenMeshes) {
        s.redMat.color.set(redOn ? '#ff2424' : '#5e1414');
        s.blueMat.color.set(redOn ? '#133a6e' : '#2998ff');
      }
    }

    // Animate dropping 3D Iron Jail Bars Cage with satisfying bounce!
    for (let i = this.jailDrops.length - 1; i >= 0; i--) {
      const j = this.jailDrops[i];
      j.vy += 26 * dt;
      j.mesh.position.y -= j.vy * dt;
      if (j.mesh.position.y <= j.targetY) {
        j.mesh.position.y = j.targetY;
        if (Math.abs(j.vy) > 2.2) {
          j.vy = -j.vy * 0.28;
        } else {
          this.jailDrops.splice(i, 1);
        }
      }
    }

    // Animate seats (gentle breathing, swaying arms + hover reaction when Police hunts)
    for (const seat of this.seats.values()) {
      const bob = Math.sin(elapsed * 2.1 + seat.phaseOffset) * 0.032;
      seat.bodyGroup.position.y = bob;

      const isHovered = this.hoveredSeatId === seat.playerId && this.interactiveMode === 'hunt';
      const targetScale = isHovered ? 1.15 : 1.0;
      seat.headGroup.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.18
      );
      if (seat.leftArmGroup && seat.rightArmGroup) {
        const sway = Math.sin(elapsed * 2.1 + seat.phaseOffset) * 0.08;
        const targetLift = isHovered ? -1.45 : sway;
        seat.leftArmGroup.rotation.z = THREE.MathUtils.lerp(seat.leftArmGroup.rotation.z, -targetLift * (isHovered ? 1 : -1), 0.18);
        seat.rightArmGroup.rotation.z = THREE.MathUtils.lerp(seat.rightArmGroup.rotation.z, targetLift * (isHovered ? 1 : -1), 0.18);
      }
      if (isHovered) {
        seat.ring.material.color.set('#e53935');
        seat.ring.material.opacity = 0.92;
      } else if (this.interactiveMode === 'hunt' && seat.playerId !== this.youId) {
        seat.ring.material.color.set('#ffc414');
        seat.ring.material.opacity = 0.35 + Math.sin(elapsed * 3.5 + seat.phaseOffset) * 0.18;
      } else if (this.phase === 'CROWD_VOTE' && this.lastState?.round?.crowdAccusedId === seat.playerId) {
        seat.ring.material.color.set('#e53935');
        seat.ring.material.opacity = 0.55 + Math.sin(elapsed * 6.5) * 0.35;
      }
    }

    // Animate slips (toss physics, hover lift, fly to player seat)
    const now = performance.now();
    for (const slip of this.slips.values()) {
      if (!slip.settled && slip.tossFrom) {
        if (slip.delay > 0) {
          slip.delay -= dt;
          continue;
        }
        slip.t = Math.min(1, slip.t + dt * 1.45);
        const p = slip.t;
        // Parabolic toss + gentle bounce settle
        const bounce = p < 0.78
          ? Math.pow(1 - p / 0.78, 2) * 3.8
          : Math.sin(((p - 0.78) / 0.22) * Math.PI) * 0.28;

        slip.group.position.x = THREE.MathUtils.lerp(slip.tossFrom.x, slip.targetPos.x, p);
        slip.group.position.z = THREE.MathUtils.lerp(slip.tossFrom.z, slip.targetPos.z, p);
        slip.group.position.y = slip.targetPos.y + bounce;

        slip.group.rotation.x = THREE.MathUtils.lerp(1.4, 0, Math.min(1, p * 1.15));
        slip.group.rotation.z = THREE.MathUtils.lerp(0.9, 0, Math.min(1, p * 1.15));
        slip.group.rotation.y = THREE.MathUtils.lerp(0, slip.targetRotY, p);

        if (p >= 1) {
          slip.settled = true;
          slip.group.rotation.set(0, slip.targetRotY, 0);
        }
      } else if (slip.flyStart) {
        const fp = Math.min(1, (now - slip.flyStart) / 480);
        const ease = 1 - Math.pow(1 - fp, 3);
        slip.group.position.lerpVectors(slip.flyFrom, slip.flyTo, ease);
        slip.group.position.y += Math.sin(fp * Math.PI) * 1.15;
        slip.group.rotation.y += dt * 7;
        if (fp >= 1) {
          slip.flyStart = null;
          slip.group.position.copy(slip.flyTo);
        }
      } else if (this.interactiveMode === 'pick' && !slip.pickedBy && slip.settled) {
        const isHov = this.hoveredSlipIndex === slip.index;
        const targetY = TABLE_TOP_Y + (isHov ? 0.34 : 0.08 + Math.sin(elapsed * 3.0 + slip.index) * 0.03);
        slip.group.position.y = THREE.MathUtils.lerp(slip.group.position.y, targetY, 0.22);
        const s = isHov ? 1.22 : 1.04;
        slip.group.scale.lerp(new THREE.Vector3(s, s, s), 0.22);
        if (slip.glowRing) {
          slip.glowRing.material.opacity = isHov ? 0.95 : 0.42 + Math.sin(elapsed * 3.8 + slip.index) * 0.22;
          slip.glowRing.material.color.set(isHov ? '#ffffff' : '#ffd64f');
        }
      } else if (slip.glowRing) {
        slip.glowRing.material.opacity = 0;
      }
    }

    // Animate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 7.2 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += pt.rotVel.x * dt;
      pt.mesh.rotation.y += pt.rotVel.y * dt;
      pt.mesh.rotation.z += pt.rotVel.z * dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
