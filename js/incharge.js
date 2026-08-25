/* ============================================================
   KarachiFix — Incharge views
   ============================================================ */

function currentIncharge(){ return KF.USERS.incharges.find(i=>i.id===KF.state.activeIncharge); }
function myComplaints(){
  const me = currentIncharge();
  return KF.complaints.filter(c=>c.incharge.id===me.id);
}

function renderIncharge(){
  const me = currentIncharge();
  const nav = KF.state.inchargeNav;
  const body = nav==="dashboard" ? inchargeDashboard() : inchargeQueue();
  return [`Incharge — ${me.name}`, `${me.dept} · ${me.block}, ${me.uc}`, inchargeSwitcher() + body];
}

function inchargeSwitcher(){
  return `<div class="flex gap wrap" style="margin-bottom:18px;">
    <span class="faint" style="font-size:12px;align-self:center;">Signed in as:</span>
    ${KF.USERS.incharges.map(i=>`
      <button class="chip" style="cursor:pointer;${i.id===KF.state.activeIncharge?'border-color:var(--amber);color:var(--text);':''}"
        onclick="KF.state.activeIncharge='${i.id}';render();">${i.name} · ${i.dept}</button>`).join("")}
  </div>`;
}

function inchargeDashboard(){
  const list = myComplaints();
  const counts = countByStatusBuckets(list);
  return `
  <div class="grid grid-4">
    ${statCard("New / Assigned", counts.assigned, "var(--amber)")}
    ${statCard("Under Inspection", counts.inspection, "#7FB9E8")}
    ${statCard("In Progress", counts.progress, "var(--violet)")}
    ${statCard("Completed", counts.completed, "var(--mint)")}
  </div>
  <div class="section-title">Priority queue<small>Critical & High first</small></div>
  <div>${list.slice().sort(sevSort).slice(0,6).map(c=>inchargeCard(c)).join("") || emptyMsg()}</div>`;
}

function statCard(label,val,color){
  return `<div class="card stat"><div class="label">${label}</div><div class="value" style="color:${color}">${val}</div></div>`;
}
function countByStatusBuckets(list){
  const c = {assigned:0,inspection:0,progress:0,completed:0};
  list.forEach(x=>{
    if(x.status==="Assigned") c.assigned++;
    else if(x.status==="Under Inspection") c.inspection++;
    else if(x.status==="Work Started"||x.status==="Under Construction") c.progress++;
    else if(x.status==="Completed"||x.status==="Closed") c.completed++;
  });
  return c;
}
function sevSort(a,b){
  const rank = {Critical:0,High:1,Medium:2,Low:3};
  return rank[a.severity]-rank[b.severity];
}
function emptyMsg(){ return `<div class="empty">Nothing here right now.</div>`; }

function inchargeQueue(){
  const list = myComplaints();
  if(!list.length) return emptyMsg();
  return `<div>${list.map(inchargeCard).join("")}</div>`;
}

function inchargeCard(c){
  return `
  <div class="complaint-card" onclick="openInchargeModal('${c.id}')">
    <div class="cc-top">
      <div>
        <div class="cc-id">${c.id} · ${c.citizen}</div>
        <div class="cc-title">${c.type.icon} ${c.type.label} — ${c.locationLabel}</div>
      </div>
      <div style="text-align:right;">
        ${severityBadge(c.severity)}
        <div class="mono ${statusClass(c.status)}" style="font-size:12px;margin-top:6px;font-weight:700;">${c.status}</div>
      </div>
    </div>
    <div class="cc-meta">
      <span>🕐 ${timeAgo(c.updatedAt)}</span>
      <span class="mono">AI ${c.confidence}%</span>
      ${c.integrityFlag?'<span class="badge b-high">⚠ integrity flag</span>':''}
      ${c.escalated?'<span class="badge b-critical">🚨 escalated</span>':''}
    </div>
  </div>`;
}

const INCHARGE_STEPS = ["Assigned","Under Inspection","Work Started","Under Construction","Completed"];

