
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
    <div class="settings-toolbar"><button id="startRec">Start Recording</button><button id="stopRec" disabled>Stop</button></div>
    <div class="settings-toolbar"><button id="saveRec" disabled>Save Video</button></div>
    <div class="settings-toolbar"><button id="saveProject">Save Project</button><button id="loadProject">Load Project</button><button id="newProject">New Project</button></div>
    <input id="projectFile" type="file" accept=".json,application/json" hidden><p id="projectStatus" aria-live="polite" class="preview-info"></p>`;
    document.querySelector('.settings-toolbar').before(productionPanel);

    const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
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
        shared.el('startRec').disabled = busy || !shared.getActiveCamera() || !shared.james || !shared.equipmentScene || !shared.getActiveCamera()?.model || typeof MediaRecorder === 'undefined' || !shared.previewRenderer.domElement.captureStream;
        shared.el('stopRec').disabled = !busy || shared.recorder.state === 'inactive';
        shared.el('saveRec').disabled = busy || !shared.recordedBlob;
        shared.el('saveProject').disabled = busy || !shared.equipmentScene || !shared.james;
        shared.el('loadProject').disabled = busy || !shared.equipmentScene || !shared.james;
        shared.el('newProject').disabled = shared.el('loadProject').disabled;
        if (busy && shared.recorder.state === 'recording') {
            const seconds = Math.floor((performance.now()-shared.recordingStarted)/1000);
            shared.el('recordStatus').textContent = `REC ● ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} | Camera ${shared.recordingCamera.id}`;
        }
    }
    shared.el('startRec').onclick = () => {
        if (shared.recordingBusy() || !shared.getActiveCamera()) return;
        if (shared.recordedBlob && !confirm('Replace the previous recording? Save it first if needed.')) return;
        try {
            shared.recordingCamera = shared.getActiveCamera();
            // Keep a fixed 16:9 canvas size for the duration of the recording.
            shared.previewRenderer.setSize(1280,720,false);
            shared.recordingStream = shared.previewRenderer.domElement.captureStream(30);
            const mimeType = ['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
            if (!mimeType) throw new Error('WebM recording is not supported in this browser.');
            const chunks = [];
            shared.recorder = new MediaRecorder(shared.recordingStream,{mimeType,videoBitsPerSecond:5000000});
            const current = shared.recorder;
            let failed = false;
            current.ondataavailable = e => {if(e.data.size) chunks.push(e.data);};
            current.onerror = () => {failed=true; shared.el('recordStatus').textContent='Recording failed'; if(current.state!=='inactive') current.stop();};
            current.onstop = () => {
                if (!failed && chunks.length) shared.recordedBlob = new Blob(chunks,{type:current.mimeType});
                shared.recordingStream.getTracks().forEach(t=>t.stop());
                shared.recorder=null; shared.recordingStream=null; shared.recordingCamera=null;
                shared.resizeViews();
                shared.el('recordStatus').textContent=failed?'Recording failed':chunks.length?'Recording ready to save':'No video captured';
                updateProductionControls();
            };
            current.start(1000); shared.recordedBlob=null; shared.recordingStarted=performance.now();
            updateProductionControls();
        } catch(error) {
            shared.recordingStream?.getTracks().forEach(t=>t.stop()); shared.recorder=null; shared.recordingStream=null; shared.recordingCamera=null;
            shared.resizeViews(); shared.el('recordStatus').textContent=error.message; updateProductionControls();
        }
    };
    shared.el('stopRec').onclick = () => {if(shared.recorder?.state==='recording') shared.recorder.stop();};
    shared.el('saveRec').onclick = () => {if(shared.recordedBlob) downloadBlob(shared.recordedBlob,`FilmGround-${stamp()}.webm`);};
}
