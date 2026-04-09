import { ensureArray } from "./utils.js";
import { appState } from "./state.js";

function normalizeMember(member) {
  const rawStatus = String(member.lifeStatus || member.status || "").trim().toLowerCase();
  const isDeceased = member.isDeceased === true || ["dead", "deceased", "expired", "late"].includes(rawStatus);

  return {
    id: String(member.id),
    name: String(member.name || "Unknown"),
    relationship: String(member.relationship || "Member"),
    status: isDeceased ? "deceased" : (rawStatus || "alive"),
    isDeceased,
    description: String(member.description || ""),
    image: String(member.image || ""),
    contact: {
      phone: String(member.contact?.phone || ""),
      email: String(member.contact?.email || "")
    },
    children: ensureArray(member.children).map(String),
    parents: ensureArray(member.parents).map(String),
    spouses: ensureArray(member.spouses).map(String)
  };
}

export async function loadFamilyData(path = "./data/family.json") {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load family data (${response.status})`);
  }

  const raw = await response.json();
  return normalizeData(raw);
}

export function normalizeData(raw) {
  const members = ensureArray(raw.members).map(normalizeMember);
  const data = {
    rootId: raw.rootId || members[0]?.id || "",
    members
  };

  // Ensure symmetry between children and parents for consistent traversal.
  const byId = new Map(members.map((member) => [member.id, member]));

  members.forEach((member) => {
    member.children.forEach((childId) => {
      const child = byId.get(childId);
      if (child && !child.parents.includes(member.id)) {
        child.parents.push(member.id);
      }
    });

    member.parents.forEach((parentId) => {
      const parent = byId.get(parentId);
      if (parent && !parent.children.includes(member.id)) {
        parent.children.push(member.id);
      }
    });

    member.spouses.forEach((spouseId) => {
      const spouse = byId.get(spouseId);
      if (spouse && !spouse.spouses.includes(member.id)) {
        spouse.spouses.push(member.id);
      }
    });
  });

  if (!data.rootId || !byId.has(data.rootId)) {
    data.rootId = members[0]?.id || "";
  }

  return data;
}

export function upsertMember(member) {
  const existingIndex = appState.data.members.findIndex((item) => item.id === member.id);

  if (existingIndex >= 0) {
    appState.data.members[existingIndex] = member;
  } else {
    appState.data.members.push(member);
  }
}

export function linkParentChild(parentId, childId) {
  if (!parentId || !childId || parentId === childId) {
    return;
  }

  const parent = appState.membersById.get(parentId);
  const child = appState.membersById.get(childId);

  if (!parent || !child) {
    return;
  }

  if (!parent.children.includes(childId)) {
    parent.children.push(childId);
  }

  if (!child.parents.includes(parentId)) {
    child.parents.push(parentId);
  }
}

export function linkSpouses(memberAId, memberBId) {
  if (!memberAId || !memberBId || memberAId === memberBId) {
    return;
  }

  const memberA = appState.membersById.get(memberAId);
  const memberB = appState.membersById.get(memberBId);

  if (!memberA || !memberB) {
    return;
  }

  if (!memberA.spouses.includes(memberBId)) {
    memberA.spouses.push(memberBId);
  }

  if (!memberB.spouses.includes(memberAId)) {
    memberB.spouses.push(memberAId);
  }
}

export function removeMemberById(memberId) {
  const member = appState.membersById.get(memberId);
  if (!member) {
    return;
  }

  member.parents.forEach((parentId) => {
    const parent = appState.membersById.get(parentId);
    if (parent) {
      parent.children = parent.children.filter((childId) => childId !== memberId);
    }
  });

  member.children.forEach((childId) => {
    const child = appState.membersById.get(childId);
    if (child) {
      child.parents = child.parents.filter((parentId) => parentId !== memberId);
    }
  });

  member.spouses.forEach((spouseId) => {
    const spouse = appState.membersById.get(spouseId);
    if (spouse) {
      spouse.spouses = spouse.spouses.filter((id) => id !== memberId);
    }
  });

  appState.data.members = appState.data.members.filter((item) => item.id !== memberId);
  appState.membersById.delete(memberId);

  if (appState.data.rootId === memberId) {
    appState.data.rootId = appState.data.members[0]?.id || "";
  }

  if (appState.selectedId === memberId) {
    appState.selectedId = appState.data.rootId;
  }
}