function openInchargeModal(id){
  const c = KF.complaints.find(x=>x.id===id);
  openModal(inchargeModalHTML(c));
}
function inchargeModalHTML(c){
  const idx = INCHARGE_STEPS.indexOf(c.status);
  const next = idx>=0 && idx<INCHARGE_STEPS.length-1 ? INCHARGE_STEPS[idx+1] : null;
  return `
    <div class="modal-head">
      <div>
        <div class="cc-id">${c.id} · reported by ${c.citizen}</div>
        <div style="font-family:var(--font-display);font-weight:700;font-size:19px;margin-top:2px;">${c.type.icon} ${c.type.label}</div>
        <div class="muted" style="font-size:12.5px;margin-top:2px;">${c.locationLabel}</div>
      </div>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div class="grid grid-3" style="margin-bottom:16px;">
        <div class="card stat"><div class="label">Severity</div><div style="margin-top:8px;">${severityBadge(c.severity)}</div></div>
        <div class="card stat"><div class="label">AI Confidence</div><div class="value" style="font-size:20px;">${c.confidence}%</div></div>
        <div class="card stat"><div class="label">Duplicate reports</div><div class="value" style="font-size:20px;">${c.upvotes}</div></div>
      </div>

      <div class="section-title" style="margin-top:0;">Evidence trail</div>
      <div class="grid grid-3">
        ${evidenceSlot("Before", c.evidence.before, null)}
        ${evidenceSlot("During", c.evidence.during, idx>=1 ? ()=>uploadEvidence(c.id,'during') : null)}
        ${evidenceSlot("After", c.evidence.after, idx>=2 ? ()=>uploadEvidence(c.id,'after') : null)}
      </div>

      <div class="section-title">Work status</div>
      <div class="flex gap wrap" style="margin-bottom:6px;">
        ${INCHARGE_STEPS.map((s,i)=>`<span class="chip" style="${i<=idx?'border-color:var(--mint);color:var(--mint);':''}">${i<idx?'✓ ':''}${s}</span>`).join("")}
      </div>
      ${next ? `<button class="btn btn-primary" style="margin-top:10px;" onclick="advanceIncharge('${c.id}')">Mark as “${next}” →</button>`
             : c.status==="Completed" ? `<p class="muted" style="font-size:13px;margin-top:10px;">Waiting on citizen verification.</p>`
             : `<p class="muted" style="font-size:13px;margin-top:10px;">Complaint closed.</p>`}

      <div class="section-title">Timeline</div>
      <div class="tl">
        ${c.timeline.map(t=>`
          <div class="tl-item done">
            <div class="tl-dot">●</div>
            <div class="tl-when">${fmtTime(t.at)}</div>
            <div class="tl-what">${t.what}</div>
            ${t.note?`<div class="tl-note">${t.note}</div>`:""}
          </div>`).join("")}
      </div>
    </div>`;
}

function evidenceSlot(label, file, onUpload){
  return `
  <div class="card" style="padding:12px;text-align:center;">
    <div class="faint mono" style="font-size:10.5px;text-transform:uppercase;">${label}</div>
    ${file
      ? `<div style="margin-top:8px;font-size:12px;">🖼 ${file}</div>`
      : onUpload
        ? `<button class="btn btn-sm" style="margin-top:8px;" onclick="(${onUpload.toString()})()">+ Upload</button>`
        : `<div class="faint" style="margin-top:8px;font-size:12px;">—</div>`}
  </div>`;
}

function uploadEvidence(id, slot){
  const c = KF.complaints.find(x=>x.id===id);
  c.evidence[slot] = slot+"_evidence_"+Math.floor(Math.random()*900+100)+".jpg";
  toast(`${slot[0].toUpperCase()+slot.slice(1)} evidence attached to ${c.id}`);
  openInchargeModal(id);
}

function advanceIncharge(id){
  const c = KF.complaints.find(x=>x.id===id);
  const idx = INCHARGE_STEPS.indexOf(c.status);
  const next = INCHARGE_STEPS[idx+1];
  const notes = {
    "Under Inspection":"Incharge inspected the site and confirmed the issue.",
    "Work Started":"Repair crew has started work.",
    "Under Construction":"Material delivered, active construction underway.",
    "Completed":"Work finished — AI before/after comparison run.",
  };
  advanceStatus(c, next, notes[next]);
  if(next==="Completed"){
    c.verification = "pending";
    c.evidence.after = c.evidence.after || "after_completed.jpg";
    const resConf = Math.floor(78+Math.random()*20);
    c.timeline.push({at:Date.now(), what:"AI Before/After Verification", note:`Issue no longer detected — ${resConf}% resolution confidence`, done:true});
    KF.notify(c.citizen, `${c.id} marked complete`, "Please confirm whether the issue is resolved.");
  }
  toast(`${c.id} → ${next}`);
  closeModal(); render();
}
