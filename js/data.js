/* ============================================================
   KarachiFix — mock data layer (in-memory only, no storage APIs)
   ============================================================ */

const KF = {};

/* ---------- geo hierarchy ---------- */
KF.HIERARCHY = [
  { district:"Karachi East", town:"Gulshan Town", uc:"UC-5 Gulshan-e-Iqbal", block:"Block 13-D",
    lat:24.9176, lng:67.0971, dept:"Roads" },
  { district:"Karachi East", town:"Gulshan Town", uc:"UC-5 Gulshan-e-Iqbal", block:"Block 4-A",
    lat:24.9245, lng:67.0891, dept:"Water & Sewerage" },
  { district:"Karachi Central", town:"North Nazimabad Town", uc:"UC-3 North Nazimabad", block:"Block H",
    lat:24.9342, lng:67.0453, dept:"Solid Waste" },
  { district:"Karachi South", town:"Saddar Town", uc:"UC-2 Saddar", block:"Preedy Street",
    lat:24.8546, lng:67.0104, dept:"Roads" },
  { district:"Karachi South", town:"Clifton Town", uc:"UC-4 Clifton", block:"Block 2",
    lat:24.8138, lng:67.0299, dept:"Street Lighting" },
  { district:"Korangi", town:"Korangi Town", uc:"UC-6 Korangi", block:"Sector 33-A",
    lat:24.8465, lng:67.1345, dept:"Water & Sewerage" },
  { district:"Malir", town:"Malir Town", uc:"UC-7 Malir", block:"Model Colony",
    lat:24.8963, lng:67.2087, dept:"Roads" },
  { district:"Karachi East", town:"Gulistan-e-Jauhar Town", uc:"UC-9 Jauhar", block:"Block 15",
    lat:24.9180, lng:67.1300, dept:"Solid Waste" },
];

KF.DEPARTMENTS = ["Roads","Solid Waste","Water & Sewerage","Street Lighting","Parks & Horticulture"];

KF.ISSUE_TYPES = [
  { key:"pothole", label:"Pothole", icon:"🕳️", dept:"Roads" },
  { key:"garbage", label:"Garbage Pile-up", icon:"🗑️", dept:"Solid Waste" },
  { key:"water_leak", label:"Water Leakage", icon:"💧", dept:"Water & Sewerage" },
  { key:"manhole", label:"Open Manhole", icon:"⚠️", dept:"Water & Sewerage" },
  { key:"sewerage", label:"Sewerage Overflow", icon:"🌊", dept:"Water & Sewerage" },
  { key:"streetlight", label:"Broken Streetlight", icon:"💡", dept:"Street Lighting" },
];

/* ---------- users ---------- */
KF.USERS = {
  citizens: [
    { id:"C-001", name:"Ahmed Raza", area:"Gulshan-e-Iqbal" },
  ],
  incharges: [
    { id:"I-001", name:"Bilal Sheikh", dept:"Roads", block:"Block 13-D", uc:"UC-5 Gulshan-e-Iqbal" },
    { id:"I-002", name:"Farhan Ali", dept:"Water & Sewerage", block:"Block 4-A", uc:"UC-5 Gulshan-e-Iqbal" },
    { id:"I-003", name:"Zainab Qureshi", dept:"Solid Waste", block:"Block H", uc:"UC-3 North Nazimabad" },
    { id:"I-004", name:"Usman Tariq", dept:"Roads", block:"Preedy Street", uc:"UC-2 Saddar" },
    { id:"I-005", name:"Sana Malik", dept:"Street Lighting", block:"Block 2", uc:"UC-4 Clifton" },
    { id:"I-006", name:"Danish Iqbal", dept:"Water & Sewerage", block:"Sector 33-A", uc:"UC-6 Korangi" },
  ],
  supervisors: [
    { id:"S-001", name:"Nadia Hussain", uc:"UC-5 Gulshan-e-Iqbal" },
    { id:"S-002", name:"Imran Sheikh", uc:"UC-3 North Nazimabad" },
    { id:"S-003", name:"Ayesha Farooq", uc:"UC-2 Saddar" },
  ],
  admin: { id:"A-001", name:"City Admin" },
};

