
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const viewport = document.getElementById('viewport');

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x252525);

// Camera
const camera = new THREE.PerspectiveCamera(60, viewport.clientWidth / 
    viewport.clientHeight, 0.1, 1000);

camera.position.set(8, 5, 9);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

// Director's view renderer
const preview = document.getElementById('camera-preview');

const previewRenderer = new THREE.WebGLRenderer({
    antialias: true
});

previewRenderer.setSize(
    preview.clientWidth,
    preview.clientHeight,
    false
);

previewRenderer.shadowMap.enabled = true;
previewRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

preview.appendChild(previewRenderer.domElement);

// Camera navigation
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1.5, -1);

// Object manipulation controls
const transformControls = new TransformControls(
    camera,
    renderer.domElement
);

transformControls.setMode('translate');
transformControls.setSize(0.8);

scene.add(transformControls.getHelper());

// Disable orbit navigation while manipulating objects
transformControls.addEventListener(
    'dragging-changed',
    (event) => {
        controls.enabled = !event.value;
    }
);

// Ambient lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
scene.add(ambientLight);

// Studio lighting
function createStudioLight(color, intensity, x, y, z) {
    const light = new THREE.SpotLight(
        color, intensity, 25, Math.PI / 4, 0.4, 2
    );

    light.position.set(x, y, z);
    light.target.position.set(2.5, 1.2, -1);

    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0001;

    scene.add(light);
    scene.add(light.target);

    return light;
}



// Studio floor
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x555555 })
);

floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Grid
const grid = new THREE.GridHelper(20, 20);
grid.position.y = 0.01;
scene.add(grid);

function createBox(width, height, depth, color, x, y, z) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);
    return mesh;
}

// Studio walls
const backWall = createBox(12, 5, 0.2, 0xb8a58c, 0, 2.5, -5);
const sideWall = createBox(0.2, 5, 10, 0x8c8275, -6, 2.5, 0);

// Studio flooring
const studioFloor = createBox(12, 0.1, 10, 0x806044, 0, 0.06, 0);

// Couch
createBox(3.5, 0.4, 1.3, 0x354b45, 0, 0.45, -3);
createBox(3.5, 1.2, 0.3, 0x354b45, 0, 1.1, -3.5);

// Couch armrests
createBox(0.3, 0.7, 1.3, 0x354b45, -1.6, 0.85, -3);
createBox(0.3, 0.7, 1.3, 0x354b45, 1.6, 0.85, -3);

// Couch legs
for (const x of [-1.45, 1.45]) {
    for (const z of [-3.5, -2.5]) {
        createBox(0.15, 0.14, 0.15, 0x292929, x, 0.18, z);
    }
}

// Coffee table
createBox(2, 0.15, 1, 0x38291e, 0, 0.65, -0.8);

// Table legs
for (const x of [-0.85, 0.85]) {
    for (const z of [-1.15, -0.45]) {
        createBox(0.12, 0.5, 0.12, 0x222222, x, 0.35, z);
    }
}

// Rug
createBox(5, 0.02, 4, 0x9c8067, 0, 0.13, -1.5);

// 3D model loader
const loader = new GLTFLoader();

// Dynamic physical fixtures
const studioLightModels = [];
let equipmentScene, nextLightId = 1;

function createEmissiveSurface(type) {

    let geometry;

    if (type === 'softbox') {
        geometry = new THREE.PlaneGeometry(0.53, 2.15);
    } else if (type === 'umbrella') {
        geometry = new THREE.CircleGeometry(0.175, 48);
    } else {
        geometry = new THREE.CircleGeometry(0.15, 32);
    }

    const material = new THREE.MeshStandardMaterial({
        color: 0xdddddd,
        emissive: 0xffffff,
        emissiveIntensity: 0,
        side: THREE.FrontSide,
        toneMapped: false
    });

    return new THREE.Mesh(geometry, material);
}

