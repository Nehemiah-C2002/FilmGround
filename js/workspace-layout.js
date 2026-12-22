
export function init(shared) {
    Object.defineProperty(shared, 'resizeViews', { get: () => resizeViews });
    Object.defineProperty(shared, 'directorPanel', { get: () => directorPanel });
    Object.defineProperty(shared, 'workspace', { get: () => workspace });
    Object.defineProperty(shared, 'togglePanel', { get: () => togglePanel });
    // Window resizing
    function resizeViews() {
        if (shared.viewport.clientWidth > 0 && shared.viewport.clientHeight > 0) {
            shared.camera.aspect =
                shared.viewport.clientWidth / shared.viewport.clientHeight;

            shared.camera.updateProjectionMatrix();

            shared.renderer.setSize(
                shared.viewport.clientWidth,
                shared.viewport.clientHeight
            );
        }

    const activeCamera = shared.getActiveCamera();
    const aspect = activeCamera?.camera.aspect ?? (16 / 9);
    shared.preview.style.aspectRatio = String(aspect);
    shared.preview.style.setProperty('--camera-aspect', String(aspect));
    shared.preview.style.aspectRatio = String(aspect);

    const availableWidth = shared.preview.clientWidth;
    const availableHeight = shared.preview.clientHeight;

    if (availableWidth > 0 && availableHeight > 0) {

        let width = availableWidth;
        let height = width / aspect;

        if (height > availableHeight) {
            height = availableHeight;
            width = height * aspect;
        }

        width = Math.floor(width);
        height = Math.floor(height);

        const canvas = shared.previewRenderer.domElement;

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.style.display = 'block';

        shared.preview.style.display = 'flex';
        shared.preview.style.alignItems = 'center';
        shared.preview.style.justifyContent = 'center';
        shared.preview.style.backgroundColor = '#000';

        if (!shared.recordingBusy()) {
            shared.previewRenderer.setSize(width, height, false);
        }
    }
    }

    window.addEventListener('resize', resizeViews);

    // Toggle director panel
    const directorPanel = document.getElementById('director-panel');
    const togglePanel = document.getElementById('togglePanel');

    // Draggable director panel
    const workspace = document.getElementById('workspace');
    const panelResizer = document.getElementById('panelResizer');

    let isResizing = false;

    panelResizer.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;

        event.preventDefault();

        isResizing = true;

        panelResizer.setPointerCapture(event.pointerId);
        panelResizer.classList.add('dragging');
        document.body.classList.add('resizing');
    });

    panelResizer.addEventListener('pointermove', (event) => {
        if (!isResizing) return;

        const bounds = workspace.getBoundingClientRect();

        const newWidth = bounds.right - event.clientX;

        const percentage = (newWidth / bounds.width) * 100;

        const clampedWidth = Math.max(
            25,
            Math.min(75, percentage)
        );

        directorPanel.style.width = `${clampedWidth}%`;

        resizeViews();
    });

        function stopResizing() {
            isResizing = false;

            panelResizer.classList.remove('dragging');
            document.body.classList.remove('resizing');
        }

        panelResizer.addEventListener('pointerup', stopResizing);
        panelResizer.addEventListener('pointercancel', stopResizing);
        panelResizer.addEventListener('lostpointercapture', stopResizing);

        // Double-click divider to restore default width
        panelResizer.addEventListener('dblclick', () => {
            directorPanel.style.width = '32%';

            resizeViews();
        });

        togglePanel.addEventListener('click', () => {
            directorPanel.classList.toggle('hidden');
            const isHidden = directorPanel.classList.contains('hidden');

            panelResizer.classList.toggle('hidden', isHidden);

            togglePanel.textContent = isHidden
                ? 'Show Panel'
                : 'Hide Panel';

            togglePanel.setAttribute('aria-expanded', String(!isHidden));

            resizeViews();
        });

    resizeViews();

        // Fullscreen director preview
        const expandPreview = document.getElementById('expandPreview');

        const previewContainer =
            document.getElementById('preview-container');

        expandPreview.addEventListener('click', async () => {
            try {
                if (!document.fullscreenElement) {
                    await previewContainer.requestFullscreen();
                } else {
                    await document.exitFullscreen();
                }
            } catch (error) {
                console.error('Fullscreen error:', error);
            }
        });

        document.addEventListener('fullscreenchange', () => {
            requestAnimationFrame(resizeViews);
        });

        // Automatically resize when either view changes size
        const viewResizeObserver = new ResizeObserver(() => {
            resizeViews();
        });

        viewResizeObserver.observe(shared.viewport);
        viewResizeObserver.observe(shared.preview);



    // Collapsible settings
    const settingsSections = document.querySelectorAll(
        'details.control-section'
    );

    document.getElementById('collapseAll')
        .addEventListener('click', () => {
            document.querySelectorAll('details.control-section').forEach((section) => {
                section.open = false;
            });
        });

    document.getElementById('expandAll')
        .addEventListener('click', () => {
            document.querySelectorAll('details.control-section').forEach((section) => {
                section.open = true;
            });
        });
}
