const KEY = "bm_tickets_v1";

export function loadTickets() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTickets(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function addTicket(ticket) {
  const list = loadTickets();
  // Seed the timeline with the open event so every ticket has at least one row.
  if (!ticket.timeline) {
    ticket.timeline = [{
      id: "tl_" + Math.random().toString(36).slice(2, 8),
      label: "הקריאה נפתחה",
      note: "",
      by: ticket.userId || "",
      byName: ticket.fullName || "",
      byRole: "tenant",
      at: ticket.createdAt || new Date().toISOString(),
    }];
  }
  if (!ticket.comments) ticket.comments = [];
  list.unshift(ticket);
  saveTickets(list);
  return ticket;
}

export function updateTicket(id, patch) {
  const list = loadTickets().map((t) => {
    if (t.id !== id) return t;
    const next = { ...t, ...patch };
    // Stamp completion time on transition into "הושלם" / "בוטל".
    if (patch.status &&
        (patch.status === "הושלם" || patch.status === "בוטל") &&
        t.status !== patch.status && !next.completedAt) {
      next.completedAt = new Date().toISOString();
    }
    return next;
  });
  saveTickets(list);
  return list.find((t) => t.id === id);
}

export function rateTicket(id, { stars, comment }) {
  return updateTicket(id, {
    rating: {
      stars: Math.max(1, Math.min(5, Number(stars) || 0)),
      comment: comment || "",
      at: new Date().toISOString(),
    },
  });
}

export function appendTimeline(ticketId, entry) {
  const list = loadTickets().map((t) => {
    if (t.id !== ticketId) return t;
    const tl = Array.isArray(t.timeline) ? [...t.timeline] : [];
    tl.push({ id: "tl_" + Math.random().toString(36).slice(2, 8), ...entry });
    return { ...t, timeline: tl };
  });
  saveTickets(list);
  return list.find((t) => t.id === ticketId);
}

export function appendComment(ticketId, comment) {
  const list = loadTickets().map((t) => {
    if (t.id !== ticketId) return t;
    const cm = Array.isArray(t.comments) ? [...t.comments] : [];
    cm.push({ id: "cm_" + Math.random().toString(36).slice(2, 8), ...comment });
    return { ...t, comments: cm };
  });
  saveTickets(list);
  return list.find((t) => t.id === ticketId);
}

export function assignTechnician(ticketId, tech) {
  return updateTicket(ticketId, {
    assignedTechnicianId: tech?.id || null,
    assignedTechnicianName: tech?.name || "",
    assignedTechnicianEmail: (tech?.email || "").toLowerCase(),
  });
}

export function loadUserTickets(userId) {
  if (!userId) return [];
  return loadTickets().filter((t) => t.userId === userId);
}

export function nextTicketId() {
  const list = loadTickets();
  const year = new Date().getFullYear();
  const thisYear = list.filter((t) => t.id.startsWith(`BM-${year}-`));
  const num = String(thisYear.length + 1).padStart(4, "0");
  return `BM-${year}-${num}`;
}
