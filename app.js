import { loadFamilyData } from "./components/dataService.js";
import { setData, appState } from "./components/state.js";
import { renderTree } from "./components/treeRenderer.js";

const ZOOM = {
  min: 0.45,
  max: 1.8,
  step: 0.1
};

const viewState = {
  scale: 1,
  x: 30,
  y: 30,
  isPanning: false,
  panStartX: 0,
  panStartY: 0,
  originX: 0,
  originY: 0
};

const elements = {
  treeRoot: document.querySelector("#treeRoot"),
  cardTemplate: document.querySelector("#memberCardTemplate"),
  statusText: document.querySelector("#statusText"),
  zoomInBtn: document.querySelector("#zoomInBtn"),
  zoomOutBtn: document.querySelector("#zoomOutBtn"),
  resetZoomBtn: document.querySelector("#resetZoomBtn"),
  zoomLevelText: document.querySelector("#zoomLevelText")
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getStage() {
  return elements.treeRoot.querySelector(".tree-stage");
}

function applyViewTransform() {
  const stage = getStage();
  if (!stage) {
    return;
  }

  stage.style.transform = `translate(${viewState.x}px, ${viewState.y}px) scale(${viewState.scale})`;
  elements.zoomLevelText.textContent = `${Math.round(viewState.scale * 100)}%`;
}

function zoomAt(nextScale, clientX, clientY) {
  const stage = getStage();
  if (!stage) {
    return;
  }

  const rect = elements.treeRoot.getBoundingClientRect();
  const pointerX = clientX - rect.left;
  const pointerY = clientY - rect.top;

  const scaleRatio = nextScale / viewState.scale;
  viewState.x = pointerX - (pointerX - viewState.x) * scaleRatio;
  viewState.y = pointerY - (pointerY - viewState.y) * scaleRatio;
  viewState.scale = nextScale;

  applyViewTransform();
}

function setupCanvasInteractions() {
  elements.zoomInBtn.addEventListener("click", () => {
    const next = clamp(viewState.scale + ZOOM.step, ZOOM.min, ZOOM.max);
    const rect = elements.treeRoot.getBoundingClientRect();
    zoomAt(next, rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  elements.zoomOutBtn.addEventListener("click", () => {
    const next = clamp(viewState.scale - ZOOM.step, ZOOM.min, ZOOM.max);
    const rect = elements.treeRoot.getBoundingClientRect();
    zoomAt(next, rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  elements.resetZoomBtn.addEventListener("click", () => {
    viewState.scale = 1;
    viewState.x = 30;
    viewState.y = 30;
    applyViewTransform();
  });

  elements.treeRoot.addEventListener("wheel", (event) => {
    event.preventDefault();

    const direction = event.deltaY < 0 ? 1 : -1;
    const next = clamp(viewState.scale + direction * ZOOM.step, ZOOM.min, ZOOM.max);
    zoomAt(next, event.clientX, event.clientY);
  }, { passive: false });

  elements.treeRoot.addEventListener("mousedown", (event) => {
    if (event.button !== 0) {
      return;
    }

    viewState.isPanning = true;
    viewState.panStartX = event.clientX;
    viewState.panStartY = event.clientY;
    viewState.originX = viewState.x;
    viewState.originY = viewState.y;
    elements.treeRoot.classList.add("is-panning");
  });

  window.addEventListener("mousemove", (event) => {
    if (!viewState.isPanning) {
      return;
    }

    const dx = event.clientX - viewState.panStartX;
    const dy = event.clientY - viewState.panStartY;

    viewState.x = viewState.originX + dx;
    viewState.y = viewState.originY + dy;
    applyViewTransform();
  });

  window.addEventListener("mouseup", () => {
    viewState.isPanning = false;
    elements.treeRoot.classList.remove("is-panning");
  });
}

function rerender() {
  renderTree({
    rootElement: elements.treeRoot,
    template: elements.cardTemplate,
    onStateChange: rerender
  });

  const total = appState.data.members.length;
  elements.statusText.textContent = `Members: ${total}`;
  applyViewTransform();
}

async function bootstrap() {
  try {
    const data = await loadFamilyData();
    setData(data);

    setupCanvasInteractions();
    rerender();
  } catch (error) {
    console.error(error);
    elements.statusText.textContent = "Unable to load data/family.json. Serve the folder with a local web server.";
    elements.treeRoot.innerHTML = `<p style="color:#d64545">${error.message}</p>`;
  }
}

bootstrap();
