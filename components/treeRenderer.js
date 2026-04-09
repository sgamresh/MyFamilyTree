import { appState, getMemberById } from "./state.js";
import { createMemberCard } from "./memberCard.js";

const COUPLE_COLORS = ["#7FA8A2", "#9AAE7F", "#8EA0C7", "#C0969C", "#8FAFC8", "#B89A75"];

function createBranchContainer(className) {
  const container = document.createElement("div");
  container.className = `collapsed-container ${className}`;
  return container;
}

function createBranchLabel(text) {
  const label = document.createElement("p");
  label.className = "branch-label";
  label.textContent = text;
  return label;
}

function displayNamesFromIds(ids) {
  return ids
    .map((id) => getMemberById(id)?.name)
    .filter(Boolean);
}

function siblingIdsForMember(member) {
  const siblingIds = new Set();

  member.parents.forEach((parentId) => {
    const parent = getMemberById(parentId);
    if (!parent) {
      return;
    }

    parent.children.forEach((childId) => {
      if (childId !== member.id) {
        siblingIds.add(childId);
      }
    });
  });

  return [...siblingIds];
}

function relationSummaryText(member) {
  const parts = [];

  const parentNames = displayNamesFromIds(member.parents);
  if (parentNames.length) {
    parts.push(`Parents: ${parentNames.join(", ")}`);
  }

  const spouseNames = displayNamesFromIds(member.spouses);
  if (spouseNames.length) {
    parts.push(`Spouses: ${spouseNames.join(", ")}`);
  }

  const siblingNames = displayNamesFromIds(siblingIdsForMember(member));
  if (siblingNames.length) {
    parts.push(`Siblings: ${siblingNames.join(", ")}`);
  }

  return parts.join(" | ");
}

function buildLineageToRoot(memberId) {
  const lineage = new Set();
  const queue = [memberId];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || lineage.has(currentId)) {
      continue;
    }

    lineage.add(currentId);
    const member = getMemberById(currentId);

    if (!member) {
      continue;
    }

    member.parents.forEach((parentId) => {
      if (!lineage.has(parentId)) {
        queue.push(parentId);
      }
    });
  }

  return lineage;
}

function ancestorIdsFor(memberId) {
  const ancestors = new Set();
  const queue = [memberId];

  while (queue.length > 0) {
    const currentId = queue.shift();
    const current = getMemberById(currentId);
    if (!current) {
      continue;
    }

    current.parents.forEach((parentId) => {
      if (!ancestors.has(parentId)) {
        ancestors.add(parentId);
        queue.push(parentId);
      }
    });
  }

  return ancestors;
}

function groupedMemberIdsFor(baseId) {
  const base = getMemberById(baseId);
  if (!base) {
    return [];
  }

  const ids = [baseId];
  base.spouses.forEach((spouseId) => {
    if (getMemberById(spouseId)) {
      ids.push(spouseId);
    }
  });

  return [...new Set(ids)];
}

function childIdsForGroup(groupIds, pathVisited) {
  const groupIdSet = new Set(groupIds);
  const childIds = new Set();

  groupIds.forEach((memberId) => {
    const member = getMemberById(memberId);
    if (!member) {
      return;
    }

    member.children.forEach((childId) => {
      if (!groupIdSet.has(childId) && !pathVisited.has(childId)) {
        childIds.add(childId);
      }
    });
  });

  return [...childIds];
}

function getTopLevelMemberIds() {
  const topIds = appState.data.members
    .filter((member) => member.parents.length === 0)
    .map((member) => member.id);

  const roots = [];
  const grouped = new Set();

  topIds.forEach((memberId) => {
    if (grouped.has(memberId)) {
      return;
    }

    roots.push(memberId);
    groupedMemberIdsFor(memberId).forEach((id) => grouped.add(id));
  });

  if (roots.length > 0) {
    return roots;
  }

  return appState.data.rootId ? [appState.data.rootId] : [];
}

