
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

// Cinema camera
const cinemaCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 15);

cinemaCamera.position.set(2.5, 1.7, 4);
cinemaCamera.lookAt(2.5, 1.4, -1);

scene.add(cinemaCamera);

// Cinema camera helper
const cameraHelper = new THREE.CameraHelper(cinemaCamera);
scene.add(cameraHelper);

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
    preview.clientHeight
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

// Physical cinema camera
let cameraModel;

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

let activeCamera = cameraConfigs.camera2;
let cameraLoadId = 0;

function loadCamera(cameraType) {
    const config = cameraConfigs[cameraType];
    const loadId = ++cameraLoadId;

    loader.load(
        config.path,
        (gltf) => {
            if (loadId !== cameraLoadId) {
                return;
            }

            if (cameraModel) {
                scene.remove(cameraModel);
            }

            activeCamera = config;
            cameraModel = gltf.scene;

            cameraModel.scale.setScalar(activeCamera.scale);

            cameraModel.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = false;
                    child.receiveShadow = true;
                }
            });

            scene.add(cameraModel);
        },
        undefined,
        (error) => {
            console.error('Error loading camera:', error);
        }
    );
}

const cameraType = document.getElementById('cameraType');

cameraType.addEventListener('change', () => {
    loadCamera(cameraType.value);
});

loadCamera(cameraType.value);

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

function updateCinemaCamera() {
    cinemaCamera.position.set(
        Number(cameraX.value),
        Number(cameraY.value),
        Number(cameraZ.value)
    );

    cinemaCamera.rotation.order = 'YXZ';

    cinemaCamera.rotation.set(
        THREE.MathUtils.degToRad(Number(cameraTilt.value)),
        THREE.MathUtils.degToRad(Number(cameraPan.value)),
        0
    );

    cinemaCamera.setFocalLength(Number(focalLength.value));
    cinemaCamera.updateProjectionMatrix();

    cameraHelper.update();
}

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

document.getElementById('resetCamera').addEventListener('click', () => {
    cameraX.value = 2.5;
    cameraY.value = 1.7;
    cameraZ.value = 4;

    cameraPan.value = 0;
    cameraTilt.value = -3;

    focalLength.value = 35;

    updateCinemaCamera();
});

updateCinemaCamera();

// Window resizing
function resizeViews() {
    camera.aspect = viewport.clientWidth / viewport.clientHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(
        viewport.clientWidth,
        viewport.clientHeight
    );

    if (preview.clientWidth > 0 && preview.clientHeight > 0) {
        previewRenderer.setSize(
            preview.clientWidth,
            preview.clientHeight
        );

        cinemaCamera.aspect =
            preview.clientWidth / preview.clientHeight;

        cinemaCamera.updateProjectionMatrix();
        cameraHelper.update();
    }
}

window.addEventListener('resize', resizeViews);

// Toggle director panel
const directorPanel = document.getElementById('director-panel');
const togglePanel = document.getElementById('togglePanel');

togglePanel.addEventListener('click', () => {
    directorPanel.classList.toggle('hidden');

    const isHidden = directorPanel.classList.contains('hidden');

    togglePanel.textContent = isHidden
        ? 'Show Panel'
        : 'Hide Panel';

    togglePanel.setAttribute('aria-expanded', String(!isHidden));

    resizeViews();
});

resizeViews();

// Lighting controls
const lights = {
    key: keyLight,
    fill: fillLight,
    back: backLight
};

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
    cameraHelper.update();

    // Synchronize physical camera with cinema camera
    if (cameraModel) {
        cameraModel.position.copy(cinemaCamera.position);
        cameraModel.quaternion.copy(cinemaCamera.quaternion);

        const offset = new THREE.Vector3(
            0,
            activeCamera.offsetY,
            0
        );

        offset.applyQuaternion(cinemaCamera.quaternion);

        cameraModel.position.add(offset);
        cameraModel.rotateY(activeCamera.rotationY);
    }

    // Render studio view
    cameraHelper.visible = true;
    grid.visible = true;

    if (cameraModel) {
    cameraModel.visible = true;
    }

    renderer.render(scene, camera);

    // Render cinematic preview without editor helpers
    cameraHelper.visible = false;
    grid.visible = false;

    if (cameraModel) {
    cameraModel.visible = false;
    }

    if (!directorPanel.classList.contains('hidden')) {
        previewRenderer.render(scene, cinemaCamera);
    }

    cameraHelper.visible = true;
    grid.visible = true;
}

animate();


