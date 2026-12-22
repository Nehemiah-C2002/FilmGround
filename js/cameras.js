import * as THREE from 'three';

export function init(shared) {
    Object.defineProperty(shared, 'activeCameraId', { get: () => activeCameraId, set: value => { activeCameraId = value; } });
    Object.defineProperty(shared, 'getActiveCamera', { get: () => getActiveCamera });
    Object.defineProperty(shared, 'applyCameraSettings', { get: () => applyCameraSettings });
    Object.defineProperty(shared, 'cameraConfigs', { get: () => cameraConfigs });
    Object.defineProperty(shared, 'cinemaCameras', { get: () => cinemaCameras });
    Object.defineProperty(shared, 'createCinemaCamera', { get: () => createCinemaCamera });
    Object.defineProperty(shared, 'loadCameraModel', { get: () => loadCameraModel });
    // Multi-camera system
const cameraConfigs = {
    camera1: {
        path: 'assets/models/camera1.glb',
        name: 'Full-Frame Cinema',
        scale: 0.3,
        rotationY: Math.PI / 2,
        offsetY: -0.6,
        sensorWidth: 36,
        lenses: [16, 24, 35, 50, 85, 135]
    },

    camera2: {
        path: 'assets/models/camera2.glb',
        name: 'Super 35 Cinema',
        scale: 1.2,
        rotationY: -Math.PI / 2,
        offsetY: 0,
        sensorWidth: 24.9,
        lenses: [18, 24, 35, 50, 85]
    },

    redDragon: {
        path: 'assets/models/red-dragon-clean.glb',
        name: 'RED Dragon 8K',
        scale: 0.15,
        rotationY: THREE.MathUtils.degToRad(-40),
        offsetY: 0,
        sensorWidth: 40.96,
        lenses: [14, 24, 35, 50, 85, 135]
    },

    vintage: {
        path: 'assets/models/vintage-camera.glb',
        name: 'Vintage 35mm Film',
        scale: 0.035,
        rotationY: Math.PI,
        offsetY: -1.6,
        sensorWidth: 24.89,
        guideOffsetY: 0.20,
        lenses: [25, 35, 50, 75, 100]
    },

    imax: {
        path: 'assets/models/imax.glb',
        name: 'IMAX 15/65 Film',
        scale: 1,
        rotationY: -Math.PI / 2,
        offsetY: -0.17,
        sensorWidth: 70.41,
        aspectRatio: 1.43,
        lenses: [40, 50, 65, 80, 110, 150]
    },

    freeCamera: {
        path: null,
        name: 'Free Camera',
        scale: 1,
        rotationY: 0,
        offsetY: 0,
        sensorWidth: 36,
        lenses: [16, 24, 35, 50, 85, 135]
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

        shared.scene.add(cinemaCamera);

        const helper = new THREE.CameraHelper(cinemaCamera);
        shared.scene.add(helper);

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
            settings.y + (cameraConfigs[cameraData.modelType].guideOffsetY ?? 0),
            settings.z
        );

        cam.rotation.order = 'YXZ';

        cam.rotation.set(
            THREE.MathUtils.degToRad(settings.tilt),
            THREE.MathUtils.degToRad(settings.pan),
            0
        );
        cam.aspect = cameraConfigs[cameraData.modelType].aspectRatio ?? (16 / 9);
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
        if (modelType === 'freeCamera') {
        if (cameraData.model) {
            shared.scene.remove(cameraData.model);
            cameraData.model = null;
        }

        if (cameraData.tripod) {
            cameraData.camera.remove(cameraData.tripod);
            cameraData.tripod = null;
        }

        cameraData.config = config;
        return;
    }

        shared.loader.load(
            config.path,
            (gltf) => {
                if (
                    loadId !== cameraData.loadId ||
                    cinemaCameras[cameraData.id] !== cameraData
                ) {
                    return;
                }

                if (cameraData.model) {
                    shared.scene.remove(cameraData.model);
                }

                cameraData.config = config;
                cameraData.model = gltf.scene;
                cameraData.model.scale.setScalar(config.scale);

                if (modelType === 'redDragon') {
                    cameraData.model.traverse(child => {
                        if (child.isMesh) {
                            const box = new THREE.Box3().setFromObject(child);
                            const size = box.getSize(new THREE.Vector3());

                        if (size.x > size.y * 5 && size.z > size.y * 5)  {
                            console.log(child.name, size);
                        }
                        }
                    });
                }

                cameraData.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = false;
                        child.receiveShadow = true;
                    }
                });

                shared.scene.add(cameraData.model);

                                // Remove previous tripod
                if (cameraData.tripod) {
                    cameraData.camera.remove(cameraData.tripod);
                    cameraData.tripod = null;
                }

                // Load tripod for IMAX camera
                if (modelType === 'imax' || modelType === 'redDragon') {
                    shared.loader.load(
                        'assets/models/tripod.glb',
                        (gltf) => {
                            if (
                                loadId !== cameraData.loadId ||
                                cinemaCameras[cameraData.id] !== cameraData
                            ) return;

                            const tripod = gltf.scene;

                            // Normalize tripod height
                            const box = new THREE.Box3().setFromObject(tripod);
                            const size = box.getSize(new THREE.Vector3());

                            if (size.y <= 0) return;

                            const scale = 1.4 / size.y;
                            tripod.scale.multiplyScalar(scale);

                            tripod.traverse((child) => {
                                if (child.isMesh) {
                                    child.castShadow = true;
                                    child.receiveShadow = true;
                                }
                            });

                            // Center the tripod and align its top
                            box.setFromObject(tripod);
                            const center = box.getCenter(new THREE.Vector3());

                            const rig = new THREE.Group();

                            tripod.position.x -= center.x;
                            tripod.position.z -= center.z;
                            tripod.position.y -= box.max.y;

                            rig.add(tripod);

                            cameraData.tripod = rig;
                            cameraData.camera.add(rig);
                        },
                        undefined,
                        (error) => console.error('Error loading tripod:', error)
                    );
                }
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
}
