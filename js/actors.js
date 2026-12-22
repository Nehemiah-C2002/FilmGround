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
    let currentAction;
    let previousAnimation = 'idle';
    let hips;

    // Collision state
    const lastSafePosition = new THREE.Vector3(2.5, 0.11, -1);
    const actorAnchor = new THREE.Vector3(2.5, 0.11, -1);
    const hipsPosition = new THREE.Vector3();
    const animationSafePosition = new THREE.Vector3();

    let animationCollisionReady = false;

    const animationClips = {};

    const animationFiles = {
        jumping: 'Jumping.fbx',
        running: 'Running.fbx',
        talking1: 'Talking.fbx',
        talking2: 'Talking (1).fbx',
        talking3: 'Talking (2).fbx',
        phonePacing: 'Talking Phone Pacing.fbx',
        phoneTalking: 'Talking On A Cell Phone.fbx',
        drinking: 'Drinking.fbx',
        sitting: 'Sitting Idle.fbx',
        sittingBending: 'Sitting bending.fbx'
    };

    // Load James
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

                // Detect Mixamo hips bone
                if (child.isBone && /hips$/i.test(child.name)) {
                    hips = child;
                }
            });

            if (hips) {
                console.log('Actor collision bone:', hips.name);
            } else {
                console.warn('Actor hips bone not found');
            }

            shared.scene.add(james);
            updateActor();

            mixer = new THREE.AnimationMixer(james);

            // Load default idle animation
            if (james.animations.length > 0) {
                animationClips.idle = james.animations[0];
                playAnimation('idle');
            }

            loadAnimations();
        },
        undefined,
        (error) => {
            console.error('Error loading James:', error);
        }
    );

    // =============================
    // ACTOR ANIMATIONS
    // =============================

    function loadAnimations() {
        Object.entries(animationFiles).forEach(([name, file]) => {
            fbxLoader.load(
                `assets/animations/${file}`,
                (model) => {
                    if (model.animations.length > 0) {
                        animationClips[name] = model.animations[0];

                        console.log(`Animation loaded: ${name}`);

                        if (actorAnimation.value === name) {
                            playAnimation(name);
                        }
                    }
                },
                undefined,
                (error) => {
                    console.error(`Error loading ${name}:`, error);
                }
            );
        });
    }

    function playAnimation(name) {
        if (!mixer || !animationClips[name]) return;

        const nextAction = mixer.clipAction(animationClips[name]);

        if (currentAction === nextAction) return;

        nextAction.reset();
        nextAction.setEffectiveTimeScale(1);
        nextAction.setEffectiveWeight(1);
        nextAction.play();

        // Smooth transition between animations
        if (currentAction) {
            currentAction.crossFadeTo(nextAction, 0.3, false);
        }

        currentAction = nextAction;
        animationCollisionReady = false;
    }

    // =============================
    // ACTOR CONTROLS
    // =============================

    const actorX = document.getElementById('actorX');
    const actorY = document.getElementById('actorY');
    const actorZ = document.getElementById('actorZ');
    const actorRotation = document.getElementById('actorRotation');
    const actorAnimation = document.getElementById('actorAnimation');

    function isSittingAnimation(animation) {
        return animation === 'sitting' ||
               animation === 'sittingBending';
    }

    actorAnimation.addEventListener('change', () => {
        const animation = actorAnimation.value;

        const wasSitting = isSittingAnimation(previousAnimation);
        const isSitting = isSittingAnimation(animation);

        // Sitting idle position
        if (animation === 'sitting') {
            actorX.value = 0;
            actorY.value = 0.11;
            actorZ.value = -2.8;
            actorRotation.value = 0;
        }

        // Sitting forward position
        if (animation === 'sittingBending') {
            actorX.value = 0;
            actorY.value = 0.15;
            actorZ.value = -2.4;
            actorRotation.value = 0;
        }

        // Move James in front of the couch when standing
        if (wasSitting && !isSitting) {
            actorY.value = 0.11;
            actorZ.value = -1.9;
        }

        // Cancel animation change if position is blocked
        if (!updateActor(true)) {
            actorAnimation.value = previousAnimation;
            return;
        }

        playAnimation(animation);
        previousAnimation = animation;
    });

    // =============================
    // MANUAL ACTOR COLLISIONS
    // =============================

    function getIgnoredColliders() {
        // Allow James to interact with the couch when sitting
        if (isSittingAnimation(actorAnimation.value)) {
            return ['couchSeat', 'couchBack'];
        }

        return [];
    }

    function updateActor(usePreset = false) {
        if (!james) return false;

        const target = new THREE.Vector3(
            Number(actorX.value),
            Number(actorY.value),
            Number(actorZ.value)
        );

        const ignored = getIgnoredColliders();

        // Check the movement path to prevent jumping through objects
        const distance = lastSafePosition.distanceTo(target);

        const steps = usePreset
            ? 1
            : Math.max(1, Math.ceil(distance / 0.1));

        let collision = null;

        for (let i = 1; i <= steps; i++) {
            const position = lastSafePosition.clone().lerp(
                target,
                i / steps
            );

            const box = shared.createActorBox(position);

            collision = shared.checkCollision(box, ignored);

            if (collision) break;
        }

        // Restore previous safe position if movement is blocked
        if (collision) {
            actorX.value = lastSafePosition.x;
            actorY.value = lastSafePosition.y;
            actorZ.value = lastSafePosition.z;

            actorRotation.value = THREE.MathUtils.radToDeg(
                james.rotation.y
            );

            return false;
        }

        // Apply valid position
        james.position.copy(target);
        lastSafePosition.copy(target);

        actorAnchor.copy(target);
        animationCollisionReady = false;

        james.rotation.y = THREE.MathUtils.degToRad(
            Number(actorRotation.value)
        );

        return true;
    }

    // =============================
    // ANIMATION COLLISIONS
    // =============================

    shared.updateActorCollisions = function () {
        if (!james || !hips) return;

        // Preserve sitting animations
        if (isSittingAnimation(previousAnimation)) {
            james.position.copy(actorAnchor);
            animationCollisionReady = false;
            return;
        }

        // Restore original actor anchor
        james.position.copy(actorAnchor);
        james.updateMatrixWorld(true);

        // Get actual animated position of the actor
        hips.getWorldPosition(hipsPosition);

        const target = new THREE.Vector3(
            hipsPosition.x,
            actorAnchor.y,
            hipsPosition.z
        );

        // Initialize safe animation position
        if (!animationCollisionReady) {
            animationSafePosition.copy(actorAnchor);
            animationCollisionReady = true;
        }

        const start = animationSafePosition.clone();

        const distance = start.distanceTo(target);

        const steps = Math.max(
            1,
            Math.ceil(distance / 0.05)
        );

        // Check movement path
        for (let i = 1; i <= steps; i++) {
            const candidate = start.clone().lerp(
                target,
                i / steps
            );

            const box = shared.createActorBox(candidate);

            // Stop movement when an obstacle is detected
            if (shared.checkCollision(box)) {
                break;
            }

            animationSafePosition.copy(candidate);
        }

        // Correct position without stopping the animation
        james.position.x += animationSafePosition.x - target.x;
        james.position.z += animationSafePosition.z - target.z;

        james.updateMatrixWorld(true);
    };

    // =============================
    // ACTOR INPUTS
    // =============================

    const actorInputs = [
        actorX,
        actorY,
        actorZ,
        actorRotation
    ];

    actorInputs.forEach((input) => {
        input.addEventListener('input', () => updateActor());
    });

    // Sit on couch preset
    document.getElementById('sitOnCouch').addEventListener('click', () => {
        if (!james) return;

        actorAnimation.value = 'sitting';

        actorAnimation.dispatchEvent(new Event('change'));
    });

    // Reset actor
    document.getElementById('resetActor').addEventListener('click', () => {
        actorX.value = 2.5;
        actorY.value = 0.11;
        actorZ.value = -1;
        actorRotation.value = 0;

        actorAnimation.value = 'idle';

        if (updateActor(true)) {
            playAnimation('idle');
            previousAnimation = 'idle';
        } else {
            actorAnimation.value = previousAnimation;
        }
    });
}