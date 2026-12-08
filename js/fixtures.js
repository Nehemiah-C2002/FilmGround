import * as THREE from 'three';

export function init(shared) {
    Object.defineProperty(shared, 'studioLightModels', { get: () => studioLightModels });
    Object.defineProperty(shared, 'fixtureTypes', { get: () => fixtureTypes });
    Object.defineProperty(shared, 'addFixture', { get: () => addFixture });
    Object.defineProperty(shared, 'removeFixture', { get: () => removeFixture });
    Object.defineProperty(shared, 'equipmentScene', { get: () => equipmentScene, set: value => { equipmentScene = value; } });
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
        rig.add(model); shared.scene.add(rig);

        // Attach the glowing surface
        const glow = createEmissiveSurface(type);

        if (type === 'softbox') {
            glow.position.set(0, -0.68, 0.03);
        } else {
            glow.position.set(0, 0, 0.03);
        }

        rig.add(glow);
        const light=shared.createStudioLight(0xffffff,intensity,x,rig.position.y,z);
        light.angle=THREE.MathUtils.degToRad(cfg.angle); light.penumbra=cfg.penumbra;
        const guide=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),2,0xffcc00);
        rig.add(guide);
        const f={id:String(nextLightId++),type,model,rig,light,guide,glow};
        studioLightModels.push(f); shared.refreshLights(f.id); return f;
    }
    function removeFixture(f) {
        if(!f)return;
        f.glow.geometry.dispose();
        f.glow.material.dispose();
        if(shared.transformControls.object===f.rig)shared.transformControls.detach();
        shared.scene.remove(f.rig,f.light,f.light.target); f.light.dispose(); f.guide.dispose();
        studioLightModels.splice(studioLightModels.indexOf(f),1);
    }


    function loadModel(path, x, y, z, scale = 1) {
        shared.loader.load(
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

                shared.scene.add(model);
            },
            undefined,
            (error) => {
                console.error('Error loading model:', error);
            }
        );
    }
}
