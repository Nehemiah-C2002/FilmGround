
export function init(shared) {
    Object.defineProperty(shared, 'downloadBlob', { get: () => downloadBlob });
    Object.defineProperty(shared, 'stamp', { get: () => stamp });
    Object.defineProperty(shared, 'updateProductionControls', { get: () => updateProductionControls });
    Object.defineProperty(shared, 'productionPanel', { get: () => productionPanel });
    // Recording and project management
    const productionPanel = document.createElement('details');
    productionPanel.className = 'control-section';
    productionPanel.open = true;
    productionPanel.innerHTML = `<summary>Recording &amp; Projects</summary>
    <p id="recordStatus" aria-live="polite">Standby</p>

    <div id="imaxFilmPanel" hidden>
    <label>IMAX Film Magazine</label>

    <p id="filmRemaining"
        style="font-size:26px; color:#f5c542; font-weight:bold;">
        03:00
    </p>

    <progress id="filmProgress" max="180" value="180"
        style="width:100%;">
    </progress>

    <button id="reloadFilm">Reload Film</button>
    </div>

    <div class="settings-toolbar"><button id="startRec">Start Recording</button><button id="stopRec" disabled>Stop</button></div>
    <div class="settings-toolbar"><button id="saveRec" disabled>Save Video</button></div>
    <div class="settings-toolbar"><button id="saveProject">Save Project</button><button id="loadProject">Load Project</button><button id="newProject">New Project</button></div>
    <input id="projectFile" type="file" accept=".json,application/json" hidden><p id="projectStatus" aria-live="polite" class="preview-info"></p>`;
    document.querySelector('.settings-toolbar').before(productionPanel);

    const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
    const IMAX_FILM_CAPACITY = 180;
    let filmAtStart = IMAX_FILM_CAPACITY;
    let filmStopTimer = null;

    function getFilmRemaining(camera) {
        if (!camera || camera.modelType !== 'imax') {
            return Infinity;
        }

        if (camera.filmRemaining === undefined) {
            camera.filmRemaining = IMAX_FILM_CAPACITY;
        }

        return camera.filmRemaining;
    }

    function updateFilmRemaining() {
        const camera = shared.recordingCamera;

        if (
            camera?.modelType === 'imax' &&
            shared.recorder?.state === 'recording'
        ) {
            const elapsed =
                (performance.now() - shared.recordingStarted) / 1000;

            camera.filmRemaining = Math.max(
                0, filmAtStart - elapsed
            );
        }
    }

    function updateFilmControls() {
        updateFilmRemaining();

        const camera =
            shared.recordingCamera || shared.getActiveCamera();

        const isIMAX = camera?.modelType === 'imax';

        shared.el('imaxFilmPanel').hidden = !isIMAX;

        if (!isIMAX) return;

        const remaining = getFilmRemaining(camera);
        const seconds = Math.ceil(remaining);

        const minutes = String(
            Math.floor(seconds / 60)
        ).padStart(2, '0');

        const secs = String(seconds % 60).padStart(2, '0');

        shared.el('filmRemaining').textContent =
            `${minutes}:${secs}`;

        shared.el('filmProgress').value = remaining;

        shared.el('filmRemaining').style.color =
            remaining <= 15 ? '#ff4444' : '#f5c542';

        shared.el('reloadFilm').disabled =
            shared.recordingBusy();

        if (remaining <= 0) {
            shared.el('startRec').disabled = true;

            if (shared.recorder?.state === 'recording') {
                shared.recorder.stop();
            }
        }
    }

    shared.el('reloadFilm').onclick = () => {
        const camera = shared.getActiveCamera();

        if (
            camera?.modelType !== 'imax' ||
            shared.recordingBusy()
        ) return;

        camera.filmRemaining = IMAX_FILM_CAPACITY;

        shared.el('recordStatus').textContent =
            'IMAX film magazine reloaded';

        updateProductionControls();
    };
    function downloadBlob(blob, name) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    function updateProductionControls() {
        const busy = shared.recordingBusy();
        shared.addCameraButton.disabled=busy||Object.keys(shared.cinemaCameras).length>=2;
        shared.removeCameraButton.disabled=busy||!shared.getActiveCamera();
        shared.activeCameraSelect.disabled=busy||!shared.getActiveCamera();
        shared.cameraType.disabled=busy||!shared.getActiveCamera();
        shared.el('startRec').disabled = busy || !shared.getActiveCamera() || !shared.james || !shared.equipmentScene ||
        (!shared.getActiveCamera()?.model &&
        shared.getActiveCamera()?.modelType !== 'freeCamera') || typeof MediaRecorder === 'undefined' || !shared.previewRenderer.domElement.captureStream;
        shared.el('stopRec').disabled = !busy || shared.recorder.state === 'inactive';
        shared.el('saveRec').disabled = busy || !shared.recordedBlob;
        shared.el('saveProject').disabled = busy || !shared.equipmentScene || !shared.james;
        shared.el('loadProject').disabled = busy || !shared.equipmentScene || !shared.james;
        shared.el('newProject').disabled = shared.el('loadProject').disabled;
        if (busy && shared.recorder.state === 'recording') {
            const seconds = Math.floor((performance.now()-shared.recordingStarted)/1000);
            shared.el('recordStatus').textContent = `REC ● ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} | Camera ${shared.recordingCamera.id}`;
        }
        updateFilmControls();
    }
    shared.el('startRec').onclick = () => {
        if (shared.recordingBusy() || !shared.getActiveCamera()) return;
        if (shared.recordedBlob && !confirm('Replace the previous recording? Save it first if needed.')) return;
        try {
            shared.recordingCamera = shared.getActiveCamera();
            filmAtStart = getFilmRemaining(shared.recordingCamera);

            if (filmAtStart <= 0) {
                throw new Error('IMAX film empty. Reload film first.');
            }
            // Set recording resolution based on the camera format.
            const isIMAX = shared.recordingCamera.modelType === 'imax';

            shared.previewRenderer.setSize(isIMAX ? 1430 : 1280, isIMAX ? 1000 : 720, false);
            shared.recordingStream = shared.previewRenderer.domElement.captureStream(30);
            const mimeType = ['video/mp4;codecs=avc1.42001f','video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8','video/webm'].find(t => MediaRecorder.isTypeSupported(t));
            if (!mimeType) throw new Error('WebM recording is not supported in this browser.');
            const chunks = [];
            shared.recorder = new MediaRecorder(shared.recordingStream,{mimeType,videoBitsPerSecond:5000000});
            const current = shared.recorder;
            let failed = false;
            current.ondataavailable = e => {if(e.data.size) chunks.push(e.data);};
            current.onerror = () => {failed=true; shared.el('recordStatus').textContent='Recording failed'; if(current.state!=='inactive') current.stop();};
            current.onstop = async () => {
                clearTimeout(filmStopTimer);
                filmStopTimer = null;

                const duration = performance.now() - shared.recordingStarted;

                shared.el('recordStatus').textContent = 'Processing video...';

                if (!failed && chunks.length) {
                    const rawBlob = new Blob(chunks, {
                        type: current.mimeType
                    });

                    shared.recordedBlob = rawBlob;

                    try {
                            if (rawBlob.type.includes('webm') && typeof window.ysFixWebmDuration=== 'function') {                            shared.recordedBlob = await new Promise(resolve => {
                                window.ysFixWebmDuration(
                                    rawBlob,
                                    duration,
                                    resolve,
                                    { logger: false }
                                );
                            });
                        }
                    } catch (error) {
                        console.warn('Video duration repair failed:', error);
                    }
                }

                shared.recordingStream.getTracks().forEach(t => t.stop());

                shared.recorder = null;
                shared.recordingStream = null;
                shared.recordingCamera = null;

                shared.resizeViews();

                shared.el('recordStatus').textContent = failed
                    ? 'Recording failed'
                    : chunks.length
                        ? 'Recording ready to save'
                        : 'No video captured';

                updateProductionControls();
            };
            current.start(); shared.recordedBlob=null; shared.recordingStarted=performance.now();
            if (shared.recordingCamera.modelType === 'imax') {
            filmStopTimer = setTimeout(() => {
                shared.recordingCamera.filmRemaining = 0;

                if (current.state === 'recording') {
                    current.stop();
                }
            }, filmAtStart * 1000);
        }
            updateProductionControls();
        } catch(error) {
            clearTimeout(filmStopTimer);
            filmStopTimer = null;
            shared.recordingStream?.getTracks().forEach(t=>t.stop()); shared.recorder=null; shared.recordingStream=null; shared.recordingCamera=null;
            shared.resizeViews(); shared.el('recordStatus').textContent=error.message; updateProductionControls();
        }
    };
    shared.el('stopRec').onclick = () => {
    if (shared.recorder?.state === 'recording') {
        updateFilmRemaining();
        clearTimeout(filmStopTimer);
        filmStopTimer = null;
        shared.recorder.stop();
    }
};
    shared.el('saveRec').onclick = () => {
        if (!shared.recordedBlob) return;

        const extension = shared.recordedBlob.type.includes('mp4')
            ? 'mp4'
            : 'webm';

        downloadBlob(
            shared.recordedBlob,
            `FilmGround-${stamp()}.${extension}`
        );
    };
}
