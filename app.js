import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ============================================================================
   1. KONFIGURATION – Redigera länkar, modell och Google Sheets här
   ============================================================================ */
const CONFIG = {
  // Länk tillbaka till originalsidan
  ORIGINAL_SITE_URL: 'https://sites.google.com/view/vasby-challenge/hem',

  // Exakt sökväg (skiftlägeskänslig för GitHub Pages)
  MODEL_PATH: './3D/upplands_vasby_discgolf.glb',

  // Google Sheets publicerade via: Arkiv -> Dela -> Publicera på webben -> CSV
  // Lämna tomt ('') för att använda inbyggd fallback-data.
  SHEET_URLS: {
    results: '',       // t.ex. 'https://docs.google.com/spreadsheets/d/.../pub?gid=0&single=true&output=csv'
    records: '',       // t.ex. 'https://docs.google.com/spreadsheets/d/.../pub?gid=123&single=true&output=csv'
    registration: '',  // t.ex. 'https://docs.google.com/spreadsheets/d/.../pub?gid=456&single=true&output=csv'
  },

  // Standardinställning för drönartur (sekunder per varv)
  DRONE_LAP_SECONDS: 42,
};

/* ============================================================================
   2. FALLBACK-DATA (hämtad från Väsby Challenge Google Sheet 2018–2026)
   Används om Google Sheets CSV-URL:erna ovan är tomma eller ej kan laddas.
   ============================================================================ */
const FALLBACK_DATA = {
  results: [
    { År: '2026', Segrare: 'Mikael', Resultat: '61 (+7)', Notering: 'Trevägssärspel hål 1: Mikael 3, Lars 4, Ted 4' },
    { År: '2025', Segrare: 'Tommi', Resultat: '57 (+3)', Notering: 'Banrekord! (Lasse 60, Mikael 63, 8 spelare)' },
    { År: '2024', Segrare: 'Jim', Resultat: '60 (+6)', Notering: '29 på första 9 (Lasse & Lars 66)' },
    { År: '2023', Segrare: 'Tommi', Resultat: '61 (+7)', Notering: 'Lasse 65, Micke 66, Jim 67' },
    { År: '2022', Segrare: 'Jim', Resultat: '59 (+5)', Notering: 'Tommi & Lasse 61 (Lasse 27 på sista 9!)' },
    { År: '2021', Segrare: 'Tommi', Resultat: '–', Notering: 'Två varv i Sanda (ark saknar poäng)' },
    { År: '2020', Segrare: 'Lasse', Resultat: '–', Notering: 'Special: 9 hål Sanda + 9 hål Smedby' },
    { År: '2019', Segrare: 'Tommi', Resultat: '68 (+14)', Notering: 'Jim 69, Micke 72, Lars 74 (Lasse DNF)' },
    { År: '2018', Segrare: 'Jim Sandberg', Resultat: '67 (+13)', Notering: 'Lasse 68, Tommi 69, Ted 70' },
    { År: '2017', Segrare: 'Okänd', Resultat: '–', Notering: 'Premiärupplagan (efter Gotlandsgolfen)' },
  ],
  records: [
    { Kategori: 'Flest segrar', Notering: '4 st', Innehavare: 'Tommi (2019, 2021, 2023, 2025)' },
    { Kategori: 'Näst flest segrar', Notering: '3 st', Innehavare: 'Jim (2018, 2022, 2024)' },
    { Kategori: 'Banrekord (18 hål)', Notering: '57 kast (+3)', Innehavare: 'Tommi (2025)' },
    { Kategori: 'Bästa 9-hålsvarv (Par 27)', Notering: '27 kast (E)', Innehavare: 'Lasse (2022) & Tommi (2025)' },
    { Kategori: 'Lägsta hålresultat', Notering: '2 (Birdie)', Innehavare: 'Inget registrerat HIO 2018–2026' },
    { Kategori: 'Dramatiskaste avgörande', Notering: '3-vägssärspel', Innehavare: '2026: Mikael, Lars & Ted (61)' },
    { Kategori: 'Största startfält', Notering: '8 spelare', Innehavare: '2025 & 2026' },
  ],
  registration: [
    { Moment: 'Jubileumsdatum', Info: 'Prel. 5 september 2027 (27-09-05)' },
    { Moment: 'Starttid', Info: '13:00' },
    { Moment: 'Arena', Info: 'Upplands Väsby DiscGolfPark (Sanda)' },
    { Moment: 'Format', Info: '2 × 9 hål = 18 hål (Par 54, 1 218 m)' },
    { Moment: 'Anmälan', Info: 'Via Google Formulär (Namn + E-post)' },
  ],
};

