import * as THREE from 'three';

export function init(shared) {
    shared.animate = animate;

    // Animation loop
    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        shared.updateProductionControls();
        const delta = clock.getDelta();
        shared.updateCameraKeyboard(Math.min(delta,0.05));
        if(shared.cameraMode && shared.transformControls.object !== shared.getActiveCamera()?.camera) shared.attachCameraGizmo();

        if (shared.mixer) {
            shared.mixer.update(delta);
            shared.updateActorCollisions?.();
        }

        if (shared.freeFlyActive) {
        shared.updateFreeFly(Math.min(delta, 0.05));
        } else {
            shared.controls.update();
        }

        shared.studioLightModels.forEach(f=>{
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
            f.guide.visible=shared.el('fixtureGuides').value==='all'||(shared.el('fixtureGuides').value==='selected'&&f===shared.activeFixture());
        });

        // Synchronize all physical cameras
        Object.values(shared.cinemaCameras).forEach((cameraData) => {
            const cam = cameraData.camera;

            cameraData.helper.update();
            cameraData.helper.visible =
            shared.shouldShowCameraGuide(cameraData);

            if (cameraData.model) {
                const model = cameraData.model;
                const config = cameraData.config;

                model.position.copy(cam.position);
                model.position.y -= (config.guideOffsetY ?? 0);
                if (cameraData.modelType === 'vintage') {
                    model.rotation.set(
                        0,
                        THREE.MathUtils.degToRad(cameraData.settings.pan),
                        0
                    );
                } else {
                    model.quaternion.copy(cam.quaternion);
                }

                const offset = new THREE.Vector3(
                    0,
                    config.offsetY,
                    0
                );

                offset.applyQuaternion(cam.quaternion);

                model.position.add(offset);
                model.rotateY(config.rotationY);

                model.visible = true;

                // Keep tripod upright
                if (cameraData.tripod) {
                    const tripod = cameraData.tripod;

                    tripod.quaternion.copy(cam.quaternion).invert();
                    tripod.rotateY(-Math.PI / 2);

                    tripod.position.set(0, -0.15, 0);
                    tripod.position.applyQuaternion(
                        cam.quaternion.clone().invert()
                    );
                    // Shift tripod backward underneath camera body
                    tripod.position.z += 0.25;
                    tripod.position.x += 0.17;

                    tripod.scale.y = Math.max(
                        0.1,
                        (cam.position.y - 0.15) / 1.4
                    );
                }
            }
        });

        // Render studio view
        shared.transformControls.getHelper().visible=!!shared.transformControls.object;
        shared.grid.visible = true;

        shared.renderer.render(shared.scene, shared.camera);

        // Hide editor helpers
        shared.transformControls.getHelper().visible=false;
        shared.studioLightModels.forEach(f=>f.guide.visible=false);
        shared.grid.visible = false;

        Object.values(shared.cinemaCameras).forEach((cameraData) => {
            cameraData.helper.visible = false;
        });

        const active = shared.recordingCamera || shared.getActiveCamera();

        // Hide only the camera currently filming
        if (active?.model) {
            active.model.visible = false;
        }

        // Render director's view
        if (shared.recordingBusy() || shared.monitorFloating || !shared.directorPanel.classList.contains('hidden')) {
            if(active) shared.previewRenderer.render(shared.scene, active.camera);
            else {shared.previewRenderer.setClearColor(0x000000);shared.previewRenderer.clear();}
        }

        // Restore visibility
        shared.transformControls.getHelper().visible=!!shared.transformControls.object;
        if (active?.model) {
            active.model.visible = true;
        }

        shared.grid.visible = true;

        Object.values(shared.cinemaCameras).forEach((cameraData) => {
            cameraData.helper.visible =
                shared.shouldShowCameraGuide(cameraData);
        });
    }
}
