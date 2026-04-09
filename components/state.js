export const appState = {
  data: {
    rootId: "",
    members: []
  },
  membersById: new Map(),
  expandedUp: new Set(),
  expandedDown: new Set(),
  selectedId: "",
  lineageIds: new Set()
};

export function setData(data) {
  appState.data = data;
  appState.membersById = new Map(data.members.map((member) => [member.id, member]));

  if (!appState.selectedId || !appState.membersById.has(appState.selectedId)) {
    appState.selectedId = data.rootId;
  }

  const firstTopLevelId = data.members.find((member) => member.parents.length === 0)?.id || data.rootId;
  // Keep one branch open by default so accordion child toggles behave predictably.
  appState.expandedDown = firstTopLevelId ? new Set([firstTopLevelId]) : new Set();
  appState.expandedUp = new Set([data.rootId]);
}

export function getMemberById(memberId) {
  return appState.membersById.get(memberId) || null;
}

export function getMembers() {
  return appState.data.members;
}
