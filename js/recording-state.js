
export function init(shared) {
    Object.defineProperty(shared, 'recordingBusy', { get: () => recordingBusy });
    Object.defineProperty(shared, 'recordingCamera', { get: () => recordingCamera, set: value => { recordingCamera = value; } });
    Object.defineProperty(shared, 'recorder', { get: () => recorder, set: value => { recorder = value; } });
    Object.defineProperty(shared, 'recordedBlob', { get: () => recordedBlob, set: value => { recordedBlob = value; } });
    Object.defineProperty(shared, 'recordingStarted', { get: () => recordingStarted, set: value => { recordingStarted = value; } });
    Object.defineProperty(shared, 'recordingStream', { get: () => recordingStream, set: value => { recordingStream = value; } });
    let recorder = null, recordedBlob = null, recordingStarted = 0, recordingCamera = null;
    let recordingStream = null;
    const recordingBusy = () => recorder !== null;
}
