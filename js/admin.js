/* ============================================================
   KarachiFix — Admin views
   ============================================================ */

function renderAdmin(){
  const nav = KF.state.adminNav;
  let body = "";
  if(nav==="overview") body = adminOverview();
  if(nav==="hierarchy") body = adminHierarchy();
  if(nav==="departments") body = adminDepartments();
  if(nav==="complaints") body = adminComplaints();
  if(nav==="ai") body = adminAI();
  const titles = {
    overview:["Karachi-wide analytics"], hierarchy:["District → Town → UC → Block"],
    departments:["Departments, supervisors & incharges"], complaints:["Every complaint, every district"],
    ai:["Hotspots, trends & delay risk"],
  };
  return ["Admin — City Control", titles[nav][0], body];
}

function adminOverview(){
  const all = KF.complaints;
  const total = all.length;
  const pending = all.filter(c=>["Submitted","AI Verified","Assigned"].includes(c.status)).length;
  const progress = all.filter(c=>["Under Inspection","Work Started","Under Construction"].includes(c.status)).length;
  const completed = all.filter(c=>["Completed","Closed"].includes(c.status)).length;
  const escalated = all.filter(c=>c.escalated).length;
  const highPriority = all.filter(c=>c.severity==="High"||c.severity==="Critical").length;

  const byDistrict = {};
  all.forEach(c=> byDistrict[c.district]=(byDistrict[c.district]||0)+1);

  return `
  <div class="grid grid-4">
    ${statCard("Total Complaints", total, "var(--text)")}
    ${statCard("Pending", pending, "var(--coral)")}
    ${statCard("In Progress", progress, "var(--violet)")}
    ${statCard("Completed", completed, "var(--mint)")}
  </div>
  <div class="grid grid-3" style="margin-top:14px;">
    ${statCard("Escalated", escalated, "var(--coral)")}
    ${statCard("High/Critical", highPriority, "#F0A25C")}
    ${statCard("Avg. Resolution", "38h", "var(--teal)")}
  </div>

  <div class="section-title">Complaints by district</div>
  <div class="card">
    ${Object.entries(byDistrict).map(([k,v])=>{
      const pct = Math.round(v/Math.max(total,1)*100);
      return `<div class="hbar-row"><div class="hbar-label">${k}</div><div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:var(--amber);"></div></div><div class="hbar-val">${v}</div></div>`;
    }).join("")}
  </div>

  <div class="section-title">Latest activity<small>across all UCs</small></div>
  <div>${all.slice(0,6).map(c=>inchargeCard(c)).join("")}</div>`;
}

function adminHierarchy(){
  const byDistrict = {};
  KF.HIERARCHY.forEach(h=>{
    byDistrict[h.district] = byDistrict[h.district] || {};
    byDistrict[h.district][h.town] = byDistrict[h.district][h.town] || {};
    byDistrict[h.district][h.town][h.uc] = byDistrict[h.district][h.town][h.uc] || [];
    byDistrict[h.district][h.town][h.uc].push(h);
  });
  return `
  <div class="flex-between" style="margin-bottom:14px;">
    <span class="muted" style="font-size:13px;">${KF.HIERARCHY.length} blocks configured across ${Object.keys(byDistrict).length} districts</span>
    <button class="btn btn-primary btn-sm" onclick="toast('New block form would open here')">+ Add Block</button>
  </div>
  ${Object.entries(byDistrict).map(([district, towns])=>`
    <div class="card" style="margin-bottom:12px;">
      <div style="font-weight:700;font-family:var(--font-display);">🏙️ ${district}</div>
      ${Object.entries(towns).map(([town, ucs])=>`
        <div style="margin-top:10px;padding-left:14px;border-left:2px solid var(--line);">
          <div class="muted" style="font-size:12.5px;font-weight:600;">${town}</div>
          ${Object.entries(ucs).map(([uc, blocks])=>`
            <div style="margin-top:6px;padding-left:14px;border-left:2px solid var(--line);">
              <div style="font-size:12.5px;">${uc}</div>
              <div class="flex gap wrap" style="margin-top:6px;">
                ${blocks.map(b=>`<span class="chip">${b.block} · ${b.dept}</span>`).join("")}
              </div>
            </div>`).join("")}
        </div>`).join("")}
    </div>`).join("")}`;
}

function adminDepartments(){
  return `
  <div class="grid grid-3">
    ${KF.DEPARTMENTS.map(d=>{
      const n = KF.complaints.filter(c=>c.dept===d).length;
      return `<div class="card stat"><div class="label">${d}</div><div class="value">${n}</div><div class="delta">active + resolved complaints</div></div>`;
    }).join("")}
  </div>
  <div class="section-title">Supervisors<small>${KF.USERS.supervisors.length}</small></div>
  <div class="table-wrap"><table>
    <thead><tr><th>Name</th><th>UC</th><th>Complaints in area</th></tr></thead>
    <tbody>
      ${KF.USERS.supervisors.map(s=>`<tr><td>${s.name}</td><td>${s.uc}</td><td class="mono">${KF.complaints.filter(c=>c.uc===s.uc).length}</td></tr>`).join("")}
    </tbody>
  </table></div>

  <div class="section-title">Incharges<small>${KF.USERS.incharges.length}</small></div>
  <div class="table-wrap"><table>
    <thead><tr><th>Name</th><th>Department</th><th>Block</th><th>Active</th><th>Resolved</th></tr></thead>
    <tbody>
      ${KF.USERS.incharges.map(i=>{
        const load = KF.complaints.filter(c=>c.incharge.id===i.id);
        const active = load.filter(c=>!["Completed","Closed"].includes(c.status)).length;
        const done = load.filter(c=>["Completed","Closed"].includes(c.status)).length;
        return `<tr><td>${i.name}</td><td>${i.dept}</td><td>${i.block}</td><td class="mono">${active}</td><td class="mono">${done}</td></tr>`;
      }).join("")}
    </tbody>
  </table></div>`;
}

function adminComplaints(){
  const all = KF.complaints;
  return `
  <div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Type</th><th>Severity</th><th>District</th><th>Dept</th><th>Incharge</th><th>Status</th><th>Updated</th></tr></thead>
    <tbody>
      ${all.map(c=>`
        <tr onclick="openComplaintDetail('${c.id}','admin')">
          <td class="mono">${c.id}</td>
          <td>${c.type.icon} ${c.type.label}</td>
          <td>${severityBadge(c.severity)}</td>
          <td>${c.district}</td>
          <td>${c.dept}</td>
          <td>${c.incharge.name}</td>
          <td class="mono ${statusClass(c.status)}">${c.status}</td>
          <td class="faint mono" style="font-size:11.5px;">${timeAgo(c.updatedAt)}</td>
        </tr>`).join("")}
    </tbody>
  </table></div>`;
}

function adminAI(){
  const all = KF.complaints;
  const clusters = {};
  all.forEach(c=>{
    const key = c.block+"|"+c.type.key;
    clusters[key] = clusters[key] || { block:c.block, type:c.type, count:0 };
    clusters[key].count++;
  });
  const hotspots = Object.values(clusters).filter(h=>h.count>=2).sort((a,b)=>b.count-a.count);

  const byType = {};
  all.forEach(c=> byType[c.type.label]=(byType[c.type.label]||0)+1);

  const overdue = all.filter(c=>{
    const hrs = (Date.now()-c.createdAt)/3600000;
    return !["Completed","Closed"].includes(c.status) && hrs>48;
  }).sort((a,b)=>a.createdAt-b.createdAt);

  return `
  <div class="section-title" style="margin-top:0;">🔥 Hotspot detection</div>
  <div class="card">
    ${hotspots.length ? hotspots.map(h=>`
      <div class="flex-between" style="padding:8px 0;border-bottom:1px dashed var(--line);">
        <span>${h.type.icon} ${h.count} ${h.type.label} reports clustered in <strong>${h.block}</strong></span>
        <span class="badge b-high">Unusually high</span>
      </div>`).join("") : `<div class="faint" style="font-size:13px;">No clusters detected yet — need 2+ same-type reports in one block.</div>`}
  </div>

  <div class="section-title">📈 Trend by issue type</div>
  <div class="card">
    ${Object.entries(byType).map(([k,v])=>{
      const pct = Math.round(v/Math.max(all.length,1)*100);
      return `<div class="hbar-row"><div class="hbar-label">${k}</div><div class="hbar-track"><div class="hbar-fill" style="width:${pct}%;background:var(--violet);"></div></div><div class="hbar-val">${v}</div></div>`;
    }).join("")}
  </div>

  <div class="section-title">⏱️ Delay risk<small>open &gt; 48h</small></div>
  <div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Type</th><th>Block</th><th>Status</th><th>Age</th></tr></thead>
    <tbody>
      ${overdue.length ? overdue.map(c=>`
        <tr onclick="openComplaintDetail('${c.id}','admin')">
          <td class="mono">${c.id}</td><td>${c.type.icon} ${c.type.label}</td><td>${c.block}</td>
          <td class="mono ${statusClass(c.status)}">${c.status}</td>
          <td class="faint mono">${timeAgo(c.createdAt)}</td>
        </tr>`).join("") : `<tr><td colspan="5" class="faint" style="text-align:center;padding:20px;">Nothing overdue.</td></tr>`}
    </tbody>
  </table></div>`;
}