function coupleColorForGroup(groupIds) {
  const key = [...groupIds].sort().join("|");
  const sum = key.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COUPLE_COLORS[sum % COUPLE_COLORS.length];
}

function renderNode({
  nodeId,
  container,
  template,
  pathVisited,
  onStateChange
}) {
  const member = getMemberById(nodeId);
  if (!member || pathVisited.has(nodeId)) {
    return;
  }

  const groupIds = groupedMemberIdsFor(nodeId).filter((id) => !pathVisited.has(id));
  if (groupIds.length === 0) {
    return;
  }

  const nodeEl = document.createElement("div");
  nodeEl.className = "tree-node";
  nodeEl.setAttribute("data-node-id", nodeId);

  const groupEl = document.createElement("div");
  groupEl.className = "member-group";

  const nextVisited = new Set(pathVisited);
  groupIds.forEach((id) => nextVisited.add(id));

  const childIds = childIdsForGroup(groupIds, nextVisited);
  const isChildrenExpanded = appState.expandedDown.has(nodeId);
  const coupleColor = groupIds.length > 1 ? coupleColorForGroup(groupIds) : "";

  groupIds.forEach((groupMemberId, index) => {
    const groupMember = getMemberById(groupMemberId);
    if (!groupMember) {
      return;
    }

    if (index > 0) {
      const love = document.createElement("span");
      love.className = "spouse-love-symbol";
      love.textContent = "\u2665";
      groupEl.appendChild(love);
    }

    const card = createMemberCard({
      template,
      member: groupMember,
      childCount: index === 0 ? childIds.length : 0,
      relationSummary: relationSummaryText(groupMember),
      coupleColor,
      isChildrenExpanded,
      isSelected: appState.selectedId === groupMemberId,
      isLineage: appState.lineageIds.has(groupMemberId),
      isMatch: false,
      showChildrenAction: index === 0,
      onToggleChildren: () => {
        if (appState.expandedDown.has(nodeId)) {
          appState.expandedDown.delete(nodeId);
        } else {
          // Accordion behavior with path preservation:
          // keep clicked branch and its ancestor path open so children remain visible.
          const keepOpen = ancestorIdsFor(nodeId);
          keepOpen.add(nodeId);
          appState.expandedDown = keepOpen;
        }
        onStateChange();
      },
      onSelect: () => {
        appState.selectedId = groupMemberId;
        appState.lineageIds = buildLineageToRoot(groupMemberId);
        onStateChange();
      }
    });

    groupEl.appendChild(card);
  });

  const childrenContainer = createBranchContainer("children-branch");
  if (isChildrenExpanded && childIds.length > 0) {
    childrenContainer.classList.add("expanded");
    childrenContainer.appendChild(createBranchLabel("Children"));

    const childList = document.createElement("ul");
    childList.className = "branch";

    childIds.forEach((childId) => {
      const item = document.createElement("li");
      renderNode({
        nodeId: childId,
        container: item,
        template,
        pathVisited: new Set(nextVisited),
        onStateChange
      });
      childList.appendChild(item);
    });

    childrenContainer.appendChild(childList);
  }

  nodeEl.appendChild(groupEl);
  nodeEl.appendChild(childrenContainer);
  container.appendChild(nodeEl);
}

export function renderTree({
  rootElement,
  template,
  onStateChange
}) {
  rootElement.innerHTML = "";

  const topLevelIds = getTopLevelMemberIds();
  if (topLevelIds.length === 0) {
    rootElement.textContent = "No family data loaded.";
    return;
  }

  const stage = document.createElement("div");
  stage.className = "tree-stage";

  const rootList = document.createElement("ul");
  rootList.className = "branch";

  topLevelIds.forEach((topId) => {
    const item = document.createElement("li");
    renderNode({
      nodeId: topId,
      container: item,
      template,
      pathVisited: new Set(),
      onStateChange
    });
    rootList.appendChild(item);
  });

  stage.appendChild(rootList);
  rootElement.appendChild(stage);
}
