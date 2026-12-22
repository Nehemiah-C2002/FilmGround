import { init as initScene } from './scene.js';
import { init as initFixtures } from './fixtures.js';
import { init as initCameras } from './cameras.js';
import { init as initActors } from './actors.js';
import { init as initCameraUi } from './camera-ui.js';
import { init as initRecordingState } from './recording-state.js';
import { init as initWorkspaceLayout } from './workspace-layout.js';
import { init as initLighting } from './lighting.js';
import { init as initSelection } from './selection.js';
import { init as initRecording } from './recording.js';
import { init as initProject } from './project.js';
import { init as initRender } from './render.js';
import { init as initWorkspace } from './workspace.js';
import { init as initControls } from './controls.js';
import { init as initCollisions } from './collisions.js';

const shared = {};
initCollisions(shared); // collisions
initScene(shared); // scene
initFixtures(shared); // fixtures
initCameras(shared); // cameras
initActors(shared); // actors
initCameraUi(shared); // camera-ui
initRecordingState(shared); // recording-state
initWorkspaceLayout(shared); // workspace-layout
initLighting(shared); // lighting
initSelection(shared); // selection
initRecording(shared); // recording
initProject(shared); // project
initRender(shared); // render
initWorkspace(shared); // workspace
initControls(shared); // controls
shared.animate();
