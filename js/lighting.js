import * as THREE from 'three';

export function init(shared) {
    Object.defineProperty(shared, 'refreshLights', { get: () => refreshLights });
    Object.defineProperty(shared, 'setFixtureMode', { get: () => setFixtureMode });
    Object.defineProperty(shared, 'activeFixture', { get: () => activeFixture });
    Object.defineProperty(shared, 'selectedLight', { get: () => selectedLight });
    Object.defineProperty(shared, 'selectFixture', { get: () => selectFixture });
    Object.defineProperty(shared, 'el', { get: () => el });
    Object.defineProperty(shared, 'ambientIntensity', { get: () => ambientIntensity });
    const selectedLight=document.getElementById('selectedLight');
    const lightEnabled=document.getElementById('lightEnabled');
    const lightIntensity=document.getElementById('lightIntensity');
    const lightColor=document.getElementById('lightColor');
    const lightX=document.getElementById('lightX'), lightY=document.getElementById('lightY'), lightZ=document.getElementById('lightZ');
    const lightPan=document.getElementById('lightPan'), lightTilt=document.getElementById('lightTilt');
    const ambientIntensity=document.getElementById('ambientIntensity');
    // Insert management controls into the existing HTML automatically.
    const toolsPanel=document.createElement('div');
    toolsPanel.innerHTML=`<label>Light Type</label><select id="fixtureType"><option value="softbox">Softbox</option><option value="umbrella">Umbrella</option><option value="spotlight">Spotlight</option></select><button id="addFixture">+ Add Light</button> <button id="removeFixture">Remove Light</button> <button id="clearFixtures">Remove All</button><label>Manipulation</label><select id="fixtureMode"><option value="translate">Move (W)</option><option value="rotate">Rotate (E)</option></select><label>Light Guides</label><select id="fixtureGuides"><option value="selected">Selected Light</option><option value="all">All Lights</option><option value="none">Hide Guides</option></select><label>Beam alignment offset (degrees)</label><input id="beamYaw" type="range" min="-180" max="180" step="1" value="0">`;
    selectedLight.after(toolsPanel);
    const el=id=>document.getElementById(id);
    const lightInputs=[lightEnabled,lightIntensity,lightColor,lightX,lightY,lightZ,lightPan,lightTilt,el('beamYaw')];
    const activeFixture=()=>shared.studioLightModels.find(f=>f.id===selectedLight.value);
    function refreshLights(id=selectedLight.value){
        selectedLight.replaceChildren(...shared.studioLightModels.map(f=>new Option(`${shared.fixtureTypes[f.type].name} (${f.id})`,f.id)));
        if(!shared.studioLightModels.length)selectedLight.add(new Option('No active light',''));
        selectedLight.value=shared.studioLightModels.some(f=>f.id===id)?id:(shared.studioLightModels[0]?.id??'');
        selectFixture();
    }
    function selectFixture(){
        const f=activeFixture();
        lightInputs.forEach(i=>i.disabled=!f);
        selectedLight.disabled=!f; el('removeFixture').disabled=!f; el('clearFixtures').disabled=!f;
        if(!shared.cameraMode){if(f)shared.transformControls.attach(f.rig); else shared.transformControls.detach();}
        syncLightControls();
    }
    function syncLightControls(){
        const f=activeFixture(); if(!f)return;
        const {rig,light}=f;
        lightEnabled.checked=light.visible; lightIntensity.value=light.intensity; lightColor.value='#'+light.color.getHexString();
        [lightX,lightY,lightZ].forEach((input,i)=>{const v=rig.position.getComponent(i); input.min=Math.min(Number(input.min),v);input.max=Math.max(Number(input.max),v);input.value=v;});
        lightPan.value=THREE.MathUtils.radToDeg(rig.rotation.y); lightTilt.value=-THREE.MathUtils.radToDeg(rig.rotation.x); el('beamYaw').value=f.beamYaw??0;
    }
    function updateLight(event){
        const f=activeFixture(); if(!f)return;
        const input=event.target;
        if(input===lightEnabled)f.light.visible=input.checked;
        if(input===lightIntensity)f.light.intensity=Number(input.value);
        if(input===lightColor)f.light.color.set(input.value);
        if(input===lightX)f.rig.position.x=Number(input.value);
        if(input===lightY)f.rig.position.y=Number(input.value);
        if(input===lightZ)f.rig.position.z=Number(input.value);
        if(input===lightPan)f.rig.rotation.y=THREE.MathUtils.degToRad(Number(input.value));
        if(input===lightTilt)f.rig.rotation.x=-THREE.MathUtils.degToRad(Number(input.value));
        if(input===el('beamYaw'))f.beamYaw=Number(input.value);
    }
    lightInputs.forEach(i=>i.addEventListener('input',updateLight));
    selectedLight.addEventListener('change',selectFixture);
    ambientIntensity.addEventListener('input',()=>shared.ambientLight.intensity=Number(ambientIntensity.value));
    el('addFixture').disabled=true;
    el('addFixture').onclick=()=>shared.addFixture(el('fixtureType').value);
    el('removeFixture').onclick=()=>{shared.removeFixture(activeFixture());refreshLights();};
    el('clearFixtures').onclick=()=>{[...shared.studioLightModels].forEach(shared.removeFixture);refreshLights();};
    function setFixtureMode(mode){shared.transformControls.setMode(mode);el('fixtureMode').value=mode;}
    el('fixtureMode').onchange=e=>{if(!shared.cameraMode)setFixtureMode(e.target.value);};
    shared.transformControls.addEventListener('objectChange',()=>{if(shared.cameraMode) shared.syncGizmoCamera(); else syncLightControls();});
}
