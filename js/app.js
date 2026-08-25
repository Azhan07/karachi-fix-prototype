

KF.state = {
  role: "citizen",       
  citizenNav: "report",
  inchargeNav: "queue",
  supervisorNav: "overview",
  adminNav: "overview",
  activeIncharge: "I-001",
  activeSupervisor: "S-001",
};

const ROLES = [
  { key:"citizen", label:"Citizen", who:"Ahmed Raza", dot:"var(--teal)" },
  { key:"incharge", label:"Incharge", who:"Field Officer", dot:"var(--amber)" },
  { key:"supervisor", label:"Supervisor", who:"UC Monitoring", dot:"var(--violet)" },
  { key:"admin", label:"Admin", who:"City Admin", dot:"var(--coral)" },
];

const NAVS = {
  citizen: [
    { key:"report", label:"Report an Issue", icon:"📸" },
    { key:"mine", label:"My Complaints", icon:"🗂️" },
    { key:"map", label:"Public Map", icon:"🗺️" },
    { key:"notifications", label:"Notifications", icon:"🔔" },
  ],
  incharge: [
    { key:"dashboard", label:"Dashboard", icon:"📊" },
    { key:"queue", label:"Complaint Queue", icon:"🧾" },
  ],
  supervisor: [
    { key:"overview", label:"UC Overview", icon:"📊" },
    { key:"incharges", label:"Incharge Monitoring", icon:"👷" },
    { key:"escalations", label:"Escalations", icon:"🚨" },
    { key:"analytics", label:"Analytics", icon:"📈" },
  ],
  admin: [
    { key:"overview", label:"City Overview", icon:"🏙️" },
    { key:"hierarchy", label:"Geo Hierarchy", icon:"📍" },
    { key:"departments", label:"Departments & Staff", icon:"🏢" },
    { key:"complaints", label:"All Complaints", icon:"🧾" },
    { key:"ai", label:"AI Insights", icon:"🤖" },
  ],
};

function setRole(role){
  KF.state.role = role;
  render();
  closeSidebar();
}
function setNav(key){
  KF.state[KF.state.role+"Nav"] = key;
  render();
  closeSidebar();
}

function toggleSidebar(){
  const sb = document.getElementById("sidebar");
  const ov = document.getElementById("sidebarOverlay");
  if(!sb) return;
  const isOpen = sb.classList.toggle("open");
  if(ov) ov.classList.toggle("open", isOpen);
}
function closeSidebar(){
  const sb = document.getElementById("sidebar");
  const ov = document.getElementById("sidebarOverlay");
  if(sb) sb.classList.remove("open");
  if(ov) ov.classList.remove("open");
}

function toast(msg){
  const host = document.getElementById("toastHost");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(()=>el.remove(), 3600);
}

function openModal(html){
  const back = document.createElement("div");
  back.className = "modal-backdrop";
  back.id = "modalBackdrop";
  back.innerHTML = `<div class="modal">${html}</div>`;
  back.addEventListener("click", e=>{ if(e.target===back) closeModal(); });
  document.body.appendChild(back);
}
function closeModal(){
  const b = document.getElementById("modalBackdrop");
  if(b) b.remove();
}

function severityBadge(sev){
  const cls = { Low:"b-low", Medium:"b-medium", High:"b-high", Critical:"b-critical" }[sev] || "b-low";
  return `<span class="badge ${cls}"><span class="badge-dot" style="background:currentColor"></span>${sev}</span>`;
}
function statusClass(status){
  const map = {
    "Submitted":"status-pending","AI Verified":"status-pending","Assigned":"status-assigned",
    "Under Inspection":"status-inspection","Work Started":"status-progress","Under Construction":"status-progress",
    "Completed":"status-completed","Closed":"status-closed","Escalated":"status-reopened","Reopened":"status-reopened",
  };
  return map[status] || "";
}

function renderSidebar(){
  const nav = NAVS[KF.state.role];
  const activeKey = KF.state[KF.state.role+"Nav"];
  return `
  <aside class="sidebar" id="sidebar">
    <div class="brand">
      <div class="brand-mark">KF</div>
      <div class="brand-text">
        <div class="b1">KarachiFix</div>
        <div class="b2">Civic Ops Console</div>
      </div>
      <button class="sidebar-close" onclick="closeSidebar()">✕</button>
    </div>
    <div class="role-switch">
      <div class="role-switch-label">Viewing as</div>
      ${ROLES.map(r=>`
        <button class="role-pill ${r.key===KF.state.role?'active':''}" onclick="setRole('${r.key}')">
          <span class="role-dot" style="background:${r.dot}"></span>${r.label}
        </button>`).join("")}
    </div>
    <div class="hr" style="margin:6px 14px;"></div>
    <nav class="side-nav">
      ${nav.map(n=>`
        <div class="side-nav-item ${n.key===activeKey?'active':''}" onclick="setNav('${n.key}')">
          <span class="side-nav-icon">${n.icon}</span>${n.label}
        </div>`).join("")}
    </nav>
    <div class="side-foot">
      Report → Detect → Locate → Route → Resolve → Verify
    </div>
  </aside>`;
}

function lifecycleStrip(currentIndex){
  return `<div class="lifecycle">
    ${KF.LIFECYCLE_STAGES.map((s,i)=>{
      const cls = i<currentIndex ? "done" : i===currentIndex ? "now" : "";
      return `<div class="lifecycle-step ${cls}"><span class="num">${i<currentIndex?'✓':i+1}</span>${s}</div>${i<KF.LIFECYCLE_STAGES.length-1?'<span class="lifecycle-arrow">→</span>':''}`;
    }).join("")}
  </div>`;
}

function render(){
  const role = KF.state.role;
  const roleInfo = ROLES.find(r=>r.key===role);
  let body = "";
  let title = "", sub = "";

  if(role==="citizen"){ [title,sub,body] = renderCitizen(); }
  if(role==="incharge"){ [title,sub,body] = renderIncharge(); }
  if(role==="supervisor"){ [title,sub,body] = renderSupervisor(); }
  if(role==="admin"){ [title,sub,body] = renderAdmin(); }

  document.getElementById("app").innerHTML = `
    <div class="sidebar-overlay" id="sidebarOverlay" onclick="closeSidebar()"></div>
    ${renderSidebar()}
    <div class="main">
      <div class="topbar">
        <div class="flex gap" style="align-items:center;">
          <button class="menu-btn" onclick="toggleSidebar()" aria-label="Menu">☰</button>
          <div>
            <h1>${title}</h1>
            <div class="sub">${sub}</div>
          </div>
        </div>
        <div class="topbar-right">
          <span class="chip">🔔 ${KF.notifications.filter(n=>!n.read).length} new</span>
          <div class="avatar">${roleInfo.who.split(" ").map(w=>w[0]).join("").slice(0,2)}</div>
        </div>
      </div>
      <div class="content">${body}</div>
    </div>
  `;
  afterRender();
}

function afterRender(){
  if(typeof window.__afterRenderHook === "function"){
    window.__afterRenderHook();
    window.__afterRenderHook = null;
  }
}

document.addEventListener("DOMContentLoaded", render);