const LIVE_LEADERBOARD_URL =
  'https://script.google.com/macros/s/AKfycbxcvnBE915mBupmGe2ZeC_abLHkL6yP4Ey-9jszSOgSHe57UvceZv9Fkq_U4w27O0h8YA/exec';

const REGISTRATION_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSd-Qna3A4oc9Hp0x7RldnoK9YrvkvOIxxivMZ0Yi8o1av2sug/viewform';

const YOUTUBE_MOVIES = [
  { id: 'WdCQviseyl4', title: 'VC2026' },
  { id: 'kA73cT8maLo', title: 'Väsby Challenge 2025' },
  { id: 'e5YA_CiG1Q8', title: 'VC 2024' },
  { id: '2l5mQwttLjY', title: 'Väsby Challenge (klassikern)' },
];

/* ============================================================================
   3. DE 9 KLICKBARA 3D-MARKÖRERNA (placeras automatiskt på korg 1–9 i GLB:n)
   ============================================================================ */
const MARKERS = [
  {
    id: 1,
    shortTitle: 'Start & 10 år',
    title: 'Start & 10-årsjubileet (2017–2027)',
    position: { x: 0.0, y: 2.0, z: 0.0 },
    cameraOffset: { x: 14, y: 12, z: 22 },
    type: 'static',
    html: `
      <p><strong>Välkommen till 10-årsjubileet av Väsby Challenge!</strong></p>
      <p>Tävlingen startade <strong>2017</strong> som en ”återupprättelse” efter en golfturnering på Gotland – och firar 10 år på Upplands Väsby DiscGolfPark (Sanda).</p>
      <p style="margin-top:8px;"><strong>Anmälan & schema 2027:</strong></p>
      <table class="data-table">
        <tbody>
          <tr><th>Jubileumsdatum</th><td>Prel. 5 september 2027 (27-09-05)</td></tr>
          <tr><th>Starttid</th><td>13:00</td></tr>
          <tr><th>Arena</th><td>Upplands Väsby DiscGolfPark (Sanda)</td></tr>
          <tr><th>Format</th><td>2 × 9 hål = 18 hål (Par 54, 1 218 m)</td></tr>
        </tbody>
      </table>
      <p>
        <a class="cta-link" href="${REGISTRATION_FORM_URL}" target="_blank" rel="noopener noreferrer">
          Anmälan 2027 (Google Formulär) ↗
        </a>
      </p>
    `,
  },
  {
    id: 2,
    shortTitle: 'Banöversikt',
    title: 'Banöversikt & hålinfo',
    position: { x: -12.0, y: 2.0, z: -8.0 },
    cameraOffset: { x: -14, y: 16, z: 14 },
    type: 'static',
    html: `
      <p><strong>Upplands Väsby DiscGolfPark (Sanda)</strong> – 9-hålsbana som spelas två varv: <strong>18 hål, Par 54, totalt 1 218 m</strong> (609 m/varv).</p>
      <table class="data-table">
        <thead><tr><th>Hål</th><th>Par</th><th>Längd</th></tr></thead>
        <tbody>
          <tr><td>1 (10)</td><td>3</td><td>65 m</td></tr>
          <tr><td>2 (11)</td><td>3</td><td>69 m</td></tr>
          <tr><td>3 (12)</td><td>3</td><td>67 m</td></tr>
          <tr><td>4 (13)</td><td>3</td><td>55 m</td></tr>
          <tr><td>5 (14)</td><td>3</td><td>73 m</td></tr>
          <tr><td>6 (15)</td><td>3</td><td>75 m</td></tr>
          <tr><td>7 (16)</td><td>3</td><td>52 m</td></tr>
          <tr><td>8 (17)</td><td>3</td><td>82 m</td></tr>
          <tr><td>9 (18)</td><td>3</td><td>71 m</td></tr>
        </tbody>
      </table>
    `,
  },
  {
    id: 3,
    shortTitle: 'Galleri',
    title: 'Galleri & minnen',
    position: { x: 11.0, y: 2.0, z: -10.0 },
    cameraOffset: { x: 14, y: 10, z: 14 },
    type: 'static',
    html: `
      <p>Glimtar från Väsby Challenges bildkarusell på originalsidan (du kan även lägga egna filer i <code>./images/</code>):</p>
      <div class="gallery-grid">
        <img class="gallery-thumb" src="https://sites.google.com/sitesv-images-rt/APXyLQd75tsQSCXG5m4Atli55BpxiDKWXAa0vpfzgMjBFpN53Kc_xIK5h5VUczTMKqBQq5kn8XFMU58-qp4Z67PjfKU-sv3uLpc2zzhf8I2-SKIWqq5X1q1stnymwtv_btrxyXWaMyLA8a5vg802ihFwIFe0NeJTSl9cOSNyHRsVJGmtpHJEmh1hr58lPKYYbYI=w800" alt="Väsby Challenge foto 1" loading="lazy" />
        <img class="gallery-thumb" src="https://sites.google.com/sitesv-images-rt/APXyLQfy7JDdW7ZMzXQMSt6pQe_XLavnDjaOGbtG9MyQJGQ-LsvUeNdhBVF8-eE6ANHr-IL2EjIjVApECv9U3_-fZC-wU0K1U4eyh3qr_ImQuYMf7KicvCHIglixf5gpJcE38VoIB-7xvHsahklRnxMgNzgG_696o8a0CkBLjek2Ot35duLqr4xrVVKtgk6V=w800" alt="Väsby Challenge foto 2" loading="lazy" />
        <img class="gallery-thumb" src="https://sites.google.com/sitesv-images-rt/APXyLQfXBkhvqISEohVKKcPtIPRihJm-Dbup5uyaLJtQ9A1gHkB49SqlcP2MHh-KF3_Qu8wKIpcfxoHJF2-wdO0W-h5GxX7hq1t1BBFTEQsvsQP8rh5z6NDqMhHXO-D63dlh26LpaEaKKEv2BVS2DcynUIx4HgzOUVOlXJxfoPRiDcfQpJuQ-WOKvbLgMX1Yo18=w800" alt="Väsby Challenge foto 3" loading="lazy" />
        <img class="gallery-thumb" src="https://sites.google.com/sitesv-images-rt/APXyLQdADNrcQNdkbNsT4RNIOAlD565nczZ75JZUlHmXQBA2rogsXzx78s0vr57FMld6PZwSkdHaS0M1XHyaeARpgak4PyzRY7rXBRsi-ksI26cdxAZhtLCx8xQ6GSLv39LjFiL8bmapZSK9fwk0qmZC-NN6QgfWU-KSTQ_GBnPYdPEtgyGOceJsH-TRRaE1=w800" alt="Väsby Challenge foto 4" loading="lazy" />
      </div>
    `,
  },
  {
    id: 4,
    shortTitle: 'Resultat',
    title: 'Resultathistorik (2017–2026)',
    position: { x: -15.0, y: 2.0, z: 8.0 },
    cameraOffset: { x: -14, y: 11, z: 18 },
    type: 'sheet',
    sheetKey: 'results',
    footerHtml: `
      <p style="margin-top:10px;">
        <a class="cta-link" href="${LIVE_LEADERBOARD_URL}" target="_blank" rel="noopener noreferrer">
          Live Leaderboard ↗
        </a>
      </p>
    `,
  },
  {
    id: 5,
    shortTitle: 'At the movies',
    title: 'At the movies',
    position: { x: 15.0, y: 2.0, z: 6.0 },
    cameraOffset: { x: 16, y: 11, z: 16 },
    type: 'static',
    html: `
      <p>Klicka på en filmram för att zooma upp och spela filmen med ljud:</p>
      <div class="cinema-grid">
        ${YOUTUBE_MOVIES.map(
          (v) => `
          <button type="button" class="cinema-frame" data-video-id="${v.id}" data-video-title="${v.title}">
            <div class="cinema-thumb-wrap">
              <img src="https://img.youtube.com/vi/${v.id}/hqdefault.jpg" alt="${v.title}" loading="lazy" />
              <span class="cinema-play-badge" aria-hidden="true">▶</span>
            </div>
            <span class="cinema-caption">${v.title}</span>
          </button>`
        ).join('')}
      </div>
    `,
  },
  {
    id: 6,
    shortTitle: 'Rekord',
    title: 'Rekord & statistik',
    position: { x: 0.0, y: 2.0, z: -16.0 },
    cameraOffset: { x: 0, y: 14, z: 18 },
    type: 'sheet',
    sheetKey: 'records',
  },
  {
    id: 7,
    shortTitle: 'Ögonblick',
    title: 'Klassiska ögonblick',
    position: { x: -8.0, y: 2.0, z: 15.0 },
    cameraOffset: { x: -12, y: 10, z: 16 },
    type: 'static',
    html: `
      <p>Höjdpunkter och dramatik från Väsby Challenges historia:</p>
      <ul>
        <li><strong>Trevägssärspelet 2026:</strong> Mikael, Lars och Ted slutade alla på 61 kast (+7). På särspelshål 1 satte Mikael par (3) mot Lars och Teds bogey (4) och tog sin första titel!</li>
        <li><strong>Tommis rekordrunda 2025:</strong> Första 9 på par (27) och otroliga <strong>57 kast (+3)</strong> totalt – nytt tävlingsrekord och fjärde titeln!</li>
        <li><strong>Lasses avslutning 2022:</strong> Avslutade med ett felfritt 27-varv (par) på sista nio och delade andraplatsen bakom Jims dåvarande rekord (59).</li>
        <li><strong>Sanda + Smedby 2020:</strong> Pandemiårets specialupplaga där 9 hål spelades i Sanda och 9 i Smedby – Lasse vann!</li>
        <li><strong>Gotlandsgolfen 2017:</strong> Allt började som en ”återupprättelse” efter en golfturnering på Gotland.</li>
      </ul>
    `,
  },
  {
    id: 8,
    shortTitle: 'Regler & hit',
    title: 'Regler & hitta hit',
    position: { x: 10.0, y: 2.0, z: 15.0 },
    cameraOffset: { x: 12, y: 10, z: 16 },
    type: 'static',
    html: `
      <p><strong>Upplands Väsby DiscGolfPark (Sanda):</strong></p>
      <ul>
        <li><strong>Plats:</strong> Sandaskogen vid <strong>Breddenvägen</strong> / utegymmet vid Sandaspåret, Upplands Väsby.</li>
        <li><strong>GPS:</strong> <code>59.508132, 17.948914</code></li>
        <li><strong>Parkering:</strong> Besöksparkering längs Breddenvägen intill Sandaspåret, nära hål 1.</li>
        <li><strong>Kollektivtrafik:</strong> Buss 533 från Upplands Väsby station till <em>Sanda ängar</em> (~200 m promenad).</li>
      </ul>
      <a class="cta-link" href="https://www.google.com/maps?q=59.508132,17.948914" target="_blank" rel="noopener noreferrer">
        Öppna i Google Maps ↗
      </a>
    `,
  },
  {
    id: 9,
    shortTitle: 'Originalsidan',
    title: 'Tillbaka till originalsidan',
    position: { x: 0.0, y: 2.0, z: 19.0 },
    cameraOffset: { x: 0, y: 10, z: 18 },
    type: 'static',
    html: `
      <p>Här hittar du den ordinarie hemsidan för Väsby Challenge, komplett resultatkalkylark och anmälan till 10-årsjubileet:</p>
      <p>
        <a class="cta-link" href="${CONFIG.ORIGINAL_SITE_URL}" target="_blank" rel="noopener noreferrer">
          Öppna Väsby Challenge ↗
        </a>
      </p>
      <p>
        <a class="cta-link" style="background:#102a43;" href="https://docs.google.com/forms/d/e/1FAIpQLSd-Qna3A4oc9Hp0x7RldnoK9YrvkvOIxxivMZ0Yi8o1av2sug/viewform" target="_blank" rel="noopener noreferrer">
          Anmälan 2027 (Google Formulär) ↗
        </a>
      </p>
    `,
  },
];

