import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

export function init(shared) {
    Object.defineProperty(shared, 'scene', { get: () => scene });
    Object.defineProperty(shared, 'createStudioLight', { get: () => createStudioLight });
    Object.defineProperty(shared, 'transformControls', { get: () => transformControls });
    Object.defineProperty(shared, 'loader', { get: () => loader });
    Object.defineProperty(shared, 'viewport', { get: () => viewport });
    Object.defineProperty(shared, 'camera', { get: () => camera });
    Object.defineProperty(shared, 'renderer', { get: () => renderer });
    Object.defineProperty(shared, 'preview', { get: () => preview });
    Object.defineProperty(shared, 'previewRenderer', { get: () => previewRenderer });
    Object.defineProperty(shared, 'cameraMode', { get: () => cameraMode, set: value => { cameraMode = value; } });
    Object.defineProperty(shared, 'ambientLight', { get: () => ambientLight });
    Object.defineProperty(shared, 'controls', { get: () => controls });
    Object.defineProperty(shared, 'grid', { get: () => grid });
    Object.defineProperty(shared, 'monitorFloating', { get: () => monitorFloating, set: value => { monitorFloating = value; } });

    let cameraMode = false, monitorFloating = false;
    const viewport = document.getElementById('viewport');

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x252525);

    // Camera
    const camera = new THREE.PerspectiveCamera(
        60,
        viewport.clientWidth / viewport.clientHeight,
        0.1,
        1000
    );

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
    controls.update();
    shared.freeFlyActive = false;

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
            controls.enabled = !event.value && !shared.freeFlyActive;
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

    // =============================
    // STUDIO WALLS
    // =============================

    const backWall = createBox(
        12, 5, 0.2, 0xb8a58c, 0, 2.5, -5
    );

    const sideWall = createBox(
        0.2, 5, 10, 0x8c8275, -6, 2.5, 0
    );

    // Register wall collisions
    shared.registerCollider(backWall, 'backWall', 'wall');
    shared.registerCollider(sideWall, 'sideWall', 'wall');

    // Studio flooring
    const studioFloor = createBox(
        12, 0.1, 10, 0x806044, 0, 0.06, 0
    );

    // =============================
    // COUCH
    // =============================

    const couchSeat = createBox(
        3.5, 0.4, 1.3, 0x354b45, 0, 0.45, -3
    );

    const couchBack = createBox(
        3.5, 1.2, 0.3, 0x354b45, 0, 1.1, -3.5
    );

    // Couch armrests
    const couchLeft = createBox(
        0.3, 0.7, 1.3, 0x354b45, -1.6, 0.85, -3
    );

    const couchRight = createBox(
        0.3, 0.7, 1.3, 0x354b45, 1.6, 0.85, -3
    );

    // Register couch collisions separately
    shared.registerCollider(couchSeat, 'couchSeat');
    shared.registerCollider(couchBack, 'couchBack');
    shared.registerCollider(couchLeft, 'couchLeft');
    shared.registerCollider(couchRight, 'couchRight');

    // Couch legs
    for (const x of [-1.45, 1.45]) {
        for (const z of [-3.5, -2.5]) {
            createBox(
                0.15, 0.14, 0.15,
                0x292929, x, 0.18, z
            );
        }
    }

    // =============================
    // COFFEE TABLE
    // =============================

    const coffeeTable = createBox(
        2, 0.15, 1, 0x38291e, 0, 0.65, -0.8
    );

    // Register table collision
    shared.registerCollider(coffeeTable, 'coffeeTable');

    // Table legs
    for (const x of [-0.85, 0.85]) {
        for (const z of [-1.15, -0.45]) {
            createBox(
                0.12, 0.5, 0.12,
                0x222222, x, 0.35, z
            );
        }
    }

    // Rug
    createBox(
        5, 0.02, 4, 0x9c8067, 0, 0.13, -1.5
    );

    // 3D model loader
    const loader = new GLTFLoader();

    console.log(
        `Collision system: ${shared.colliders.length} objects registered`
    );
}