const fixtureTypes = {
    softbox: {name:'Softbox', node:'SoftBox01_15', emitter:[-0.39,2.50,0], yaw:-Math.PI/2, angle:50, penumbra:.9},
    umbrella: {name:'Umbrella', node:'UmFlash01_16', emitter:[-0.30,1.95,0], yaw:-Math.PI/2, angle:65, penumbra:1},
    spotlight: {name:'Spotlight', node:'Flash01_13', emitter:[-0.34,1.40,0], yaw:-Math.PI/2, angle:25, penumbra:.2}
};
function addFixture(type,x=0,z=2,intensity=80) {
    const cfg=fixtureTypes[type];
    const source=equipmentScene?.getObjectByName(cfg.node);
    if(!source) return;
    const model=source.clone(true);
    model.position.set(0,0,0); model.scale.setScalar(1);
    model.rotation.set(0,-cfg.yaw,0);
    const offset=new THREE.Vector3(...cfg.emitter).applyQuaternion(model.quaternion);
    model.position.copy(offset).negate();
    model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
    const rig=new THREE.Group(); rig.rotation.order='YXZ';
    rig.position.set(x,.11+cfg.emitter[1],z);
    rig.rotation.y=Math.atan2(2.5-x,-1-z);
    rig.add(model); scene.add(rig);

    // Attach the glowing surface
    const glow = createEmissiveSurface(type);

    if (type === 'softbox') {
        glow.position.set(0, -0.68, 0.03);
    } else {
        glow.position.set(0, 0, 0.03);
    }

    rig.add(glow);
    const light=createStudioLight(0xffffff,intensity,x,rig.position.y,z);
    light.angle=THREE.MathUtils.degToRad(cfg.angle); light.penumbra=cfg.penumbra;
    const guide=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),2,0xffcc00);
    rig.add(guide);
    const f={id:String(nextLightId++),type,model,rig,light,guide,glow};
    studioLightModels.push(f); refreshLights(f.id); return f;
}
function removeFixture(f) {
    if(!f)return;
    f.glow.geometry.dispose();
    f.glow.material.dispose();
    if(transformControls.object===f.rig)transformControls.detach();
    scene.remove(f.rig,f.light,f.light.target); f.light.dispose(); f.guide.dispose();
    studioLightModels.splice(studioLightModels.indexOf(f),1);
}


function loadModel(path, x, y, z, scale = 1) {
    loader.load(
        path,
        (gltf) => {
            const model = gltf.scene;

            model.position.set(x, y, z);
            model.scale.setScalar(scale);

            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            scene.add(model);
        },
        undefined,
        (error) => {
            console.error('Error loading model:', error);
        }
    );
}

// Multi-camera system
const cameraConfigs = {
    camera1: {
        path: 'assets/models/camera1.glb',
        name: 'Full-Frame Cinema',
        scale: 0.3,
        rotationY: Math.PI / 2,
        offsetY: -0.6,
        sensorWidth: 36
    },

    camera2: {
        path: 'assets/models/camera2.glb',
        name: 'Super 35 Cinema',
        scale: 1.2,
        rotationY: -Math.PI / 2,
        offsetY: 0,
        sensorWidth: 24.9
    }
};

const cinemaCameras = {};
let activeCameraId = 'A';

function createCinemaCamera(id, modelType) {
    const cinemaCamera = new THREE.PerspectiveCamera(
        45, 16 / 9, 0.1, 15
    );

    const settings = {
        x: id === 'A' ? 2.5 : -1,
        y: 1.7,
        z: 4,
        pan: id === 'A' ? 0 : -35,
        tilt: -3,
        focalLength: 35
    };

    scene.add(cinemaCamera);

    const helper = new THREE.CameraHelper(cinemaCamera);
    scene.add(helper);

    const cameraData = {
        id: id,
        camera: cinemaCamera,
        helper: helper,
        model: null,
        modelType: modelType,
        config: cameraConfigs[modelType],
        settings: settings,
        defaults: { ...settings },
        loadId: 0
    };

    cinemaCameras[id] = cameraData;

    applyCameraSettings(cameraData);
    loadCameraModel(cameraData, modelType);

    return cameraData;
}

