import * as THREE from 'three';

export function init(shared) {
    Object.defineProperty(shared, 'syncGizmoCamera', { get: () => syncGizmoCamera });
    Object.defineProperty(shared, 'attachCameraGizmo', { get: () => attachCameraGizmo });
    Object.defineProperty(shared, 'updateCameraKeyboard', { get: () => updateCameraKeyboard });
    const keys=new Set();
        // Free-fly studio navigation
    const flyKeys = new Set();
    const flyCamera = shared.camera;
    const canvas = shared.renderer.domElement;

    const flyEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const movement = new THREE.Vector3();

    canvas.addEventListener('contextmenu', e => {
        e.preventDefault();
    });

    canvas.addEventListener('pointerdown', e => {
        if (e.button !== 2 || shared.transformControls.dragging) return;

        e.preventDefault();

        shared.freeFlyActive = true;
        shared.controls.enabled = false;

        flyKeys.clear();
        keys.clear();

        flyEuler.setFromQuaternion(flyCamera.quaternion);

        canvas.style.cursor = 'grabbing';
    }, true);

    function stopFreeFly() {
        if (!shared.freeFlyActive) return;

        shared.freeFlyActive = false;
        flyKeys.clear();

        // Preserve the current viewing direction
        flyCamera.getWorldDirection(forward);

        shared.controls.target.copy(flyCamera.position)
            .addScaledVector(forward, 5);

        shared.controls.enabled = !shared.transformControls.dragging;
        shared.controls.update();

        canvas.style.cursor = '';
    }

    window.addEventListener('pointerup', e => {
        if (e.button === 2) stopFreeFly();
    });

    window.addEventListener('blur', stopFreeFly);

    window.addEventListener('pointermove', e => {
        if (!shared.freeFlyActive) return;

        flyEuler.y -= e.movementX * 0.003;
        flyEuler.x -= e.movementY * 0.003;

        flyEuler.x = THREE.MathUtils.clamp(
            flyEuler.x,
            -Math.PI / 2 + 0.01,
            Math.PI / 2 - 0.01
        );

        flyCamera.quaternion.setFromEuler(flyEuler);
    });

    window.addEventListener('keydown', e => {
        if (!shared.freeFlyActive) return;

        const key = e.key.toLowerCase();

        if (key === 'escape') {
            stopFreeFly();
        }

        if (['w', 'a', 's', 'd', 'q', 'e', 'shift'].includes(key)) {
            e.preventDefault();
            flyKeys.add(key);
        }

        e.stopImmediatePropagation();
    }, true);

    window.addEventListener('keyup', e => {
        flyKeys.delete(e.key.toLowerCase());
    });

    shared.updateFreeFly = function(dt) {
        if (!shared.freeFlyActive) return;

        const speed = flyKeys.has('shift') ? 10 : 3;

        flyCamera.getWorldDirection(forward);

        right.set(1, 0, 0)
            .applyQuaternion(flyCamera.quaternion);

        movement.set(0, 0, 0);

        if (flyKeys.has('w')) movement.add(forward);
        if (flyKeys.has('s')) movement.sub(forward);
        if (flyKeys.has('d')) movement.add(right);
        if (flyKeys.has('a')) movement.sub(right);
        if (flyKeys.has('e')) movement.y += 1;
        if (flyKeys.has('q')) movement.y -= 1;

        if (movement.lengthSq() > 0) {
            movement.normalize().multiplyScalar(speed * dt);
            flyCamera.position.add(movement);
        }
    };
    function attachCameraGizmo(){const c=shared.getActiveCamera();if(c)shared.transformControls.attach(c.camera);else shared.transformControls.detach();}
    function syncGizmoCamera(){const c=shared.getActiveCamera();if(!c||shared.transformControls.object!==c.camera)return;const cam=c.camera;Object.assign(c.settings,{x:cam.position.x,y:cam.position.y,z:cam.position.z,pan:THREE.MathUtils.radToDeg(cam.rotation.y),tilt:THREE.MathUtils.radToDeg(cam.rotation.x)});cam.rotation.z=0;shared.applyCameraSettings(c);shared.syncCameraControls();}
    function cameraGizmoMode(mode){shared.transformControls.setMode(mode);shared.transformControls.setSpace(mode==='rotate'?'local':'world');shared.transformControls.showX=true;shared.transformControls.showY=true;shared.transformControls.showZ=mode!=='rotate';}
    function setCameraMode(value){shared.cameraMode=value;keys.clear();shared.transformControls.detach();shared.el('modeStatus').textContent=value?'Camera Controls':'Studio Controls';shared.el('switchMode').textContent=value?'Switch to Studio Controls':'Switch to Camera Controls';shared.el('switchMode').setAttribute('aria-pressed',String(value));shared.el('cameraMove').hidden=!value;shared.el('cameraRotate').hidden=!value;shared.el('modeHelp').textContent=value?'WASD: Move · Q/E: Height · Arrows: Pan/Tilt · +/-: Lens · Shift: Faster · Esc: Exit':'W: Move light · E: Rotate light';if(value){cameraGizmoMode('translate');attachCameraGizmo();}else{shared.transformControls.setSpace('world');shared.transformControls.showX=shared.transformControls.showY=shared.transformControls.showZ=true;shared.setFixtureMode(shared.el('fixtureMode').value);}}
    shared.el('switchMode').onclick=()=>setCameraMode(!shared.cameraMode);shared.el('cameraMove').onclick=()=>cameraGizmoMode('translate');shared.el('cameraRotate').onclick=()=>cameraGizmoMode('rotate');
    const cameraKeys=['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','+','=','-','shift'];
    window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea')||e.target.isContentEditable)return;const k=e.key.toLowerCase();if(k==='c'&&!e.repeat){e.preventDefault();setCameraMode(!shared.cameraMode);return;}if(!shared.cameraMode)return;if(k==='escape'){setCameraMode(false);return;}if(cameraKeys.includes(k)){e.preventDefault();if((k==='+'||k==='='||k==='-')&&!e.repeat){const c=shared.getActiveCamera();if(c){const lenses=shared.cameraConfigs[c.modelType].lenses ?? [24,35,50,85]; const next=k==='-'?[...lenses].reverse().find(n=>n<c.settings.focalLength):lenses.find(n=>n>c.settings.focalLength);if(next){c.settings.focalLength=next;shared.applyCameraSettings(c);shared.syncCameraControls();}}}keys.add(k);}});
    window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>keys.clear());document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))keys.clear();});
    function updateCameraKeyboard(dt){if(!shared.cameraMode||!keys.size||shared.transformControls.dragging)return;const c=shared.getActiveCamera();if(!c)return;const s=c.settings;const speed=dt*(keys.has('shift')?6:2);const turn=dt*(keys.has('shift')?100:40);const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));const f=axis('w','s'),r=axis('d','a'),v=axis('e','q'),pan=axis('arrowleft','arrowright'),tilt=axis('arrowup','arrowdown');if(!(f||r||v||pan||tilt))return;const yaw=THREE.MathUtils.degToRad(s.pan);s.x+=speed*(-Math.sin(yaw)*f+Math.cos(yaw)*r);s.z+=speed*(-Math.cos(yaw)*f-Math.sin(yaw)*r);s.y=Math.max(.2,s.y+speed*v);s.pan=THREE.MathUtils.euclideanModulo(s.pan+pan*turn+180,360)-180;s.tilt=THREE.MathUtils.clamp(s.tilt+tilt*turn,-89,89);shared.applyCameraSettings(c);shared.syncCameraControls();}
}
