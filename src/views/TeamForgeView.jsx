import { useEffect, useMemo, useState } from "react";
import SearchInput from "../components/SearchInput";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { STORAGE_KEYS } from "../lib/constants";
import {
  formatTfDate,
  formatTfDeadline,
  getInitials,
  getTodayIsoDate,
  isTfDeadlineExpired,
  safeHttpUrl,
  toTfDateInputValue,
} from "../lib/format";

const ROLE_CHIPS = [
  "Frontend Dev",
  "Backend Dev",
  "AI / ML Engineer",
  "UI/UX Designer",
  "App Developer",
  "Full Stack Dev",
];

const ROLE_FILTERS = [
  { key: "all", label: "All Roles" },
  { key: "Frontend", label: "Frontend" },
  { key: "Backend", label: "Backend" },
  { key: "AI", label: "AI / ML" },
  { key: "UI/UX", label: "UI/UX" },
  { key: "App", label: "App Dev" },
];

function isJoinedItem(item, userId, receivedInvites = []) {
  if (!item || item.isMine) return false;
  if (item.isMember || item.isJoined) return true;
  if (
    Array.isArray(receivedInvites) &&
    receivedInvites.some((x) => x.listingId === item.id && x.status === "accepted")
  ) {
    return true;
  }
  if (!userId) return false;
  return (Array.isArray(item.members) ? item.members : []).some(
    (m) => String(m.userId || m.id) === String(userId)
  );
}

function isTfFull(item) {
  if (!item) return false;
  const cur = Number(item.currentMembers || 0);
  const max = Math.max(1, Number(item.maxMembers || 1));
  return Boolean(item.isFull || cur >= max);
}

function getOpenRoles(item, myInvite = null) {
  const neededRoles = Array.isArray(item?.neededRoles)
    ? item.neededRoles.map((r) => String(r || "").trim()).filter(Boolean)
    : [];
  const membersList = Array.isArray(item?.members) ? item.members : [];
  if (Array.isArray(item?.openRoles) && membersList.length === 0) {
    const serverOpen = item.openRoles.map((r) => String(r || "").trim()).filter(Boolean);
    if (item && !item.isMine && (item.myRole || myInvite?.roleOffered)) {
      const extraKeys = new Set();
      String(item.myRole || myInvite?.roleOffered || "")
        .split(",")
        .map((r) => r.trim().toLowerCase().replace(/\s+/g, " "))
        .filter(Boolean)
        .forEach((k) => extraKeys.add(k));
      return serverOpen.filter((r) => !extraKeys.has(r.toLowerCase().replace(/\s+/g, " ")));
    }
    return serverOpen;
  }
  const filledKeys = new Set();
  const addRoleValue = (raw) => {
    String(raw || "")
      .split(",")
      .map((r) => r.trim().toLowerCase().replace(/\s+/g, " "))
      .filter(Boolean)
      .forEach((key) => filledKeys.add(key));
  };
  membersList.forEach((m) => addRoleValue(m?.role));
  if (myInvite?.roleOffered) {
    addRoleValue(myInvite.roleOffered);
  } else if (item && !item.isMine && membersList.length === 0) {
    addRoleValue(item.myRole);
  }
  if (filledKeys.size === 0) return neededRoles;
  return neededRoles.filter((r) => !filledKeys.has(r.toLowerCase().replace(/\s+/g, " ")));
}

function hasTfDraftContent(d) {
  if (!d || typeof d !== "object") return false;
  return Boolean(
    String(d.hackathon || "").trim() ||
    String(d.project || "").trim() ||
    String(d.deadline || "").trim() ||
    String(d.extraRole || "").trim() ||
    String(d.skills || "").trim() ||
    String(d.contact || "").trim() ||
    String(d.description || "").trim() ||
    (Array.isArray(d.selectedRoles) && d.selectedRoles.length > 0) ||
    (d.currentMembers !== undefined && String(d.currentMembers) !== "1") ||
    (d.maxMembers !== undefined && String(d.maxMembers) !== "4") ||
    (d.mode && d.mode !== "Online")
  );
}

function loadTfCreateDraft() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.TF_DRAFT) || "null");
    return hasTfDraftContent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function clearTfCreateDraftStorage() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.TF_DRAFT);
  } catch {
    // ignore
  }
}

function isTfCreateOpenFlag() {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.TF_CREATE_OPEN) === "1";
  } catch {
    return false;
  }
}

function setTfCreateOpenFlag(open) {
  try {
    if (open) {
      sessionStorage.setItem(STORAGE_KEYS.TF_CREATE_OPEN, "1");
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.TF_CREATE_OPEN);
    }
  } catch {
    // ignore
  }
}

function getStatusInfo(item) {
  const joined = Math.max(1, Number(item?.currentMembers || 1));
  const max = Math.max(joined, Number(item?.maxMembers || 4));
  const remaining = Math.max(0, max - joined);
  const pct = Math.min(100, Math.round((joined / max) * 100));
  return { joined, max, remaining, pct };
}