function applyCameraSettings(cameraData) {
    const cam = cameraData.camera;
    const settings = cameraData.settings;

    cam.position.set(
        settings.x,
        settings.y,
        settings.z
    );

    cam.rotation.order = 'YXZ';

    cam.rotation.set(
        THREE.MathUtils.degToRad(settings.tilt),
        THREE.MathUtils.degToRad(settings.pan),
        0
    );

    cam.filmGauge = cameraConfigs[cameraData.modelType].sensorWidth;
    cam.setFocalLength(settings.focalLength);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);

    cameraData.helper.update();
}

function loadCameraModel(cameraData, modelType) {
    const config = cameraConfigs[modelType];
    const loadId = ++cameraData.loadId;

    cameraData.modelType = modelType;

    loader.load(
        config.path,
        (gltf) => {
            if (
                loadId !== cameraData.loadId ||
                cinemaCameras[cameraData.id] !== cameraData
            ) {
                return;
            }

            if (cameraData.model) {
                scene.remove(cameraData.model);
            }

            cameraData.config = config;
            cameraData.model = gltf.scene;

            cameraData.model.scale.setScalar(config.scale);

            cameraData.model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = false;
                    child.receiveShadow = true;
                }
            });

            scene.add(cameraData.model);
        },
        undefined,
        (error) => {
            console.error('Error loading camera:', error);
        }
    );
}

function getActiveCamera() {
    return cinemaCameras[activeCameraId];
}

// Actor
const fbxLoader = new FBXLoader();
let james;
let mixer;

fbxLoader.load(
    'assets/models/james.fbx',
    (model) => {
        james = model;

        james.scale.setScalar(0.013);
        james.position.set(2.5, 0.11, -1);

        james.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        scene.add(james);
        updateActor();

        // Play idle animation
        if (james.animations.length > 0) {
            mixer = new THREE.AnimationMixer(james);
            mixer.clipAction(james.animations[0]).play();
        }
    },
    undefined,
    (error) => {
        console.error('Error loading James:', error);
    }
);

// =============================
// ACTOR CONTROLS
// =============================

const actorX = document.getElementById('actorX');
const actorY = document.getElementById('actorY');
const actorZ = document.getElementById('actorZ');
const actorRotation = document.getElementById('actorRotation');

function updateActor() {
    if (!james) return;

    james.position.set(
        Number(actorX.value),
        Number(actorY.value),
        Number(actorZ.value)
    );

    james.rotation.y = THREE.MathUtils.degToRad(
        Number(actorRotation.value)
    );
}

    const actorInputs = [
        actorX,
        actorY,
        actorZ,
        actorRotation
    ];

    actorInputs.forEach((input) => {
        input.addEventListener('input', updateActor);
    });

    document.getElementById('resetActor').addEventListener('click', () => {
        actorX.value = 2.5;
        actorY.value = 0.11;
        actorZ.value = -1;
        actorRotation.value = 0;

        updateActor();
    });

// Cinema camera controls
const cameraX = document.getElementById('cameraX');
const cameraY = document.getElementById('cameraY');
const cameraZ = document.getElementById('cameraZ');

const cameraPan = document.getElementById('cameraPan');
const cameraTilt = document.getElementById('cameraTilt');
const focalLength = document.getElementById('focalLength');
const cameraType = document.getElementById('cameraType');

const activeCameraSelect = document.getElementById('activeCameraSelect');
const addCameraButton = document.getElementById('addCamera');
const removeCameraButton = document.getElementById('removeCamera');
const previewInfo = document.getElementById('previewInfo');

const cameraGuides = document.getElementById('cameraGuides');

function shouldShowCameraGuide(cameraData) {
    return cameraGuides.value === 'all' ||
        (
            cameraGuides.value === 'selected' &&
            cameraData.id === activeCameraId
        );
}