/* ============================================================================
   4. SCEN, KAMERA, LJUS & RENDERARE
   ============================================================================ */
const container = document.getElementById('canvas-container');
const markersOverlay = document.getElementById('markers-overlay');
const loaderOverlay = document.getElementById('loader-overlay');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcce7f8);
scene.fog = new THREE.FogExp2(0xd8eef9, 0.0085);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(28, 22, 34);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

// OrbitControls (pekvänliga & begränsade så kameran inte hamnar under marken)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.12;
controls.minDistance = 4;
controls.maxDistance = 180;
controls.target.set(0, 1, 0);

// Mjukt dagsljus
const hemiLight = new THREE.HemisphereLight(0xf2faff, 0x6f8c68, 1.15);
hemiLight.position.set(0, 80, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.65);
sunLight.position.set(40, 65, 35);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 180;
const shadowBounds = 60;
sunLight.shadow.camera.left = -shadowBounds;
sunLight.shadow.camera.right = shadowBounds;
sunLight.shadow.camera.top = shadowBounds;
sunLight.shadow.camera.bottom = -shadowBounds;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xc2e0ff, 0.55);
fillLight.position.set(-35, 25, -30);
scene.add(fillLight);

// Enkel gradient-himmel (sky dome)
const skyGeo = new THREE.SphereGeometry(400, 32, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x5faee8) },
    bottomColor: { value: new THREE.Color(0xeaf6fd) },
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition).y;
      float t = smoothstep(-0.08, 0.65, h);
      gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

