import * as THREE from 'three';

export function init(shared) {
    window.addEventListener('keydown',e=>{
        if(shared.cameraMode || e.target.matches('input,select,textarea,button')||e.ctrlKey||e.metaKey||e.altKey)return;
        if(e.key.toLowerCase()==='w')shared.setFixtureMode('translate');
        if(e.key.toLowerCase()==='e')shared.setFixtureMode('rotate');
        if(e.key==='Delete'&&shared.transformControls.object){shared.removeFixture(shared.activeFixture());shared.refreshLights();}
    });
    const raycaster=new THREE.Raycaster(); let pointerStart;
    shared.renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,gizmo:shared.transformControls.dragging||!!shared.transformControls.axis};});
    shared.renderer.domElement.addEventListener('pointerup',e=>{
        if(e.button!==0||!pointerStart||pointerStart.gizmo||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)return;
        const r=shared.renderer.domElement.getBoundingClientRect();
        raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),shared.camera);
        // Select physical cameras in either control mode
        const candidates = Object.values(shared.cinemaCameras)
            .filter(c => c.model);

        const cameraObjects = candidates.flatMap(c =>
            [c.model, c.tripod].filter(Boolean)
        );

        const cameraHits = raycaster.intersectObjects(
            cameraObjects, true
        );

        if (cameraHits.length) {
            let obj = cameraHits[0].object;

            while (obj) {
                const c = candidates.find(camera =>
                    camera.model === obj ||
                    camera.tripod === obj
                );

                if (c) {
                    if (
                        !shared.recordingBusy() ||
                        c === shared.recordingCamera
                    ) {
                        shared.activeCameraId = c.id;
                        shared.refreshCameraList();
                        shared.syncCameraControls();

                        if (shared.cameraMode) {
                            shared.attachCameraGizmo();
                        } else {
                            shared.transformControls.detach();
                        }
                    }

                    return;
                }

                obj = obj.parent;
            }
        }

        if (shared.cameraMode) return;
        const hits=raycaster.intersectObjects(shared.studioLightModels.map(f=>f.model),true);
        if(hits.length){let obj=hits[0].object;while(obj){const f=shared.studioLightModels.find(f=>f.model===obj);if(f){shared.selectedLight.value=f.id;shared.selectFixture();return;}obj=obj.parent;}}
        shared.transformControls.detach();
    });
    shared.refreshLights();
    shared.loader.load('assets/models/studio-equipment.glb',gltf=>{
        shared.equipmentScene=gltf.scene;shared.el('addFixture').disabled=false;
        shared.addFixture('softbox',5,3,80);shared.addFixture('umbrella',-2,3,35);shared.addFixture('spotlight',3,-3.5,60);
        shared.refreshLights(shared.studioLightModels[0]?.id);if(!shared.cameraMode)shared.transformControls.detach();
    },undefined,error=>console.error('Studio equipment failed to load',error));
}