// Update the selected camera
function updateCinemaCamera() {
    const cameraData = getActiveCamera();
    if (!cameraData) return;

    cameraData.settings = {
        x: Number(cameraX.value),
        y: Number(cameraY.value),
        z: Number(cameraZ.value),
        pan: Number(cameraPan.value),
        tilt: Number(cameraTilt.value),
        focalLength: Number(focalLength.value)
    };

    applyCameraSettings(cameraData);
}

// Display the selected camera's settings
function syncCameraControls() {
    const cameraData = getActiveCamera();
    if (!cameraData) return;
    const settings = cameraData.settings;

    cameraX.value = settings.x;
    cameraY.value = settings.y;
    cameraZ.value = settings.z;

    cameraPan.value = settings.pan;
    cameraTilt.value = settings.tilt;

    focalLength.value = settings.focalLength;
    cameraType.value = cameraData.modelType;

    previewInfo.textContent = `${cameraConfigs[cameraData.modelType].name} | Live Camera Feed | 16:9`;
}

// Refresh camera dropdown
function refreshCameraList() {
    activeCameraSelect.innerHTML = '';

    const ids = Object.keys(cinemaCameras).sort();

    ids.forEach((id) => {
        const option = document.createElement('option');

        option.value = id;
        option.textContent = `${cameraConfigs[cinemaCameras[id].modelType].name} (${id})`;

        activeCameraSelect.appendChild(option);
    });

    activeCameraSelect.value = activeCameraId;

    addCameraButton.disabled = ids.length >= 2;
    removeCameraButton.disabled = ids.length === 0;
    activeCameraSelect.disabled = !ids.length;
    if (!ids.length) {
        activeCameraSelect.add(new Option("No active camera", ""));
        previewInfo.textContent = "No active camera";
    }
    [...cameraInputs, cameraType, document.getElementById("resetCamera")].forEach(el => el.disabled = !ids.length);
}

// Switch active camera
activeCameraSelect.addEventListener('change', () => {
    activeCameraId = activeCameraSelect.value;
    syncCameraControls();
});

// Add camera
addCameraButton.addEventListener('click', () => {
    if (Object.keys(cinemaCameras).length >= 2) {
        return;
    }

    const id = cinemaCameras.A ? 'B' : 'A';

    createCinemaCamera(id, id === 'A' ? 'camera2' : 'camera1');

    activeCameraId = id;

    refreshCameraList();
    syncCameraControls();
});

// Remove camera
removeCameraButton.addEventListener('click', () => {
    if (Object.keys(cinemaCameras).length === 0) {
        return;
    }

    const cameraData = getActiveCamera();
    if (!cameraData) return;

    cameraData.loadId++;

    scene.remove(cameraData.camera);
    scene.remove(cameraData.helper);

    cameraData.helper.dispose();

    if (cameraData.model) {
        scene.remove(cameraData.model);
    }

    delete cinemaCameras[activeCameraId];

    activeCameraId = Object.keys(cinemaCameras)[0];

    refreshCameraList();
    syncCameraControls();
});

// Change physical camera model
cameraType.addEventListener('change', () => {
    const cameraData = getActiveCamera();
    if (!cameraData) return;

    loadCameraModel(cameraData, cameraType.value);
    applyCameraSettings(cameraData);

    refreshCameraList();
    syncCameraControls();
});

// Camera input listeners
const cameraInputs = [
    cameraX,
    cameraY,
    cameraZ,
    cameraPan,
    cameraTilt,
    focalLength
];

cameraInputs.forEach((input) => {
    input.addEventListener('input', updateCinemaCamera);
});

// Reset selected camera
document.getElementById('resetCamera').addEventListener('click', () => {
    const cameraData = getActiveCamera();
    if (!cameraData) return;

    cameraData.settings = { ...cameraData.defaults };

    applyCameraSettings(cameraData);
    syncCameraControls();
});

// Initialize Camera A
createCinemaCamera('A', 'camera2');

refreshCameraList();
syncCameraControls();


