import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export function init(shared) {
    Object.defineProperty(shared, 'james', { get: () => james, set: value => { james = value; } });
    Object.defineProperty(shared, 'actorInputs', { get: () => actorInputs });
    Object.defineProperty(shared, 'updateActor', { get: () => updateActor });
    Object.defineProperty(shared, 'mixer', { get: () => mixer, set: value => { mixer = value; } });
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

            shared.scene.add(james);
            updateActor();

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

    // =============================
    // ACTOR CONTROLS
    // =============================

    const actorX = document.getElementById('actorX');
    const actorY = document.getElementById('actorY');
    const actorZ = document.getElementById('actorZ');
    const actorRotation = document.getElementById('actorRotation');

    function updateActor() {
        if (!james) return;

        james.position.set(
            Number(actorX.value),
            Number(actorY.value),
            Number(actorZ.value)
        );

        james.rotation.y = THREE.MathUtils.degToRad(
            Number(actorRotation.value)
        );
    }

        const actorInputs = [
            actorX,
            actorY,
            actorZ,
            actorRotation
        ];

        actorInputs.forEach((input) => {
            input.addEventListener('input', updateActor);
        });

        document.getElementById('resetActor').addEventListener('click', () => {
            actorX.value = 2.5;
            actorY.value = 0.11;
            actorZ.value = -1;
            actorRotation.value = 0;

            updateActor();
        });
}
