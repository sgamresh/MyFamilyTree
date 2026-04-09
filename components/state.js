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

  // Keep tree top-down expanded across all generations by default.
  appState.expandedDown = new Set(data.members.map((member) => member.id));
  appState.expandedUp = new Set([data.rootId]);
}

export function getMemberById(memberId) {
  return appState.membersById.get(memberId) || null;
}

export function getMembers() {
  return appState.data.members;
}