// Window resizing
function resizeViews() {
    if (viewport.clientWidth > 0 && viewport.clientHeight > 0) {
        camera.aspect =
            viewport.clientWidth / viewport.clientHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(
            viewport.clientWidth,
            viewport.clientHeight
        );
    }

    if (preview.clientWidth > 0 && preview.clientHeight > 0) {
        previewRenderer.setSize(
            preview.clientWidth,
            preview.clientHeight,
            false
        );
    }
}

window.addEventListener('resize', resizeViews);

// Toggle director panel
const directorPanel = document.getElementById('director-panel');
const togglePanel = document.getElementById('togglePanel');

// Draggable director panel
const workspace = document.getElementById('workspace');
const panelResizer = document.getElementById('panelResizer');

let isResizing = false;

panelResizer.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    isResizing = true;

    panelResizer.setPointerCapture(event.pointerId);
    panelResizer.classList.add('dragging');
    document.body.classList.add('resizing');
});

panelResizer.addEventListener('pointermove', (event) => {
    if (!isResizing) return;

    const bounds = workspace.getBoundingClientRect();

    const newWidth = bounds.right - event.clientX;

    const percentage = (newWidth / bounds.width) * 100;

    const clampedWidth = Math.max(
        25,
        Math.min(75, percentage)
    );

    directorPanel.style.width = `${clampedWidth}%`;

    resizeViews();
});

    function stopResizing() {
        isResizing = false;

        panelResizer.classList.remove('dragging');
        document.body.classList.remove('resizing');
    }

    panelResizer.addEventListener('pointerup', stopResizing);
    panelResizer.addEventListener('pointercancel', stopResizing);
    panelResizer.addEventListener('lostpointercapture', stopResizing);

    // Double-click divider to restore default width
    panelResizer.addEventListener('dblclick', () => {
        directorPanel.style.width = '32%';

        resizeViews();
    });

    togglePanel.addEventListener('click', () => {
        directorPanel.classList.toggle('hidden');
        const isHidden = directorPanel.classList.contains('hidden');

        panelResizer.classList.toggle('hidden', isHidden);

        togglePanel.textContent = isHidden
            ? 'Show Panel'
            : 'Hide Panel';

        togglePanel.setAttribute('aria-expanded', String(!isHidden));

        resizeViews();
    });

