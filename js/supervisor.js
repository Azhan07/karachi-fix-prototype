/* ============================================================
   KarachiFix — Supervisor views
   ============================================================ */

function currentSupervisor(){ return KF.USERS.supervisors.find(s=>s.id===KF.state.activeSupervisor); }
function ucComplaints(){
  const sup = currentSupervisor();
  return KF.complaints.filter(c=>c.uc===sup.uc);
}
function ucIncharges(){
  const sup = currentSupervisor();
  return KF.USERS.incharges.filter(i=>i.uc===sup.uc);
}

function renderSupervisor(){
  const sup = currentSupervisor();
  const nav = KF.state.supervisorNav;
  let body = "";
  if(nav==="overview") body = supervisorOverview();
  if(nav==="incharges") body = supervisorIncharges();
  if(nav==="escalations") body = supervisorEscalations();
  if(nav==="analytics") body = supervisorAnalytics();
  return [`Supervisor — ${sup.name}`, sup.uc, supervisorSwitcher() + body];
}

function supervisorSwitcher(){
  return `<div class="flex gap wrap" style="margin-bottom:18px;">
    <span class="faint" style="font-size:12px;align-self:center;">Signed in as:</span>
    ${KF.USERS.supervisors.map(s=>`
      <button class="chip" style="cursor:pointer;${s.id===KF.state.activeSupervisor?'border-color:var(--violet);color:var(--text);':''}"
        onclick="KF.state.activeSupervisor='${s.id}';render();">${s.name} · ${s.uc.split(' ').slice(0,1)}</button>`).join("")}
  </div>`;
}

