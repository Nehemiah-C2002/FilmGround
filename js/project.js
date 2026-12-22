export function init(shared) {
    function snapshotProject() {
        return {
            format: 'FilmGround',
            version: 1,
            activeCamera: shared.activeCameraId ?? null,

            cameras: Object.values(shared.cinemaCameras).map(c => ({
                id: c.id,
                type: c.modelType,
                settings: { ...c.settings }
            })),

            lights: shared.studioLightModels.map(f => ({
                type: f.type,
                position: f.rig.position.toArray(),
                rotation: [
                    f.rig.rotation.x,
                    f.rig.rotation.y,
                    f.rig.rotation.z
                ],
                intensity: f.light.intensity,
                color: '#' + f.light.color.getHexString(),
                enabled: f.light.visible,
                beamYaw: f.beamYaw ?? 0
            })),

            ambient: shared.ambientLight.intensity,

            actor: shared.actorInputs.map(i => Number(i.value)),
            actorAnimation: shared.el('actorAnimation').value,

            studioView: {
                position: shared.camera.position.toArray(),
                target: shared.controls.target.toArray()
            },

            cameraGuides: shared.cameraGuides.value,
            lightGuides: shared.el('fixtureGuides').value
        };
    }

    // =============================
    // PROJECT VALIDATION
    // =============================

    const finite = n =>
        typeof n === 'number' &&
        Number.isFinite(n) &&
        Math.abs(n) <= 10000;

    const vector = (v, n) =>
        Array.isArray(v) &&
        v.length === n &&
        v.every(finite);

    function validateProject(p) {
        if (
            !p ||
            p.format !== 'FilmGround' ||
            p.version !== 1 ||
            !Array.isArray(p.cameras) ||
            p.cameras.length > 2 ||
            !Array.isArray(p.lights) ||
            p.lights.length > 100 ||
            !vector(p.actor, 4) ||
            !finite(p.ambient) ||
            p.ambient < 0 ||
            !vector(p.studioView?.position, 3) ||
            !vector(p.studioView?.target, 3)
        ) {
            throw new Error('Invalid FilmGround project.');
        }

        // Validate actor animation
        const validAnimations = Array.from(
            shared.el('actorAnimation').options,
            option => option.value
        );

        if (
            p.actorAnimation !== undefined &&
            !validAnimations.includes(p.actorAnimation)
        ) {
            throw new Error('Invalid actor animation.');
        }

        // Validate cameras
        const ids = new Set();

        for (const c of p.cameras) {
            if (
                !c ||
                !['A', 'B'].includes(c.id) ||
                ids.has(c.id) ||
                !Object.hasOwn(shared.cameraConfigs, c.type) ||
                !['x', 'y', 'z', 'pan', 'tilt', 'focalLength']
                    .every(k => finite(c.settings?.[k])) ||
                c.settings.focalLength <= 0
            ) {
                throw new Error('Invalid camera settings.');
            }

            ids.add(c.id);
        }

        if (
            p.cameras.length
                ? !ids.has(p.activeCamera)
                : p.activeCamera !== null
        ) {
            throw new Error('Invalid active camera.');
        }

        // Validate lights
        for (const f of p.lights) {
            if (
                !f ||
                !Object.hasOwn(shared.fixtureTypes, f.type) ||
                !shared.equipmentScene.getObjectByName(
                    shared.fixtureTypes[f.type].node
                ) ||
                !vector(f.position, 3) ||
                !vector(f.rotation, 3) ||
                !finite(f.intensity) ||
                f.intensity < 0 ||
                typeof f.color !== 'string' ||
                !/^#[0-9a-f]{6}$/i.test(f.color) ||
                typeof f.enabled !== 'boolean' ||
                !finite(f.beamYaw)
            ) {
                throw new Error('Invalid light settings.');
            }
        }

        if (
            !['all', 'selected', 'none'].includes(p.cameraGuides) ||
            !['all', 'selected', 'none'].includes(p.lightGuides)
        ) {
            throw new Error('Invalid guide settings.');
        }
    }

    // =============================
    // RESTORE PROJECT
    // =============================

    function restoreProject(p) {
        validateProject(p);

        shared.transformControls.detach();

        // Remove existing cameras
        for (const c of Object.values(shared.cinemaCameras)) {
            c.loadId++;

            shared.scene.remove(c.camera, c.helper);
            c.helper.dispose();

            if (c.model) {
                shared.scene.remove(c.model);
            }

            delete shared.cinemaCameras[c.id];
        }

        // Restore saved cameras
        for (const c of p.cameras) {
            const data = shared.createCinemaCamera(c.id, c.type);

            data.settings = { ...c.settings };

            shared.applyCameraSettings(data);
        }

        shared.activeCameraId = p.activeCamera ?? undefined;

        shared.refreshCameraList();
        shared.syncCameraControls();

        // Remove existing lights
        [...shared.studioLightModels].forEach(shared.removeFixture);

        // Restore saved lights
        for (const s of p.lights) {
            const f = shared.addFixture(
                s.type,
                s.position[0],
                s.position[2],
                s.intensity
            );

            f.rig.position.fromArray(s.position);
            f.rig.rotation.set(...s.rotation, 'YXZ');

            f.light.color.set(s.color);
            f.light.visible = s.enabled;
            f.beamYaw = s.beamYaw;
        }

        shared.refreshLights();
        shared.transformControls.detach();

        // Restore ambient lighting
        shared.ambientLight.intensity = p.ambient;
        shared.ambientIntensity.value = p.ambient;

        // Restore actor animation
        const animationSelect = shared.el('actorAnimation');

        animationSelect.value = p.actorAnimation ?? 'idle';

        animationSelect.dispatchEvent(new Event('change'));

        // Restore actor position and rotation
        shared.actorInputs.forEach((input, i) => {
            input.min = Math.min(Number(input.min), p.actor[i]);
            input.max = Math.max(Number(input.max), p.actor[i]);

            input.value = p.actor[i];
        });

        shared.updateActor();

        // Restore studio viewpoint
        shared.camera.position.fromArray(p.studioView.position);
        shared.controls.target.fromArray(p.studioView.target);

        shared.controls.update();

        // Restore guide visibility
        shared.cameraGuides.value = p.cameraGuides;
        shared.el('fixtureGuides').value = p.lightGuides;
    }

    // =============================
    // SAVE PROJECT
    // =============================

    shared.el('saveProject').onclick = () => {
        shared.downloadBlob(
            new Blob(
                [JSON.stringify(snapshotProject(), null, 2)],
                { type: 'application/json' }
            ),
            `FilmGround-${shared.stamp()}.json`
        );

        shared.el('projectStatus').textContent = 'Project exported.';
    };

    // =============================
    // LOAD PROJECT
    // =============================

    shared.el('loadProject').onclick = () => {
        shared.el('projectFile').click();
    };

    shared.el('projectFile').onchange = async e => {
        const file = e.target.files[0];

        e.target.value = '';

        if (!file || shared.recordingBusy()) return;

        try {
            if (file.size > 1000000) {
                throw new Error('Project file too large.');
            }

            const p = JSON.parse(await file.text());

            if (shared.recordingBusy()) return;

            validateProject(p);

            if (!confirm('Replace the current studio setup?')) {
                return;
            }

            restoreProject(p);

            shared.el('projectStatus').textContent = 'Project loaded.';

        } catch (err) {
            shared.el('projectStatus').textContent = err.message;
        }
    };

    // =============================
    // NEW PROJECT
    // =============================

    shared.el('newProject').onclick = () => {
        if (
            !shared.recordingBusy() &&
            confirm('Reset the studio? Unsaved changes will be lost.')
        ) {
            location.reload();
        }
    };

    shared.updateProductionControls();
}