resizeViews();

    // Fullscreen director preview
    const expandPreview = document.getElementById('expandPreview');

    const previewContainer =
        document.getElementById('preview-container');

    expandPreview.addEventListener('click', async () => {
        try {
            if (!document.fullscreenElement) {
                await previewContainer.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error('Fullscreen error:', error);
        }
    });

    document.addEventListener('fullscreenchange', () => {
        requestAnimationFrame(resizeViews);
    });

    // Automatically resize when either view changes size
    const viewResizeObserver = new ResizeObserver(() => {
        resizeViews();
    });

    viewResizeObserver.observe(viewport);
    viewResizeObserver.observe(preview);



// Collapsible settings
const settingsSections = document.querySelectorAll(
    'details.control-section'
);

document.getElementById('collapseAll')
    .addEventListener('click', () => {
        settingsSections.forEach((section) => {
            section.open = false;
        });
    });

document.getElementById('expandAll')
    .addEventListener('click', () => {
        settingsSections.forEach((section) => {
            section.open = true;
        });
    });

const selectedLight=document.getElementById('selectedLight');
const lightEnabled=document.getElementById('lightEnabled');
const lightIntensity=document.getElementById('lightIntensity');
const lightColor=document.getElementById('lightColor');
const lightX=document.getElementById('lightX'), lightY=document.getElementById('lightY'), lightZ=document.getElementById('lightZ');
const lightPan=document.getElementById('lightPan'), lightTilt=document.getElementById('lightTilt');
const ambientIntensity=document.getElementById('ambientIntensity');
// Insert management controls into the existing HTML automatically.
const toolsPanel=document.createElement('div');
toolsPanel.innerHTML=`<label>Light Type</label><select id="fixtureType"><option value="softbox">Softbox</option><option value="umbrella">Umbrella</option><option value="spotlight">Spotlight</option></select><button id="addFixture">+ Add Light</button> <button id="removeFixture">Remove Light</button> <button id="clearFixtures">Remove All</button><label>Manipulation</label><select id="fixtureMode"><option value="translate">Move (W)</option><option value="rotate">Rotate (E)</option></select><label>Light Guides</label><select id="fixtureGuides"><option value="selected">Selected Light</option><option value="all">All Lights</option><option value="none">Hide Guides</option></select><label>Beam alignment offset (degrees)</label><input id="beamYaw" type="range" min="-180" max="180" step="1" value="0">`;
selectedLight.after(toolsPanel);
const el=id=>document.getElementById(id);
const lightInputs=[lightEnabled,lightIntensity,lightColor,lightX,lightY,lightZ,lightPan,lightTilt,el('beamYaw')];
const activeFixture=()=>studioLightModels.find(f=>f.id===selectedLight.value);
function refreshLights(id=selectedLight.value){
    selectedLight.replaceChildren(...studioLightModels.map(f=>new Option(`${fixtureTypes[f.type].name} (${f.id})`,f.id)));
    if(!studioLightModels.length)selectedLight.add(new Option('No active light',''));
    selectedLight.value=studioLightModels.some(f=>f.id===id)?id:(studioLightModels[0]?.id??'');
    selectFixture();
}
function selectFixture(){
    const f=activeFixture();
    lightInputs.forEach(i=>i.disabled=!f);
    selectedLight.disabled=!f; el('removeFixture').disabled=!f; el('clearFixtures').disabled=!f;
    if(f)transformControls.attach(f.rig); else transformControls.detach();
    syncLightControls();
}
function syncLightControls(){
    const f=activeFixture(); if(!f)return;
    const {rig,light}=f;
    lightEnabled.checked=light.visible; lightIntensity.value=light.intensity; lightColor.value='#'+light.color.getHexString();
    [lightX,lightY,lightZ].forEach((input,i)=>{const v=rig.position.getComponent(i); input.min=Math.min(Number(input.min),v);input.max=Math.max(Number(input.max),v);input.value=v;});
    lightPan.value=THREE.MathUtils.radToDeg(rig.rotation.y); lightTilt.value=-THREE.MathUtils.radToDeg(rig.rotation.x); el('beamYaw').value=f.beamYaw??0;
}
function updateLight(event){
    const f=activeFixture(); if(!f)return;
    const input=event.target;
    if(input===lightEnabled)f.light.visible=input.checked;
    if(input===lightIntensity)f.light.intensity=Number(input.value);
    if(input===lightColor)f.light.color.set(input.value);
    if(input===lightX)f.rig.position.x=Number(input.value);
    if(input===lightY)f.rig.position.y=Number(input.value);
    if(input===lightZ)f.rig.position.z=Number(input.value);
    if(input===lightPan)f.rig.rotation.y=THREE.MathUtils.degToRad(Number(input.value));
    if(input===lightTilt)f.rig.rotation.x=-THREE.MathUtils.degToRad(Number(input.value));
    if(input===el('beamYaw'))f.beamYaw=Number(input.value);
}
lightInputs.forEach(i=>i.addEventListener('input',updateLight));
selectedLight.addEventListener('change',selectFixture);
ambientIntensity.addEventListener('input',()=>ambientLight.intensity=Number(ambientIntensity.value));
el('addFixture').disabled=true;
el('addFixture').onclick=()=>addFixture(el('fixtureType').value);
el('removeFixture').onclick=()=>{removeFixture(activeFixture());refreshLights();};
el('clearFixtures').onclick=()=>{[...studioLightModels].forEach(removeFixture);refreshLights();};
function setFixtureMode(mode){transformControls.setMode(mode);el('fixtureMode').value=mode;}
el('fixtureMode').onchange=e=>setFixtureMode(e.target.value);
transformControls.addEventListener('objectChange',syncLightControls);
window.addEventListener('keydown',e=>{
    if(e.target.matches('input,select,textarea,button')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key.toLowerCase()==='w')setFixtureMode('translate');
    if(e.key.toLowerCase()==='e')setFixtureMode('rotate');
    if(e.key==='Delete'&&transformControls.object){removeFixture(activeFixture());refreshLights();}
});
const raycaster=new THREE.Raycaster(); let pointerStart;
renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,gizmo:transformControls.dragging||!!transformControls.axis};});
renderer.domElement.addEventListener('pointerup',e=>{
    if(e.button!==0||!pointerStart||pointerStart.gizmo||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)return;
    const r=renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const hits=raycaster.intersectObjects(studioLightModels.map(f=>f.model),true);
    if(hits.length){let obj=hits[0].object;while(obj){const f=studioLightModels.find(f=>f.model===obj);if(f){selectedLight.value=f.id;selectFixture();return;}obj=obj.parent;}}
    transformControls.detach();
});
refreshLights();
loader.load('assets/models/studio-equipment.glb',gltf=>{
    equipmentScene=gltf.scene;el('addFixture').disabled=false;
    addFixture('softbox',5,3,80);addFixture('umbrella',-2,3,35);addFixture('spotlight',3,-3.5,60);
    refreshLights(studioLightModels[0]?.id);transformControls.detach();
},undefined,error=>console.error('Studio equipment failed to load',error));


