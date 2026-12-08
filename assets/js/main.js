
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

let cameraMode = false, monitorFloating = false;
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

    for(const [input,key] of [[cameraX,'x'],[cameraY,'y'],[cameraZ,'z']]){input.min=Math.min(Number(input.min),settings[key]);input.max=Math.max(Number(input.max),settings[key]);}
    cameraX.value = settings.x;
    cameraY.value = settings.y;
    cameraZ.value = settings.z;

    cameraPan.value = settings.pan;
    cameraTilt.value = settings.tilt;

    if(!Array.from(focalLength.options).some(o=>Number(o.value)===settings.focalLength)){focalLength.add(new Option(`${settings.focalLength}mm`,settings.focalLength));}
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
    if (recordingBusy()) {activeCameraSelect.value=activeCameraId;return;}
    activeCameraId = activeCameraSelect.value;
    syncCameraControls();
});

// Add camera
addCameraButton.addEventListener('click', () => {
    if (recordingBusy()) return;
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
    if (recordingBusy()) return;
    if (Object.keys(cinemaCameras).length === 0) {
        return;
    }

    const cameraData = getActiveCamera();
    if (!cameraData) return;

    if(transformControls.object===cameraData.camera)transformControls.detach();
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
    if (recordingBusy()) {syncCameraControls();return;}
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


let recorder = null, recordedBlob = null, recordingStarted = 0, recordingCamera = null;
let recordingStream = null;
const recordingBusy = () => recorder !== null;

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

    if (!recordingBusy() && preview.clientWidth > 0 && preview.clientHeight > 0) {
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
        document.querySelectorAll('details.control-section').forEach((section) => {
            section.open = false;
        });
    });

document.getElementById('expandAll')
    .addEventListener('click', () => {
        document.querySelectorAll('details.control-section').forEach((section) => {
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
    if(!cameraMode){if(f)transformControls.attach(f.rig); else transformControls.detach();}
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
    el('fixtureMode').onchange=e=>{if(!cameraMode)setFixtureMode(e.target.value);};
    transformControls.addEventListener('objectChange',()=>{if(cameraMode) syncGizmoCamera(); else syncLightControls();});
    window.addEventListener('keydown',e=>{
        if(cameraMode || e.target.matches('input,select,textarea,button')||e.ctrlKey||e.metaKey||e.altKey)return;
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
        if(cameraMode){
            const candidates=Object.values(cinemaCameras).filter(c=>c.model);
            const hits=raycaster.intersectObjects(candidates.map(c=>c.model),true);
            if(hits.length){let obj=hits[0].object;while(obj){const c=candidates.find(c=>c.model===obj);if(c){if(!recordingBusy()||c===recordingCamera){activeCameraId=c.id;refreshCameraList();syncCameraControls();attachCameraGizmo();}return;}obj=obj.parent;}}
            return;
        }
        const hits=raycaster.intersectObjects(studioLightModels.map(f=>f.model),true);
        if(hits.length){let obj=hits[0].object;while(obj){const f=studioLightModels.find(f=>f.model===obj);if(f){selectedLight.value=f.id;selectFixture();return;}obj=obj.parent;}}
        transformControls.detach();
    });
    refreshLights();
    loader.load('assets/models/studio-equipment.glb',gltf=>{
        equipmentScene=gltf.scene;el('addFixture').disabled=false;
        addFixture('softbox',5,3,80);addFixture('umbrella',-2,3,35);addFixture('spotlight',3,-3.5,60);
        refreshLights(studioLightModels[0]?.id);if(!cameraMode)transformControls.detach();
    },undefined,error=>console.error('Studio equipment failed to load',error));
    
    
    // Recording and project management
    const productionPanel = document.createElement('details');
    productionPanel.className = 'control-section';
    productionPanel.open = true;
    productionPanel.innerHTML = `<summary>Recording &amp; Projects</summary>
    <p id="recordStatus" aria-live="polite">Standby</p>
    <div class="settings-toolbar"><button id="startRec">Start Recording</button><button id="stopRec" disabled>Stop</button></div>
    <div class="settings-toolbar"><button id="saveRec" disabled>Save Video</button></div>
    <div class="settings-toolbar"><button id="saveProject">Save Project</button><button id="loadProject">Load Project</button><button id="newProject">New Project</button></div>
    <input id="projectFile" type="file" accept=".json,application/json" hidden><p id="projectStatus" aria-live="polite" class="preview-info"></p>`;
    document.querySelector('.settings-toolbar').before(productionPanel);
    
    const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
    function downloadBlob(blob, name) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    function updateProductionControls() {
        const busy = recordingBusy();
        addCameraButton.disabled=busy||Object.keys(cinemaCameras).length>=2;
        removeCameraButton.disabled=busy||!getActiveCamera();
        activeCameraSelect.disabled=busy||!getActiveCamera();
        cameraType.disabled=busy||!getActiveCamera();
        el('startRec').disabled = busy || !getActiveCamera() || !james || !equipmentScene || !getActiveCamera()?.model || typeof MediaRecorder === 'undefined' || !previewRenderer.domElement.captureStream;
        el('stopRec').disabled = !busy || recorder.state === 'inactive';
        el('saveRec').disabled = busy || !recordedBlob;
        el('saveProject').disabled = busy || !equipmentScene || !james;
        el('loadProject').disabled = busy || !equipmentScene || !james;
        el('newProject').disabled = el('loadProject').disabled;
        if (busy && recorder.state === 'recording') {
            const seconds = Math.floor((performance.now()-recordingStarted)/1000);
            el('recordStatus').textContent = `REC ● ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} | Camera ${recordingCamera.id}`;
        }
    }
    el('startRec').onclick = () => {
        if (recordingBusy() || !getActiveCamera()) return;
        if (recordedBlob && !confirm('Replace the previous recording? Save it first if needed.')) return;
        try {
            recordingCamera = getActiveCamera();
            // Keep a fixed 16:9 canvas size for the duration of the recording.
            previewRenderer.setSize(1280,720,false);
            recordingStream = previewRenderer.domElement.captureStream(30);
            const mimeType = ['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
            if (!mimeType) throw new Error('WebM recording is not supported in this browser.');
            const chunks = [];
            recorder = new MediaRecorder(recordingStream,{mimeType,videoBitsPerSecond:5000000});
            const current = recorder;
            let failed = false;
            current.ondataavailable = e => {if(e.data.size) chunks.push(e.data);};
            current.onerror = () => {failed=true; el('recordStatus').textContent='Recording failed'; if(current.state!=='inactive') current.stop();};
            current.onstop = () => {
                if (!failed && chunks.length) recordedBlob = new Blob(chunks,{type:current.mimeType});
                recordingStream.getTracks().forEach(t=>t.stop());
                recorder=null; recordingStream=null; recordingCamera=null;
                resizeViews();
                el('recordStatus').textContent=failed?'Recording failed':chunks.length?'Recording ready to save':'No video captured';
                updateProductionControls();
            };
            current.start(1000); recordedBlob=null; recordingStarted=performance.now();
            updateProductionControls();
        } catch(error) {
            recordingStream?.getTracks().forEach(t=>t.stop()); recorder=null; recordingStream=null; recordingCamera=null;
            resizeViews(); el('recordStatus').textContent=error.message; updateProductionControls();
        }
    };
    el('stopRec').onclick = () => {if(recorder?.state==='recording') recorder.stop();};
    el('saveRec').onclick = () => {if(recordedBlob) downloadBlob(recordedBlob,`FilmGround-${stamp()}.webm`);};
    function snapshotProject() {
        return {format:'FilmGround',version:1,activeCamera:activeCameraId??null,
            cameras:Object.values(cinemaCameras).map(c=>({id:c.id,type:c.modelType,settings:{...c.settings}})),
            lights:studioLightModels.map(f=>({type:f.type,position:f.rig.position.toArray(),rotation:[f.rig.rotation.x,f.rig.rotation.y,f.rig.rotation.z],intensity:f.light.intensity,color:'#'+f.light.color.getHexString(),enabled:f.light.visible,beamYaw:f.beamYaw??0})),
            ambient:ambientLight.intensity,actor:actorInputs.map(i=>Number(i.value)),
            studioView:{position:camera.position.toArray(),target:controls.target.toArray()},
            cameraGuides:cameraGuides.value,lightGuides:el('fixtureGuides').value};
    }
    const finite = n => typeof n==='number' && Number.isFinite(n) && Math.abs(n)<=10000;
    const vector = (v,n) => Array.isArray(v)&&v.length===n&&v.every(finite);
    function validateProject(p) {
        if (!p || p.format!=='FilmGround'||p.version!==1||!Array.isArray(p.cameras)||p.cameras.length>2||!Array.isArray(p.lights)||p.lights.length>100||!vector(p.actor,4)||!finite(p.ambient)||p.ambient<0||!vector(p.studioView?.position,3)||!vector(p.studioView?.target,3)) throw new Error('Invalid FilmGround project.');
        const ids=new Set();
        for(const c of p.cameras){if(!c||!['A','B'].includes(c.id)||ids.has(c.id)||!Object.hasOwn(cameraConfigs,c.type)||!['x','y','z','pan','tilt','focalLength'].every(k=>finite(c.settings?.[k]))||c.settings.focalLength<=0) throw new Error('Invalid camera settings.'); ids.add(c.id);}
        if(p.cameras.length?!ids.has(p.activeCamera):p.activeCamera!==null) throw new Error('Invalid active camera.');
        for(const f of p.lights){if(!f||!Object.hasOwn(fixtureTypes,f.type)||!equipmentScene.getObjectByName(fixtureTypes[f.type].node)||!vector(f.position,3)||!vector(f.rotation,3)||!finite(f.intensity)||f.intensity<0||typeof f.color!=='string'||!/^#[0-9a-f]{6}$/i.test(f.color)||typeof f.enabled!=='boolean'||!finite(f.beamYaw)) throw new Error('Invalid light settings.');}
        if(!['all','selected','none'].includes(p.cameraGuides)||!['all','selected','none'].includes(p.lightGuides)) throw new Error('Invalid guide settings.');
    }
    function restoreProject(p) {
        validateProject(p);
        transformControls.detach();
        for(const c of Object.values(cinemaCameras)){c.loadId++;scene.remove(c.camera,c.helper);c.helper.dispose();if(c.model)scene.remove(c.model);delete cinemaCameras[c.id];}
        for(const c of p.cameras){const data=createCinemaCamera(c.id,c.type);data.settings={...c.settings};applyCameraSettings(data);}
        activeCameraId=p.activeCamera??undefined;refreshCameraList();syncCameraControls();
        [...studioLightModels].forEach(removeFixture);
        for(const s of p.lights){const f=addFixture(s.type,s.position[0],s.position[2],s.intensity);f.rig.position.fromArray(s.position);f.rig.rotation.set(...s.rotation,'YXZ');f.light.color.set(s.color);f.light.visible=s.enabled;f.beamYaw=s.beamYaw;}
        refreshLights();transformControls.detach();
        ambientLight.intensity=p.ambient;ambientIntensity.value=p.ambient;
        actorInputs.forEach((input,i)=>{input.min=Math.min(Number(input.min),p.actor[i]);input.max=Math.max(Number(input.max),p.actor[i]);input.value=p.actor[i];});updateActor();
        camera.position.fromArray(p.studioView.position);controls.target.fromArray(p.studioView.target);controls.update();
        cameraGuides.value=p.cameraGuides;el('fixtureGuides').value=p.lightGuides;
    }
    el('saveProject').onclick=()=>{downloadBlob(new Blob([JSON.stringify(snapshotProject(),null,2)],{type:'application/json'}),`FilmGround-${stamp()}.json`);el('projectStatus').textContent='Project exported.';};
    el('loadProject').onclick=()=>el('projectFile').click();
    el('projectFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file||recordingBusy())return;try{if(file.size>1000000)throw new Error('Project file too large.');const p=JSON.parse(await file.text());if(recordingBusy())return;validateProject(p);if(!confirm('Replace the current studio setup?'))return;restoreProject(p);el('projectStatus').textContent='Project loaded.';}catch(err){el('projectStatus').textContent=err.message;}};
    el('newProject').onclick=()=>{if(!recordingBusy()&&confirm('Reset the studio? Unsaved changes will be lost.'))location.reload();};
    updateProductionControls();
    
    // Animation loop
    const clock = new THREE.Clock();
    
    function animate() {
        requestAnimationFrame(animate);
    
        updateProductionControls();
        const delta = clock.getDelta();
        updateCameraKeyboard(Math.min(delta,0.05));
        if(cameraMode && transformControls.object !== getActiveCamera()?.camera) attachCameraGizmo();
    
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
        transformControls.getHelper().visible=!!transformControls.object;
        grid.visible = true;
    
        renderer.render(scene, camera);
    
        // Hide editor helpers
        transformControls.getHelper().visible=false;
        studioLightModels.forEach(f=>f.guide.visible=false);
        grid.visible = false;
    
        Object.values(cinemaCameras).forEach((cameraData) => {
            cameraData.helper.visible = false;
        });
    
        const active = recordingCamera || getActiveCamera();
    
        // Hide only the camera currently filming
        if (active?.model) {
            active.model.visible = false;
        }
    
        // Render director's view
        if (recordingBusy() || monitorFloating || !directorPanel.classList.contains('hidden')) {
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
    
    
    // Workspace: tabbed settings, floating monitor and camera control mode.
    const monitor = el('directorMonitor'), dock = el('monitorDock');
    const tabs = el('settingsTabs');
    const originalToolbar = Array.from(directorPanel.querySelectorAll('.settings-toolbar')).find(t=>t.querySelector('#collapseAll'));
    const projectPanel = document.createElement('details');
    projectPanel.className='control-section'; projectPanel.open=true;
    projectPanel.innerHTML='<summary>Project Management</summary>';
    for(const node of [el('saveProject').parentElement,el('projectFile'),el('projectStatus')]) projectPanel.append(node);
    productionPanel.querySelector('summary').textContent='Recording';
    const categories={Camera:[],Lighting:[],Actors:[],Project:[projectPanel]};
    for(const section of directorPanel.querySelectorAll('details.control-section')){
     const name=section.querySelector('summary').textContent;
     categories[name==='Studio Lighting'?'Lighting':name==='Actor Controls'?'Actors':'Camera'].push(section);
    }
    categories.Camera.push(el('resetCamera'));
    const tabPanels={};
    for(const [name,nodes] of Object.entries(categories)){
     const panel=document.createElement('div');panel.className='tab-content';panel.id='tab'+name;
     nodes.forEach(n=>panel.append(n));directorPanel.append(panel);tabPanels[name]=panel;
     const b=document.createElement('button');b.textContent=name;b.type='button';b.onclick=()=>showTab(name);tabs.append(b);
    }
    function showTab(name){for(const [key,p] of Object.entries(tabPanels))p.hidden=key!==name;Array.from(tabs.children).forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===name)));}
    showTab('Camera');
    // Scope collapse/expand to the active category.
    for(const [id,open] of [['collapseAll',false],['expandAll',true]]){
     const old=el(id), b=old.cloneNode(true);old.replaceWith(b);b.onclick=()=>Object.values(tabPanels).filter(p=>!p.hidden).forEach(p=>p.querySelectorAll('details').forEach(d=>d.open=open));
    }
    function constrainMonitor(){if(!monitorFloating||document.fullscreenElement)return;const w=workspace.clientWidth,h=workspace.clientHeight;monitor.style.maxWidth=Math.max(1,w-16)+'px';monitor.style.maxHeight=Math.max(1,h-16)+'px';monitor.style.left=Math.max(0,Math.min(monitor.offsetLeft,w-monitor.offsetWidth))+'px';monitor.style.top=Math.max(0,Math.min(monitor.offsetTop,h-monitor.offsetHeight))+'px';}
    function toggleMonitor(){if(document.fullscreenElement)return;monitorFloating=!monitorFloating;monitor.classList.toggle('floating',monitorFloating);if(monitorFloating){workspace.append(monitor);monitor.style.width=Math.min(380,workspace.clientWidth-24)+'px';monitor.style.left=Math.max(0,viewport.clientWidth-monitor.offsetWidth-16)+'px';monitor.style.top=Math.max(0,workspace.clientHeight-monitor.offsetHeight-16)+'px';constrainMonitor();}else{dock.append(monitor);for(const k of ['width','height','left','top','maxWidth','maxHeight'])monitor.style[k]='';if(directorPanel.classList.contains('hidden'))togglePanel.click();}el('floatPreview').textContent=monitorFloating?'Dock':'Float';el('toolbarFloat').textContent=monitorFloating?'Dock monitor':'Float monitor';resizeViews();}
    el('floatPreview').onclick=toggleMonitor;el('toolbarFloat').onclick=toggleMonitor;
    let monitorDrag=null;const monitorHeader=monitor.querySelector('.preview-header');
    monitorHeader.addEventListener('pointerdown',e=>{if(!monitorFloating||e.button!==0||e.target.closest('button'))return;e.preventDefault();monitorDrag={x:e.clientX-monitor.offsetLeft,y:e.clientY-monitor.offsetTop};monitorHeader.setPointerCapture(e.pointerId);});
    monitorHeader.addEventListener('pointermove',e=>{if(!monitorDrag)return;monitor.style.left=e.clientX-monitorDrag.x+'px';monitor.style.top=e.clientY-monitorDrag.y+'px';constrainMonitor();});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])monitorHeader.addEventListener(event,()=>monitorDrag=null);
    window.addEventListener('resize',constrainMonitor);
    const keys=new Set();
    function attachCameraGizmo(){const c=getActiveCamera();if(c)transformControls.attach(c.camera);else transformControls.detach();}
    function syncGizmoCamera(){const c=getActiveCamera();if(!c||transformControls.object!==c.camera)return;const cam=c.camera;Object.assign(c.settings,{x:cam.position.x,y:cam.position.y,z:cam.position.z,pan:THREE.MathUtils.radToDeg(cam.rotation.y),tilt:THREE.MathUtils.radToDeg(cam.rotation.x)});cam.rotation.z=0;applyCameraSettings(c);syncCameraControls();}
    function cameraGizmoMode(mode){transformControls.setMode(mode);transformControls.setSpace(mode==='rotate'?'local':'world');transformControls.showX=true;transformControls.showY=true;transformControls.showZ=mode!=='rotate';}
    function setCameraMode(value){cameraMode=value;keys.clear();transformControls.detach();el('modeStatus').textContent=value?'Camera Controls':'Studio Controls';el('switchMode').textContent=value?'Switch to Studio Controls':'Switch to Camera Controls';el('switchMode').setAttribute('aria-pressed',String(value));el('cameraMove').hidden=!value;el('cameraRotate').hidden=!value;el('modeHelp').textContent=value?'WASD: Move · Q/E: Height · Arrows: Pan/Tilt · +/-: Lens · Shift: Faster · Esc: Exit':'W: Move light · E: Rotate light';if(value){cameraGizmoMode('translate');attachCameraGizmo();}else{transformControls.setSpace('world');transformControls.showX=transformControls.showY=transformControls.showZ=true;setFixtureMode(el('fixtureMode').value);}}
    el('switchMode').onclick=()=>setCameraMode(!cameraMode);el('cameraMove').onclick=()=>cameraGizmoMode('translate');el('cameraRotate').onclick=()=>cameraGizmoMode('rotate');
    const cameraKeys=['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','+','=','-','shift'];
    window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea')||e.target.isContentEditable)return;const k=e.key.toLowerCase();if(k==='c'&&!e.repeat){e.preventDefault();setCameraMode(!cameraMode);return;}if(!cameraMode)return;if(k==='escape'){setCameraMode(false);return;}if(cameraKeys.includes(k)){e.preventDefault();if((k==='+'||k==='='||k==='-')&&!e.repeat){const c=getActiveCamera();if(c){const lenses=[24,35,50,85];const next=k==='-'?[...lenses].reverse().find(n=>n<c.settings.focalLength):lenses.find(n=>n>c.settings.focalLength);if(next){c.settings.focalLength=next;applyCameraSettings(c);syncCameraControls();}}}keys.add(k);}});
    window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>keys.clear());document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))keys.clear();});
    function updateCameraKeyboard(dt){if(!cameraMode||!keys.size||transformControls.dragging)return;const c=getActiveCamera();if(!c)return;const s=c.settings;const speed=dt*(keys.has('shift')?6:2);const turn=dt*(keys.has('shift')?100:40);const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));const f=axis('w','s'),r=axis('d','a'),v=axis('e','q'),pan=axis('arrowleft','arrowright'),tilt=axis('arrowup','arrowdown');if(!(f||r||v||pan||tilt))return;const yaw=THREE.MathUtils.degToRad(s.pan);s.x+=speed*(-Math.sin(yaw)*f+Math.cos(yaw)*r);s.z+=speed*(-Math.cos(yaw)*f-Math.sin(yaw)*r);s.y=Math.max(.2,s.y+speed*v);s.pan=THREE.MathUtils.euclideanModulo(s.pan+pan*turn+180,360)-180;s.tilt=THREE.MathUtils.clamp(s.tilt+tilt*turn,-89,89);applyCameraSettings(c);syncCameraControls();}
    
    animate();
    