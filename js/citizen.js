

const REPORT = { 
  step: 1, method: null, photoLabel: null, ai: null,
  lat: 24.9176, lng: 67.0971, locationLabel: "Detecting…", locationConfirmed: false,
  gpsWasAuto: false,
};
function resetReport(){
  Object.assign(REPORT, { step:1, method:null, photoLabel:null, ai:null,
    lat:24.9176, lng:67.0971, locationLabel:"Detecting…", locationConfirmed:false, gpsWasAuto:false });
}

function renderCitizen(){
  const nav = KF.state.citizenNav;
  let body = "";
  if(nav==="report") body = citizenReportView();
  if(nav==="mine") body = citizenMineView();
  if(nav==="map") body = citizenMapView();
  if(nav==="notifications") body = citizenNotifView();
  const titles = {
    report:["Report an Issue","Photo/video → GPS → AI detection → automatic routing"],
    mine:["My Complaints","Track every stage, from submission to citizen verification"],
    map:["Public Issue Map","Every civic report across Karachi — not just your own"],
    notifications:["Notifications","Updates on your reports and nearby issues"],
  };
  const [title,sub] = titles[nav];
  return [title, sub, body];
}

/* ---------------- Report flow ---------------- */
function citizenReportView(){
  return `
  ${lifecycleStrip(REPORT.step>=4?4:REPORT.step-1)}
  <div class="card" style="max-width:640px;">
    ${REPORT.step===1 ? reportStep1() : ""}
    ${REPORT.step===2 ? reportStep2() : ""}
    ${REPORT.step===3 ? reportStep3() : ""}
    ${REPORT.step===4 ? reportStep4() : ""}
  </div>`;
}

function reportStep1(){
  return `
    <div class="section-title" style="margin-top:0;">Capture the problem</div>
    <div class="grid grid-3">
      <div class="upload-box" onclick="chooseCaptureMethod('photo', true)">
        <div class="icon">📸</div><div style="margin-top:8px;font-weight:600;font-size:13px;">Take a Photo</div>
        <div class="faint" style="font-size:11px;margin-top:3px;">GPS auto-captured</div>
      </div>
      <div class="upload-box" onclick="chooseCaptureMethod('video', true)">
        <div class="icon">🎥</div><div style="margin-top:8px;font-weight:600;font-size:13px;">Take a Video</div>
        <div class="faint" style="font-size:11px;margin-top:3px;">GPS auto-captured</div>
      </div>
      <div class="upload-box" onclick="chooseCaptureMethod('gallery', false)">
        <div class="icon">🖼️</div><div style="margin-top:8px;font-weight:600;font-size:13px;">Gallery Upload</div>
        <div class="faint" style="font-size:11px;margin-top:3px;">You pick the location</div>
      </div>
    </div>
    <p class="muted" style="font-size:12.5px;margin-top:16px;">
      Camera capture pulls your current GPS automatically — but you'll still confirm it, since the
      camera's location isn't always the problem's location. Gallery uploads always ask you to pin the spot on the map.
    </p>`;
}

function chooseCaptureMethod(method, isLive){
  REPORT.method = method;
  REPORT.photoLabel = method==="video" ? "field_capture.mp4" : "field_capture.jpg";
  REPORT.gpsWasAuto = isLive;
  if(isLive){
    REPORT.lat = 24.9176 + (Math.random()-0.5)*0.01;
    REPORT.lng = 67.0971 + (Math.random()-0.5)*0.01;
    REPORT.locationLabel = "Gulshan-e-Iqbal (GPS)";
    REPORT.locationConfirmed = false;
  } else {
    REPORT.lat = 24.9176; REPORT.lng = 67.0971;
    REPORT.locationLabel = "Not set — select on map";
    REPORT.locationConfirmed = false;
  }
  REPORT.step = 2;
  render();
}

function reportStep2(){
  const isVideo = REPORT.method==="video";
  return `
    <div class="section-title" style="margin-top:0;">
      ${isVideo?'🎥 Video':'📸 Photo'} captured
      <small>${REPORT.photoLabel}</small>
    </div>
    <div style="background:var(--ink-2);border:1px solid var(--line);border-radius:10px;height:170px;display:grid;place-items:center;color:var(--text-faint);font-size:13px;">
      ${isVideo ? '▶ video preview — ' : '🖼 image preview — '} ${REPORT.photoLabel}
    </div>
    <div class="flex gap" style="margin-top:16px;">
      <button class="btn btn-ghost" onclick="REPORT.step=1;render();">← Back</button>
      <button class="btn btn-primary" onclick="runAIDetection()">Run AI Detection →</button>
    </div>`;
}

