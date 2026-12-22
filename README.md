# FilmGround — Virtual Film Studio

**CS 460 — Computer Graphics Final Project**

## Overview

FilmGround is an interactive, web-based virtual film studio that allows users to explore cinematography and filmmaking within a 3D environment.

The inspiration behind this project was to create an accessible environment where users can experiment with camera angles, focal lengths, lighting setups, character positioning and scene composition without requiring access to physical filmmaking equipment.

The application was developed using Three.js and incorporates concepts from computer graphics, including perspective projection, transformations, lighting, shadows, skeletal animation, collision detection and real-time rendering.

## Features

### Camera System

- Add, remove and switch between two independent cinema cameras.
- Select from different physical camera models and formats, including full-frame, Super 35, RED Dragon, vintage film and IMAX.
- Adjust camera position, pan, tilt and focal length.
- Camera-specific focal length options.
- Visual camera guides for shot composition.
- Real-time Director's View.
- Floating and fullscreen camera previews.

### Lighting System

- Add and remove physical studio lighting fixtures.
- Adjust light intensity, color, position and direction.
- Enable or disable individual lights.
- Adjustable ambient lighting.
- Real-time shadows.
- Visual lighting guides.

### Actor System

- Animated 3D character using Mixamo skeletal animations.
- Adjustable actor position and rotation.
- Multiple animations, including running, jumping, talking, drinking, phone pacing and sitting.
- Preset couch interactions.
- Collision detection between the actor and studio furniture.
- Animation-driven collision detection.

### IMAX Simulation

- IMAX camera model.
- 1.43:1 aspect ratio.
- Camera-specific focal length options.
- Simulated three-minute film magazine.
- Real-time remaining film indicator.
- Automatic recording termination when film runs out.
- Film magazine reloading.

### Recording and Project Management

- Record footage directly from the active cinema camera.
- Export recorded footage as a video file.
- MP4 recording on supported browsers, with WebM fallback.
- Save studio configurations as JSON project files.
- Load previously saved projects.
- Create a new project.

## Controls

### Studio Navigation

| Control | Action |
|---|---|
| Left mouse drag | Orbit around the studio |
| Middle mouse drag | Pan the studio view |
| Mouse scroll | Zoom in or out |
| Hold right mouse button | Activate free-fly navigation |
| Mouse movement during free-fly | Look around |
| W / S | Move forward / backward |
| A / D | Move left / right |
| Q / E | Move downward / upward |
| Shift | Increase free-fly movement speed |
| Release right mouse button | Return to orbit navigation |

### Cinema Camera Controls

| Control | Action |
|---|---|
| C | Toggle cinema camera control mode |
| W / S | Move camera forward / backward |
| A / D | Move camera left / right |
| Q / E | Adjust camera elevation |
| Arrow keys | Adjust camera orientation |
| + / - | Adjust focal length |
| Shift | Increase movement speed |
| Esc | Exit camera control mode |

### Object Manipulation

Users can select physical objects such as cinema cameras and lighting fixtures and manipulate them using the available transformation controls.

| Control | Action |
|---|---|
| W | Translation mode for selected lighting fixture |
| E | Rotation mode for selected lighting fixture |
| Delete | Remove selected lighting fixture |

Keyboard behavior depends on the currently active control mode.

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES Modules)
- Three.js
- WebGL
- GLTFLoader
- FBXLoader
- OrbitControls
- TransformControls
- Three.js AnimationMixer
- MediaRecorder API
- Blender
- Mixamo

## Running the Project

1. Download or clone the project repository.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension if it is not already installed.
4. Right-click `index.html` and select **Open with Live Server**.
5. Wait for the 3D models and animation assets to finish loading.

A modern desktop browser with WebGL support is recommended. An internet connection may be required to load externally hosted dependencies.

The initial loading process may take some time due to the size of the 3D character and camera assets.

## Project Architecture

FilmGround uses a modular JavaScript architecture to separate the responsibilities of different systems.

| File | Responsibility |
|---|---|
| `main.js` | Application initialization |
| `scene.js` | Studio environment and rendering setup |
| `cameras.js` | Cinema camera management |
| `camera-ui.js` | Camera interface and settings |
| `actors.js` | Character loading, animation and movement |
| `collisions.js` | Reusable collision detection system |
| `fixtures.js` | Physical lighting fixture assets |
| `lighting.js` | Lighting management and controls |
| `selection.js` | Object selection and manipulation |
| `controls.js` | Keyboard and navigation controls |
| `render.js` | Real-time rendering and animation loop |
| `recording.js` | Video recording and export |
| `recording-state.js` | Recording state management |
| `project.js` | Project saving and loading |
| `workspace.js` | Workspace interface |
| `workspace-layout.js` | Workspace layout and resizing |
| `style.css` | Application styling |

## Computer Graphics Concepts

The project demonstrates several computer graphics concepts:

- Perspective cameras and projection.
- Three-dimensional coordinate systems.
- Object translation, rotation and scaling.
- Transformation matrices and quaternions.
- Real-time lighting and shadow mapping.
- Skeletal animation and animation blending.
- Axis-aligned bounding box collision detection.
- Scene graphs and hierarchical transformations.
- Multiple camera views and rendering contexts.
- Real-time frame capture and video recording.

## Known Limitations

- Initial loading times depend on asset sizes and system performance.
- Collision detection uses simplified bounding boxes rather than a complete physics simulation.
- Individual character limbs may intersect nearby objects during certain animations.
- Some camera characteristics are simulated rather than physically accurate.
- Recording format compatibility depends on browser support.
- Video recordings do not currently include audio.

## Future Improvements

FilmGround was designed with future expansion in mind. Potential improvements include:

- Multiple actors and character interactions.
- Additional studio environments and set designs.
- Interactive prop placement.
- Depth of field and rack focus.
- Film grain and cinematic color profiles.
- Realistic camera recording sounds.
- Outdoor environments and virtual location scouting.
- Advanced physics and collision detection.
- Improved asset optimization.

## Asset Credits

FilmGround incorporates externally sourced 3D models and animation assets.

- **Mixamo** — Character model and skeletal animations.
- **Low Poly Models (Sketchfab)** — Photography Studio Equipment.
- **Cymen05 (Sketchfab)** — Camera Tripod Slik 38T4.
- **Three.js** — 3D graphics and rendering library.

Additional camera model credits and applicable licenses should be included in the accompanying asset attribution information.

## Conclusion

FilmGround demonstrates how computer graphics can be applied to filmmaking through an interactive virtual production environment. The project combines camera simulation, lighting, character animation, collision detection and real-time rendering into a single application that allows users to experiment with cinematography and visualize creative ideas before entering a physical production environment.