/* ============================================================================
   5. TILLSTÅND, DRÖNARBANA & KAMERAANIMATION
   ============================================================================ */
let modelRoot = null;
let modelRadius = 25;
let overviewCamPos = new THREE.Vector3(28, 22, 34);
let overviewTarget = new THREE.Vector3(0, 1, 0);

let droneCurve = null;
let isDroneActive = false;
let droneProgress = 0;

let activeStopIndex = -1;
let debugEnabled = new URLSearchParams(window.location.search).get('debug') === '1';

// Kamera-tween (flygning med easing)
const camTween = {
  active: false,
  elapsed: 0,
  duration: 1.4,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
};

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function flyTo(endPos, endTarget, duration = 1.4) {
  stopDrone();
  camTween.active = true;
  camTween.elapsed = 0;
  camTween.duration = duration;
  camTween.startPos.copy(camera.position);
  camTween.endPos.copy(endPos);
  camTween.startTarget.copy(controls.target);
  camTween.endTarget.copy(endTarget);
}

// Avbryt automatisk flygning om användaren själv drar i kontrollerna
controls.addEventListener('start', () => {
  if (camTween.active) camTween.active = false;
  if (isDroneActive) stopDrone();
});

/* ============================================================================
   6. 3D-MARKÖRER & HTML-ETIKETTER
   ============================================================================ */