function runAIDetection(){
  REPORT.ai = simulateAI();
  REPORT.step = 3;
  render();
}

function reportStep3(){
  const ai = REPORT.ai;
  const dupes = findDuplicates(REPORT.lat, REPORT.lng, ai.type.key, null);
  window.__afterRenderHook = ()=> mountPickMap();
  return `
    <div class="section-title" style="margin-top:0;">AI detection result</div>
    <div class="ai-box">
      <div class="ai-row"><span>${ai.type.icon} Detected problem</span><strong>${ai.type.label}</strong></div>
      <div class="ai-row"><span>Confidence</span>
        <span class="flex gap" style="align-items:center;"><div class="confbar"><i style="width:${ai.confidence}%"></i></div><span class="mono">${ai.confidence}%</span></span></div>
      <div class="ai-row"><span>Severity</span>${severityBadge(ai.severity)}</div>
      <div class="ai-row"><span>Image integrity</span>
        ${ai.integrityFlag ? '<span class="badge b-high">⚠ Possible manipulation</span>' : '<span class="badge b-low">Normal</span>'}</div>
      ${dupes.length ? `<div class="ai-row"><span>Duplicate check</span><span class="mono">${dupes.length} nearby report(s) — will link as one civic issue</span></div>` : ""}
    </div>

    <div class="section-title">
      📍 ${REPORT.gpsWasAuto ? "Detected location" : "Select problem location"}
      <small>${REPORT.gpsWasAuto ? "GPS auto-fetched — confirm or correct it" : "Gallery uploads need a manual pin"}</small>
    </div>
    ${locationSearchBox('pick')}
    <div class="map-box"><div id="pickMap"></div></div>
    <div class="flex-between" style="margin-top:10px;">
      <div>
        <div style="font-weight:600;font-size:13.5px;" id="pickLocLabel">${REPORT.locationLabel}</div>
        <div class="mono faint" style="font-size:11px;" id="pickLocCoords">${REPORT.lat.toFixed(4)}, ${REPORT.lng.toFixed(4)}</div>
      </div>
      <span class="chip">Tap the map, drag the pin, or search above</span>
    </div>

    <div class="flex gap" style="margin-top:18px;">
      <button class="btn btn-ghost" onclick="REPORT.step=2;render();">← Back</button>
      <button class="btn btn-primary" onclick="submitComplaint()">Confirm & Submit →</button>
    </div>`;
}