export default function TeamForgeView() {
  const {
    user,
    userProfile,
    appSettings,
    activeHackathons,
    tfListings,
    setTfListings,
    tfInvites,
    setTfInvites,
    tfAppliedMap,
    setTfAppliedMap,
    tfPrefillHackathon,
    setTfPrefillHackathon,
    tfRequestedTab,
    setTfRequestedTab,
    pendingTfInvitesCount,
    refreshTeamForgeData,
    refreshTeamForgeInvites,
    persistQuickSetting,
    navigateTo,
    showToast,
  } = useApp();

  const [tab, setTab] = useState(() => {
    try {
      const s = sessionStorage.getItem(STORAGE_KEYS.TF_TAB);
      if (s === "mine" || s === "teams") return "teams";
      if (s === "invites") return "invites";
      return "listings";
    } catch {
      return "listings";
    }
  });
  const [showCreate, setShowCreate] = useState(() => {
    try {
      const s = sessionStorage.getItem(STORAGE_KEYS.TF_TAB);
      return (s === "mine" || s === "teams") && isTfCreateOpenFlag();
    } catch {
      return false;
    }
  });
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [teamsSearch, setTeamsSearch] = useState("");
  const [teamsFilter, setTeamsFilter] = useState("all");

  const emptyForm = () => ({
    hackathon: "",
    project: "",
    lead: userProfile.name || user?.name || "",
    currentMembers: 1,
    maxMembers: 4,
    mode: "Online",
    deadline: "",
    selectedRoles: [],
    extraRole: "",
    skills: "",
    contact: "",
    description: "",
  });
  const [form, setForm] = useState(() => {
    const draft = loadTfCreateDraft();
    if (!draft) return emptyForm();
    return {
      ...emptyForm(),
      ...draft,
      lead: draft.lead || userProfile.name || user?.name || "",
      selectedRoles: Array.isArray(draft.selectedRoles) ? draft.selectedRoles : [],
    };
  });
  const hasDraft = !editingId && hasTfDraftContent(form);

  useEffect(() => {
    if (editingId) return;
    try {
      if (hasTfDraftContent(form)) {
        sessionStorage.setItem(STORAGE_KEYS.TF_DRAFT, JSON.stringify(form));
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.TF_DRAFT);
      }
    } catch {
      // ignore
    }
  }, [form, editingId]);

  useEffect(() => {
    if (editingId) return;
    setTfCreateOpenFlag(tab === "teams" && showCreate);
  }, [tab, showCreate, editingId]);

  const [joinTarget, setJoinTarget] = useState(null);
  const [joinForm, setJoinForm] = useState({
    name: "",
    roles: [],
    note: "",
    shareBio: true,
    shareLinks: true,
    shareEmail: false,
    shareContact: false,
    contactHandle: "",
  });

  const [recListing, setRecListing] = useState(null);
  const [recList, setRecList] = useState([]);
  const [recLoading, setRecLoading] = useState(false);
  const [inviteCandidate, setInviteCandidate] = useState(null);
  const [inviteForm, setInviteForm] = useState({ role: "", customRole: "", message: "", contact: "" });

  const [acceptInviteTarget, setAcceptInviteTarget] = useState(null);
  const [acceptShare, setAcceptShare] = useState({
    bio: true,
    links: true,
    email: false,
    contact: false,
    handle: "",
  });

  const [memberModal, setMemberModal] = useState(null);

  const switchTab = (nextTab, openCreate = false) => {
    setTab(nextTab);
    setShowCreate(openCreate);
    if (!editingId) setTfCreateOpenFlag(nextTab === "teams" && openCreate);
    try {
      sessionStorage.setItem(STORAGE_KEYS.TF_TAB, nextTab);
    } catch {
      // ignore
    }
    if (nextTab === "invites") refreshTeamForgeInvites();
    if (nextTab === "teams") refreshTeamForgeData();
  };

  useEffect(() => {
    if (tfRequestedTab) {
      const next = tfRequestedTab === "mine" ? "teams" : tfRequestedTab;
      switchTab(next, next === "teams" && isTfCreateOpenFlag());
      setTfRequestedTab("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tfRequestedTab]);

  useEffect(() => {
    if (tfPrefillHackathon) {
      setEditingId(null);
      const draft = loadTfCreateDraft();
      setForm(
        draft
          ? {
              ...emptyForm(),
              ...draft,
              hackathon: String(draft.hackathon || "").trim() ? draft.hackathon : tfPrefillHackathon,
              lead: draft.lead || userProfile.name || user?.name || "",
              selectedRoles: Array.isArray(draft.selectedRoles) ? draft.selectedRoles : [],
            }
          : { ...emptyForm(), hackathon: tfPrefillHackathon }
      );
      setTfPrefillHackathon("");
      switchTab("teams", true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tfPrefillHackathon]);

  const openListingsAll = useMemo(() => {
    return tfListings.filter((item) => {
      if (item.isMine) return false;
      if (isJoinedItem(item, user?.id, tfInvites.received)) return false;
      if (item.isExpired || isTfDeadlineExpired(item.deadline)) return false;
      if (isTfFull(item)) return false;
      return true;
    });
  }, [tfListings, user?.id, tfInvites.received]);

  const openListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return openListingsAll.filter((item) => {
      const openRoles = getOpenRoles(item);
      if (
        roleFilter !== "all" &&
        !openRoles.some((r) => r.toLowerCase().includes(roleFilter.toLowerCase()))
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${item.hackathon || ""} ${item.project || ""} ${item.lead || ""} ${openRoles.join(" ")} ${(item.skills || []).join(" ")} ${item.description || item.desc || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [openListingsAll, search, roleFilter]);

  const myTeams = useMemo(() => {
    const q = teamsSearch.trim().toLowerCase();
    return tfListings.filter((item) => {
      const leading = Boolean(item.isMine);
      const joined = isJoinedItem(item, user?.id, tfInvites.received);
      if (!leading && !joined) return false;
      if (teamsFilter === "leading" && !leading) return false;
      if (teamsFilter === "joined" && (!joined || leading)) return false;
      if (!q) return true;
      const memberHay = (item.members || [])
        .map((m) => `${m.name || ""} ${m.role || ""} ${m.collegeSub || ""}`)
        .join(" ");
      const hay = `${item.hackathon || ""} ${item.project || ""} ${item.lead || ""} ${getOpenRoles(item).join(" ")} ${(item.skills || []).join(" ")} ${item.description || item.desc || ""} ${memberHay}`.toLowerCase();
      return hay.includes(q);
    });
  }, [tfListings, teamsSearch, teamsFilter, user?.id, tfInvites.received]);

  const totalMyTeams = useMemo(
    () => tfListings.filter((item) => item.isMine || isJoinedItem(item, user?.id, tfInvites.received)).length,
    [tfListings, user?.id, tfInvites.received]
  );

  const openCreateForm = () => {
    setEditingId(null);
    const draft = loadTfCreateDraft();
    setForm(
      draft
        ? {
            ...emptyForm(),
            ...draft,
            lead: draft.lead || userProfile.name || user?.name || "",
            selectedRoles: Array.isArray(draft.selectedRoles) ? draft.selectedRoles : [],
          }
        : emptyForm()
    );
    switchTab("teams", true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    const roles = Array.isArray(item.neededRoles) ? item.neededRoles : [];
    setForm({
      hackathon: item.hackathon || "",
      project: item.project || "",
      lead: item.lead || userProfile.name || "",
      currentMembers: Number(item.currentMembers || 1),
      maxMembers: Number(item.maxMembers || 4),
      mode: item.mode || "Online",
      deadline: toTfDateInputValue(item.deadline),
      selectedRoles: roles.filter((r) => ROLE_CHIPS.includes(r)),
      extraRole: roles.filter((r) => !ROLE_CHIPS.includes(r)).join(", "),
      skills: Array.isArray(item.skills) ? item.skills.join(", ") : item.skills || "",
      contact: item.contact || "",
      description: item.description || item.desc || "",
    });
    switchTab("teams", true);
  };

  const handleSubmitCreate = async (e) => {
    e.preventDefault();
    const extras = form.extraRole.split(",").map((s) => s.trim()).filter(Boolean);
    const neededRoles = Array.from(new Set([...form.selectedRoles, ...extras]));
    if (!neededRoles.length) {
      showToast("Please select or enter at least one needed role.");
      return;
    }
    const payload = {
      hackathon: form.hackathon.trim(),
      project: form.project.trim(),
      lead: form.lead.trim() || userProfile.name || "Developer",
      currentMembers: Math.max(1, Number(form.currentMembers || 1)),
      maxMembers: Math.max(2, Number(form.maxMembers || 4)),
      mode: form.mode,
      deadline: form.deadline,
      neededRoles,
      skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      contact: form.contact.trim(),
      description: form.description.trim(),
    };
    const url = editingId ? `/api/teamforge/${encodeURIComponent(editingId)}` : "/api/teamforge";
    const res = await apiRequest(url, { method: editingId ? "PUT" : "POST", body: payload });
    if (!res.ok) {
      showToast(res.data?.error || "Could not save team listing.");
      return;
    }
    if (res.data?.listing) {
      setTfListings((prev) =>
        editingId ? prev.map((x) => (x.id === editingId ? res.data.listing : x)) : [res.data.listing, ...prev]
      );
    } else {
      await refreshTeamForgeData();
    }
    showToast(editingId ? "Team listing updated ✓" : "Team created & published ✓");
    if (!editingId) {
      clearTfCreateDraftStorage();
    }
    setTfCreateOpenFlag(false);
    setEditingId(null);
    setShowCreate(false);
    setForm(emptyForm());
  };

  const handleDeleteListing = async (item) => {
    if (!window.confirm(`Delete team "${item.project}"?`)) return;
    const res = await apiRequest(`/api/teamforge/${encodeURIComponent(item.id)}`, { method: "DELETE" });
    if (res.ok) {
      setTfListings((prev) => prev.filter((x) => x.id !== item.id));
      showToast("Team listing deleted.");
    } else {
      showToast(res.data?.error || "Could not delete listing.");
    }
  };

  const handleLeaveTeam = async (listingId, title) => {
    if (!window.confirm(`Leave ${title}?`)) return;
    const res = await apiRequest(`/api/teamforge/${encodeURIComponent(listingId)}/leave`, { method: "POST", body: {} });
    if (res.ok && res.data?.listing) {
      setTfListings((prev) => prev.map((x) => (x.id === listingId ? res.data.listing : x)));
      setTfAppliedMap((prev) => {
        const next = { ...prev };
        delete next[listingId];
        return next;
      });
      if (res.data.invites) {
        setTfInvites({ received: res.data.invites.received || [], sent: res.data.invites.sent || [] });
      }
      showToast(`You left ${title}.`);
    } else {
      showToast(res.data?.error || "Could not leave team.");
    }
  };

  const handleRemoveMember = async (listingId, memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from this team?`)) return;
    const res = await apiRequest(
      `/api/teamforge/${encodeURIComponent(listingId)}/members/${encodeURIComponent(memberId)}/remove`,
      { method: "POST", body: {} }
    );
    if (res.ok && res.data?.listing) {
      setTfListings((prev) => prev.map((x) => (x.id === listingId ? res.data.listing : x)));
      if (res.data.invites) {
        setTfInvites({ received: res.data.invites.received || [], sent: res.data.invites.sent || [] });
      }
      showToast(`Removed ${memberName}.`);
    } else {
      showToast(res.data?.error || "Could not remove teammate.");
    }
  };

  const handleRequestDecision = async (listingId, reqId, decision) => {
    const res = await apiRequest(
      `/api/teamforge/${encodeURIComponent(listingId)}/requests/${encodeURIComponent(reqId)}/decision`,
      { method: "POST", body: { decision } }
    );
    if (res.ok && res.data?.listing) {
      setTfListings((prev) => prev.map((x) => (x.id === listingId ? res.data.listing : x)));
      showToast(decision === "accept" ? "Teammate accepted into squad ✓" : "Request declined.");
      setMemberModal(null);
    } else {
      showToast(res.data?.error || "Could not update request.");
    }
  };

  const openJoinModal = (item) => {
    setJoinTarget(item);
    const openRoles = getOpenRoles(item);
    setJoinForm({
      name: userProfile.name || user?.name || "",
      roles: openRoles.length ? [openRoles[0]] : [],
      note: "",
      shareBio: appSettings.teamShareBio !== false,
      shareLinks: appSettings.teamShareLinks !== false,
      shareEmail: Boolean(appSettings.teamShareEmail),
      shareContact: Boolean(appSettings.teamShareContact),
      contactHandle: appSettings.teamContactHandle || "",
    });
  };

  const handleSubmitJoin = async (e) => {
    e.preventDefault();
    if (!joinTarget) return;
    if (!joinForm.roles.length) {
      showToast("Please select at least one role you're applying for.");
      return;
    }
    await persistQuickSetting({
      teamShareBio: joinForm.shareBio,
      teamShareLinks: joinForm.shareLinks,
      teamShareEmail: joinForm.shareEmail,
      teamShareContact: joinForm.shareContact,
      teamContactHandle: joinForm.contactHandle,
    });
    const res = await apiRequest(`/api/teamforge/${encodeURIComponent(joinTarget.id)}/apply`, {
      method: "POST",
      body: {
        name: joinForm.name.trim() || userProfile.name || user?.name || "Developer",
        role: joinForm.roles.join(", "),
        note: joinForm.note.trim(),
      },
    });
    if (res.ok) {
      if (res.data?.listing) {
        setTfListings((prev) => prev.map((x) => (x.id === joinTarget.id ? res.data.listing : x)));
      }
      if (res.data?.invites) {
        setTfInvites({
          received: res.data.invites.received || [],
          sent: res.data.invites.sent || [],
        });
      }
      if (res.data?.joinedDirectly) {
        showToast(`Joined ${joinTarget.project} directly via your pending invite ✓`);
      } else {
        setTfAppliedMap((prev) => ({ ...prev, [joinTarget.id]: true }));
        showToast(`Join request sent to ${joinTarget.project} ✓`);
      }
      setJoinTarget(null);
    } else {
      showToast(res.data?.error || "Could not send join request.");
    }
  };

  const openRecommendations = async (listing) => {
    setRecListing(listing);
    setRecList([]);
    setRecLoading(true);
    const res = await apiRequest(`/api/teamforge/${encodeURIComponent(listing.id)}/recommendations`);
    setRecLoading(false);
    if (res.ok) {
      setRecList(res.data?.recommendations || res.data?.candidates || []);
    } else {
      showToast(res.data?.error || "Could not load recommendations.");
    }
  };

  const openInviteModal = (listing, cand) => {
    const roles = getOpenRoles(listing);
    setInviteCandidate(cand);
    setInviteForm({
      role: roles[0] || "Custom",
      customRole: "",
      message: `Hey ${cand.name || ""}, we're building ${listing.project} for ${listing.hackathon} and think your skills fit great!`,
      contact: listing.contact || appSettings.teamContactHandle || userProfile.email || "",
    });
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!recListing || !inviteCandidate) return;
    const roleOffered = inviteForm.role === "Custom" ? inviteForm.customRole.trim() : inviteForm.role;
    const res = await apiRequest(`/api/teamforge/${encodeURIComponent(recListing.id)}/invites`, {
      method: "POST",
      body: {
        inviteeUserId: Number(inviteCandidate.userId || inviteCandidate.id),
        roleOffered: roleOffered || "Team Member",
        message: inviteForm.message.trim(),
        contact: inviteForm.contact.trim(),
      },
    });
    if (res.ok) {
      showToast(`Invitation sent to ${inviteCandidate.name} ✓`);
      setInviteCandidate(null);
      if (res.data?.invites) {
        setTfInvites({
          received: res.data.invites.received || [],
          sent: res.data.invites.sent || [],
        });
      } else {
        refreshTeamForgeInvites();
      }
      if (Array.isArray(res.data?.recommendations)) {
        setRecList(res.data.recommendations);
      } else {
        openRecommendations(recListing);
      }
    } else {
      showToast(res.data?.error || "Could not send invite.");
    }
  };

  const openAcceptInviteModal = (inv) => {
    setAcceptInviteTarget(inv);
    setAcceptShare({
      bio: appSettings.teamShareBio !== false,
      links: appSettings.teamShareLinks !== false,
      email: Boolean(appSettings.teamShareEmail),
      contact: Boolean(appSettings.teamShareContact),
      handle: appSettings.teamContactHandle || "",
    });
  };

  const handleConfirmAcceptInvite = async (e) => {
    e.preventDefault();
    if (!acceptInviteTarget) return;
    await persistQuickSetting({
      teamShareBio: acceptShare.bio,
      teamShareLinks: acceptShare.links,
      teamShareEmail: acceptShare.email,
      teamShareContact: acceptShare.contact,
      teamContactHandle: acceptShare.handle,
    });
    const res = await apiRequest(
      `/api/teamforge/invites/${encodeURIComponent(acceptInviteTarget.id)}/respond`,
      { method: "POST", body: { decision: "accept" } }
    );
    if (res.ok && res.data?.invites) {
      setTfInvites({ received: res.data.invites.received || [], sent: res.data.invites.sent || [] });
      if (res.data.listing) {
        setTfListings((prev) => prev.map((x) => (x.id === res.data.listing.id ? res.data.listing : x)));
      }
      showToast(`Joined ${acceptInviteTarget.project}! Moved to Your Teams ✓`);
      setAcceptInviteTarget(null);
    } else {
      showToast(res.data?.error || "Could not accept invite.");
    }
  };

  const handleDeclineInvite = async (inv) => {
    const res = await apiRequest(`/api/teamforge/invites/${encodeURIComponent(inv.id)}/respond`, {
      method: "POST",
      body: { decision: "decline" },
    });
    if (res.ok && res.data?.invites) {
      setTfInvites({ received: res.data.invites.received || [], sent: res.data.invites.sent || [] });
      showToast("Invitation declined.");
    } else {
      showToast(res.data?.error || "Could not decline invite.");
    }
  };

  const openMemberProfile = async (listing, userId, fallbackName, fallbackRole) => {
    const isLikelySelf = Boolean(user?.id && Number(userId) === Number(user.id));
    setMemberModal({
      listing,
      profile: { userId, name: fallbackName, role: fallbackRole, isSelf: isLikelySelf },
      application: null,
      loading: true,
      loadError: "",
      badge: fallbackRole || "Team Member",
      title: fallbackName || "Member Details",
    });
    const res = await apiRequest(
      `/api/teamforge/${encodeURIComponent(listing.id)}/members/${encodeURIComponent(userId)}/profile`
    );
    setMemberModal((prev) =>
      prev
        ? {
            ...prev,
            loading: false,
            loadError: res.ok && res.data?.profile ? "" : res.data?.error || "Could not load teammate details.",
            profile: res.ok && res.data?.profile ? res.data.profile : prev.profile,
          }
        : null
    );
  };

  const openApplicantProfile = async (listing, reqObj) => {
    setMemberModal({
      listing,
      profile: { name: reqObj.applicantName, role: reqObj.roleApplied },
      application: reqObj,
      loading: true,
      loadError: "",
      badge: "Pending Applicant",
      title: reqObj.applicantName || "Applicant Details",
    });
    const res = await apiRequest(
      `/api/teamforge/${encodeURIComponent(listing.id)}/requests/${encodeURIComponent(reqObj.id)}/profile`
    );
    setMemberModal((prev) =>
      prev
        ? {
            ...prev,
            loading: false,
            loadError: res.ok && res.data?.profile ? "" : res.data?.error || "Could not load applicant details.",
            profile: res.ok && res.data?.profile ? res.data.profile : prev.profile,
          }
        : null
    );
  };

  return (
    <div className="dash-panel active-dash-panel" id="view-teamforge">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">TeamForge &bull; Hackathon Squad Builder</span>
            <h1>Hackathon Team Listings &amp; Team Creator</h1>
            <p>
              Browse members recruiting teammates for live hackathons, or create your own listing to build your
              hackathon squad.
            </p>
          </div>
        </div>

        <div className="tf-tabs-row">
          <div className="opp-section-tabs" role="tablist" aria-label="TeamForge sections">
            <button
              type="button"
              className={`opp-tab-btn${tab === "listings" ? " active" : ""}`}
              onClick={() => switchTab("listings")}
            >
              <span>&#128101;</span>
              <span>Team Listings</span>
              <span className="opp-tab-count">{openListingsAll.length} Open</span>
            </button>
            <button
              type="button"
              className={`opp-tab-btn${tab === "teams" ? " active" : ""}`}
              onClick={() => switchTab("teams", false)}
            >
              <span>&#129309;</span>
              <span>Your Teams</span>
              <span className="opp-tab-count">{totalMyTeams} Teams</span>
            </button>
            <button
              type="button"
              className={`opp-tab-btn${tab === "invites" ? " active" : ""}`}
              onClick={() => switchTab("invites")}
            >
              <span>&#10024;</span>
              <span>Team Invites</span>
              <span className="opp-tab-count">{pendingTfInvitesCount} New</span>
            </button>
          </div>
        </div>

        {/* 1. Team Listings */}
        {tab === "listings" && (
          <div id="tf-listings-panel">
            <div className="opp-toolbar">
              <div className="opp-search-box" role="search">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <SearchInput
                  name="devprep-teamforge-search"
                  placeholder="Search hackathon, team name, or needed role (e.g. React, ML)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="opp-cat-pills">
                {ROLE_FILTERS.map((rf) => (
                  <button
                    key={rf.key}
                    type="button"
                    className={`opp-cat-pill${roleFilter === rf.key ? " active" : ""}`}
                    onClick={() => setRoleFilter(rf.key)}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>
              <span className="opp-result-label">
                Showing {openListings.length} Open {openListings.length === 1 ? "Team" : "Teams"}
              </span>
            </div>

            <div className="opp-grid">
              {openListings.length === 0 ? (
                <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                  <h3>
                    {openListingsAll.length === 0
                      ? "No Open Squads From Other Builders Yet"
                      : "No Matching Team Listings Found"}
                  </h3>
                  <p>
                    {openListingsAll.length === 0
                      ? "When other students & developers recruit teammates for hackathons, their listings appear here for you to join. Teams you've already joined or created live in Your Teams."
                      : "No squads match your current search or role filter. Try switching back to All Roles."}
                  </p>
                  <div className="tf-empty-actions">
                    {totalMyTeams > 0 ? (
                      <button type="button" className="btn-opp-pri" onClick={() => switchTab("teams", false)}>
                        View Your Teams ({totalMyTeams}) &rarr;
                      </button>
                    ) : (
                      <button type="button" className="btn-opp-pri" onClick={openCreateForm}>
                        + Create Team
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                openListings.map((item) => {
                  const st = getStatusInfo(item);
                  const isApplied = Boolean(tfAppliedMap[item.id]);
                  const myInvite = !item.isMine
                    ? (tfInvites.received || []).find((x) => x.listingId === item.id) || null
                    : null;
                  const isInvitedPending = Boolean(myInvite && myInvite.status === "pending");
                  const isMember = Boolean(
                    isJoinedItem(item, user?.id, tfInvites.received) || (myInvite && myInvite.status === "accepted")
                  );
                  const allListedRoles = Array.isArray(item.neededRoles) ? item.neededRoles.filter(Boolean) : [];
                  const neededRoles = getOpenRoles(item);
                  const skills = Array.isArray(item.skills) ? item.skills.filter(Boolean) : [];
                  const isExpired = Boolean(item.isExpired || isTfDeadlineExpired(item.deadline));

                  return (
                    <article key={item.id} className="opp-card-rich">
                      <div className="opp-card-top">
                        <div className="tf-team-badges">
                          <span className="tf-hack-banner">{item.hackathon}</span>
                          <span className="tf-team-mode-pill">{item.mode || "Online"}</span>
                        </div>
                        {item.isMine ? (
                          <span className={`tf-mine-badge${isExpired ? " expired" : ""}`}>
                            {isExpired ? "Expired • Hidden" : `Your Listing • ${st.joined}/${st.max}`}
                          </span>
                        ) : isMember ? (
                          <span className="tf-rec-inv-pill accepted">Member &#10003;</span>
                        ) : isInvitedPending ? (
                          <span className="tf-rec-inv-pill pending">Invited</span>
                        ) : (
                          <span className="opp-status-pill">
                            {st.joined} / {st.max} Members
                          </span>
                        )}
                      </div>
                      <h3>{item.project}</h3>
                      <div className="opp-org-name">
                        Team Lead: {item.lead} &bull;{" "}
                        {st.remaining > 0 ? `Needs ${st.remaining} more` : "Team Full"}
                        {item.updatedAt ? ` • Edited ${item.updatedAt}` : ""}
                      </div>
                      <p className="opp-card-desc">{item.description || item.desc || ""}</p>
                      <div className="tf-card-details">
                        <div className="tf-detail-group">
                          <span className="tf-detail-label">Requirements</span>
                          <div className="hack-tags">
                            {neededRoles.length ? (
                              neededRoles.map((r, i) => (
                                <span key={i} className="tf-role-chip">
                                  {r}
                                </span>
                              ))
                            ) : (
                              <span className="tf-team-muted-chip">
                                {allListedRoles.length ? "All required roles filled" : "Open to all roles"}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="tf-detail-group">
                          <span className="tf-detail-label">Tech Stack Used</span>
                          <div className="hack-tags">
                            {skills.length ? (
                              skills.map((s, i) => <span key={i}>{s}</span>)
                            ) : (
                              <span className="tf-team-muted-chip">Not specified</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="opp-specs-grid">
                        <div className="opp-spec-item">
                          <span>Posted On</span>
                          <strong>{formatTfDate(item.createdAt)}</strong>
                        </div>
                        <div className="opp-spec-item">
                          <span>Deadline</span>
                          <strong>{item.deadline ? formatTfDeadline(item.deadline) : "Open"}</strong>
                        </div>
                      </div>
                      <div className="opp-card-actions">
                        {item.isMine ? (
                          <>
                            <button type="button" className="btn-opp-pri" onClick={() => openRecommendations(item)}>
                              Find Matches
                            </button>
                            <button type="button" className="btn-opp-sec" onClick={() => openEditForm(item)}>
                              Edit
                            </button>
                            <button type="button" className="btn-opp-sec" onClick={() => handleDeleteListing(item)}>
                              Delete
                            </button>
                          </>
                        ) : isMember ? (
                          <button
                            type="button"
                            className="btn-opp-sec"
                            onClick={() => handleLeaveTeam(item.id, item.project)}
                          >
                            Leave Team
                          </button>
                        ) : isInvitedPending ? (
                          <>
                            <button
                              type="button"
                              className="btn-opp-pri"
                              onClick={() => openAcceptInviteModal(myInvite)}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn-opp-sec"
                              onClick={() => handleDeclineInvite(myInvite)}
                            >
                              Decline
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={`btn-opp-pri${isApplied ? " tf-applied-btn" : ""}`}
                            onClick={() => {
                              if (isApplied) {
                                showToast(`You already requested to join ${item.project}.`);
                                return;
                              }
                              openJoinModal(item);
                            }}
                          >
                            {isApplied ? "Applied ✓" : "Request Join"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 2. Your Teams */}
        {tab === "teams" && (
          <div id="tf-teams-panel">
            {!showCreate ? (
              <div id="tf-teams-list-wrap">
                <div className="opp-toolbar">
                  <div className="opp-search-box" role="search">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <SearchInput
                      name="devprep-yourteams-search"
                      placeholder="Search your teams by hackathon, project, member, or role..."
                      value={teamsSearch}
                      onChange={(e) => setTeamsSearch(e.target.value)}
                    />
                  </div>
                  <div className="opp-cat-pills">
                    {[
                      { key: "all", label: "All Teams" },
                      { key: "joined", label: "Joined" },
                      { key: "leading", label: "Leading" },
                    ].map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        className={`opp-cat-pill${teamsFilter === f.key ? " active" : ""}`}
                        onClick={() => setTeamsFilter(f.key)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="opp-result-label">{myTeams.length} Teams</span>
                  <button
                    type="button"
                    className="btn-opp-sec"
                    style={{ flex: "0 0 auto", padding: "7px 13px" }}
                    onClick={refreshTeamForgeData}
                  >
                    &#8635; Refresh
                  </button>
                  <button type="button" className="btn-opp-pri" style={{ flex: "0 0 auto" }} onClick={openCreateForm}>
                    + Create Team
                  </button>
                </div>

                <div className="tf-teams-grid">
                  {myTeams.length === 0 ? (
                    <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                      <h3>No Teams Yet</h3>
                      <p>Create your first hackathon squad or apply to join an open team in Team Listings.</p>
                      <div className="tf-empty-actions">
                        <button type="button" className="btn-opp-pri" onClick={openCreateForm}>
                          + Create Team
                        </button>
                      </div>
                    </div>
                  ) : (
                    myTeams.map((item) => {
                      const st = getStatusInfo(item);
                      const isExpired = Boolean(item.isExpired || isTfDeadlineExpired(item.deadline));
                      const myInvite = !item.isMine
                        ? (tfInvites.received || []).find(
                            (x) => x.listingId === item.id && x.status === "accepted"
                          ) || null
                        : null;
                      const membersList = Array.isArray(item.members) ? item.members : [];
                      const nonAcceptedReqs = Array.isArray(item.requests)
                        ? item.requests.filter((r) => (r.status || "pending") !== "accepted")
                        : [];
                      const neededRoles = Array.isArray(item.neededRoles) ? item.neededRoles.filter(Boolean) : [];
                      const openRoles = getOpenRoles(item, myInvite);
                      const skills = Array.isArray(item.skills) ? item.skills.filter(Boolean) : [];
                      const roleLabel = item.isMine
                        ? "Team Lead"
                        : `Joined${item.myRole || myInvite?.roleOffered ? ` • ${item.myRole || myInvite.roleOffered}` : ""}`;
                      const totalRosterCount = 1 + membersList.length;

                      return (
                        <article key={item.id} className="tf-team-card">
                          <div className="tf-team-card-head">
                            <div className="tf-team-badges">
                              <span className="tf-hack-banner">{item.hackathon}</span>
                              <span className="tf-team-mode-pill">{item.mode || "Online"}</span>
                            </div>
                            <div className="tf-team-badges">
                              {item.isMine && isExpired && <span className="tf-mine-badge expired">Expired &bull; Hidden</span>}
                              <span className={`tf-team-role-pill${item.isMine ? " lead" : " joined"}`}>{roleLabel}</span>
                              <span className="opp-status-pill">
                                {st.joined} / {st.max} Members
                              </span>
                            </div>
                          </div>

                          <div className="tf-team-title-row">
                            <div>
                              <h3>{item.project}</h3>
                              <div className="opp-org-name">
                                Led by {item.lead}
                                {item.leadSub ? ` • ${item.leadSub}` : ""} &bull;{" "}
                                {st.remaining > 0 ? `${st.remaining} open ${st.remaining === 1 ? "spot" : "spots"}` : "Team Full"}
                              </div>
                            </div>
                          </div>

                          <div className="tf-progress-track">
                            <div className={`tf-progress-fill${st.remaining === 0 ? " full" : ""}`} style={{ width: `${st.pct}%` }} />
                          </div>

                          <p className="opp-card-desc">{item.description || item.desc || ""}</p>

                          <div className="tf-team-section">
                            <div className="tf-team-section-title">Dates &amp; Contact</div>
                            <div className="opp-specs-grid tf-team-dates-grid">
                              <div className="opp-spec-item">
                                <span>Deadline / Timeline</span>
                                <strong>{item.deadline ? formatTfDeadline(item.deadline) : "Open"}</strong>
                              </div>
                              <div className="opp-spec-item">
                                <span>Listed On</span>
                                <strong>{formatTfDate(item.createdAt)}</strong>
                              </div>
                              <div className="opp-spec-item">
                                <span>{item.isMine ? "Last Updated" : "Joined On"}</span>
                                <strong>
                                  {item.isMine
                                    ? item.updatedAt || "—"
                                    : formatTfDate(item.myJoinedAt || myInvite?.createdAt)}
                                </strong>
                              </div>
                              <div className="opp-spec-item">
                                <span>Team Contact</span>
                                <strong>{item.contact || "Direct Apply"}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="tf-card-details tf-team-details">
                            <div className="tf-detail-group">
                              <span className="tf-detail-label">Requirements</span>
                              <div className="hack-tags">
                                {openRoles.length ? (
                                  openRoles.map((r, i) => (
                                    <span key={i} className="tf-role-chip">
                                      {r}
                                    </span>
                                  ))
                                ) : (
                                  <span className="tf-team-muted-chip">
                                    {neededRoles.length ? "All required roles filled" : "No open roles listed"}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="tf-detail-group">
                              <span className="tf-detail-label">Tech Stack Used</span>
                              <div className="hack-tags">
                                {skills.length ? (
                                  skills.map((s, i) => <span key={i}>{s}</span>)
                                ) : (
                                  <span className="tf-team-muted-chip">Not specified</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="tf-team-section">
                            <div className="tf-team-section-title">
                              Team Members ({totalRosterCount}){" "}
                              <span className="tf-team-click-hint">&bull; Click member for details</span>
                            </div>
                            <div className="tf-team-members-list">
                              <div
                                className={`tf-team-member-row${item.leadUserId ? " clickable" : ""}`}
                                onClick={() =>
                                  item.leadUserId && openMemberProfile(item, item.leadUserId, item.lead, "Team Lead")
                                }
                              >
                                <span className="tf-team-member-avatar lead">{getInitials(item.lead, "L")}</span>
                                <div className="tf-team-member-meta">
                                  <strong>
                                    {item.lead}
                                    {item.isMine ? " (You)" : ""}
                                  </strong>
                                  <span>
                                    Team Lead{item.leadSub ? ` • ${item.leadSub}` : ""}
                                  </span>
                                </div>
                                <span className="tf-team-member-tag lead">Lead</span>
                                {item.leadUserId && <span className="tf-team-member-chevron">&rsaquo;</span>}
                              </div>

                              {membersList.map((m, idx) => (
                                <div
                                  key={m.userId || idx}
                                  className="tf-team-member-row clickable"
                                  onClick={() => openMemberProfile(item, m.userId, m.name, m.role || "Team Member")}
                                >
                                  <span className="tf-team-member-avatar">{getInitials(m.name, "M")}</span>
                                  <div className="tf-team-member-meta">
                                    <strong>
                                      {m.name}
                                      {Number(m.userId) === Number(user?.id) ? " (You)" : ""}
                                    </strong>
                                    <span>
                                      {m.role}
                                      {m.collegeSub ? ` • ${m.collegeSub}` : ""}
                                      {m.joinedAt ? ` • Joined ${formatTfDate(m.joinedAt)}` : ""}
                                    </span>
                                  </div>
                                  <div className="tf-req-actions">
                                    <span className="tf-team-member-tag">
                                      {m.source === "invite" ? "Invited" : "Joined"}
                                    </span>
                                    {item.isMine && (
                                      <button
                                        type="button"
                                        className="tf-req-btn reject tf-team-remove-btn"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveMember(item.id, m.userId, m.name);
                                        }}
                                      >
                                        Remove
                                      </button>
                                    )}
                                    <span className="tf-team-member-chevron">&rsaquo;</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {item.isMine && nonAcceptedReqs.length > 0 && (
                            <div className="tf-team-section">
                              <div className="tf-team-section-title">
                                Incoming Squad Requests ({nonAcceptedReqs.length})
                              </div>
                              <div className="tf-team-members-list">
                                {nonAcceptedReqs.map((req) => {
                                  const reqSt = req.status || "pending";
                                  const isPending = reqSt === "pending";
                                  return (
                                    <div
                                      key={req.id}
                                      className={`tf-team-member-row${isPending ? " clickable tf-applicant-row" : ""}`}
                                      onClick={() => isPending && openApplicantProfile(item, req)}
                                    >
                                      <span className="tf-team-member-avatar">
                                        {getInitials(req.applicantName || req.name, "A")}
                                      </span>
                                      <div className="tf-team-member-meta">
                                        <strong>
                                          {req.applicantName || req.name} &bull; {req.roleApplied || req.role}
                                        </strong>
                                        <span>{req.note || "No intro note added"}</span>
                                      </div>
                                      <div className="tf-req-actions">
                                        {isPending ? (
                                          <>
                                            <button
                                              type="button"
                                              className="tf-req-btn accept"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleRequestDecision(item.id, req.id, "accept");
                                              }}
                                            >
                                              Accept
                                            </button>
                                            <button
                                              type="button"
                                              className="tf-req-btn reject"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleRequestDecision(item.id, req.id, "reject");
                                              }}
                                            >
                                              Reject
                                            </button>
                                            <span className="tf-team-member-chevron">&rsaquo;</span>
                                          </>
                                        ) : (
                                          <span className={`tf-req-pill ${reqSt}`}>
                                            {reqSt === "accepted"
                                              ? "Accepted ✓"
                                              : reqSt === "left"
                                                ? "Left"
                                                : reqSt === "removed"
                                                  ? "Removed"
                                                  : "Declined"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <div className="opp-card-actions tf-team-actions">
                            {item.isMine ? (
                              <>
                                <button
                                  type="button"
                                  className="btn-opp-pri"
                                  onClick={() => openRecommendations(item)}
                                >
                                  Find Matches
                                </button>
                                <button type="button" className="btn-opp-sec" onClick={() => openEditForm(item)}>
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn-opp-sec"
                                  onClick={() => handleDeleteListing(item)}
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn-opp-sec"
                                onClick={() => handleLeaveTeam(item.id, item.project)}
                              >
                                Leave Team
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div id="tf-create-panel">
                <div className="tf-create-card">
                  <div className="tf-create-head">
                    <div>
                      <h2>{editingId ? "Edit Team Listing" : "Create Team"}</h2>
                      <p>
                        Post your hackathon team details so developers, designers, and ML builders can request to
                        join your squad.
                      </p>
                    </div>
                    <span className="opp-status-pill">
                      {editingId ? "Editing" : hasDraft ? "Draft Saved" : "Instant Publish"}
                    </span>
                  </div>

                  <form className="tf-form-grid" onSubmit={handleSubmitCreate}>
                    <div className="tf-field">
                      <label>Hackathon Name *</label>
                      <input
                        type="text"
                        list="tf-hackathon-options"
                        placeholder="e.g. Twilio Voice AI Hackathon or SIH 2026"
                        required
                        value={form.hackathon}
                        onChange={(e) => setForm((f) => ({ ...f, hackathon: e.target.value }))}
                      />
                      <datalist id="tf-hackathon-options">
                        {activeHackathons.map((h) => (
                          <option key={h.id} value={h.title} />
                        ))}
                      </datalist>
                    </div>
                    <div className="tf-field">
                      <label>Team / Project Name *</label>
                      <input
                        type="text"
                        required
                        value={form.project}
                        onChange={(e) => setForm((f) => ({ ...f, project: e.target.value }))}
                      />
                    </div>
                    <div className="tf-field">
                      <label>Team Lead Name *</label>
                      <input
                        type="text"
                        required
                        value={form.lead}
                        onChange={(e) => setForm((f) => ({ ...f, lead: e.target.value }))}
                      />
                    </div>
                    <div className="tf-field-row">
                      <div className="tf-field">
                        <label>Current Members</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={form.currentMembers}
                          onChange={(e) => setForm((f) => ({ ...f, currentMembers: e.target.value }))}
                        />
                      </div>
                      <div className="tf-field">
                        <label>Max Team Size</label>
                        <input
                          type="number"
                          min={2}
                          max={10}
                          value={form.maxMembers}
                          onChange={(e) => setForm((f) => ({ ...f, maxMembers: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="tf-field">
                      <label>Hackathon Mode</label>
                      <select
                        value={form.mode}
                        onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value }))}
                      >
                        <option value="Online">Online</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="In-Person">In-Person / Campus</option>
                      </select>
                    </div>
                    <div className="tf-field">
                      <label>Last Date / Timeline</label>
                      <input
                        type="date"
                        min={getTodayIsoDate()}
                        value={form.deadline}
                        onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                      />
                      <span className="tf-field-hint">
                        Leave blank for Open. Expired teams auto-hide from Team Listings.
                      </span>
                    </div>
                    <div className="tf-field tf-span-2">
                      <label>Team Member Roles Needed *</label>
                      <div className="tf-role-picker">
                        {ROLE_CHIPS.map((role) => (
                          <button
                            key={role}
                            type="button"
                            className={`tf-pick-chip${form.selectedRoles.includes(role) ? " selected active" : ""}`}
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                selectedRoles: prev.selectedRoles.includes(role)
                                  ? prev.selectedRoles.filter((r) => r !== role)
                                  : [...prev.selectedRoles, role],
                              }))
                            }
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Optional custom role needed (e.g. Blockchain Dev, Pitch Lead)"
                        style={{ marginTop: 8 }}
                        value={form.extraRole}
                        onChange={(e) => setForm((f) => ({ ...f, extraRole: e.target.value }))}
                      />
                    </div>
                    <div className="tf-field">
                      <label>Required Tech Stack / Skills</label>
                      <input
                        type="text"
                        placeholder="e.g. React, Node.js, Python, Figma"
                        value={form.skills}
                        onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
                      />
                    </div>
                    <div className="tf-field">
                      <label>Discord / WhatsApp / Email Contact</label>
                      <input
                        type="text"
                        value={form.contact}
                        onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                      />
                    </div>
                    <div className="tf-field tf-span-2">
                      <label>Project Idea &amp; Member Requirements *</label>
                      <textarea
                        rows={3}
                        required
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      />
                    </div>
                    <div className="tf-form-actions tf-span-2">
                      {!editingId && hasDraft && (
                        <button
                          type="button"
                          className="btn-opp-sec"
                          onClick={() => {
                            clearTfCreateDraftStorage();
                            setForm(emptyForm());
                            showToast("Draft cleared.");
                          }}
                        >
                          Clear Draft
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-opp-sec"
                        onClick={() => {
                          setTfCreateOpenFlag(false);
                          setEditingId(null);
                          setShowCreate(false);
                        }}
                      >
                        Back to Your Teams
                      </button>
                      <button type="submit" className="btn-opp-pri">
                        {editingId ? "Save Changes ✓" : "Create Team →"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Team Invites */}
        {tab === "invites" && (
          <div id="tf-invites-panel">
            <div className="tf-invites-block">
              <div className="opp-toolbar">
                <span className="opp-result-label" style={{ marginLeft: 0 }}>
                  Received Invitations ({tfInvites.received.length})
                </span>
                <button
                  type="button"
                  className="btn-opp-sec"
                  style={{ flex: "0 0 auto", padding: "7px 13px" }}
                  onClick={refreshTeamForgeInvites}
                >
                  &#8635; Refresh
                </button>
              </div>
              <div className="opp-grid">
                {tfInvites.received.length === 0 ? (
                  <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                    <h3>No Team Invitations Received Yet</h3>
                    <p>
                      Opt into TeamForge recommendations in your Profile so hackathon squad leads can discover your
                      skills and invite you.
                    </p>
                    <div className="tf-empty-actions">
                      <button type="button" className="btn-opp-sec" onClick={() => navigateTo("profile")}>
                        Sharing Settings in Profile &rarr;
                      </button>
                    </div>
                  </div>
                ) : (
                  tfInvites.received.map((inv) => {
                    const stCls =
                      inv.status === "accepted" ? "accepted" : inv.status === "pending" ? "pending" : "declined";
                    const stLabel =
                      inv.status === "accepted"
                        ? "Accepted ✓"
                        : inv.status === "pending"
                          ? "Pending"
                          : inv.status === "left"
                            ? "Left"
                            : inv.status === "removed"
                              ? "Removed"
                              : "Declined";
                    return (
                      <article key={inv.id} className="opp-card-rich">
                        <div className="opp-card-top">
                          <span className="tf-hack-banner">{inv.hackathon}</span>
                          <span className={`tf-rec-inv-pill ${stCls}`}>{stLabel}</span>
                        </div>
                        <h3>{inv.project}</h3>
                        <div className="opp-org-name">
                          Invited by {inv.inviterName}
                          {inv.inviterSub ? ` • ${inv.inviterSub}` : ""}
                        </div>
                        <div className="hack-tags">
                          <span className="tf-role-chip">Role: {inv.roleOffered}</span>
                          {(inv.skills || []).map((s, i) => (
                            <span key={i}>{s}</span>
                          ))}
                        </div>
                        {inv.message && <div className="tf-inv-msg-box">{inv.message}</div>}
                        <div className="opp-specs-grid">
                          <div className="opp-spec-item">
                            <span>Team Size</span>
                            <strong>
                              {inv.currentMembers} / {inv.maxMembers} Members
                            </strong>
                          </div>
                          <div className="opp-spec-item">
                            <span>Contact</span>
                            <strong>{inv.contact || "Not provided"}</strong>
                          </div>
                        </div>
                        <div className="opp-card-actions">
                          {inv.status === "pending" ? (
                            <>
                              <button
                                type="button"
                                className="btn-opp-pri"
                                onClick={() => openAcceptInviteModal(inv)}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                className="btn-opp-sec"
                                onClick={() => handleDeclineInvite(inv)}
                              >
                                Decline
                              </button>
                            </>
                          ) : inv.status === "accepted" ? (
                            <button
                              type="button"
                              className="btn-opp-sec"
                              onClick={() => handleLeaveTeam(inv.listingId, inv.project)}
                            >
                              Leave Team
                            </button>
                          ) : (
                            <span className={`tf-rec-inv-pill ${stCls}`}>{stLabel}</span>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>

            <div className="tf-invites-block" style={{ marginTop: 20 }}>
              <div className="opp-toolbar">
                <span className="opp-result-label" style={{ marginLeft: 0 }}>
                  Sent Invitations ({tfInvites.sent.length})
                </span>
              </div>
              <div className="opp-grid">
                {tfInvites.sent.length === 0 ? (
                  <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                    <h3>No Sent Invitations Yet</h3>
                    <p>
                      Open <strong>Your Teams</strong> and click <strong>Find Matches</strong> on any team you lead
                      to invite recommended developers.
                    </p>
                  </div>
                ) : (
                  tfInvites.sent.map((inv) => {
                    const stCls =
                      inv.status === "accepted" ? "accepted" : inv.status === "pending" ? "pending" : "declined";
                    const stLabel =
                      inv.status === "accepted"
                        ? "Joined ✓"
                        : inv.status === "pending"
                          ? "Pending"
                          : inv.status === "left"
                            ? "Left"
                            : inv.status === "removed"
                              ? "Removed"
                              : "Declined";
                    return (
                      <article key={inv.id} className="opp-card-rich">
                        <div className="opp-card-top">
                          <span className="tf-hack-banner">{inv.project}</span>
                          <span className={`tf-rec-inv-pill ${stCls}`}>{stLabel}</span>
                        </div>
                        <h3>{inv.inviteeName}</h3>
                        <div className="opp-org-name">
                          {inv.hackathon}
                          {inv.inviteeSub ? ` • ${inv.inviteeSub}` : ""}
                        </div>
                        <div className="hack-tags">
                          <span className="tf-role-chip">Invited as: {inv.roleOffered}</span>
                          {(inv.inviteeSkills || []).slice(0, 4).map((s, i) => (
                            <span key={i}>{s}</span>
                          ))}
                        </div>
                        {inv.message && <div className="tf-inv-msg-box">{inv.message}</div>}
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Join Modal */}
      {joinTarget && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setJoinTarget(null)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">{joinTarget.hackathon}</span>
                <h2>Apply to Join {joinTarget.project}</h2>
                <p>Send your role &amp; skills to the team lead</p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setJoinTarget(null)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleSubmitJoin}>
              <div className="tf-field">
                <label>Your Name *</label>
                <input
                  type="text"
                  required
                  value={joinForm.name}
                  onChange={(e) => setJoinForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="tf-field">
                <label>Role(s) You&apos;re Applying For *</label>
                <div className="tf-role-picker">
                  {(getOpenRoles(joinTarget).length ? getOpenRoles(joinTarget) : ROLE_CHIPS).map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`tf-pick-chip${joinForm.roles.includes(role) ? " selected active" : ""}`}
                      onClick={() =>
                        setJoinForm((f) => ({
                          ...f,
                          roles: f.roles.includes(role)
                            ? f.roles.filter((r) => r !== role)
                            : [...f.roles, role],
                        }))
                      }
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tf-field">
                <label>Your Skills / Portfolio Link *</label>
                <textarea
                  rows={3}
                  required
                  value={joinForm.note}
                  onChange={(e) => setJoinForm((f) => ({ ...f, note: e.target.value }))}
                />
              </div>
              <div className="tf-share-inline-box">
                <div className="tf-share-inline-head">
                  <strong>What the team lead &amp; teammates can see</strong>
                </div>
                <div className="tf-share-check-grid">
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={joinForm.shareBio}
                      onChange={(e) => setJoinForm((f) => ({ ...f, shareBio: e.target.checked }))}
                    />
                    <span>Bio, college &amp; skills</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={joinForm.shareLinks}
                      onChange={(e) => setJoinForm((f) => ({ ...f, shareLinks: e.target.checked }))}
                    />
                    <span>Portfolio &amp; coding links</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={joinForm.shareEmail}
                      onChange={(e) => setJoinForm((f) => ({ ...f, shareEmail: e.target.checked }))}
                    />
                    <span>Email address</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={joinForm.shareContact}
                      onChange={(e) => setJoinForm((f) => ({ ...f, shareContact: e.target.checked }))}
                    />
                    <span>Direct contact handle</span>
                  </label>
                </div>
                {joinForm.shareContact && (
                  <div className="tf-field tf-share-contact-wrap">
                    <label>Direct Contact (Discord / WhatsApp / Phone)</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={joinForm.contactHandle}
                      onChange={(e) => setJoinForm((f) => ({ ...f, contactHandle: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setJoinTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Send Join Request &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recommendations Modal */}
      {recListing && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setRecListing(null)}
        >
          <div className="opp-modal-card tf-rec-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Smart Matches</span>
                <h2>Recommended Teammates</h2>
                <p>Opted-in builders matching {recListing.project}</p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setRecListing(null)}>
                &times;
              </button>
            </div>
            <div className="opp-modal-body">
              {recLoading ? (
                <p>Finding matching builders...</p>
              ) : recList.length === 0 ? (
                <div className="tf-empty-card">
                  <h3>No Matching Opted-In Builders Found</h3>
                  <p>
                    Only users who opted in via Profile or Settings and share matching skills, roles, or track
                    keywords with <strong>{recListing.project}</strong> appear here.
                  </p>
                </div>
              ) : (
                <div className="tf-rec-list">
                  {recList.map((cand, idx) => {
                    const matchedSet = new Set((cand.matchedSkills || []).map((s) => s.toLowerCase()));
                    const teamFull = Number(recListing.currentMembers || 0) >= Number(recListing.maxMembers || 4);
                    const links = cand.links || {};
                    return (
                      <div key={cand.userId || idx} className="tf-rec-card">
                        <div className="tf-rec-card-top">
                          <div className="tf-rec-user">
                            <span className="tf-rec-avatar">
                              {cand.avatarUrl ? <img src={cand.avatarUrl} alt="" /> : getInitials(cand.name, "U")}
                            </span>
                            <div>
                              <strong>{cand.name}</strong>
                              <span>
                                {[cand.collegeSub, cand.track].filter(Boolean).join(" • ") || "DevPrep Builder"}
                              </span>
                            </div>
                          </div>
                          <span className={`tf-rec-score${cand.matchScore < 50 ? " med" : ""}`}>
                            {cand.matchScore}% Match
                          </span>
                        </div>
                        {cand.bio && <p className="tf-rec-bio">{cand.bio}</p>}
                        <div className="tf-rec-chips">
                          {(cand.matchedRoles || []).map((r, i) => (
                            <span key={`r-${i}`} className="tf-rec-chip role">
                              Role: {r}
                            </span>
                          ))}
                          {(cand.skills || []).map((s, i) => (
                            <span
                              key={`s-${i}`}
                              className={`tf-rec-chip${matchedSet.has(s.toLowerCase()) ? " matched" : ""}`}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                        <div className="tf-rec-card-foot">
                          <div className="tf-rec-links">
                            {links.github && (
                              <a href={safeHttpUrl(links.github)} target="_blank" rel="noopener noreferrer">
                                GitHub &#8599;
                              </a>
                            )}
                            {links.linkedin && (
                              <a href={safeHttpUrl(links.linkedin)} target="_blank" rel="noopener noreferrer">
                                LinkedIn &#8599;
                              </a>
                            )}
                            {links.portfolio && (
                              <a href={safeHttpUrl(links.portfolio)} target="_blank" rel="noopener noreferrer">
                                Portfolio &#8599;
                              </a>
                            )}
                            {cand.email && <span className="tf-rec-email">{cand.email}</span>}
                          </div>
                          {cand.inviteStatus === "accepted" ? (
                            <span className="tf-rec-inv-pill accepted">Joined &#10003;</span>
                          ) : cand.inviteStatus === "pending" ? (
                            <span className="tf-rec-inv-pill pending">Invited (Pending)</span>
                          ) : teamFull ? (
                            <span className="tf-rec-inv-pill">Team Full</span>
                          ) : (
                            <button
                              type="button"
                              className="btn-opp-pri"
                              style={{ flex: "0 0 auto", padding: "7px 14px" }}
                              onClick={() => openInviteModal(recListing, cand)}
                            >
                              {cand.inviteStatus === "declined" ? "Re-Invite" : "Send Invite →"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="opp-modal-foot">
              <span className="tf-rec-foot-note">Only users who opted in via Profile or Settings appear here.</span>
              <button type="button" className="btn-opp-sec" onClick={() => setRecListing(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Invite Modal */}
      {inviteCandidate && recListing && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setInviteCandidate(null)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Team Invite</span>
                <h2>Invite {inviteCandidate.name}</h2>
                <p>Send a personalized invitation for {recListing.project}</p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setInviteCandidate(null)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleSendInvite}>
              <div className="tf-field">
                <label>Role Offered *</label>
                <select
                  className="lc-select"
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                >
                  {getOpenRoles(recListing).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  <option value="Custom">Custom Role...</option>
                </select>
                {inviteForm.role === "Custom" && (
                  <input
                    type="text"
                    placeholder="Enter custom role name..."
                    style={{ marginTop: 8 }}
                    value={inviteForm.customRole}
                    onChange={(e) => setInviteForm((f) => ({ ...f, customRole: e.target.value }))}
                  />
                )}
              </div>
              <div className="tf-field">
                <label>Personal Message / Pitch</label>
                <textarea
                  rows={3}
                  value={inviteForm.message}
                  onChange={(e) => setInviteForm((f) => ({ ...f, message: e.target.value }))}
                />
              </div>
              <div className="tf-field">
                <label>Your Contact Info</label>
                <input
                  type="text"
                  value={inviteForm.contact}
                  onChange={(e) => setInviteForm((f) => ({ ...f, contact: e.target.value }))}
                />
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setInviteCandidate(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Send Invite &rarr;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accept Invite Modal */}
      {acceptInviteTarget && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setAcceptInviteTarget(null)}
        >
          <div className="opp-modal-card tf-mem-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Accept Invite</span>
                <h2>Join {acceptInviteTarget.project || "Squad"}</h2>
                <p>Choose what your new teammates can see about you</p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setAcceptInviteTarget(null)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleConfirmAcceptInvite}>
              <div className="tf-share-inline-box">
                <div className="tf-share-check-grid">
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={acceptShare.bio}
                      onChange={(e) => setAcceptShare((s) => ({ ...s, bio: e.target.checked }))}
                    />
                    <span>Bio, college &amp; skills</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={acceptShare.links}
                      onChange={(e) => setAcceptShare((s) => ({ ...s, links: e.target.checked }))}
                    />
                    <span>Portfolio &amp; coding links</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={acceptShare.email}
                      onChange={(e) => setAcceptShare((s) => ({ ...s, email: e.target.checked }))}
                    />
                    <span>Email address</span>
                  </label>
                  <label className="tf-share-check-item">
                    <input
                      type="checkbox"
                      checked={acceptShare.contact}
                      onChange={(e) => setAcceptShare((s) => ({ ...s, contact: e.target.checked }))}
                    />
                    <span>Direct contact handle</span>
                  </label>
                </div>
                {acceptShare.contact && (
                  <div className="tf-field tf-share-contact-wrap">
                    <label>Direct Contact</label>
                    <input
                      type="text"
                      value={acceptShare.handle}
                      onChange={(e) => setAcceptShare((s) => ({ ...s, handle: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setAcceptInviteTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Confirm &amp; Join Team &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member / Applicant Details Modal */}
      {memberModal &&
        (() => {
          const p = memberModal.profile || {};
          const isApplicant = Boolean(memberModal.application);
          const isSelfProfile =
            !isApplicant && Boolean(p.isSelf || (user?.id && Number(p.userId) === Number(user.id)));
          const shared = p.shared || {};
          const bioShared = shared.bio !== false;
          const linksShared = shared.links !== false;
          const emailShared = Boolean(shared.email);
          const contactShared = Boolean(shared.contact);
          const skillsArr = Array.isArray(p.skills)
            ? p.skills.map((s) => String(s || "").trim()).filter(Boolean)
            : String(p.skills || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
          const linkItems = [
            { label: "GitHub", url: safeHttpUrl(p.links?.github || p.github) },
            { label: "X / Twitter", url: safeHttpUrl(p.links?.xUrl || p.xUrl) },
            { label: "LinkedIn", url: safeHttpUrl(p.links?.linkedin || p.linkedin) },
            { label: "Portfolio", url: safeHttpUrl(p.links?.portfolio || p.portfolio) },
          ].filter((l) => l.url);
          const platforms = Array.isArray(p.codingPlatforms) ? p.codingPlatforms : [];
          const contactVal = p.contact || p.contactHandle || "";
          const hasContact = Boolean(p.email || contactVal);
          const hasBioBlock = Boolean(bioShared && (p.sub || p.collegeSub || p.track || p.bio || skillsArr.length));
          const hasLinksBlock = Boolean(linksShared && (linkItems.length || platforms.length));
          const subject = isSelfProfile ? "You haven't" : isApplicant ? "This applicant hasn't" : "This teammate hasn't";
          const hiddenLabels = [
            shared.bio === false ? "bio & skills" : "",
            shared.links === false ? "links" : "",
            !emailShared ? "email" : "",
            !contactShared ? "direct contact" : "",
          ].filter(Boolean);

          return (
            <div
              className="opp-modal-backdrop"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.target === e.currentTarget && setMemberModal(null)}
            >
              <div className="opp-modal-card tf-mem-modal-card">
                <div className="opp-modal-head">
                  <div>
                    <span className="opp-status-pill">{memberModal.badge}</span>
                    <h2>
                      {p.name || memberModal.title}
                      {isSelfProfile ? " (You)" : ""}
                    </h2>
                    <p>
                      {p.sub ||
                        p.collegeSub ||
                        p.track ||
                        (isApplicant
                          ? `Applied for ${memberModal.application?.roleApplied || "Developer"}`
                          : "Shared by this teammate for your squad")}
                    </p>
                  </div>
                  <button type="button" className="opp-modal-close" onClick={() => setMemberModal(null)}>
                    &times;
                  </button>
                </div>
                <div className="opp-modal-body" id="tf-mem-modal-body">
                  {memberModal.loading ? (
                    <div className="tf-mem-loading">Loading shared profile details...</div>
                  ) : memberModal.loadError ? (
                    <div className="tf-mem-privacy-note">{memberModal.loadError}</div>
                  ) : (
                    <>
                      {!isApplicant && isSelfProfile && (
                        <div className="tf-mem-preview-banner">
                          Preview of what other members of{" "}
                          <strong>{memberModal.listing?.project || "this team"}</strong> currently see when they click
                          your card.
                        </div>
                      )}

                      {isApplicant && (
                        <div className="tf-mem-section tf-mem-application-box">
                          <div className="tf-team-section-title">Application Details</div>
                          <div className="tf-mem-app-meta">
                            <span className="tf-role-chip">
                              {memberModal.application?.roleApplied || "Developer"}
                            </span>
                          </div>
                          <p className="tf-mem-bio">
                            {memberModal.application?.note || "No intro note added."}
                          </p>
                        </div>
                      )}

                      {!hasBioBlock && !hasLinksBlock && !hasContact && !isSelfProfile ? (
                        <div className="tf-mem-privacy-note">
                          {isApplicant
                            ? "This applicant hasn't selected to share their details yet — only their basic name and application note are shown."
                            : "This teammate hasn't selected to share their details yet — only their basic name and team role are shown."}
                        </div>
                      ) : (
                        <>
                          <div className="tf-mem-section">
                            <div className="tf-team-section-title">Contact Details</div>
                            {hasContact ? (
                              <div className="opp-specs-grid">
                                {p.email && (
                                  <div className="opp-spec-item">
                                    <span>Email</span>
                                    <strong>{p.email}</strong>
                                  </div>
                                )}
                                {contactVal && (
                                  <div className="opp-spec-item">
                                    <span>Direct Contact</span>
                                    <strong>{contactVal}</strong>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="tf-mem-privacy-note">
                                {!emailShared && !contactShared
                                  ? `${subject} selected to share contact details.`
                                  : "No email or direct contact details added yet."}
                              </div>
                            )}
                          </div>

                          {hasBioBlock ? (
                            <div className="tf-mem-section">
                              <div className="tf-team-section-title">About &amp; Skills</div>
                              {p.track && (
                                <p className="tf-mem-bio" style={{ marginBottom: 6 }}>
                                  <strong>Track:</strong> {p.track}
                                </p>
                              )}
                              {p.bio && <p className="tf-mem-bio">{p.bio}</p>}
                              {skillsArr.length > 0 && (
                                <div className="hack-tags">
                                  {skillsArr.map((s, i) => (
                                    <span key={i}>{s}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            shared.bio === false && (
                              <div className="tf-mem-privacy-note">
                                {subject} selected to share their bio, college details, and skills.
                              </div>
                            )
                          )}

                          {hasLinksBlock ? (
                            <div className="tf-mem-section">
                              <div className="tf-team-section-title">Links &amp; Profiles</div>
                              {linkItems.length > 0 && (
                                <div className="tf-mem-links">
                                  {linkItems.map((l) => (
                                    <a
                                      key={l.label}
                                      href={l.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-opp-sec"
                                      style={{ flex: "0 0 auto" }}
                                    >
                                      {l.label} &#8599;
                                    </a>
                                  ))}
                                </div>
                              )}
                              {platforms.length > 0 && (
                                <div className="tf-mem-platforms">
                                  {platforms.map((pl, i) => {
                                    const plUrl = safeHttpUrl(pl.url);
                                    return plUrl ? (
                                      <a
                                        key={i}
                                        href={plUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="tf-mem-plat-chip"
                                      >
                                        <strong>{pl.name || "Platform"}</strong>
                                        <span>{pl.handle || "Profile"} &#8599;</span>
                                      </a>
                                    ) : (
                                      <div key={i} className="tf-mem-plat-chip">
                                        <strong>{pl.name || "Platform"}</strong>
                                        <span>{pl.handle || "Active"}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            shared.links === false && (
                              <div className="tf-mem-privacy-note">
                                {subject} selected to share their links and coding profiles.
                              </div>
                            )
                          )}

                          {hiddenLabels.length > 0 && isSelfProfile && (
                            <div className="tf-mem-privacy-note">
                              Currently hidden from teammates: {hiddenLabels.join(", ")}.
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
                <div className="opp-modal-foot tf-mem-modal-foot">
                  {isSelfProfile && (
                    <button
                      type="button"
                      className="btn-opp-sec"
                      onClick={() => {
                        setMemberModal(null);
                        navigateTo("profile");
                      }}
                    >
                      Manage Sharing Settings
                    </button>
                  )}
                  {isApplicant && (
                    <>
                      <button
                        type="button"
                        className="btn-opp-sec tf-mem-reject-btn"
                        onClick={() =>
                          handleRequestDecision(memberModal.listing.id, memberModal.application.id, "reject")
                        }
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="btn-opp-pri"
                        onClick={() =>
                          handleRequestDecision(memberModal.listing.id, memberModal.application.id, "accept")
                        }
                      >
                        Accept Request
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={isApplicant ? "btn-opp-sec" : "btn-opp-pri"}
                    onClick={() => setMemberModal(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