function pickIncharge(dept, block){
  return KF.USERS.incharges.find(i=>i.dept===dept && i.block===block) ||
         KF.USERS.incharges.find(i=>i.dept===dept) || KF.USERS.incharges[0];
}
function pickSupervisor(uc){
  return KF.USERS.supervisors.find(s=>s.uc===uc) || KF.USERS.supervisors[0];
}

/* ---------- status pipeline ---------- */
KF.STATUS_FLOW = ["Submitted","AI Verified","Assigned","Under Inspection","Work Started","Under Construction","Completed","Closed"];
KF.LIFECYCLE_STAGES = ["Report","AI Detect","Locate","Route","Resolve","Verify"];

/* ---------- ai simulation ---------- */
function simulateAI(seedType){
  const type = seedType ? KF.ISSUE_TYPES.find(t=>t.key===seedType) :
    KF.ISSUE_TYPES[Math.floor(Math.random()*KF.ISSUE_TYPES.length)];
  const confidence = Math.floor(82 + Math.random()*17); // 82-99
  const sizeRoll = Math.random();
  let severity = "Low";
  if(sizeRoll > .82) severity = "Critical";
  else if(sizeRoll > .58) severity = "High";
  else if(sizeRoll > .3) severity = "Medium";
  const integrityFlag = Math.random() < 0.08;
  return { type, confidence, severity, integrityFlag };
}

function resolveRouting(lat, lng, dept){
  // nearest hierarchy node (very rough distance, fine for a city-scale demo)
  let best = null, bestD = Infinity;
  KF.HIERARCHY.forEach(h=>{
    const d = Math.hypot(h.lat-lat, h.lng-lng);
    if(d < bestD){ bestD = d; best = h; }
  });
  const node = best || KF.HIERARCHY[0];
  const finalDept = dept || node.dept;
  const incharge = pickIncharge(finalDept, node.block);
  const supervisor = pickSupervisor(node.uc);
  return { ...node, dept:finalDept, incharge, supervisor };
}

function findDuplicates(lat,lng,typeKey,excludeId){
  return KF.complaints.filter(c=>{
    if(c.id===excludeId) return false;
    if(c.type.key!==typeKey) return false;
    const d = Math.hypot(c.lat-lat, c.lng-lng);
    return d < 0.004; // ~400m
  });
}

/* ---------- id / time helpers ---------- */
let seq = 118;
function nextId(){ seq++; return "KF-"+String(seq).padStart(6,"0"); }
function timeAgo(ts){
  const s = Math.floor((Date.now()-ts)/1000);
  if(s<60) return s+"s ago";
  const m = Math.floor(s/60); if(m<60) return m+"m ago";
  const h = Math.floor(m/60); if(h<24) return h+"h ago";
  const d = Math.floor(h/24); return d+"d ago";
}
function fmtTime(ts){
  return new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
}

/* ---------- create a complaint (used by seed + citizen flow) ---------- */
function createComplaint({ citizen, lat, lng, locationLabel, photoLabel, seedType, video=false, minutesAgo=0 }){
  const ai = simulateAI(seedType);
  const route = resolveRouting(lat, lng, ai.type.dept);
  const createdAt = Date.now() - minutesAgo*60000;
  const dupes = findDuplicates(lat,lng,ai.type.key,null);

  const complaint = {
    id: nextId(),
    citizen, lat, lng, locationLabel,
    photoLabel, video,
    type: ai.type, confidence: ai.confidence, severity: ai.severity, integrityFlag: ai.integrityFlag,
    district: route.district, town: route.town, uc: route.uc, block: route.block,
    dept: route.dept, incharge: route.incharge, supervisor: route.supervisor,
    status: "Assigned",
    createdAt, updatedAt: createdAt,
    upvotes: dupes.length ? dupes.length + Math.floor(Math.random()*4) : Math.floor(Math.random()*3),
    linkedIssue: dupes.length ? dupes[0].id : null,
    evidence: { before: photoLabel, during: null, after: null },
    verification: null,
    escalated: false,
    timeline: [
      { at:createdAt, what:"Reported by citizen", note:`${ai.type.icon} ${ai.type.label} photo submitted`, done:true },
      { at:createdAt, what:"AI Verified", note:`${ai.type.label} — ${ai.confidence}% confidence, ${ai.severity} severity`, done:true },
      { at:createdAt, what:"Assigned", note:`Routed to ${route.dept} · ${route.incharge.name}`, done:true },
    ],
  };
  KF.complaints.unshift(complaint);
  return complaint;
}

