import * as THREE from 'three';

export function init(shared) {

    const colliders = [];

    // Register a solid object
    function registerCollider(object, name, type = 'furniture') {
        object.updateWorldMatrix(true, true);

        const collider = {
            object,
            name,
            type,
            box: new THREE.Box3().setFromObject(object),
            enabled: true
        };

        colliders.push(collider);

        return collider;
    }

    // Remove a registered object
    function removeCollider(object) {
        const index = colliders.findIndex(
            collider => collider.object === object
        );

        if (index !== -1) {
            colliders.splice(index, 1);
        }
    }

    // Update collision boundaries
    function updateColliders() {
        colliders.forEach(collider => {
            collider.object.updateWorldMatrix(true, true);
            collider.box.setFromObject(collider.object);
        });
    }

    // Check whether a bounding box intersects a solid object
    function checkCollision(box, ignoredNames = []) {
        return colliders.find(collider =>
            collider.enabled &&
            !ignoredNames.includes(collider.name) &&
            box.intersectsBox(collider.box)
        ) || null;
    }

    // Create an actor collision boundary
    function createActorBox(position, radius = 0.25, height = 1.7) {
        return new THREE.Box3(
            new THREE.Vector3(
                position.x - radius,
                position.y + 0.03,
                position.z - radius
            ),
            new THREE.Vector3(
                position.x + radius,
                position.y + height,
                position.z + radius
            )
        );
    }

    // Expose collision functions to other modules
    shared.colliders = colliders;
    shared.registerCollider = registerCollider;
    shared.removeCollider = removeCollider;
    shared.updateColliders = updateColliders;
    shared.checkCollision = checkCollision;
    shared.createActorBox = createActorBox;
}