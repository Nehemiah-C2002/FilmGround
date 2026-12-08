
export function init(shared) {
    // Workspace: tabbed settings, floating monitor and camera control mode.
    const monitor = shared.el('directorMonitor'), dock = shared.el('monitorDock');
    const tabs = shared.el('settingsTabs');
    const originalToolbar = Array.from(shared.directorPanel.querySelectorAll('.settings-toolbar')).find(t=>t.querySelector('#collapseAll'));
    const projectPanel = document.createElement('details');
    projectPanel.className='control-section'; projectPanel.open=true;
    projectPanel.innerHTML='<summary>Project Management</summary>';
    for(const node of [shared.el('saveProject').parentElement,shared.el('projectFile'),shared.el('projectStatus')]) projectPanel.append(node);
    shared.productionPanel.querySelector('summary').textContent='Recording';
    const categories={Camera:[],Lighting:[],Actors:[],Project:[projectPanel]};
    for(const section of shared.directorPanel.querySelectorAll('details.control-section')){
     const name=section.querySelector('summary').textContent;
     categories[name==='Studio Lighting'?'Lighting':name==='Actor Controls'?'Actors':'Camera'].push(section);
    }
    categories.Camera.push(shared.el('resetCamera'));
    const tabPanels={};
    for(const [name,nodes] of Object.entries(categories)){
     const panel=document.createElement('div');panel.className='tab-content';panel.id='tab'+name;
     nodes.forEach(n=>panel.append(n));shared.directorPanel.append(panel);tabPanels[name]=panel;
     const b=document.createElement('button');b.textContent=name;b.type='button';b.onclick=()=>showTab(name);tabs.append(b);
    }
    function showTab(name){for(const [key,p] of Object.entries(tabPanels))p.hidden=key!==name;Array.from(tabs.children).forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===name)));}
    showTab('Camera');
    // Scope collapse/expand to the active category.
    for(const [id,open] of [['collapseAll',false],['expandAll',true]]){
     const old=shared.el(id), b=old.cloneNode(true);old.replaceWith(b);b.onclick=()=>Object.values(tabPanels).filter(p=>!p.hidden).forEach(p=>p.querySelectorAll('details').forEach(d=>d.open=open));
    }
    function constrainMonitor(){if(!shared.monitorFloating||document.fullscreenElement)return;const w=shared.workspace.clientWidth,h=shared.workspace.clientHeight;monitor.style.maxWidth=Math.max(1,w-16)+'px';monitor.style.maxHeight=Math.max(1,h-16)+'px';monitor.style.left=Math.max(0,Math.min(monitor.offsetLeft,w-monitor.offsetWidth))+'px';monitor.style.top=Math.max(0,Math.min(monitor.offsetTop,h-monitor.offsetHeight))+'px';}
    function toggleMonitor(){if(document.fullscreenElement)return;shared.monitorFloating=!shared.monitorFloating;monitor.classList.toggle('floating',shared.monitorFloating);if(shared.monitorFloating){shared.workspace.append(monitor);monitor.style.width=Math.min(380,shared.workspace.clientWidth-24)+'px';monitor.style.left=Math.max(0,shared.viewport.clientWidth-monitor.offsetWidth-16)+'px';monitor.style.top=Math.max(0,shared.workspace.clientHeight-monitor.offsetHeight-16)+'px';constrainMonitor();}else{dock.append(monitor);for(const k of ['width','height','left','top','maxWidth','maxHeight'])monitor.style[k]='';if(shared.directorPanel.classList.contains('hidden'))shared.togglePanel.click();}shared.el('floatPreview').textContent=shared.monitorFloating?'Dock':'Float';shared.el('toolbarFloat').textContent=shared.monitorFloating?'Dock monitor':'Float monitor';shared.resizeViews();}
    shared.el('floatPreview').onclick=toggleMonitor;shared.el('toolbarFloat').onclick=toggleMonitor;
    let monitorDrag=null;const monitorHeader=monitor.querySelector('.preview-header');
    monitorHeader.addEventListener('pointerdown',e=>{if(!shared.monitorFloating||e.button!==0||e.target.closest('button'))return;e.preventDefault();monitorDrag={x:e.clientX-monitor.offsetLeft,y:e.clientY-monitor.offsetTop};monitorHeader.setPointerCapture(e.pointerId);});
    monitorHeader.addEventListener('pointermove',e=>{if(!monitorDrag)return;monitor.style.left=e.clientX-monitorDrag.x+'px';monitor.style.top=e.clientY-monitorDrag.y+'px';constrainMonitor();});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])monitorHeader.addEventListener(event,()=>monitorDrag=null);
    window.addEventListener('resize',constrainMonitor);
}