// Animation loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    if (mixer) {
        mixer.update(delta);
    }

    controls.update();

    studioLightModels.forEach(f=>{
        // Synchronize the emitting surface
        f.glow.visible = f.light.visible && f.light.intensity > 0;

        f.glow.material.color.copy(f.light.color);
        f.glow.material.emissive.copy(f.light.color);

        f.glow.material.emissiveIntensity =
        f.light.visible ? f.light.intensity / 40 : 0;

        f.light.position.copy(f.rig.position);
        const local=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(f.beamYaw??0));
        f.guide.setDirection(local);
        f.light.target.position.copy(f.light.position).addScaledVector(local.clone().applyQuaternion(f.rig.quaternion),10);
        f.guide.visible=el('fixtureGuides').value==='all'||(el('fixtureGuides').value==='selected'&&f===activeFixture());
    });

    // Synchronize all physical cameras
    Object.values(cinemaCameras).forEach((cameraData) => {
        const cam = cameraData.camera;

        cameraData.helper.update();
        cameraData.helper.visible =
        shouldShowCameraGuide(cameraData);

        if (cameraData.model) {
            const model = cameraData.model;
            const config = cameraData.config;

            model.position.copy(cam.position);
            model.quaternion.copy(cam.quaternion);

            const offset = new THREE.Vector3(
                0,
                config.offsetY,
                0
            );

            offset.applyQuaternion(cam.quaternion);

            model.position.add(offset);
            model.rotateY(config.rotationY);

            model.visible = true;
        }
    });

    // Render studio view
    grid.visible = true;

    renderer.render(scene, camera);

    // Hide editor helpers
    transformControls.getHelper().visible=false;
    studioLightModels.forEach(f=>f.guide.visible=false);
    grid.visible = false;

    Object.values(cinemaCameras).forEach((cameraData) => {
        cameraData.helper.visible = false;
    });

    const active = getActiveCamera();

    // Hide only the camera currently filming
    if (active?.model) {
        active.model.visible = false;
    }

    // Render director's view
    if (!directorPanel.classList.contains('hidden')) {
        if(active) previewRenderer.render(scene, active.camera);
        else {previewRenderer.setClearColor(0x000000);previewRenderer.clear();}
    }

    // Restore visibility
    transformControls.getHelper().visible=!!transformControls.object;
    if (active?.model) {
        active.model.visible = true;
    }

    grid.visible = true;

    Object.values(cinemaCameras).forEach((cameraData) => {
        cameraData.helper.visible =
            shouldShowCameraGuide(cameraData);
    });
}

animate();