function advanceStatus(c, status, note){
  c.status = status;
  c.updatedAt = Date.now();
  c.timeline.push({ at:c.updatedAt, what:status, note: note||"", done:true });
  KF.notify(c.citizen, `${c.id} — ${status}`, note);
}

KF.notifications = [];
KF.notify = function(citizen, title, body){
  KF.notifications.unshift({ id:Date.now()+Math.random(), citizen, title, body, at:Date.now(), read:false });
};

/* ---------- seed complaints ---------- */
KF.complaints = [];
(function seed(){
  const seeds = [
    { lat:24.9176, lng:67.0971, loc:"Block 13-D, Gulshan-e-Iqbal", type:"pothole", min:12, citizen:"Ahmed Raza" },
    { lat:24.9179, lng:67.0965, loc:"Block 13-D, Gulshan-e-Iqbal", type:"pothole", min:40, citizen:"Sara Khan" },
    { lat:24.9245, lng:67.0891, loc:"Block 4-A, Gulshan-e-Iqbal", type:"water_leak", min:130, citizen:"Hamza Ali" },
    { lat:24.9342, lng:67.0453, loc:"Block H, North Nazimabad", type:"garbage", min:200, citizen:"Fatima Noor" },
    { lat:24.9346, lng:67.0459, loc:"Block H, North Nazimabad", type:"garbage", min:610, citizen:"Kamran Shah" },
    { lat:24.8546, lng:67.0104, loc:"Preedy Street, Saddar", type:"manhole", min:960, citizen:"Zoya Baig" },
    { lat:24.8138, lng:67.0299, loc:"Block 2, Clifton", type:"streetlight", min:1500, citizen:"Bilal Yousuf" },
    { lat:24.8465, lng:67.1345, loc:"Sector 33-A, Korangi", type:"sewerage", min:2100, citizen:"Mahnoor Ejaz" },
    { lat:24.9180, lng:67.1300, loc:"Block 15, Gulistan-e-Jauhar", type:"pothole", min:2900, citizen:"Ali Raza" },
  ];
  seeds.forEach(s=>{
    const c = createComplaint({
      citizen:s.citizen, lat:s.lat, lng:s.lng, locationLabel:s.loc,
      photoLabel:"citizen_upload.jpg", seedType:s.type, minutesAgo:s.min
    });
  });
  // hand-place a spread of statuses so dashboards look alive
  const [c0,c1,c2,c3,c4,c5,c6,c7,c8] = KF.complaints.slice().reverse();
  advanceStatus(c1,"Under Inspection","Field team dispatched");
  advanceStatus(c2,"Work Started","Water Board crew on site");
  advanceStatus(c3,"Under Inspection","");
  advanceStatus(c4,"Completed","Lifted 2.4 tons of waste"); c4.evidence.during="progress_1.jpg"; c4.evidence.after="after_clean.jpg";
  c4.verification="pending";
  advanceStatus(c5,"Escalated","No action for 5+ days"); c5.escalated=true;
  advanceStatus(c6,"Work Started","");
  advanceStatus(c7,"Closed","Citizen confirmed resolution"); c7.verification="confirmed";
  c7.evidence.during="progress_2.jpg"; c7.evidence.after="after_2.jpg";
  advanceStatus(c8,"Completed",""); c8.evidence.after="after_pothole.jpg"; c8.verification="pending";
})();