const markerMeshes = [];
const markerButtons = [];
const menuButtons = [];

const markerGeo = new THREE.SphereGeometry(0.45, 20, 16);
const markerMat = new THREE.MeshStandardMaterial({
  color: 0x0b6e4f,
  emissive: 0x063d2c,
  emissiveIntensity: 0.35,
  roughness: 0.25,
  metalness: 0.15,
});

function buildMarkers() {
  const menuList = document.getElementById('menu-list');
  menuList.innerHTML = '';
  markersOverlay.innerHTML = '';

  MARKERS.forEach((m, index) => {
    // 3D-sfär
    const mesh = new THREE.Mesh(markerGeo, markerMat.clone());
    mesh.position.set(m.position.x, m.position.y, m.position.z);
    mesh.userData = { stopIndex: index };
    scene.add(mesh);
    markerMeshes.push(mesh);

    // 2D-etikett
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'marker-pin';
    pin.innerHTML = `<span class="marker-num">${m.id}</span><span class="marker-label">${m.shortTitle}</span>`;
    pin.addEventListener('click', () => selectStop(index));
    markersOverlay.appendChild(pin);
    markerButtons.push(pin);

    // Klassisk meny-post
    const li = document.createElement('li');
    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'menu-item-btn';
    menuBtn.innerHTML = `<span class="menu-item-num">${m.id}</span><span>${m.title}</span>`;
    menuBtn.addEventListener('click', () => {
      toggleMenu(false);
      selectStop(index);
    });
    li.appendChild(menuBtn);
    menuList.appendChild(li);
    menuButtons.push(menuBtn);
  });
}

function updateMarkerProjections() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const temp = new THREE.Vector3();

  markerMeshes.forEach((mesh, i) => {
    temp.copy(mesh.position);
    temp.y += 0.6;
    temp.project(camera);

    const pin = markerButtons[i];
    if (temp.z < -1 || temp.z > 1) {
      pin.style.display = 'none';
      return;
    }
    const x = (temp.x * 0.5 + 0.5) * width;
    const y = (-temp.y * 0.5 + 0.5) * height;
    pin.style.display = 'inline-flex';
    pin.style.left = `${x}px`;
    pin.style.top = `${y}px`;
  });
}

