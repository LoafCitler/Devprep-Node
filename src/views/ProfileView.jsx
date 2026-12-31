import { useEffect, useState } from "react";
import Avatar from "../components/Avatar";
import { useApp } from "../context/AppContext";
import { getInitials, safeHttpUrl } from "../lib/format";

export default function ProfileView() {
  const {
    user,
    userProfile,
    appSettings,
    persistProfile,
    persistQuickSetting,
    arenaProblems,
    tfListings,
    profileEditRequested,
    setProfileEditRequested,
    showToast,
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(userProfile);
  const [platName, setPlatName] = useState("LeetCode");
  const [platCustom, setPlatCustom] = useState("");
  const [platHandle, setPlatHandle] = useState("");
  const [platUrl, setPlatUrl] = useState("");

  const [sharing, setSharing] = useState({
    publicProfile: appSettings.publicProfile !== false,
    teamforgeRecommendOptIn: Boolean(appSettings.teamforgeRecommendOptIn),
    teamforgeShowEmailOnRecommend: Boolean(appSettings.teamforgeShowEmailOnRecommend),
    teamforgePreferredRoles: appSettings.teamforgePreferredRoles || "",
    teamShareBio: appSettings.teamShareBio !== false,
    teamShareLinks: appSettings.teamShareLinks !== false,
    teamShareEmail: Boolean(appSettings.teamShareEmail),
    teamShareContact: Boolean(appSettings.teamShareContact),
    teamContactHandle: appSettings.teamContactHandle || "",
  });

  useEffect(() => {
    setForm(userProfile);
  }, [userProfile]);

  useEffect(() => {
    setSharing({
      publicProfile: appSettings.publicProfile !== false,
      teamforgeRecommendOptIn: Boolean(appSettings.teamforgeRecommendOptIn),
      teamforgeShowEmailOnRecommend: Boolean(appSettings.teamforgeShowEmailOnRecommend),
      teamforgePreferredRoles: appSettings.teamforgePreferredRoles || "",
      teamShareBio: appSettings.teamShareBio !== false,
      teamShareLinks: appSettings.teamShareLinks !== false,
      teamShareEmail: Boolean(appSettings.teamShareEmail),
      teamShareContact: Boolean(appSettings.teamShareContact),
      teamContactHandle: appSettings.teamContactHandle || "",
    });
  }, [appSettings]);

  useEffect(() => {
    if (profileEditRequested) {
      setIsEditing(true);
      setProfileEditRequested(false);
    }
  }, [profileEditRequested, setProfileEditRequested]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const res = await persistProfile(form);
    if (res.ok) {
      setIsEditing(false);
      showToast("Profile updated ✓");
    }
  };

  const handleAddPlatform = () => {
    const finalName = platName === "Custom" ? platCustom.trim() : platName;
    if (!finalName) return;
    const entry = {
      name: finalName,
      handle: platHandle.trim() || "Active Coder",
      url: safeHttpUrl(platUrl),
    };
    const next = { ...form, codingPlatforms: [...(form.codingPlatforms || []), entry] };
    setForm(next);
    persistProfile(next);
    setPlatCustom("");
    setPlatHandle("");
    setPlatUrl("");
    showToast(`Added ${finalName}`);
  };

  const handleRemovePlatform = (idx, name) => {
    const next = { ...form, codingPlatforms: (form.codingPlatforms || []).filter((_, i) => i !== idx) };
    setForm(next);
    persistProfile(next);
    showToast(`Removed ${name}`);
  };

  const handleSaveSharing = async () => {
    await persistQuickSetting(sharing);
    showToast("Sharing & privacy settings saved ✓");
  };

  const activeName = user?.name || userProfile.name || "Developer";
  const activeEmail = user?.email || userProfile.email || "";
  const initials = getInitials(activeName, "D");
  const skills = String(userProfile.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const solved = arenaProblems.filter((p) => p.solved).length;
  const myTeams = tfListings.filter((x) => x.isMine).length;
  const isOptedIn = Boolean(appSettings.teamforgeRecommendOptIn) && appSettings.publicProfile !== false;

  const gh = safeHttpUrl(userProfile.github);
  const xU = safeHttpUrl(userProfile.xUrl);
  const li = safeHttpUrl(userProfile.linkedin);
  const pf = safeHttpUrl(userProfile.portfolio);

  return (
    <div className="dash-panel active-dash-panel" id="view-profile">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">Developer Profile &bull; Identity &amp; Portfolio</span>
            <h1>Your DevPrep Profile &amp; Portfolio</h1>
            <p>Update your name, college branch, skills, bio, and links shown across TeamForge and SkillPath AI.</p>
          </div>
        </div>

        <div className="profile-single-wrap">
          {!isEditing ? (
            <>
              <div className="dash-widget profile-summary-card" id="prof-summary-card">
                <div className="prof-header-bar">
                  <div className="prof-header">
                    <Avatar className="prof-avatar-lg" initials={initials} avatarUrl={userProfile.avatarUrl} />
                    <div>
                      <h2 id="prof-card-name">{activeName}</h2>
                      <p id="prof-card-sub">{userProfile.sub || "Add your college / role in Edit Profile"}</p>
                      <span className="prof-email-txt" id="prof-card-email">
                        {activeEmail}
                      </span>
                      <span className={`tf-rec-status-pill ${isOptedIn ? "on" : "off"}`} id="prof-rec-status-pill">
                        {isOptedIn ? "Discoverable on TeamForge ✓" : "Hidden from TeamForge Recommendations"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-opp-pri"
                    id="prof-open-edit-btn"
                    style={{ flex: "0 0 auto" }}
                    onClick={() => setIsEditing(true)}
                  >
                    Edit Profile &#9998;
                  </button>
                </div>

                <p className="prof-bio-txt" id="prof-card-bio">
                  {userProfile.bio || "Click Edit Profile to write your developer bio, target track, and links."}
                </p>

                <div className="hack-tags" id="prof-card-skills">
                  {skills.length ? (
                    skills.map((s, i) => <span key={i}>{s}</span>)
                  ) : (
                    <span style={{ color: "#64748b" }}>No skills added yet</span>
                  )}
                </div>

                <div className="opp-specs-grid" id="prof-card-stats">
                  <div className="opp-spec-item">
                    <span>DSA Solved</span>
                    <strong>
                      {solved} / {arenaProblems.length}
                    </strong>
                  </div>
                  <div className="opp-spec-item">
                    <span>Goal Track</span>
                    <strong>{userProfile.track || "Not set"}</strong>
                  </div>
                  <div className="opp-spec-item">
                    <span>Your Teams</span>
                    <strong>{myTeams} Active</strong>
                  </div>
                  <div className="opp-spec-item">
                    <span>Profile Mode</span>
                    <strong>{appSettings.publicProfile !== false ? "Public" : "Private"}</strong>
                  </div>
                </div>

                <div className="prof-links-row" id="prof-card-links">
                  {gh && (
                    <a href={gh} target="_blank" rel="noopener noreferrer" className="btn-opp-sec" style={{ flex: "0 0 auto" }}>
                      GitHub &#8599;
                    </a>
                  )}
                  {xU && (
                    <a href={xU} target="_blank" rel="noopener noreferrer" className="btn-opp-sec" style={{ flex: "0 0 auto" }}>
                      X (Twitter) &#8599;
                    </a>
                  )}
                  {li && (
                    <a href={li} target="_blank" rel="noopener noreferrer" className="btn-opp-sec" style={{ flex: "0 0 auto" }}>
                      LinkedIn &#8599;
                    </a>
                  )}
                  {pf && (
                    <a href={pf} target="_blank" rel="noopener noreferrer" className="btn-opp-pri" style={{ flex: "0 0 auto" }}>
                      Portfolio &#8599;
                    </a>
                  )}
                  {!gh && !xU && !li && !pf && (
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      Add your GitHub, LinkedIn, X, or Portfolio URLs via Edit Profile.
                    </span>
                  )}
                </div>

                <div className="prof-platforms-section">
                  <h4>Coding Platforms</h4>
                  <div className="prof-platforms-list" id="prof-card-platforms">
                    {(userProfile.codingPlatforms || []).length === 0 ? (
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        No coding platforms added yet. Add yours via Edit Profile!
                      </span>
                    ) : (
                      userProfile.codingPlatforms.map((plat, idx) => {
                        const safePlatUrl = safeHttpUrl(plat.url);
                        return (
                          <div key={idx} className="prof-plat-row">
                            <div className="prof-plat-meta">
                              <strong>{plat.name}</strong>
                              <span>{plat.handle || "Active Coder"}</span>
                            </div>
                            <div className="prof-plat-acts">
                              {safePlatUrl && (
                                <a
                                  href={safePlatUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-opp-sec"
                                  style={{ flex: "0 0 auto", padding: "5px 10px" }}
                                >
                                  Profile &#8599;
                                </a>
                              )}
                              <button
                                type="button"
                                className="prof-plat-del"
                                title="Remove platform"
                                onClick={() => handleRemovePlatform(idx, plat.name)}
                              >
                                &times;
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="dash-widget prof-sharing-card" id="prof-sharing-card">
                <div className="prof-sharing-head">
                  <div>
                    <h3>Sharing &amp; Privacy Settings</h3>
                    <p>
                      Control who can discover your profile on TeamForge and how much information your teammates
                      see.
                    </p>
                  </div>
                </div>

                <div className="tf-settings-subhead prof-subhead-first">
                  <strong>Discovery &amp; Recommendations</strong>
                  <span>Manage visibility across TeamForge listings and teammate recommendations</span>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Public TeamForge Profile</strong>
                    <span>Allow campus peers to discover your skills on TeamForge</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.publicProfile}
                      onChange={(e) => setSharing((s) => ({ ...s, publicProfile: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Recommend Me on TeamForge</strong>
                    <span>Opt in so hackathon squad leads can find you based on your skills</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamforgeRecommendOptIn}
                      onChange={(e) => setSharing((s) => ({ ...s, teamforgeRecommendOptIn: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Show Email on Recommendations</strong>
                    <span>When opted in, let team leads see your email alongside your links</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamforgeShowEmailOnRecommend}
                      onChange={(e) =>
                        setSharing((s) => ({ ...s, teamforgeShowEmailOnRecommend: e.target.checked }))
                      }
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
                  <label htmlFor="prof-tf-pref-roles" style={{ fontSize: 12.5, fontWeight: 700 }}>
                    Preferred TeamForge Roles (comma separated)
                  </label>
                  <input
                    type="text"
                    id="prof-tf-pref-roles"
                    className="lc-select"
                    placeholder="e.g. Frontend Dev, Backend Dev, AI / ML Engineer"
                    value={sharing.teamforgePreferredRoles}
                    onChange={(e) => setSharing((s) => ({ ...s, teamforgePreferredRoles: e.target.value }))}
                  />
                </div>

                <div className="tf-settings-subhead">
                  <strong>Teammate Sharing (Your Teams)</strong>
                  <span>Choose how much of your profile &amp; contact info teammates see</span>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Share Bio, College &amp; Skills</strong>
                    <span>Show branch/year, goal track, bio, and skills to your squad</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamShareBio}
                      onChange={(e) => setSharing((s) => ({ ...s, teamShareBio: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Share Portfolio &amp; Coding Links</strong>
                    <span>Show GitHub, LinkedIn, X, portfolio, and coding platforms</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamShareLinks}
                      onChange={(e) => setSharing((s) => ({ ...s, teamShareLinks: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Share Email Address</strong>
                    <span>Keep off to hide your account email from teammates</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamShareEmail}
                      onChange={(e) => setSharing((s) => ({ ...s, teamShareEmail: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row">
                  <div>
                    <strong>Share Direct Contact (Discord / WhatsApp / Phone)</strong>
                    <span>Let teammates see the handle below</span>
                  </div>
                  <label className="set-switch">
                    <input
                      type="checkbox"
                      checked={sharing.teamShareContact}
                      onChange={(e) => setSharing((s) => ({ ...s, teamShareContact: e.target.checked }))}
                    />
                    <span className="set-slider" />
                  </label>
                </div>

                <div className="set-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
                  <label htmlFor="prof-team-contact-handle" style={{ fontSize: 12.5, fontWeight: 700 }}>
                    Direct Contact for Teammates (Optional)
                  </label>
                  <input
                    type="text"
                    id="prof-team-contact-handle"
                    className="lc-select"
                    placeholder="e.g. discord: @rohan_dev or WhatsApp +91 98xxxxxx"
                    maxLength={200}
                    value={sharing.teamContactHandle}
                    onChange={(e) => setSharing((s) => ({ ...s, teamContactHandle: e.target.value }))}
                  />
                </div>

                <div className="set-actions-bar">
                  <button type="button" className="btn-opp-pri" id="prof-sharing-save-btn" onClick={handleSaveSharing}>
                    Save Sharing Settings &#10003;
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="dash-widget" id="prof-edit-card">
              <div className="tf-create-head">
                <div>
                  <h2>Edit Profile &amp; Coding Platforms</h2>
                  <p>Changes update your sidebar, header, AI greeting, and TeamForge lead name immediately.</p>
                </div>
                <button
                  type="button"
                  className="btn-opp-sec"
                  id="prof-close-edit-btn"
                  style={{ flex: "0 0 auto" }}
                  onClick={() => setIsEditing(false)}
                >
                  &larr; Back to Profile
                </button>
              </div>
              <form id="prof-edit-form" className="tf-form-grid" onSubmit={handleSaveProfile}>
                <div className="tf-field">
                  <label htmlFor="prof-in-name">Full Name *</label>
                  <input
                    type="text"
                    id="prof-in-name"
                    required
                    value={form.name || ""}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-sub">College / Branch / Role</label>
                  <input
                    type="text"
                    id="prof-in-sub"
                    placeholder="e.g. B.Tech CSE • 3rd Year"
                    value={form.sub || ""}
                    onChange={(e) => setForm((f) => ({ ...f, sub: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-email">Email Address</label>
                  <input
                    type="email"
                    id="prof-in-email"
                    placeholder="you@university.edu"
                    value={form.email || ""}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-track">Primary Goal / Track</label>
                  <input
                    type="text"
                    id="prof-in-track"
                    placeholder="e.g. Full-Stack & Placements 2027"
                    value={form.track || ""}
                    onChange={(e) => setForm((f) => ({ ...f, track: e.target.value }))}
                  />
                </div>
                <div className="tf-field tf-span-2">
                  <label htmlFor="prof-in-skills">Skills (comma separated)</label>
                  <input
                    type="text"
                    id="prof-in-skills"
                    placeholder="React, Node.js, Python, DSA, SQL"
                    value={form.skills || ""}
                    onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-github">GitHub Link</label>
                  <input
                    type="url"
                    id="prof-in-github"
                    placeholder="https://github.com/username"
                    value={form.github || ""}
                    onChange={(e) => setForm((f) => ({ ...f, github: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-x">X (Twitter) Link</label>
                  <input
                    type="url"
                    id="prof-in-x"
                    placeholder="https://x.com/username"
                    value={form.xUrl || ""}
                    onChange={(e) => setForm((f) => ({ ...f, xUrl: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-linkedin">LinkedIn Link</label>
                  <input
                    type="url"
                    id="prof-in-linkedin"
                    placeholder="https://linkedin.com/in/username"
                    value={form.linkedin || ""}
                    onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="prof-in-portfolio">Portfolio Website Link</label>
                  <input
                    type="url"
                    id="prof-in-portfolio"
                    placeholder="https://yourportfolio.dev"
                    value={form.portfolio || ""}
                    onChange={(e) => setForm((f) => ({ ...f, portfolio: e.target.value }))}
                  />
                </div>
                <div className="tf-field tf-span-2">
                  <label htmlFor="prof-in-bio">Developer Bio</label>
                  <textarea
                    id="prof-in-bio"
                    rows={3}
                    value={form.bio || ""}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  />
                </div>
                <div className="tf-form-actions tf-span-2">
                  <button type="button" className="btn-opp-sec" onClick={() => setIsEditing(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-opp-pri">
                    Save Profile &#10003;
                  </button>
                </div>
              </form>

              <div className="prof-plat-builder">
                <h3>Add Coding Platforms</h3>
                <p>Add LeetCode, Codeforces, CodeChef, HackerRank, GeeksforGeeks, AtCoder, or any coding platform.</p>
                <div className="prof-plat-inputs">
                  <select
                    id="prof-plat-name"
                    className="lc-select"
                    value={platName}
                    onChange={(e) => setPlatName(e.target.value)}
                  >
                    {["LeetCode", "Codeforces", "CodeChef", "HackerRank", "GeeksforGeeks", "AtCoder", "HackerEarth", "Kaggle", "Custom"].map(
                      (p) => (
                        <option key={p} value={p}>
                          {p === "Custom" ? "Custom Platform..." : p}
                        </option>
                      )
                    )}
                  </select>
                  {platName === "Custom" && (
                    <input
                      type="text"
                      id="prof-plat-custom"
                      placeholder="Platform name (e.g. Coding Ninjas)"
                      value={platCustom}
                      onChange={(e) => setPlatCustom(e.target.value)}
                    />
                  )}
                  <input
                    type="text"
                    id="prof-plat-handle"
                    placeholder="Username / Rating / Solved (e.g. 250+ Solved)"
                    value={platHandle}
                    onChange={(e) => setPlatHandle(e.target.value)}
                  />
                  <input
                    type="url"
                    id="prof-plat-url"
                    placeholder="https://leetcode.com/u/yourname"
                    value={platUrl}
                    onChange={(e) => setPlatUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-opp-pri"
                    id="prof-plat-add-btn"
                    style={{ flex: "0 0 auto" }}
                    onClick={handleAddPlatform}
                  >
                    + Add Platform
                  </button>
                </div>

                {(form.codingPlatforms || []).length > 0 && (
                  <div className="prof-platforms-list" style={{ marginTop: 12 }}>
                    {form.codingPlatforms.map((pl, idx) => (
                      <div key={idx} className="prof-plat-row">
                        <div className="prof-plat-meta">
                          <strong>{pl.name}</strong>
                          <span>{pl.handle}</span>
                        </div>
                        <button
                          type="button"
                          className="prof-plat-del"
                          onClick={() => handleRemovePlatform(idx, pl.name)}
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
