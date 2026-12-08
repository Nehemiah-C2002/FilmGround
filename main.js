
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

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

// Three-point lighting
const keyLight = createStudioLight(
    0xffffff, 80, 5, 4, 3
);

const fillLight = createStudioLight(
    0xffffff, 35, -2, 3, 3
);

const backLight = createStudioLight(
    0xffffff, 60, 3, 4, -3.5
);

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
        scale: 0.3,
        rotationY: Math.PI / 2,
        offsetY: -0.6
    },

    camera2: {
        path: 'assets/models/camera2.glb',
        scale: 1.2,
        rotationY: -Math.PI / 2,
        offsetY: 0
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
    const settings = cameraData.settings;

    cameraX.value = settings.x;
    cameraY.value = settings.y;
    cameraZ.value = settings.z;

    cameraPan.value = settings.pan;
    cameraTilt.value = settings.tilt;

    focalLength.value = settings.focalLength;
    cameraType.value = cameraData.modelType;

    previewInfo.textContent =
        `Camera ${activeCameraId} | Live Camera Feed | 16:9`;
}

// Refresh camera dropdown
function refreshCameraList() {
    activeCameraSelect.innerHTML = '';

    const ids = Object.keys(cinemaCameras).sort();

    ids.forEach((id) => {
        const option = document.createElement('option');

        option.value = id;
        option.textContent = `Camera ${id}`;

        activeCameraSelect.appendChild(option);
    });

    activeCameraSelect.value = activeCameraId;

    addCameraButton.disabled = ids.length >= 2;
    removeCameraButton.disabled = ids.length <= 1;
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
    if (Object.keys(cinemaCameras).length <= 1) {
        return;
    }

    const cameraData = getActiveCamera();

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
    loadCameraModel(getActiveCamera(), cameraType.value);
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

    // Lighting controls
    const lights = {
        key: keyLight,
        fill: fillLight,
        back: backLight
    };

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

const selectedLight = document.getElementById('selectedLight');
const lightEnabled = document.getElementById('lightEnabled');
const lightIntensity = document.getElementById('lightIntensity');
const lightColor = document.getElementById('lightColor');

const lightX = document.getElementById('lightX');
const lightY = document.getElementById('lightY');
const lightZ = document.getElementById('lightZ');

const ambientIntensity = document.getElementById('ambientIntensity');

// Update selected light
function updateLight() {
    const light = lights[selectedLight.value];

    light.visible = lightEnabled.checked;
    light.intensity = Number(lightIntensity.value);
    light.color.set(lightColor.value);

    light.position.set(
        Number(lightX.value),
        Number(lightY.value),
        Number(lightZ.value)
    );
}

// Display selected light settings
function syncLightControls() {
    const light = lights[selectedLight.value];

    lightEnabled.checked = light.visible;
    lightIntensity.value = light.intensity;
    lightColor.value = '#' + light.color.getHexString();

    lightX.value = light.position.x;
    lightY.value = light.position.y;
    lightZ.value = light.position.z;
}

selectedLight.addEventListener('change', syncLightControls);

const lightInputs = [
    lightEnabled,
    lightIntensity,
    lightColor,
    lightX,
    lightY,
    lightZ
];

lightInputs.forEach((input) => {
    input.addEventListener('input', updateLight);
});

ambientIntensity.addEventListener('input', () => {
    ambientLight.intensity = Number(ambientIntensity.value);
});

syncLightControls();

// Animation loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    if (mixer) {
        mixer.update(delta);
    }

    controls.update();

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
    grid.visible = false;

    Object.values(cinemaCameras).forEach((cameraData) => {
        cameraData.helper.visible = false;
    });

    const active = getActiveCamera();

    // Hide only the camera currently filming
    if (active.model) {
        active.model.visible = false;
    }

    // Render director's view
    if (!directorPanel.classList.contains('hidden')) {
        previewRenderer.render(scene, active.camera);
    }

    // Restore visibility
    if (active.model) {
        active.model.visible = true;
    }

    grid.visible = true;

    Object.values(cinemaCameras).forEach((cameraData) => {
        cameraData.helper.visible =
            shouldShowCameraGuide(cameraData);
    });
}

animate();