/* ============================================================================
   7. LADDA 3D-MODELL (.GLB) & CENTRERA / ANPASSA KAMERA
   ============================================================================ */
const gltfLoader = new GLTFLoader();

gltfLoader.load(
  CONFIG.MODEL_PATH,
  (gltf) => {
    modelRoot = gltf.scene;

    modelRoot.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // Centrera modellen kring (0, 0, 0) och lägg botten på y = 0
    const box = new THREE.Box3().setFromObject(modelRoot);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    modelRoot.position.x -= center.x;
    modelRoot.position.z -= center.z;
    modelRoot.position.y -= box.min.y;
    scene.add(modelRoot);

    // Beräkna ny bounding sphere efter centrering
    const maxDim = Math.max(size.x, size.y, size.z, 10);
    modelRadius = maxDim * 0.5;
    modelRoot.updateMatrixWorld(true);

    // Placera markörerna EXAKT på de 9 korgarna (Hal_1_Korg .. Hal_9_Korg)
    // och använd modellens inbyggda kamerapunkter (Cam_Hal_i / Mal_Hal_i)
    const worldPos = new THREE.Vector3();
    MARKERS.forEach((m, i) => {
      const num = m.id;
      const korgNode = modelRoot.getObjectByName(`Hal_${num}_Korg`);
      const camNode = modelRoot.getObjectByName(`Cam_Hal_${num}`);
      const malNode = modelRoot.getObjectByName(`Mal_Hal_${num}`);

      if (korgNode) {
        korgNode.getWorldPosition(worldPos);
        m.position = { x: worldPos.x, y: worldPos.y + 3.2, z: worldPos.z };
        markerMeshes[i].position.set(m.position.x, m.position.y, m.position.z);
        markerMeshes[i].scale.setScalar(2.4);
      }
      if (camNode) {
        camNode.getWorldPosition(worldPos);
        m.camWorldPos = worldPos.clone();
      }
      if (malNode) {
        malNode.getWorldPosition(worldPos);
        m.malWorldPos = worldPos.clone();
      }
    });

    // Anpassa dimma och default översiktsvy (mer uppifrån så alla 9 korgmarkörer syns separat)
    scene.fog = new THREE.FogExp2(0xd8eef9, 0.08 / maxDim);
    overviewTarget.set(0, size.y * 0.1, 0);
    overviewCamPos.set(0, maxDim * 0.92, maxDim * 0.52);
    camera.position.copy(overviewCamPos);
    controls.target.copy(overviewTarget);
    controls.maxDistance = maxDim * 3.5;
    controls.update();

    // Skapa mjuk drönarbana ovanför korgarna runt banan
    const rX = Math.max(size.x * 0.42, 12);
    const rZ = Math.max(size.z * 0.42, 12);
    const hLow = Math.max(size.y * 0.95, 22);
    const hHigh = Math.max(size.y * 1.45, 36);

    droneCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(rX * 0.9, hHigh, rZ * 0.75),
        new THREE.Vector3(rX * 0.2, hLow, rZ * 0.95),
        new THREE.Vector3(-rX * 0.85, hHigh * 0.95, rZ * 0.6),
        new THREE.Vector3(-rX * 0.95, hLow * 1.1, -rZ * 0.4),
        new THREE.Vector3(-rX * 0.25, hHigh * 1.05, -rZ * 0.95),
        new THREE.Vector3(rX * 0.8, hLow * 1.1, -rZ * 0.7),
      ],
      true,
      'catmullrom',
      0.5
    );

    // Dölj laddningsskärm
    progressBar.style.width = '100%';
    progressText.textContent = 'Klar!';
    setTimeout(() => loaderOverlay.classList.add('is-hidden'), 280);
  },
  (xhr) => {
    if (xhr.lengthComputable) {
      const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
      progressBar.style.width = `${pct}%`;
      progressText.textContent = `Laddar 3D-banan… ${pct}%`;
    } else {
      progressBar.style.width = '60%';
      progressText.textContent = 'Laddar 3D-banan…';
    }
  },
  (err) => {
    console.error('Kunde inte ladda GLB-modellen:', err);
    progressText.textContent = 'Kunde inte ladda 3D-modellen. Kontrollera sökvägen i app.js.';
  }
);

/* ============================================================================
   8. GOOGLE SHEETS CSV-LADDNING (med fallback)
   ============================================================================ */
const sheetCache = {};

