import { initialsFromName } from "./utils.js";

const PLACEHOLDER_COLORS = ["#D9F0EA", "#FEECCB", "#DBEAFE", "#FDE2E4", "#DDF4E4"];

function colorFromId(id) {
  if (!id) {
    return PLACEHOLDER_COLORS[0];
  }

  const value = id
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return PLACEHOLDER_COLORS[value % PLACEHOLDER_COLORS.length];
}

function buildContactText(contact) {
  const segments = [];
  if (contact?.phone) {
    segments.push(`Phone: ${contact.phone}`);
  }
  if (contact?.email) {
    segments.push(`Email: ${contact.email}`);
  }
  return segments.join(" | ") || "No contact details";
}

function buildImage(member) {
  if (member.image) {
    return member.image;
  }

  const initials = initialsFromName(member.name) || "FM";
  const bg = colorFromId(member.id);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="320"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="52%" font-family="Segoe UI, sans-serif" font-size="92" text-anchor="middle" fill="#1C2A28" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function createMemberCard({
  template,
  member,
  childCount,
  relationSummary,
  coupleColor = "",
  isChildrenExpanded,
  isSelected,
  isLineage,
  isMatch,
  showChildrenAction = true,
  onToggleChildren,
  onSelect
}) {
  const fragment = template.content.cloneNode(true);

  const card = fragment.querySelector(".member-card");
  const image = fragment.querySelector(".member-image");
  const name = fragment.querySelector(".member-name");
  const relationship = fragment.querySelector(".member-relationship");
  const description = fragment.querySelector(".member-description");
  const contact = fragment.querySelector(".member-contact");
  const relations = fragment.querySelector(".member-relations");
  const actions = fragment.querySelector(".member-actions");
  const toggleChildrenBtn = fragment.querySelector(".toggle-children-btn");

  image.src = buildImage(member);
  image.alt = `${member.name} profile image`;

  name.textContent = member.name;
  relationship.textContent = member.isDeceased ? `${member.relationship} | Deceased` : member.relationship;
  description.textContent = member.description || "No description";
  contact.textContent = buildContactText(member.contact);
  relations.textContent = relationSummary || "No linked parents, spouses, or siblings";

  if (showChildrenAction) {
    toggleChildrenBtn.textContent = `${isChildrenExpanded ? "Hide" : "Show"} Children (${childCount})`;
    toggleChildrenBtn.disabled = childCount === 0;
    toggleChildrenBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      onToggleChildren();
    });
  } else {
    actions.style.display = "none";
  }

  if (member.isDeceased) {
    card.classList.add("is-deceased");
  }

  if (coupleColor) {
    card.classList.add("is-couple");
    card.style.setProperty("--couple-color", coupleColor);
  }

  if (isSelected) {
    card.classList.add("is-selected");
  }

  if (isLineage) {
    card.classList.add("is-lineage");
  }

  if (isMatch) {
    card.classList.add("is-match");
  }

  if (showChildrenAction && !isChildrenExpanded) {
    card.classList.add("is-collapsed");
  }

  card.addEventListener("click", () => onSelect());

  return fragment;
}