function mountPickMap(){
  const el = document.getElementById("pickMap");
  if(!el || !window.L) return;
  const map = L.map("pickMap",{zoomControl:true}).setView([REPORT.lat, REPORT.lng], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap'}).addTo(map);
  const marker = L.marker([REPORT.lat, REPORT.lng], {draggable:true}).addTo(map);
  KF._pickMap = map; KF._pickMarker = marker;
  setTimeout(()=>map.invalidateSize(), 60);
  function updatePos(lat,lng){
    REPORT.lat = lat; REPORT.lng = lng; REPORT.locationConfirmed = true;
    REPORT.locationLabel = nearestLabel(lat,lng);
    document.getElementById("pickLocLabel").textContent = REPORT.locationLabel + " (confirmed)";
    document.getElementById("pickLocCoords").textContent = lat.toFixed(4)+", "+lng.toFixed(4);
  }
  marker.on("dragend", e=>{ const p = e.target.getLatLng(); updatePos(p.lat,p.lng); });
  map.on("click", e=>{ marker.setLatLng(e.latlng); updatePos(e.latlng.lat, e.latlng.lng); });
}
function nearestLabel(lat,lng){
  let best=null,bestD=Infinity;
  KF.HIERARCHY.forEach(h=>{ const d=Math.hypot(h.lat-lat,h.lng-lng); if(d<bestD){bestD=d;best=h;} });
  return best.block+", "+best.town.replace(" Town","");
}

function submitComplaint(){
  const c = createComplaint({
    citizen: KF.USERS.citizens[0].name,
    lat: REPORT.lat, lng: REPORT.lng, locationLabel: REPORT.locationLabel.replace(" (confirmed)",""),
    photoLabel: REPORT.photoLabel, seedType: REPORT.ai.type.key, video: REPORT.method==="video", minutesAgo: 0,
  });
  REPORT.step = 4;
  REPORT.lastId = c.id;
  render();
}

function reportStep4(){
  const c = KF.complaints.find(x=>x.id===REPORT.lastId);
  return `
    <div style="text-align:center;padding:10px 0;">
      <div class="stamp mint" style="margin:0 auto 16px;">FILED &<br/>ROUTED</div>
      <div class="section-title" style="justify-content:center;margin-top:0;">Complaint submitted</div>
      <div class="mono" style="font-size:18px;font-weight:700;color:var(--mint);">${c.id}</div>
      <p class="muted" style="max-width:440px;margin:14px auto 0;font-size:13.5px;">
        ${c.type.icon} <strong>${c.type.label}</strong> · ${severityBadgeText(c.severity)} severity, routed to
        <strong>${c.dept}</strong> — assigned to <strong>${c.incharge.name}</strong> in ${c.block}.
      </p>
      <div class="flex gap" style="justify-content:center;margin-top:22px;">
        <button class="btn btn-ghost" onclick="resetReport();render();">Report another</button>
        <button class="btn btn-teal" onclick="KF.state.citizenNav='mine';resetReport();render();">Track this complaint</button>
      </div>
    </div>`;
}
function severityBadgeText(s){ return s; }

/* ---------------- My complaints ---------------- */
function citizenMineView(){
  const mine = KF.complaints.filter(c=>c.citizen==="Ahmed Raza");
  if(!mine.length) return `<div class="empty">No complaints yet — report your first issue from the sidebar.</div>`;
  return `<div>${mine.map(citizenComplaintCard).join("")}</div>`;
}

function citizenComplaintCard(c){
  return `
  <div class="complaint-card" onclick="openComplaintDetail('${c.id}','citizen')">
    <div class="cc-top">
      <div>
        <div class="cc-id">${c.id}</div>
        <div class="cc-title">${c.type.icon} ${c.type.label} — ${c.locationLabel}</div>
      </div>
      <div style="text-align:right;">
        ${severityBadge(c.severity)}
        <div class="mono ${statusClass(c.status)}" style="font-size:12px;margin-top:6px;font-weight:700;">${c.status}</div>
      </div>
    </div>
    <div class="cc-meta">
      <span>🕐 ${timeAgo(c.updatedAt)}</span>
      <span>📍 ${c.block}</span>
      <span>🏢 ${c.dept}</span>
      ${c.upvotes>0?`<span>👥 ${c.upvotes} affected</span>`:""}
      ${c.status==="Completed" && c.verification==="pending" ? `<span class="badge b-medium">Awaiting your confirmation</span>`:""}
    </div>
  </div>`;
}

function openComplaintDetail(id, viewerRole){
  const c = KF.complaints.find(x=>x.id===id);
  openModal(complaintDetailHTML(c, viewerRole));
}

function complaintDetailHTML(c, viewerRole){
  const stageIdx = Math.min(KF.STATUS_FLOW.indexOf(c.status), 7);
  const lifecycleIdx = c.status==="Submitted"||c.status==="AI Verified" ? 1 :
    c.status==="Assigned" ? 3 :
    (c.status==="Under Inspection"||c.status==="Work Started"||c.status==="Under Construction") ? 4 :
    (c.status==="Completed") ? 4 : 5;
  return `
    <div class="modal-head">
      <div>
        <div class="cc-id">${c.id}</div>
        <div style="font-family:var(--font-display);font-weight:700;font-size:19px;margin-top:2px;">${c.type.icon} ${c.type.label}</div>
        <div class="muted" style="font-size:12.5px;margin-top:2px;">${c.locationLabel} · ${c.district}</div>
      </div>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      ${lifecycleStrip(lifecycleIdx)}
      <div class="grid grid-3" style="margin-bottom:16px;">
        <div class="card stat"><div class="label">Severity</div><div style="margin-top:8px;">${severityBadge(c.severity)}</div></div>
        <div class="card stat"><div class="label">AI Confidence</div><div class="value" style="font-size:20px;">${c.confidence}%</div></div>
        <div class="card stat"><div class="label">Status</div><div class="mono ${statusClass(c.status)}" style="font-weight:700;margin-top:8px;font-size:14px;">${c.status}</div></div>
      </div>

      <div class="grid grid-2" style="align-items:start;">
        <div>
          <div class="section-title" style="margin-top:0;">Routing</div>
          <div class="card" style="font-size:13px;">
            <div class="flex-between" style="padding:4px 0;"><span class="muted">District</span><span>${c.district}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">Town / UC</span><span>${c.uc}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">Block</span><span>${c.block}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">Department</span><span>${c.dept}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">Incharge</span><span>${c.incharge.name}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">Supervisor</span><span>${c.supervisor.name}</span></div>
          </div>
          <div class="section-title">Evidence</div>
          <div class="card" style="font-size:12.5px;">
            <div class="flex-between" style="padding:4px 0;"><span class="muted">📸 Before</span><span>${c.evidence.before||"—"}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">🚧 During</span><span>${c.evidence.during||"—"}</span></div>
            <div class="flex-between" style="padding:4px 0;"><span class="muted">✅ After</span><span>${c.evidence.after||"—"}</span></div>
          </div>
        </div>
        <div>
          <div class="section-title" style="margin-top:0;">Timeline</div>
          <div class="tl">
            ${c.timeline.map(t=>`
              <div class="tl-item done">
                <div class="tl-dot">●</div>
                <div class="tl-when">${fmtTime(t.at)}</div>
                <div class="tl-what">${t.what}</div>
                ${t.note?`<div class="tl-note">${t.note}</div>`:""}
              </div>`).join("")}
          </div>
        </div>
      </div>

      ${viewerRole==="citizen" ? citizenActionBlock(c) : ""}
    </div>`;
}

function citizenActionBlock(c){
  if(c.status==="Completed" && c.verification==="pending"){
    return `
      <div class="hr"></div>
      <div class="section-title" style="margin-top:0;">Is this resolved?</div>
      <p class="muted" style="font-size:13px;">The incharge marked this complaint complete. Please confirm from the field.</p>
      <div class="flex gap">
        <button class="btn btn-teal" onclick="verifyComplaint('${c.id}',true)">✅ Yes, solved</button>
        <button class="btn btn-danger" onclick="verifyComplaint('${c.id}',false)">❌ No, still exists</button>
      </div>`;
  }
  if(c.status==="Closed"){
    return `<div class="hr"></div><p class="muted" style="font-size:13px;">✅ Closed — confirmed resolved by citizen.</p>`;
  }
  return "";
}

function verifyComplaint(id, solved){
  const c = KF.complaints.find(x=>x.id===id);
  if(solved){
    c.verification = "confirmed";
    advanceStatus(c, "Closed", "Citizen confirmed the issue is resolved");
    toast(`${c.id} closed — thanks for verifying!`);
  } else {
    c.verification = "rejected";
    c.escalated = true;
    advanceStatus(c, "Reopened", "Citizen reports the issue still exists — reopened & escalated");
    toast(`${c.id} reopened and escalated to the supervisor`);
  }
  closeModal(); render();
}

/* ---------------- Public map ---------------- */
function citizenMapView(){
  window.__afterRenderHook = ()=> mountPublicMap();
  const statusColor = { "Submitted":"#E6553F","AI Verified":"#E6553F","Assigned":"#E8A33D","Under Inspection":"#7FB9E8",
    "Work Started":"#9C8CE0","Under Construction":"#9C8CE0","Completed":"#6FCF97","Closed":"#5E7A85",
    "Escalated":"#E6553F","Reopened":"#E6553F" };
  return `
    ${locationSearchBox('public')}
    <div class="map-box"><div id="publicMap"></div></div>
    <div class="flex gap wrap" style="margin-top:14px;">
      ${Object.entries({Pending:"#E6553F",Assigned:"#E8A33D",Inspection:"#7FB9E8",Progress:"#9C8CE0",Resolved:"#6FCF97"})
        .map(([k,v])=>`<span class="chip"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${v};margin-right:6px;"></span>${k}</span>`).join("")}
    </div>
    <div class="section-title">Recent reports nearby</div>
    <div>${KF.complaints.slice(0,8).map(citizenComplaintCard).join("")}</div>
  `;
}
function mountPublicMap(){
  const el = document.getElementById("publicMap");
  if(!el || !window.L) return;
  const map = L.map("publicMap").setView([24.89,67.06], 11.3);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap'}).addTo(map);
  const colorFor = c => ({ "Submitted":"#E6553F","AI Verified":"#E6553F","Assigned":"#E8A33D","Under Inspection":"#7FB9E8",
    "Work Started":"#9C8CE0","Under Construction":"#9C8CE0","Completed":"#6FCF97","Closed":"#5E7A85",
    "Escalated":"#E6553F","Reopened":"#E6553F" }[c.status] || "#E8A33D");
  KF.complaints.forEach(c=>{
    const m = L.circleMarker([c.lat,c.lng],{radius:8,color:colorFor(c),fillColor:colorFor(c),fillOpacity:.85,weight:2}).addTo(map);
    m.bindPopup(`<strong>${c.type.icon} ${c.type.label}</strong><br>${c.locationLabel}<br><span style="color:${colorFor(c)}">${c.status}</span>`);
    m.on("click", ()=> openComplaintDetail(c.id,"citizen"));
  });
  KF._publicMap = map;
  setTimeout(()=>map.invalidateSize(), 60);
}

/* ---------------- Location search (used by both maps) ---------------- */
function locationSearchBox(target){
  const inputId = target==='pick' ? 'pickSearchInput' : 'publicSearchInput';
  const resultsId = target==='pick' ? 'pickSearchResults' : 'publicSearchResults';
  return `
  <div class="map-search-wrap">
    <div class="map-search">
      <input type="search" id="${inputId}" placeholder="🔎 Search a location in Karachi — e.g. Gulshan-e-Iqbal, Saddar…"
        onkeydown="if(event.key==='Enter'){event.preventDefault();searchLocation('${target}');}" />
      <button class="btn btn-sm" onclick="searchLocation('${target}')">Search</button>
    </div>
    <div class="map-search-results" id="${resultsId}"></div>
  </div>`;
}

let __searchSeq = 0;
async function searchLocation(target){
  const inputId = target==='pick' ? 'pickSearchInput' : 'publicSearchInput';
  const resultsId = target==='pick' ? 'pickSearchResults' : 'publicSearchResults';
  const inputEl = document.getElementById(inputId);
  const resultsEl = document.getElementById(resultsId);
  const q = inputEl ? inputEl.value.trim() : "";
  if(!q || !resultsEl) return;
  const mySeq = ++__searchSeq;
  resultsEl.innerHTML = `<div class="search-loading">Searching…</div>`;
  try{
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=pk`
      + `&viewbox=66.55,25.25,67.55,24.65&bounded=1&q=${encodeURIComponent(q + ", Karachi")}`;
    const res = await fetch(url, { headers:{ "Accept-Language":"en" } });
    const data = await res.json();
    if(mySeq !== __searchSeq) return; // a newer search superseded this one
    if(!data || !data.length){
      resultsEl.innerHTML = `<div class="search-empty">Koi jaga nahi mili — koi doosra naam try karein.</div>`;
      return;
    }
    resultsEl.innerHTML = data.map(r=>{
      const label = (r.display_name||"").replace(/'/g,"&#39;");
      return `<div class="search-result-item" onclick="selectSearchResult('${target}', ${r.lat}, ${r.lon}, '${label}')">📍 ${r.display_name}</div>`;
    }).join("");
  }catch(err){
    if(mySeq !== __searchSeq) return;
    resultsEl.innerHTML = `<div class="search-empty">Search fail hui — internet connection check karein.</div>`;
  }
}

function selectSearchResult(target, lat, lng, label){
  lat = parseFloat(lat); lng = parseFloat(lng);
  const inputId = target==='pick' ? 'pickSearchInput' : 'publicSearchInput';
  const resultsId = target==='pick' ? 'pickSearchResults' : 'publicSearchResults';
  const inputEl = document.getElementById(inputId);
  const resultsEl = document.getElementById(resultsId);
  if(inputEl) inputEl.value = label;
  if(resultsEl) resultsEl.innerHTML = "";

  if(target==='pick'){
    const map = KF._pickMap, marker = KF._pickMarker;
    if(map) map.setView([lat,lng], 16);
    if(marker) marker.setLatLng([lat,lng]);
    REPORT.lat = lat; REPORT.lng = lng; REPORT.locationConfirmed = true;
    REPORT.locationLabel = nearestLabel(lat,lng);
    const labelEl = document.getElementById("pickLocLabel");
    const coordEl = document.getElementById("pickLocCoords");
    if(labelEl) labelEl.textContent = REPORT.locationLabel + " (confirmed)";
    if(coordEl) coordEl.textContent = lat.toFixed(4)+", "+lng.toFixed(4);
  } else {
    const map = KF._publicMap;
    if(map){
      map.setView([lat,lng], 15);
      if(KF._publicSearchMarker) map.removeLayer(KF._publicSearchMarker);
      KF._publicSearchMarker = L.marker([lat,lng]).addTo(map)
        .bindPopup(`📍 ${label}`).openPopup();
    }
  }
}

/* ---------------- Notifications ---------------- */
function citizenNotifView(){
  const list = KF.notifications.filter(n=>n.citizen==="Ahmed Raza");
  if(!list.length) return `<div class="empty">No notifications yet.</div>`;
  return `<div>${list.map(n=>`
    <div class="complaint-card" style="cursor:default;">
      <div class="cc-top">
        <div>
          <div class="cc-title" style="font-size:13.5px;">${n.title}</div>
          <div class="muted" style="font-size:12.5px;margin-top:3px;">${n.body||""}</div>
        </div>
        <div class="faint mono" style="font-size:11px;">${timeAgo(n.at)}</div>
      </div>
    </div>`).join("")}</div>`;
}
