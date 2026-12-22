
export function init(shared) {
    Object.defineProperty(shared, 'refreshCameraList', { get: () => refreshCameraList });
    Object.defineProperty(shared, 'syncCameraControls', { get: () => syncCameraControls });
    Object.defineProperty(shared, 'addCameraButton', { get: () => addCameraButton });
    Object.defineProperty(shared, 'removeCameraButton', { get: () => removeCameraButton });
    Object.defineProperty(shared, 'activeCameraSelect', { get: () => activeCameraSelect });
    Object.defineProperty(shared, 'cameraType', { get: () => cameraType });
    Object.defineProperty(shared, 'cameraGuides', { get: () => cameraGuides });
    Object.defineProperty(shared, 'shouldShowCameraGuide', { get: () => shouldShowCameraGuide });
    // Cinema camera controls
    const cameraX = document.getElementById('cameraX');
    const cameraY = document.getElementById('cameraY');
    const cameraZ = document.getElementById('cameraZ');

    const cameraPan = document.getElementById('cameraPan');
    const cameraTilt = document.getElementById('cameraTilt');
    const focalLength = document.getElementById('focalLength');
    const cameraType = document.getElementById('cameraType');
    cameraType.replaceChildren(
    ...Object.entries(shared.cameraConfigs).map(
        ([key, config]) => new Option(config.name, key)
    )
);

    const activeCameraSelect = document.getElementById('activeCameraSelect');
    const addCameraButton = document.getElementById('addCamera');
    const removeCameraButton = document.getElementById('removeCamera');
    const previewInfo = document.getElementById('previewInfo');

    const cameraGuides = document.getElementById('cameraGuides');

    function shouldShowCameraGuide(cameraData) {
        return cameraGuides.value === 'all' ||
            (
                cameraGuides.value === 'selected' &&
                cameraData.id === shared.activeCameraId
            );
    }

    // Update the selected camera
    function updateCinemaCamera() {
        const cameraData = shared.getActiveCamera();
        if (!cameraData) return;

        cameraData.settings = {
            x: Number(cameraX.value),
            y: Number(cameraY.value),
            z: Number(cameraZ.value),
            pan: Number(cameraPan.value),
            tilt: Number(cameraTilt.value),
            focalLength: Number(focalLength.value)
        };

        shared.applyCameraSettings(cameraData);
    }

    // Display the selected camera's settings
    function syncCameraControls() {
        const cameraData = shared.getActiveCamera();
        if (!cameraData) return;
        const settings = cameraData.settings;

        for(const [input,key] of [[cameraX,'x'],[cameraY,'y'],[cameraZ,'z']]){input.min=Math.min(Number(input.min),settings[key]);input.max=Math.max(Number(input.max),settings[key]);}
        cameraX.value = settings.x;
        cameraY.value = settings.y;
        cameraZ.value = settings.z;

        cameraPan.value = settings.pan;
        cameraTilt.value = settings.tilt;

        const lenses = shared.cameraConfigs[cameraData.modelType].lenses
            ?? [24, 35, 50, 85];

        if (focalLength.dataset.cameraType !== cameraData.modelType) {
            focalLength.replaceChildren(...lenses.map(mm => new Option(`${mm}mm`, mm))
            );

            focalLength.dataset.cameraType = cameraData.modelType;
        }

        if (!lenses.includes(settings.focalLength)) {
            settings.focalLength = lenses.reduce((closest, mm) =>
                Math.abs(mm - settings.focalLength) <
                Math.abs(closest - settings.focalLength)
                    ? mm : closest
            );

            shared.applyCameraSettings(cameraData);
        }
        focalLength.value = settings.focalLength;
        cameraType.value = cameraData.modelType;

        const aspectLabel = cameraData.modelType === 'imax'
            ? '1.43:1'
            : '16:9';

        previewInfo.textContent =
            `${shared.cameraConfigs[cameraData.modelType].name} | Live Camera Feed | ${aspectLabel}`;

        if (shared.lastPreviewAspect !== aspectLabel) {
            shared.lastPreviewAspect = aspectLabel;
            shared.resizeViews?.();
        }
    }

    // Refresh camera dropdown
    function refreshCameraList() {
        activeCameraSelect.innerHTML = '';

        const ids = Object.keys(shared.cinemaCameras).sort();

        ids.forEach((id) => {
            const option = document.createElement('option');

            option.value = id;
            option.textContent = `${shared.cameraConfigs[shared.cinemaCameras[id].modelType].name} (${id})`;

            activeCameraSelect.appendChild(option);
        });

        activeCameraSelect.value = shared.activeCameraId;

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
        if (shared.recordingBusy()) {activeCameraSelect.value=shared.activeCameraId;return;}
        shared.activeCameraId = activeCameraSelect.value;
        syncCameraControls();
    });

    // Add camera
    addCameraButton.addEventListener('click', () => {
        if (shared.recordingBusy()) return;
        if (Object.keys(shared.cinemaCameras).length >= 2) {
            return;
        }

        const id = shared.cinemaCameras.A ? 'B' : 'A';

        shared.createCinemaCamera(id, id === 'A' ? 'camera2' : 'camera1');

        shared.activeCameraId = id;

        refreshCameraList();
        syncCameraControls();
    });

    // Remove camera
    removeCameraButton.addEventListener('click', () => {
        if (shared.recordingBusy()) return;
        if (Object.keys(shared.cinemaCameras).length === 0) {
            return;
        }

        const cameraData = shared.getActiveCamera();
        if (!cameraData) return;

        if(shared.transformControls.object===cameraData.camera)shared.transformControls.detach();
        cameraData.loadId++;

        shared.scene.remove(cameraData.camera);
        shared.scene.remove(cameraData.helper);

        cameraData.helper.dispose();

        if (cameraData.model) {
            shared.scene.remove(cameraData.model);
        }

        delete shared.cinemaCameras[shared.activeCameraId];

        shared.activeCameraId = Object.keys(shared.cinemaCameras)[0];

        refreshCameraList();
        syncCameraControls();
    });

    // Change physical camera model
    cameraType.addEventListener('change', () => {
        if (shared.recordingBusy()) {syncCameraControls();return;}
        const cameraData = shared.getActiveCamera();
        if (!cameraData) return;

        shared.loadCameraModel(cameraData, cameraType.value);
        shared.applyCameraSettings(cameraData);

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
        const cameraData = shared.getActiveCamera();
        if (!cameraData) return;

        cameraData.settings = { ...cameraData.defaults };

        shared.applyCameraSettings(cameraData);
        syncCameraControls();
    });

    // Initialize Camera A
    shared.createCinemaCamera('A', 'camera2');

    refreshCameraList();
    syncCameraControls();
}
