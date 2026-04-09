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

function collectSectionMemberIds(topId) {
  const collected = new Set();
  const queue = [topId];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || collected.has(currentId)) {
      continue;
    }

    const groupIds = groupedMemberIdsFor(currentId);
    groupIds.forEach((id) => collected.add(id));

    const children = childIdsForGroup(groupIds, new Set());
    children.forEach((childId) => {
      if (!collected.has(childId)) {
        queue.push(childId);
      }
    });
  }

  return [...collected];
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

function familyHeadLabel(topId) {
  const names = groupedMemberIdsFor(topId)
    .map((id) => getMemberById(id)?.name)
    .filter(Boolean);

  return names.join(" & ");
}

function coupleColorForGroup(groupIds) {
  const key = [...groupIds].sort().join("|");
  const sum = key.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COUPLE_COLORS[sum % COUPLE_COLORS.length];
}

function renderNode({
  nodeId,
  topFamilyId,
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
          onStateChange();
          return;
        }

        const keepOpen = ancestorIdsFor(nodeId);
        keepOpen.add(nodeId);
        appState.expandedDown = keepOpen;

        onStateChange({
          focusMemberId: childIds[0] || "",
          sourceTopId: topFamilyId
        });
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
        topFamilyId,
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

  const sections = document.createElement("div");
  sections.className = "family-sections";

  topLevelIds.forEach((topId) => {
    const section = document.createElement("section");
    section.className = "family-section";
    section.dataset.familyRoot = topId;
    section.dataset.memberIds = `,${collectSectionMemberIds(topId).join(",")},`;

    const title = document.createElement("h3");
    title.className = "family-head-title";
    title.textContent = familyHeadLabel(topId) || "Family Head";
    section.appendChild(title);

    const list = document.createElement("ul");
    list.className = "branch";

    const item = document.createElement("li");
    renderNode({
      nodeId: topId,
      topFamilyId: topId,
      container: item,
      template,
      pathVisited: new Set(),
      onStateChange
    });

    list.appendChild(item);
    section.appendChild(list);
    sections.appendChild(section);
  });

  stage.appendChild(sections);
  rootElement.appendChild(stage);
}