function supervisorOverview(){
  const list = ucComplaints();
  const total = list.length;
  const pending = list.filter(c=>["Submitted","AI Verified","Assigned"].includes(c.status)).length;
  const inspection = list.filter(c=>c.status==="Under Inspection").length;
  const progress = list.filter(c=>["Work Started","Under Construction"].includes(c.status)).length;
  const completed = list.filter(c=>["Completed","Closed"].includes(c.status)).length;
  const escalated = list.filter(c=>c.escalated).length;

  return `
  <div class="grid grid-4">
    ${statCard("Total Complaints", total, "var(--text)")}
    ${statCard("Pending", pending, "var(--coral)")}
    ${statCard("In Progress", inspection+progress, "var(--violet)")}
    ${statCard("Escalated", escalated, "var(--coral)")}
  </div>
  <div class="section-title">Block breakdown</div>
  <div class="card">
    ${Array.from(new Set(list.map(c=>c.block))).map(block=>{
      const n = list.filter(c=>c.block===block).length;
      const pct = Math.round(n/Math.max(total,1)*100);
      return `<div class="hbar-row"><div class="hbar-label">${block}</div><div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:var(--violet);"></div></div><div class="hbar-val">${n}</div></div>`;
    }).join("") || `<div class="faint" style="font-size:13px;">No complaints in this UC yet.</div>`}
  </div>
  <div class="section-title">Recent activity<small>${list.length} total in ${currentSupervisor().uc}</small></div>
  <div>${list.slice(0,6).map(c=>inchargeCard(c)).join("") || emptyMsg()}</div>`;
}

function supervisorIncharges(){
  const incharges = ucIncharges();
  return `<div class="grid grid-2">
    ${incharges.map(i=>{
      const load = KF.complaints.filter(c=>c.incharge.id===i.id);
      const active = load.filter(c=>!["Completed","Closed"].includes(c.status)).length;
      const done = load.filter(c=>["Completed","Closed"].includes(c.status)).length;
      const overload = active>=3;
      return `
      <div class="card">
        <div class="flex-between">
          <div>
            <div style="font-weight:700;">${i.name}</div>
            <div class="muted" style="font-size:12px;">${i.dept} · ${i.block}</div>
          </div>
          <div class="avatar">${i.name.split(" ").map(w=>w[0]).join("")}</div>
        </div>
        <div class="flex gap" style="margin-top:12px;">
          <div class="chip">Active: ${active}</div>
          <div class="chip">Resolved: ${done}</div>
          ${overload?'<div class="chip" style="border-color:var(--coral);color:var(--coral);">⚠ High load</div>':''}
        </div>
        <div class="hr"></div>
        <div style="font-size:12.5px;" class="muted">Assigned complaints</div>
        ${load.slice(0,3).map(c=>`
          <div class="flex-between" style="padding:6px 0;font-size:12.5px;cursor:pointer;" onclick="openReassignModal('${c.id}')">
            <span>${c.type.icon} ${c.id}</span>
            <span class="mono ${statusClass(c.status)}">${c.status}</span>
          </div>`).join("") || `<div class="faint" style="font-size:12px;padding:6px 0;">No complaints assigned.</div>`}
      </div>`;
    }).join("")}
  </div>`;
}

function openReassignModal(id){
  const c = KF.complaints.find(x=>x.id===id);
  const options = ucIncharges().filter(i=>i.id!==c.incharge.id);
  openModal(`
    <div class="modal-head">
      <div><div class="cc-id">${c.id}</div><div style="font-weight:700;font-size:16px;">Reassign complaint</div></div>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <p class="muted" style="font-size:13px;">Currently assigned to <strong>${c.incharge.name}</strong> (${c.incharge.dept}).</p>
      ${options.map(i=>`
        <div class="flex-between complaint-card" onclick="reassign('${c.id}','${i.id}')">
          <div><strong>${i.name}</strong><div class="muted" style="font-size:12px;">${i.dept} · ${i.block}</div></div>
          <button class="btn btn-sm">Assign →</button>
        </div>`).join("") || `<div class="empty">No other incharges in this UC.</div>`}
    </div>`);
}
function reassign(cid, iid){
  const c = KF.complaints.find(x=>x.id===cid);
  const ni = KF.USERS.incharges.find(x=>x.id===iid);
  const old = c.incharge.name;
  c.incharge = ni;
  c.timeline.push({at:Date.now(), what:"Reassigned", note:`${old} → ${ni.name} (by supervisor)`, done:true});
  toast(`${c.id} reassigned to ${ni.name}`);
  closeModal(); render();
}

function supervisorEscalations(){
  const list = ucComplaints().filter(c=>c.escalated);
  return `
  <div class="section-title" style="margin-top:0;">Escalated complaints<small>Overdue or reopened by citizen</small></div>
  ${list.length ? list.map(c=>`
    <div class="complaint-card" onclick="openReassignModal('${c.id}')">
      <div class="cc-top">
        <div>
          <div class="cc-id">${c.id}</div>
          <div class="cc-title">${c.type.icon} ${c.type.label} — ${c.locationLabel}</div>
        </div>
        <div style="text-align:right;">${severityBadge(c.severity)}
          <div class="mono status-reopened" style="font-size:12px;margin-top:6px;font-weight:700;">${c.status}</div>
        </div>
      </div>
      <div class="cc-meta"><span>👷 ${c.incharge.name}</span><span>🕐 ${timeAgo(c.updatedAt)}</span><span>Tap to reassign</span></div>
    </div>`).join("") : `<div class="empty">No escalations right now — everything's on track.</div>`}
  `;
}

function supervisorAnalytics(){
  const list = ucComplaints();
  const byType = {};
  list.forEach(c=>{ byType[c.type.label]=(byType[c.type.label]||0)+1; });
  const avgResHrs = 34; // demo constant, framed as an estimate
  return `
  <div class="grid grid-3">
    ${statCard("Total in UC", list.length, "var(--text)")}
    ${statCard("Avg. resolution", avgResHrs+"h", "var(--teal)")}
    ${statCard("High/Critical", list.filter(c=>c.severity==="High"||c.severity==="Critical").length, "var(--coral)")}
  </div>
  <div class="section-title">Issue mix</div>
  <div class="card">
    ${Object.entries(byType).map(([k,v])=>{
      const pct = Math.round(v/Math.max(list.length,1)*100);
      return `<div class="hbar-row"><div class="hbar-label">${k}</div><div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:var(--teal);"></div></div><div class="hbar-val">${v}</div></div>`;
    }).join("") || `<div class="faint" style="font-size:13px;">No data yet.</div>`}
  </div>
  <div class="section-title">Incharge performance</div>
  <div class="card">
    ${ucIncharges().map(i=>{
      const load = KF.complaints.filter(c=>c.incharge.id===i.id);
      const done = load.filter(c=>["Completed","Closed"].includes(c.status)).length;
      const pct = Math.round(done/Math.max(load.length,1)*100);
      return `<div class="hbar-row"><div class="hbar-label">${i.name}</div><div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:var(--mint);"></div></div><div class="hbar-val">${pct}%</div></div>`;
    }).join("")}
  </div>`;
}