function parseCSV(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]);
  return lines.slice(1).map((line) => {
    const cols = splitRow(line);
    const obj = {};
    headers.forEach((h, i) => {
      obj[h || `Kolumn ${i + 1}`] = cols[i] ?? '';
    });
    return obj;
  });
}

async function fetchSheetData(key) {
  if (sheetCache[key]) return sheetCache[key];

  const url = CONFIG.SHEET_URLS[key];
  if (!url) {
    sheetCache[key] = { rows: FALLBACK_DATA[key] || [], isFallback: true };
    return sheetCache[key];
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const csv = await res.text();
    const rows = parseCSV(csv);
    if (!rows.length) throw new Error('Tom CSV');
    sheetCache[key] = { rows, isFallback: false };
    return sheetCache[key];
  } catch (err) {
    console.warn(`Google Sheet (${key}) kunde inte laddas, använder fallback-data:`, err);
    sheetCache[key] = { rows: FALLBACK_DATA[key] || [], isFallback: true };
    return sheetCache[key];
  }
}

function renderTableHTML(rows, isFallback) {
  if (!rows || !rows.length) {
    return '<p>Ingen data tillgänglig just nu.</p>';
  }
  const headers = Object.keys(rows[0]);
  const note = isFallback
    ? '<div class="data-note">Visar exempeldata. Klistra in en publicerad Google Sheet CSV-URL i <code>CONFIG.SHEET_URLS</code> för live-data.</div>'
    : '<div class="data-note">Live-data hämtad från Google Sheets.</div>';

  const thead = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${rows
    .map((r) => `<tr>${headers.map((h) => `<td>${r[h] ?? ''}</td>`).join('')}</tr>`)
    .join('')}</tbody>`;

  return `${note}<table class="data-table">${thead}${tbody}</table>`;
}

/* ============================================================================
   9. UI & INTERAKTION
   ============================================================================ */
const btnDrone = document.getElementById('btn-drone');
const btnOverview = document.getElementById('btn-overview');
const btnMenu = document.getElementById('btn-menu');
const btnCloseMenu = document.getElementById('btn-close-menu');
const classicMenu = document.getElementById('classic-menu');

const infoPanel = document.getElementById('info-panel');
const panelBadge = document.getElementById('panel-badge');
const panelTitle = document.getElementById('panel-title');
const panelBody = document.getElementById('panel-body');
const btnClosePanel = document.getElementById('btn-close-panel');
const btnPrevStop = document.getElementById('btn-prev-stop');
const btnNextStop = document.getElementById('btn-next-stop');

const btnDebug = document.getElementById('btn-debug');
const debugPanel = document.getElementById('debug-panel');
const debugCoords = document.getElementById('debug-coords');
const btnCopyCoords = document.getElementById('btn-copy-coords');

function startDrone() {
  if (!droneCurve) return;
  isDroneActive = true;
  camTween.active = false;
  btnDrone.setAttribute('aria-pressed', 'true');
  btnDrone.querySelector('.btn-label').textContent = 'Pausa tur';
}

function stopDrone() {
  isDroneActive = false;
  btnDrone.setAttribute('aria-pressed', 'false');
  btnDrone.querySelector('.btn-label').textContent = 'Drönartur';
}

function toggleMenu(forceState) {
  const open = typeof forceState === 'boolean' ? forceState : classicMenu.hidden;
  classicMenu.hidden = !open;
  btnMenu.setAttribute('aria-expanded', String(open));
}

function setActiveHighlights(index) {
  markerButtons.forEach((b, i) => b.classList.toggle('is-active', i === index));
  menuButtons.forEach((b, i) => b.classList.toggle('is-active', i === index));
  markerMeshes.forEach((m, i) => {
    m.material.color.setHex(i === index ? 0xd97706 : 0x0b6e4f);
    m.scale.setScalar(i === index ? 1.35 : 1.0);
  });
}

async function selectStop(index) {
  const safeIndex = (index + MARKERS.length) % MARKERS.length;
  activeStopIndex = safeIndex;
  const stop = MARKERS[safeIndex];
  setActiveHighlights(safeIndex);

  const target = new THREE.Vector3(stop.position.x, stop.position.y, stop.position.z);
  const destCam = stop.camWorldPos
    ? stop.camWorldPos.clone().add(new THREE.Vector3(0, 6, 0))
    : target.clone().add(new THREE.Vector3(stop.cameraOffset.x, stop.cameraOffset.y, stop.cameraOffset.z));
  flyTo(destCam, target, 1.35);

  panelBadge.textContent = `${stop.id} / ${MARKERS.length}`;
  panelTitle.textContent = stop.title;
  infoPanel.hidden = false;

  if (stop.type === 'sheet') {
    panelBody.innerHTML = '<p>Hämtar data…</p>';
    const { rows, isFallback } = await fetchSheetData(stop.sheetKey);
    if (activeStopIndex === safeIndex) {
      panelBody.innerHTML = renderTableHTML(rows, isFallback) + (stop.footerHtml || '');
    }
  } else {
    panelBody.innerHTML = stop.html;
    panelBody.querySelectorAll('.cinema-frame').forEach((btn) => {
      btn.addEventListener('click', () => {
        openVideoModal(btn.dataset.videoId, btn.dataset.videoTitle);
      });
    });
  }
}

/* Video-modal (At the movies) */
const videoModal = document.getElementById('video-modal');
const videoModalTitle = document.getElementById('video-modal-title');
const videoModalIframe = document.getElementById('video-modal-iframe');
const btnCloseVideo = document.getElementById('btn-close-video');

function openVideoModal(videoId, title) {
  videoModalTitle.textContent = title || 'Väsby Challenge film';
  videoModalIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  videoModal.hidden = false;
}

function closeVideoModal() {
  videoModalIframe.src = '';
  videoModal.hidden = true;
}

btnCloseVideo.addEventListener('click', closeVideoModal);
videoModal.addEventListener('click', (e) => {
  if (e.target === videoModal) closeVideoModal();
});

function updateDebugUI() {
  btnDebug.setAttribute('aria-pressed', String(debugEnabled));
  debugPanel.hidden = !debugEnabled;
}

btnDrone.addEventListener('click', () => {
  if (isDroneActive) stopDrone();
  else startDrone();
});

btnOverview.addEventListener('click', () => {
  activeStopIndex = -1;
  setActiveHighlights(-1);
  infoPanel.hidden = true;
  flyTo(overviewCamPos, overviewTarget, 1.2);
});

btnMenu.addEventListener('click', () => toggleMenu());
btnCloseMenu.addEventListener('click', () => toggleMenu(false));
btnClosePanel.addEventListener('click', () => {
  infoPanel.hidden = true;
  setActiveHighlights(-1);
});

btnPrevStop.addEventListener('click', () => selectStop(activeStopIndex - 1));
btnNextStop.addEventListener('click', () => selectStop(activeStopIndex + 1));

btnDebug.addEventListener('click', () => {
  debugEnabled = !debugEnabled;
  updateDebugUI();
});

btnCopyCoords.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(debugCoords.textContent);
    btnCopyCoords.textContent = 'Kopierad!';
    setTimeout(() => (btnCopyCoords.textContent = 'Kopiera'), 1200);
  } catch {
    btnCopyCoords.textContent = 'Markera manuellt';
  }
});

// Raycasting för debug-läge (klicka på 3D-modellen för att få exakta x, y, z)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!debugEnabled || !modelRoot) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(modelRoot, true);
  if (hits.length > 0) {
    const p = hits[0].point;
    const formatted = `{ x: ${p.x.toFixed(2)}, y: ${p.y.toFixed(2)}, z: ${p.z.toFixed(2)} }`;
    debugCoords.textContent = formatted;
    console.log('[Väsby Debug] Klickad 3D-koordinat:', formatted);
  }
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ============================================================================
   10. ANIMATIONSLOOP
   ============================================================================ */
buildMarkers();
updateDebugUI();

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (camTween.active) {
    camTween.elapsed += dt;
    const t = Math.min(1, camTween.elapsed / camTween.duration);
    const e = easeInOutCubic(t);
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, e);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, e);
    if (t >= 1) camTween.active = false;
  } else if (isDroneActive && droneCurve) {
    droneProgress = (droneProgress + dt / CONFIG.DRONE_LAP_SECONDS) % 1;
    const pos = droneCurve.getPointAt(droneProgress);
    const look = droneCurve.getPointAt((droneProgress + 0.08) % 1);
    camera.position.lerp(pos, 0.08);
    controls.target.lerp(new THREE.Vector3(look.x * 0.25, Math.max(look.y * 0.2, 1.0), look.z * 0.25), 0.06);
  }

  controls.update();
  updateMarkerProjections();
  renderer.render(scene, camera);
}

animate();
