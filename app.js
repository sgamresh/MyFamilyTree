import { loadFamilyData } from "./components/dataService.js";
import { setData, appState } from "./components/state.js";
import { renderTree } from "./components/treeRenderer.js";

const elements = {
  treeRoot: document.querySelector("#treeRoot"),
  cardTemplate: document.querySelector("#memberCardTemplate"),
  statusText: document.querySelector("#statusText")
};

function rerender(options = {}) {
  renderTree({
    rootElement: elements.treeRoot,
    template: elements.cardTemplate,
    onStateChange: rerender
  });

  const total = appState.data.members.length;
  elements.statusText.textContent = `Members: ${total}`;

  if (options.focusMemberId) {
    const targetNode = elements.treeRoot.querySelector(
      `.tree-node[data-node-id="${options.focusMemberId}"]`
    );
    const targetCard = targetNode?.querySelector(".member-card");

    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      targetCard.classList.add("is-selected");
    }
  }
}

async function bootstrap() {
  try {
    const data = await loadFamilyData();
    setData(data);
    rerender();
  } catch (error) {
    console.error(error);
    elements.statusText.textContent = "Unable to load data/family.json. Serve the folder with a local web server.";
    elements.treeRoot.innerHTML = `<p style="color:#d64545">${error.message}</p>`;
  }
}

bootstrap();
