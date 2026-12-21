import {inspectProfessionalBookings} from './pms-professional-queries.js?v=20261031-professional';
import {scenarioCashflow} from "./scenario-cashflow.js?v=20261028-rc213";
import {illustrativeCityReference,referenceCity} from './city-reference.js?v=20261026-rc199';
import "./data-provenance.js?v=20261023-rc191";
import {portfolioBasis} from './portfolio-basis.js?v=20261020-rc161';
import './dashboard-workspace-layout.js?v=20261020-rc161';
import {installBookingImporter} from './booking-import-dialog.js?v=20261023-rc191';
import {bookingImportContext} from './booking-import.js?v=20261023-rc191';
import {bookingIdentityHTML} from './booking-export.js?v=20261023-rc191';
import {installBookingTools} from './booking-tools.js?v=20261023-rc191';
import {pmsStartGuideHTML} from './pms-start-guide.js?v=20261019-rc154';
import {managePMSChartLayout} from './pms-chart-layout.js?v=20261015-rc138';
import {buildReportContext,reportCatalogue} from './report-provenance.js?v=20261023-rc191';
import {ownedPMSReport,pmsReviewHTML,demoPMSReviewHTML} from './pms-review.js?v=20261023-rc191';
import {showPropertyPerformance} from './property-performance-dialog.js?v=20261023-rc191';
import {canExportPMSReport,buildPMSOperationalReport,renderPMSOperationalPDF} from './pms-operational-report.js?v=20261023-rc191';
import {propertyFinancialGuidanceHTML} from './property-financial-guidance.js?v=20261012-rc110';
import {saveLinkedProperty,saveUnlinkedProperty} from './property-analysis-link.js?v=20261012-rc106';
import { readInvestmentAssumptions, investmentAssumptionsHTML, requiredAnnualRevenue } from "./investment-assumptions.js?v=20261009-rc91";
import {bookingOperations,operationSelection} from './pms-booking-operations.js?v=20261005-rc24';
import {dailyChecklist,checklistDay} from './pms-daily-checklist.js?v=20261006-rc29';
import {buildPMSDailyPlan} from './pms-daily-plan.js?v=20261006-rc36';
import {createEmailVerification} from "./pms-email-verification.js?v=20261004-rc17";
import {taskTrackingHTML,taskProgressBadge} from "./pms-task-tracking.js?v=20261004-rc16";
import {visiblePMSTasks} from "./pms-tasks.js?v=20261004-rc15";
import {createPMSApiClient} from "./pms-api-client.js?v=launch1";
import { evaluateAvailability, isKnownBookingStatus, canAdvanceBooking, createBookingOperationGuard } from "./pms-availability.js?v=20261004-rc12";
import { stayNights, bookingNights as calendarBookingNights, nightsInMonth, weekendStayNights, calendarDayDifference } from "./pms-calendar.js?v=20261004-rc11";
import { financialNumber, summarizeInvestments, interpretPortfolio, highestScenarioROI, targetEquity, scenarioCreatedTime } from "./portfolio-kpi.js?v=20261009-rc76";
import { resolveAccountPlan } from "./account-plan.js?v=20261015-rc128";
import { renovationRecoveryHTML, renovationRecovery } from "./renovation-payback.js?v=20261012-rc110";
// ===============================================
// RENDIMENTOBB – DASHBOARD ENGINE 4.0
// Safe Data Handling + Capital Stats + Date Display
// ===============================================
import { app } from "./firebase-init.js?v=20261016-rc140";

// 🔥 FIRESTORE
import {
getFirestore,
collection,
query,
where,
getDocs,
getDocsFromServer,
getDocFromServer,
getDoc,
orderBy,
deleteDoc,
doc,
addDoc,
updateDoc,
writeBatch,
runTransaction,
serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const cityImages = {
  napoli: "/img/napoli-dashboard.jpg",
  roma: "/img/roma-dashboard.jpg",
  milano: "/img/milano-dashboard.jpg",
  firenze: "/img/firenze-dashboard.jpg"
};

// 🔥 AUTH (CORRETTO)
import {
getAuth,
sendEmailVerification,
reload,
onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

// ================= TRANSLATION HELPER =================

window.t = function(it,en){
  if(!window.RB_LANG) return it;
  return window.RB_LANG.current === "en" ? en : it;
};

const db = getFirestore(app);
const auth = getAuth(app);

const setBookingToggleState = isOpen => {
  const toggle = document.getElementById("toggle-booking-form");
  if(!toggle) return;

  const italianLabel = isOpen ? "← Prenotazioni" : "➕ Nuova Prenotazione";
  const englishLabel = isOpen ? "← Bookings" : "➕ New Booking";

  toggle.dataset.it = italianLabel;
  toggle.dataset.en = englishLabel;
  toggle.textContent = t(italianLabel, englishLabel);
  toggle.setAttribute("aria-expanded", String(isOpen));
};

// On mobile the form is inline above the saved cards, inside a scrolling modal.
// Reveal it after layout so taps from cards and operational tasks are visible.
function revealBookingForm(form){
  if(!form || !window.matchMedia("(max-width: 720px)").matches) return;
  window.requestAnimationFrame(() => {
    if(form.style.display === "none") return;
    form.scrollIntoView({ behavior: "instant", block: "start", inline: "nearest" });
  });
}

// =====================================
// PRODUCTION LOGGING
// =====================================

const IS_DEVELOPMENT =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const dashboardDebug = (...args) => {
  if (IS_DEVELOPMENT) {
    (void 0);
  }
};

const dashboardError = (message, error) => {
  (void 0);

  if (IS_DEVELOPMENT && error) {
    (void 0);
  }
};

const escapeDashboardHTML = value =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

// =====================================
// 🔐 DASHBOARD ACCESS MANAGER
// =====================================

function getDashboardAccess(){

  const access =
    window.getUserAccess?.() || {};

  const plan =
    String(window.currentPlan || "")
    .toLowerCase();

  return{

    plan,

    isDemo:
      !!window.isDemoDashboard,

    isGuest:
      !window.currentUser,

    isFree:
      access.isFree ||
      plan === "free",

    isInvestor:
      access.isInvestor ||
      plan === "investor",

isPro:

  access.isPro ||

  access.isAdmin ||

  plan === "pro" ||

  plan === "pro_yearly",

    isAdmin:
      access.isAdmin || false,

    canViewProfit:
  window.isDemoDashboard ||
  access.isInvestor ||
  access.isPro ||
  access.isAdmin,

    canUsePMS:
      window.isDemoDashboard ||
      access.isInvestor ||
      access.isPro ||
      access.isAdmin,

    canExportPDF:
      window.isDemoDashboard ||
      access.isPro ||
      access.isAdmin,

    canDelete:
  window.isDemoDashboard ||
  access.isInvestor ||
  access.isPro ||
  access.isAdmin,

    canUseAI:
  window.isDemoDashboard ||
  access.isInvestor ||
  access.isPro ||
  access.isAdmin,

  canViewDashboard:
  window.isDemoDashboard ||
  access.isInvestor ||
  access.isPro ||
  access.isAdmin,

canViewHistory:
  window.isDemoDashboard ||
  access.isInvestor ||
  access.isPro ||
  access.isAdmin,  

  };

}

function isPro(){

  return getDashboardAccess().isPro;

}

function isDemo(){

  return getDashboardAccess().isDemo;

}

function isInvestor(){

  return getDashboardAccess().isInvestor;

}

function isFree(){

  return getDashboardAccess().isFree;

}

function canUsePMS(){

  return getDashboardAccess().canUsePMS;

}

function canExportPDF(){

  return getDashboardAccess().canExportPDF;

}

function canDelete(){

  return getDashboardAccess().canDelete;

}

function canUseAI(){

  return getDashboardAccess().canUseAI;

}

function canViewProfit(){

  return getDashboardAccess().canViewProfit;

}

function canViewDashboard(){

  return getDashboardAccess().canViewDashboard;

}

function canViewHistory(){

  return getDashboardAccess().canViewHistory;

}

window.proOverlayShown = false;
function closeAllOverlays(){
  document.getElementById("guest-popup")?.remove();
  document.getElementById("pro-overlay")?.remove();
  document.getElementById("investor-banner")?.remove();
  document.getElementById("investor-overlay")?.remove(); // 🔥 FIX
}

// 🔥 POPUP PLAN CONTROL (NUOVO - PRECISO)
// Upgrade prompts are opened by an explicit action, never on demo entry.
function triggerPlanPopup(){ return; }
// ================= CHART DATA =================

let roiValues = [];
let labels = [];
let roiChartInstance = null;

function safeCity(city){
  if(!city || city === "undefined") return "italy";
  return city;
}

// ================= LOCK FREE USER =================

function lockFreeUser(){

  const dashboardAccess =
getDashboardAccess();


if(!dashboardAccess.plan){
  dashboardDebug(
    "Plan non pronto → skip lock"
  );
  return;
}

const pro =
dashboardAccess.isPro;

const isInvestor =
dashboardAccess.isInvestor;

  // ================= PRO =================
  if(pro){
   
    document.querySelectorAll(".pro-blur").forEach(el=>{
      el.style.filter = "none";
      el.style.pointerEvents = "auto";
      el.style.opacity = "1";
    });

    return;
  }

  // ================= INVESTOR =================
  if(isInvestor){
    
    return; // 🔥 NON trattarlo come free
  }

  // ================= FREE =================
 

  const elementsToLock = [
  "roi-target-calculator",
  "revenue-simulator"
];

  elementsToLock.forEach(id=>{
    const el = document.getElementById(id);

    if(el){
      el.style.filter = "none";
      el.classList.add("rb-locked");
      el.style.opacity = "1";
    }
  });

}

// ================= UTIL =================

function formatCurrency(value){
if(financialNumber(value) === null) return "--";

return new Intl.NumberFormat(
window.currentLang === "it" ? "it-IT" : "en-US",
{ style:"currency", currency:"EUR"}
).format(value || 0);

}

function formatPercent(value){
  if(financialNumber(value) === null) return "--";
  return new Intl.NumberFormat(
    window.currentLang === "it" ? "it-IT" : "en-US",
    { maximumFractionDigits: 1 }
  ).format(Number(value || 0)) + "%";
}

function formatYears(value){
  const years = Number(value || 0);
  return new Intl.NumberFormat(window.currentLang === "it" ? "it-IT" : "en-GB", {maximumFractionDigits:1}).format(years) + " " + t(
    years === 1 ? "anno" : "anni",
    years === 1 ? "year" : "years"
  );
}

// Calendar days in the PMS must follow the host's local timezone.
// UTC ISO timestamps remain appropriate for audit fields such as createdAt.
function getLocalISODate(date = new Date()){
  const localDate = date instanceof Date ? date : new Date(date);

  if(Number.isNaN(localDate.getTime())) return "";

  return [
    localDate.getFullYear(),
    String(localDate.getMonth() + 1).padStart(2, "0"),
    String(localDate.getDate()).padStart(2, "0")
  ].join("-");
}

function formatDate(timestamp){

if(!timestamp) return "-";

// 🔥 SUPPORTA ENTRAMBI I CASI
const date = timestamp.seconds
? new Date(timestamp.seconds * 1000)
: new Date(timestamp);

return date.toLocaleDateString(
window.currentLang === "it" ? "it-IT" : "en-US"
);

}

function getBookingNightsInMonth(checkin, checkout, referenceDate = new Date()){
  return nightsInMonth(checkin, checkout, referenceDate);
}

function getBookingRevenueInMonth(booking, referenceDate = new Date()){
  const occupiedNights = getBookingNightsInMonth(booking?.checkin, booking?.checkout, referenceDate);
  const totalNights = calendarBookingNights(booking);
  if(!occupiedNights || !totalNights) return 0;
  return Number(booking.totalAmount || 0) * occupiedNights / totalNights;
}

function isCancelledBooking(booking){
  return String(booking?.status || "").toLowerCase() === "cancelled";
}

function isPendingBooking(booking){
  return String(booking?.status || "").toLowerCase() === "pending";
}

function isConfirmedBooking(booking){
  return !isCancelledBooking(booking) && !isPendingBooking(booking);
}

// Every availability decision reads the server; local lists are display data only.
const runBookingOperation = createBookingOperationGuard();
const rawMutatePMS = createPMSApiClient({getUser:()=>window.currentUser,storage:(()=>{try{return window.sessionStorage;}catch{return null;}})()});

const mutatePMS = async (...args)=>{
  const restriction=pmsWriteRestriction();
  if(restriction) failBookingOperation(restriction);
  const result=await rawMutatePMS(args[0],{...args[1],notificationLang:window.RB_LANG?.current==="en"?"en":"it"});
  if(result.taskEmailEventIds?.length && window.rbNotificationPreferences?.pmsTaskEmail===true){
    try{
      await reload(window.currentUser);
      const token=await window.currentUser.getIdToken(true);
      const response=await fetch("/api/work-email",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({action:"task_updates",bookingId:result.bookingId,eventIds:result.taskEmailEventIds,lang:window.RB_LANG?.current==="en"?"en":"it"})});
      const payload=await response.json();
      if(!response.ok || !payload.success) throw Error(payload.error || "email_failed");
    }catch(error){
      dashboardError("Task email failed",error);
      renderPMSPortalAlerts(window.rbPMSData || {});
      alert(error.message==="verified_email_required" ? t("Modifica salvata. Verifica il tuo indirizzo email dal Centro avvisi host: premi Invia email di verifica, apri il link ricevuto e premi Ho verificato: aggiorna. Poi esegui una nuova presa in carico.", "Change saved. Verify your email in the Host alert centre: send the verification email, open the received link and select I have verified: refresh. Then claim a new task.") : result.taskNotificationsQueued>0 ? t("Modifica salvata. La notifica resta registrata per il recupero automatico del server; con la configurazione attuale il controllo è giornaliero.", "Change saved. The notification is recorded for automatic server recovery; the current schedule checks daily.") : t("Modifica salvata. Invio email attività non riuscito. Codice: ", "Change saved. Task email failed. Code: ")+error.message);
    }
  }
  return result;
};
function renderBookingTaskTracking(booking=window.currentSelectedBooking){
  window.rbBookingTools?.renderIdentity(booking);
  const container=document.getElementById("booking-task-tracking");
  if(!container)return;
  container.style.display=booking?"block":"none";
  container.innerHTML=booking?taskTrackingHTML(booking,t,window.RB_LANG?.current || "it"):"";
}

function bookingOperationError(error){
  const messages = {
    "booking/demo_readonly": ["Modalità dimostrativa: questa anteprima non salva prenotazioni nell’account. Apri la Live Demo PMS per provare modifiche temporanee con dati fittizi. La gestione persistente richiede Investor o Pro; i PDF sono Pro.", "Demonstration mode: this preview does not save account bookings. Open the PMS Live Demo to try temporary changes with fictional data. Persistent management requires Investor or Pro; PDFs require Pro."],
    "booking/server_unavailable": ["Servizio PMS temporaneamente non disponibile. Riprova con gli stessi dati; se il problema persiste contatta il supporto.", "PMS service temporarily unavailable. Retry with the same data; contact support if the problem persists."],
    "booking/pending_state_invalid": ["Il registro locale delle richieste PMS non è leggibile. Nessuna nuova richiesta inviata. Verifica le prenotazioni già presenti e contatta il supporto prima di riprovare; non cancellare i dati del browser.", "The local PMS request register cannot be read. No new request was sent. Check existing bookings and contact support before retrying; do not clear browser data."],
    "booking/write_uncertain": ["Esito non verificabile per un errore di connessione. Riprova con gli stessi dati: la richiesta mantiene il suo identificativo per evitare duplicati.", "Outcome cannot be verified due to a connection error. Retry with the same data: the request keeps its identifier to avoid duplicates."],
    "booking/task_resolved": ["Attività già risolta. Aggiorna le prenotazioni.", "Task already resolved. Refresh bookings."],
    "booking/stale_task": ["I dati dell’attività sono cambiati. Aggiorna le prenotazioni.", "Task details changed. Refresh bookings."],
    "booking/stale_version": ["La prenotazione è stata modificata altrove. Riapri il dettaglio prima di salvare.", "The booking was changed elsewhere. Reopen its details before saving."],
    "booking/plan_required": ["Questa operazione PMS richiede un piano Investor o Pro attivo.", "This PMS operation requires an active Investor or Pro plan."],
    "booking/unauthorized": ["Sessione non valida. Accedi nuovamente.", "Invalid session. Sign in again."],
    "booking/invalid_payload": ["Verifica i dati della prenotazione prima di salvare.", "Check booking data before saving."],
    "booking/too_many_requests": ["Troppe operazioni ravvicinate. Attendi un minuto e riprova.", "Too many operations. Wait a minute and try again."],
    "booking/property_has_bookings": ["Questa proprietà ha prenotazioni nello storico. Non può essere eliminata lasciando prenotazioni scollegate.", "This property has booking history. It cannot be deleted leaving orphaned bookings."],
    "booking/conflict": ["Date non disponibili: esiste già una prenotazione sovrapposta per questa proprietà.", "Dates unavailable: an overlapping booking already exists for this property."],
    "booking/invalid_existing_dates": ["Verifica le date delle prenotazioni esistenti di questa proprietà prima di confermare disponibilità.", "Check existing booking dates for this property before confirming availability."],
    "booking/invalid_dates": ["Il check-out deve essere successivo al check-in e le date devono essere valide.", "Check-out must be after check-in and dates must be valid."],
    "booking/invalid_status": ["Stato della prenotazione non valido.", "Invalid booking status."],
    "booking/stale_status": ["Lo stato è cambiato. Aggiorna le prenotazioni prima di procedere.", "The status has changed. Refresh bookings before continuing."],
    "booking/not_found": ["Prenotazione o proprietà non più disponibile. Aggiorna la pagina.", "Booking or property is no longer available. Refresh the page."]
  };
  const message = messages[error?.code] || ["Impossibile verificare o salvare i dati sul server. Controlla la connessione e riprova.", "Unable to verify or save data on the server. Check your connection and try again."];
  alert(t(...message));
}

function failBookingOperation(code){
  const error = new Error(code);
  error.code = `booking/${code}`;
  throw error;
}

async function readFreshBooking(id){
  if(!window.currentUser || !id) failBookingOperation("not_found");
  const snapshot = await getDocFromServer(doc(db, "bookings", id));
  if(!snapshot.exists() || snapshot.data().uid !== window.currentUser.uid) failBookingOperation("not_found");
  return {...snapshot.data(), id:snapshot.id};
}

async function verifyBookingAvailability(candidate, editingBookingId = null){
  const property = await getDocFromServer(doc(db, "properties", candidate.propertyId));
  if(!property.exists() || property.data().uid !== window.currentUser?.uid) failBookingOperation("not_found");
  if(editingBookingId) await readFreshBooking(editingBookingId);
  const snapshot = await getDocsFromServer(query(
    collection(db, "bookings"),
    where("uid", "==", window.currentUser.uid),
    where("propertyId", "==", candidate.propertyId)
  ));
  const decision = evaluateAvailability(candidate, snapshot.docs.map(item => ({...item.data(), id:item.id})), editingBookingId);
  if(!decision.available) failBookingOperation(decision.reason);
}

function currentBookingsScope(){
  return window.bookingsAllPropertiesView?(window.bookingsPropertyFilter||'all'):window.currentPropertyId;
}
async function refreshAfterBookingMutation(){
  // A refresh error must never imply a successful write should be repeated.
  window.rbPMSMemory = null;
  try{
    await loadPMSStats();
    await loadProperties();
    await loadBookings(currentBookingsScope());
  }catch(error){
    dashboardError("Booking updated but dashboard refresh failed", error);
    alert(t("Modifica salvata. Aggiorna la pagina per vedere i dati aggiornati.", "Change saved. Refresh the page to see updated data."));
  }
}

// ================= INVESTMENT SCORE =================

function calculateInvestmentScore(avgROI, analyses){
  return summarizeInvestments(analyses || []).score;
}

// ===============================
// ROI CHART
// ===============================

function renderChart(){

const container = document.getElementById("roi-chart-container");
if(!container) return;

container.innerHTML = '<canvas id="roiChart"></canvas>';

const canvas = document.getElementById("roiChart");
canvas.height = 300;  
const ctx = canvas.getContext("2d");

if(roiChartInstance){
roiChartInstance.destroy();
roiChartInstance = null;
}

const avgROI =
summarizeInvestments(roiValues.map(roi => ({roi}))).averageROI;

const avgLine =
new Array(roiValues.length).fill(avgROI);

const gradient = ctx.createLinearGradient(0,0,0,400);
gradient.addColorStop(0,"rgba(16,185,129,0.35)");
gradient.addColorStop(1,"rgba(16,185,129,0.05)");

roiChartInstance = new Chart(ctx,{

type:"line",

data:{
labels:labels,

datasets:[

{
label: t("ROI %","ROI %"),
data:roiValues,
borderColor:"#10b981",
borderWidth:4,  
backgroundColor:gradient,
pointBackgroundColor:"#10b981",
pointBorderColor:"#fff",
pointBorderWidth:2,  
pointRadius:7,
pointHoverRadius:10,
pointBorderWidth:3,
tension:0.45,
fill:true
},

{
label: t("ROI medio","Average ROI"),
data:avgLine,
borderColor:"#94a3b8",
borderDash:[6,6],
pointRadius:0
}

]

},

options:{

responsive:true,
maintainAspectRatio:false,

plugins:{
legend:{display:false},

tooltip:{
backgroundColor:"#0f172a",
padding:14,
cornerRadius:14,

titleFont:{
size:14,
weight:"700"
},

bodyFont:{
size:13
},

callbacks:{
label:(ctx)=> "ROI: " + formatPercent(ctx.raw)
}
}

},

scales:{

y:{
ticks:{
callback:(v)=> v + " %"
}
},

x:{
grid:{
display:false
}
}

}

}

});

}

// ===============================
// CITY ROI CHART
// ===============================

function renderCityROIChart(analyses){

const container = document.getElementById("city-roi-chart");
if(!container) return;

if(!analyses || analyses.length === 0){
container.innerHTML="";
return;
}

/* conta investimenti per città */

const cityCount = {};

analyses.forEach(a=>{

const city = a.city || "italy";

if(!cityCount[city]){
cityCount[city] = 0;
}

cityCount[city]++;

});

const labels = Object.keys(cityCount);
const values = Object.values(cityCount);

/* ricrea canvas */

// renderCityDistribution
container.innerHTML = '<canvas id="cityDistributionChart"></canvas>';

const ctx = document.getElementById("cityDistributionChart").getContext("2d");

new Chart(ctx,{

type:"doughnut",

data:{
labels:labels,
datasets:[{
data:values,
backgroundColor:[
"#10b981",
"#3b82f6",
"#f59e0b",
"#6366f1",
"#ef4444"
],
borderWidth:0
}]
},

options:{
responsive:true,
plugins:{
legend:{position:"bottom"}
},
cutout:"65%"
}

});

}
// ================= LOAD DASHBOARD =================

async function loadDashboard({languageOnly = false} = {}){

  if(
    window.__dashboardLoaded &&
    !window.__forceReload && !languageOnly
  ){
    dashboardDebug(
      "Dashboard già inizializzata → skip"
    );
    return;
  }

  window.__dashboardLoaded = true;
  window.__forceReload = false;
  window.rbConfirmedPortfolio = null;
  const portfolioOwnerUid = window.currentUser?.uid;

  if(!languageOnly) closeAllOverlays();

  roiValues = [];
  labels = [];

  // =====================================
  // ⏳ WAIT PLAN
  // =====================================

  if(!window.currentPlan){

    dashboardDebug(
      "⏳ Plan non pronto → retry"
    );

    setTimeout(
      loadDashboard,
      200
    );

    return;
  }

  // =====================================
  // 🧪 GUEST DEMO MODE
  // =====================================

  if(!window.currentUser){

    
    window.dispatchEvent(new Event('rb_pms_context_changed'));

    
    window.currentUser = {

      uid:"demo-user",

      email:"demo@rendimentobb.com"

    };

    window.isDemoData = true;
    window.isDemoDashboard = true;

  }

  renderHeader();

// =====================================
// 🎯 DEMO DASHBOARD MODE
// =====================================

function useDemoDashboard(){

  return (
    isDemo() ||
    isFree()
  );

}

  // =====================================
  // 🔥 FIRESTORE / DEMO
  // =====================================

  let querySnapshot = {

    docs: [],
    size: 0,
    empty: true

  };

if(

    canUseFirestorePMS() &&

    window.currentUser?.uid &&

    window.currentUser.uid !== "demo-user"

){

    
    const q = query(

      collection(
        db,
        "analyses"
      ),

      where(
        "uid",
        "==",
        window.currentUser.uid
      ),

      orderBy(
        "createdAt",
        "desc"
      )

    );

    const ownerKey = `${window.currentUser.uid}:${window.currentPlan}`;
    if(languageOnly && window.__rbDashboardSnapshot?.ownerKey === ownerKey){
      querySnapshot = window.__rbDashboardSnapshot.snapshot;
    }else{
      querySnapshot = await getDocs(q);
      window.__rbDashboardSnapshot = {ownerKey, snapshot:querySnapshot};
    }

}else{

   
}

  dashboardDebug(
    "Dashboard analyses loaded",
    querySnapshot.size
  );

  const list =
    document.getElementById(
      "analysis-list"
    );

  if(!list){

    dashboardError(
      "analysis-list NON trovato"
    );

    return;
  }

 // ================= CREA ANALYSES =================

const analyses = querySnapshot.docs.map(doc => {

  const data = doc.data();
  const assumptions = readInvestmentAssumptions(data.assumptions);

  const realCity =
    data.realCity ||
    data.userCity ||
    data.city ||
    "roma";

  const marketCity =
    data.marketCity ||
    data.city ||
    "napoli";

    dashboardDebug(
    "Analysis normalized"
  );

  return {

    id: doc.id,
    scenarioName: typeof data.scenarioName === "string" ? data.scenarioName.trim() : "",
    scenarioDate: data.createdAt ?? data.createdAtClient ?? null,
    reportFieldsVersion: 1,
    propertyMode: data.propertyMode === "owned" || assumptions?.source === "owned_property" ? "owned" : "purchase",

    roi:
      financialNumber(data.equity) === 0 || data.roiAvailable === false ? null : financialNumber(data.roi),
    roiAvailable: financialNumber(data.equity) === 0 || data.roiAvailable === false ? false : true,

    visualROI:
      financialNumber(data.visualROI),

    realROI:
      financialNumber(data.realROI),

    price:
      financialNumber(data.propertyPrice ?? data.price),

        equity:
      financialNumber(data.equity),

    loan:
      Number(
        assumptions?.loanAmount ??
        data.loan ??
        data.loanAmount ??
        data.mortgageAmount ??
        Math.max(
          Number(
            data.propertyPrice ??
            data.price ??
            0
          ) -
          Number(
            data.equity ??
            0
          ),
          0
        )
      ),

    mortgageAmount:
      Number(
        assumptions?.loanAmount ??
        data.mortgageAmount ??
        data.loanAmount ??
        data.loan ??
        Math.max(
          Number(
            data.propertyPrice ??
            data.price ??
            0
          ) -
          Number(
            data.equity ??
            0
          ),
          0
        )
      ),

    mortgageYearly:
      Number(
        data.annualDebtService ??
        data.mortgageYearly ??
        (
          Number(
            data.monthlyMortgage ??
            data.monthlyMortgagePayment ??
            0
          ) * 12
        )
      ),

    monthlyMortgage:
      Number(
        data.monthlyMortgage ??
        data.monthlyMortgagePayment ??
        (
          Number(
            data.annualDebtService ??
            data.mortgageYearly ??
            0
          ) / 12
        )
      ),

    monthlyMortgagePayment:
      Number(
        data.monthlyMortgagePayment ??
        data.monthlyMortgage ??
        (
          Number(
            data.annualDebtService ??
            data.mortgageYearly ??
            0
          ) / 12
        )
      ),

    interestRate:
      Number(
        assumptions?.interestRate ??
        data.interestRate ??
        3.5
      ),

    loanYears:
      Number(
        assumptions?.loanYears ??
        data.loanYears ??
        20
      ),

    gross:
      data.gross || 0,

    assumptions,

    expenses:
      data.expenses || 0,

    occupancy:
      data.occupancy || 0,

    net:
      financialNumber(data.netAfterMortgage ?? data.net ?? data.cashflow ?? data.annualProfit ?? data.profit),

    risk:
  financialNumber(data.risk),

    riskBreakdown:
      data.riskBreakdown ?? null,

    ltv:
      Number(
        data.ltv ??
        (
          Number(data.propertyPrice ?? data.price ?? 0) > 0
            ? (
                Number(
                  data.loanAmount ??
                  data.loan ??
                  Math.max(
                    Number(data.propertyPrice ?? data.price ?? 0) -
                    Number(data.equity ?? 0),
                    0
                  )
                ) /
                Number(data.propertyPrice ?? data.price ?? 0)
              ) * 100
            : 0
        )
      ),

    dscr:
      financialNumber(data.dscr),

    noi:
      financialNumber(data.noi ?? data.netOperatingIncome),

    netOperatingIncome:
      financialNumber(data.netOperatingIncome ?? data.noi),

    capRate:
      financialNumber(data.capRate),

    annualDebtService:
      Number(data.annualDebtService ?? data.mortgageYearly ?? 0),

    investmentScore:
  financialNumber(data.investmentScore ?? data.score),

    isPortfolio:
      data.isPortfolio === true,

    propertyId:
      data.propertyId || null,

verdict:
  data.verdict ?? null,

city:
  realCity,

    marketCity,

    realCity,

    createdAt:
      data.createdAt ||
      data.createdAtClient ||
      new Date()

  };

});

// ================= ACCESS =================

window.isDemoData =
  useDemoDashboard();

window.isDemoDashboard =
  useDemoDashboard();

document.body.classList.toggle("rb-demo-dashboard", window.isDemoDashboard);
const sourceLabel = document.getElementById("dashboard-data-source");
if(sourceLabel){
  sourceLabel.dataset.it = window.isDemoDashboard ? "Dati dimostrativi" : "Dati del tuo account";
  sourceLabel.dataset.en = window.isDemoDashboard ? "Illustrative data" : "Your account data";
  sourceLabel.textContent = t(sourceLabel.dataset.it, sourceLabel.dataset.en);
}


if(useDemoDashboard()){

  analyses.length = 0;

  analyses.push(
    ...window.demoAnalyses
  );

}

// 🔥 FIX → rende disponibili al report
window.dashboardSimulations = analyses;

// =====================================
// 🤖 CHATBOT INVESTMENT MEMORY
// =====================================

window.investmentHistory =
  analyses.map(a => ({

    city:
      a.city,

    marketCity:
      a.marketCity,

    roi:
      financialNumber(a.roi),
    roiAvailable: a.roiAvailable !== false,

    risk:
      Number(a.risk || 0),

    occupancy:
      Number(a.occupancy || 0),

    net:
      Number(a.net || 0),

    annualProfit:
      Number(a.net || 0),

    propertyPrice:
      Number(a.price || 0),

    equity:
      Number(a.equity || 0),

    createdAt:
      a.createdAt

  }));

dashboardDebug(
  "Investment history prepared",
  window.investmentHistory.length
);
  
  // ================= URL PARAMS =================

  const urlParams = new URLSearchParams(window.location.search);

  const langFromURL = urlParams.get("lang");

  if(langFromURL && typeof setLang === "function"){
    setLang(langFromURL);
  }  

  // ================= CITY DYNAMIC =================

  const citySelect = document.getElementById("city-select");

  let selectedCity = citySelect?.value || "italy";

  if(selectedCity === "italy" && analyses.length > 0){

    analyses.sort((a,b)=> {
  const dateA = a.createdAt?.seconds
    ? a.createdAt.seconds * 1000
    : new Date(a.createdAt).getTime();

  const dateB = b.createdAt?.seconds
    ? b.createdAt.seconds * 1000
    : new Date(b.createdAt).getTime();

  return dateB - dateA;
});

    selectedCity = analyses[0]?.city || "napoli";
  }

  updateMarketHero(safeCity(selectedCity));

  dashboardDebug("Dashboard market initialized");

  if(citySelect && !citySelect.dataset.listener){
  citySelect.dataset.listener = "true";

  citySelect.addEventListener("change",(e)=>{
    const newCity = e.target.value;
    updateMarketHero(newCity);
    if(lastStatsArguments)renderStats(...lastStatsArguments);
    dashboardDebug("Dashboard market changed");
  });
}

// ================= RESET =================

list.innerHTML = "";

// ================= PAGINATION INFO =================

window.rbPerPage =
  window.rbPerPage || 10;

window.rbPage =
  window.rbPage || 1;

const totalPages =
  Math.max(
    1,
    Math.ceil(
      analyses.length /
      window.rbPerPage
    )
  );

const paginationInfo =
document.getElementById(
  "pagination-info"
);

if(paginationInfo){

paginationInfo.innerHTML = `

<div style="
display:flex;
justify-content:space-between;
align-items:center;
margin-bottom:20px;
gap:12px;
flex-wrap:wrap;
">

<div>
📊 ${t(
  "Totale simulazioni",
  "Total simulations"
)}
:
<strong>${analyses.length}</strong>
</div>

<div style="
display:flex;
align-items:center;
gap:10px;
">

<button
id="prev-page"
style="
padding:6px 10px;
border:1px solid #cbd5e1;
border-radius:8px;
background:white;
cursor:pointer;
">
←
</button>

<div>
${t("Pagina","Page")}
<strong>${window.rbPage}</strong>
/
<strong>${totalPages}</strong>
</div>

<button
id="next-page"
style="
padding:6px 10px;
border:1px solid #cbd5e1;
border-radius:8px;
background:white;
cursor:pointer;
">
→
</button>

</div>

<div>

<select id="simulations-per-page">

<option value="10">10</option>
<option value="25">25</option>
<option value="50">50</option>
<option value="100">100</option>

<option value="9999">
${t(
  "Tutte",
  "All"
)}
</option>

</select>

</div>

</div>

`;

const selector =
document.getElementById(
"simulations-per-page"
);

if(selector){

selector.value =
String(
window.rbPerPage
);

selector.addEventListener(
"change",
(e)=>{

window.rbPerPage =
Number(
e.target.value
);

window.rbPage = 1;

window.__dashboardLoaded = false;
window.__forceReload = true;

loadDashboard();

});

}

const prevBtn =
document.getElementById(
"prev-page"
);

const nextBtn =
document.getElementById(
"next-page"
);

if(prevBtn){

prevBtn.onclick = ()=>{

if(window.rbPage > 1){

window.rbPage--;

window.__dashboardLoaded = false;
window.__forceReload = true;

loadDashboard();

}

};

}

if(nextBtn){

nextBtn.onclick = ()=>{

if(window.rbPage < totalPages){

window.rbPage++;

window.__dashboardLoaded = false;
window.__forceReload = true;

loadDashboard();

}

};

}  

}

roiValues = [];
labels = [];

const count = analyses.length;

const highestSavedROI = highestScenarioROI(analyses);

const portfolioAnalyses = analyses.filter(
  data => data.isPortfolio === true
);
// Publish only the explicitly confirmed, loaded account snapshot. Never the last simulation.
if(!window.isDemoDashboard && !window.isDemoData && portfolioOwnerUid && window.currentUser?.uid === portfolioOwnerUid){
  window.rbConfirmedPortfolio = {
    ownerUid:window.currentUser.uid, loadedAt:new Date().toISOString(),
    rows:portfolioAnalyses.map(data=>({id:data.id,city:data.city,propertyMode:data.propertyMode,net:financialNumber(data.net),roi:financialNumber(data.roi),equity:financialNumber(data.equity)}))
  };
}

const totalROI = analyses.reduce(
  (sum, data) => sum + Number(data.roi || 0),
  0
);

const totalCapital = analyses.reduce(
  (sum, data) => sum + Number(data.price || 0),
  0
);

const totalCashflow = analyses.reduce(
  (sum, data) => sum + Number(data.net || 0),
  0
);

// ================= SORT =================

analyses.sort((a,b)=> scenarioCreatedTime(b.createdAt) - scenarioCreatedTime(a.createdAt));

// ================= PAGINATION DATA =================

const start =
  (window.rbPage - 1) *
  window.rbPerPage;

const end =
  start +
  window.rbPerPage;

const visibleAnalyses =
  analyses.slice(
    start,
    end
  );

// ================= RENDER CARDS =================

  visibleAnalyses.forEach((data,index)=>{

    roiValues.push(data.roi);
    labels.push(formatDate(data.createdAt));  

    const roi = data.roi;
    const price = data.price;
    const equity = data.equity;

    const revenueNeeded = requiredAnnualRevenue(data.assumptions);  

    const yearlyProfit = financialNumber(data.net);

    const roiClass = roi === null ? "" : roi >= 0 ? "roi-positive" : "roi-negative";

    const analysisDate =
  data.createdAt?.seconds
    ? data.createdAt.seconds * 1000
    : new Date(data.createdAt).getTime();

const isNew =
  Date.now() - analysisDate <
  24 * 60 * 60 * 1000;

let badge = "";

if(highestSavedROI !== null && financialNumber(data.roi) === highestSavedROI){
  badge += `
  <div style="
    font-size:12px;
    color:#10b981;
    margin-bottom:6px;
    font-weight:600;
  ">
    🏆 ${t("ROI più alto tra gli scenari", "Highest ROI across scenarios")}
  </div>
  `;
}

if(isNew){
  badge += `
  <div style="
    font-size:12px;
    color:#2563eb;
    margin-bottom:6px;
    font-weight:700;
  ">
    🆕 New
  </div>
  `;
}

    const card = document.createElement("div");
    card.className = "analysis-card";

    card.innerHTML = `

      ${badge}

      <div class="rb-scenario-status">${data.isPortfolio ? t("Nel portafoglio", "In portfolio") : t("Solo simulazione", "Simulation only")} · ${data.propertyId ? t("Collegata al PMS", "Linked to PMS") : t("Senza collegamento PMS", "Not linked to PMS")}</div>
      <h3>${escapeDashboardHTML(String(data.city || t("Città non indicata", "City unspecified")))}</h3>

      <div class="metric">
        <span>${t("ROI annuale","Annual ROI")}</span>
        <strong class="${roiClass}">
          ${data.roiAvailable === false ? "N/A" : formatPercent(roi)}
        </strong>
      </div>

      <div class="metric">
  <span>${t("Cashflow netto annuo stimato","Estimated annual net cash flow")}</span>

  ${
  canViewProfit()
  ? `<strong>${formatCurrency(yearlyProfit)}</strong>`
  : `
  <strong style="filter:blur(4px)">
    ${formatCurrency(yearlyProfit)}
  </strong>

  <div style="font-size:12px;color:#64748b;margin-top:4px;">
    🔒 ${t("Sblocca per vedere il cashflow stimato","Unlock to see estimated cash flow")}
  </div>
  `
  }
</div>

<details class="rb-scenario-details"><summary>${t("Dati e ipotesi della simulazione", "Simulation inputs and assumptions")}</summary>
      <div class="metric">
        <span>${t("Città","City")}</span>
        <strong>${escapeDashboardHTML(String(data.city ?? "").charAt(0).toUpperCase() + String(data.city ?? "").slice(1))}</strong>
      </div>

      <div class="metric">
        <span>${data.propertyMode === "owned" ? t("Valore immobile (facoltativo)","Property value (optional)") : t("Prezzo immobile","Property price")}</span>
        <strong>${data.propertyMode === "owned" && price === 0 ? t("Non indicato", "Not provided") : formatCurrency(price)}</strong>
      </div>

      <div class="metric">
        <span>${data.propertyMode === "owned" ? t("Capitale di avvio","Startup capital") : t("Equity investita","Equity invested")}</span>
        <strong>${formatCurrency(equity)}</strong>
      </div>

      <div class="metric">
        <span>${t("Indice rischio","Risk score")}</span>
        <strong>${financialNumber(data.risk) === null ? "--" : `${data.risk}/100`}</strong>
      </div>

      <div class="metric">
        <span>${t("Data analisi","Analysis date")}</span>
        <strong>${formatDate(data.createdAt)}</strong>
      </div>

      <div class="metric">
        <span>${t("Ricavi lordi annui per cashflow ≥ 0 (modello)","Annual gross revenue for cash flow ≥ 0 (model)")}</span>
        <strong>${formatCurrency(revenueNeeded)}</strong>
      </div>

${window.isDemoData ? "" : investmentAssumptionsHTML(data.assumptions, window.currentLang)}

</details>
${window.isDemoData ? "" : `<button type="button" class="btn-dashboard rb-scenario-report" data-dashboard-report="true" data-analysis-id="${escapeDashboardHTML(data.id)}">${t("Apri report di questa simulazione · Pro", "Open this simulation report · Pro")}</button>`}

${
!canViewProfit()
? `
        <div style="margin-top:12px">
        <button onclick="goToUpgrade()" style="
          background:#10b981;
          border:none;
          padding:10px;
          border-radius:8px;
          color:white;
          font-weight:600;
          cursor:pointer;
          width:100%;
        ">
          🚀 ${t("Confronta Investor e Pro","Compare Investor and Pro")}
        </button>
      </div>
      `
      : ""
      }

    ${
window.isDemoData
? ""
: `
<div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
  <button
    class="portfolio-analysis"
    data-action="create-property"
    data-id="${escapeDashboardHTML(data.id)}"
    data-active="${data.isPortfolio ? "true" : "false"}"
    data-linked="${data.propertyId ? "true" : "false"}"
    ${data.propertyId ? "disabled" : ""}
    style="
      background:${data.isPortfolio ? "#ecfdf5" : "#0f172a"};
      color:${data.isPortfolio ? "#047857" : "white"};
      border:1px solid ${data.isPortfolio ? "#a7f3d0" : "#0f172a"};
      padding:7px 10px;
      border-radius:7px;
      font-size:12px;
      font-weight:700;
      cursor:${data.propertyId ? "default" : "pointer"};
      opacity:${data.propertyId ? ".8" : "1"};
    ">
    ${data.propertyId
      ? t("✓ Collegato al PMS", "✓ Linked to PMS")
      : t("+ Aggiungi immobile", "+ Add property")}
  </button>
  ${canDelete() && !data.propertyId ? `
  <button
    class="delete-analysis"
    data-id="${escapeDashboardHTML(data.id)}"
    style="
      background:#ef4444;
      color:white;
      border:none;
      padding:6px 10px;
      border-radius:6px;
      font-size:12px;
      cursor:pointer;
    ">
    🗑 ${t("Elimina","Delete")}
  </button>
  ` : ""}
</div>
`
}

`;

list.appendChild(card);

}); 

// ================= RENDER ENGINE =================

renderStats(
  count,
  totalROI,
  totalCapital,
  totalCashflow,
  portfolioAnalyses
);

renderPortfolioManager(portfolioAnalyses);

// ================= CONTINUA RENDER =================

renderInsight(portfolioAnalyses);
renderInvestmentIntelligence(portfolioAnalyses);
renderROIOptimizer(count,totalROI,totalCapital);
renderROITargetCalculator(analyses); 
renderROIMarketComparison(portfolioAnalyses);
renderRevenueSimulator(); 
renderBestInvestment(analyses);

// 🔥 helper testo report (traduzione)
const helper = document.getElementById("report-helper-text");

if(helper){
  helper.innerHTML = t(
    "Presenta le ipotesi economiche a banca o investitori",
    "Present financial assumptions to banks or investors"
  );
}

// 🔥 FIX CRITICO → serve per il report
const best = analyses[0] || null;
window.bestInvestmentData = best;

// =====================================
// 🤖 CHATBOT DASHBOARD MEMORY
// =====================================

window.lastAnalysisData = {

  propertyMode: best?.propertyMode || "purchase",
  assumptions: best?.assumptions || null,
  propertyROIAvailable: Number(best?.price) > 0,
  roi:
    financialNumber(best?.roi),
  roiAvailable: best?.roiAvailable !== false,

  realROI:
    Number(best?.realROI ?? best?.roi ?? 0),

  visualROI:
    financialNumber(best?.roi),

  risk:
    Number(best?.risk || 0),

  riskBreakdown:
    best?.riskBreakdown ?? null,

  ltv:
    Number(best?.ltv ?? 0),

  dscr:
    Number(best?.dscr ?? 0),

  noi:
    Number(best?.noi ?? best?.netOperatingIncome ?? 0),

  netOperatingIncome:
    Number(best?.netOperatingIncome ?? best?.noi ?? 0),

  capRate:
    Number(best?.capRate ?? 0),

  annualDebtService:
    Number(best?.annualDebtService ?? best?.mortgageYearly ?? 0),

  occupancy:
    Number(best?.occupancy || 0),

  net:
    Number(best?.net || 0),

  annualProfit:
    Number(best?.net || 0),

  cashflow:
    Number(best?.net || 0),

  propertyPrice:
    Number(best?.price || 0),

  equity:
    Number(best?.equity || 0),

  city:
    best?.city || "roma",

  marketCity:
    best?.marketCity ||
    best?.city ||
    "roma"

};

dashboardDebug(
  "Dashboard analysis context prepared"
); 

renderInvestmentVerdict(best);  
renderUpgradeTrigger(best);

renderInvestmentRanking(analyses);
renderCityDistribution(analyses); 
renderChart();
renderCashflowChart();


// 🔥 gestione accessi UI (DOPO tutto il render)
lockFreeUser();

} // ✅ CHIUSURA loadDashboard  

// ================= BEST INVESTMENT =================

function renderBestInvestment(analyses){

if(!analyses || analyses.length === 0) return;

const best = analyses[0];

window.bestInvestmentData = best;

/* suggested property price */

const marketROI = 8.4;

let suggestedPrice = best.price;

if(best.roi < marketROI && best.roi !== 0){

const roiRatio = marketROI / best.roi;

suggestedPrice = best.price / roiRatio;

} 

/* break even calculation */

let breakEvenYears = "-";

if(best.roi > 0){
breakEvenYears = (100 / best.roi).toFixed(1);
} 

const container = document.getElementById("best-investment");

if(!container) return;

const roiColor = best.roi >= 0 ? "#10b981" : "#ef4444";

const pro = isPro();

const investor =
String(window.currentPlan || "")
.toLowerCase() === "investor";

container.innerHTML = `

<div class="analysis-card" style="position:relative;overflow:hidden">

<!-- BADGE -->
<div style="
position:absolute;
top:14px;
right:14px;
background:linear-gradient(135deg,#10b981,#34d399);
color:white;
padding:4px 10px;
border-radius:20px;
font-size:11px;
font-weight:600;
box-shadow:0 4px 12px rgba(16,185,129,0.4);
">
SCENARIO
</div>

<h3 style="margin-bottom:16px">
🕒 ${t("Analisi più recente","Latest analysis")}
</h3>
<p style="font-size:13px;color:#64748b">${scenarioContext(best)}</p>

<!-- ROI -->
<div style="
font-size:34px;
font-weight:800;
color:${roiColor};
margin-bottom:12px;
">
${formatPercent(best.roi)}
</div>

<div style="font-size:13px;color:#64748b;margin-bottom:18px">
${t("ROI dell'investimento selezionato","Selected investment ROI")}
</div>

<!-- DATI BASE (SEMPRE VISIBILI) -->
<div class="metric">
<span>${best.propertyMode === "owned" ? t("Valore immobile (facoltativo)","Property value (optional)") : t("Prezzo immobile","Property price")}</span>
<strong>${best.propertyMode === "owned" && best.price === 0 ? t("Non indicato", "Not provided") : formatCurrency(best.price)}</strong>
</div>

<div class="metric">
<span>${best.propertyMode === "owned" ? t("Capitale di avvio","Startup capital") : t("Equity investita","Equity invested")}</span>
<strong>${formatCurrency(best.equity)}</strong>
</div>

<hr style="margin:16px 0;border:none;border-top:1px solid #e2e8f0">

<!-- 🔒 BLOCCO PRO -->
${
(isPro() || isInvestor())
? `
<!-- CONTENUTO PAID -->
<div class="metric">
<span>${t("Indice rischio","Risk score")}</span>
<strong>${financialNumber(best.risk) === null ? "--" : `${best.risk}/100`}</strong>
</div>

<div class="metric">
<span>${t("Recupero equity stimato","Estimated equity payback")}</span>
<strong>${breakEvenYears} ${t("anni","years")}</strong>
</div>

<div style="
margin-top:14px;
padding:12px;
border-radius:12px;
background:rgba(16,185,129,0.08);
font-size:13px;
color:#065f46;
">
<strong>💡 Insight:</strong><br>
${t(
"Rendimento stimato dalle ipotesi salvate, da verificare prima di investire.",
"Return estimated from saved assumptions; verify before investing."
)}
</div>
`
: `
<!-- LOCKED -->
<div style="
margin-top:14px;
padding:14px;
border-radius:12px;
background:rgba(0,0,0,0.03);
text-align:center;
">

<div style="font-size:22px;margin-bottom:6px">🔒</div>

<div style="font-size:13px;color:#64748b;margin-bottom:10px">
${t(
"Sblocca analisi completa e strategia investimento",
"Unlock full analysis and investment strategy"
)}
</div>

<button class="btn-primary btn-sm" onclick="goToUpgrade()">
${t("Sblocca PRO","Unlock PRO")}
</button>

</div>
`
}

</div>

`;

}

// ===============================
// INVESTMENT RANKING
// ===============================

function renderInvestmentRanking(analyses){

const container = document.getElementById("investment-ranking");
if(!container) return;

if(!analyses || analyses.length === 0){
container.innerHTML = "";
return;
}

/* top 3 ROI */

const top = analyses.filter(data => financialNumber(data.roi) !== null)
.sort((a,b)=> b.roi - a.roi)
.slice(0,3);

let html = `<h3>🏆 ${t("I tuoi scenari per ROI stimato","Your scenarios by estimated ROI")}</h3>`;

top.forEach((inv,index)=>{

const medal =
index === 0 ? "🥇" :
index === 1 ? "🥈" :
"🥉";

const roiColor =
inv.roi >= 0 ? "#10b981" : "#ef4444";

html += `

<div class="metric">
<span>${medal} ${t("Investimento","Investment")} ${index+1}</span>
<strong style="color:${roiColor}">
${formatPercent(inv.roi)}
</strong>
</div>

`;

});

container.innerHTML = html;

}


// ================= HEADER =================

function renderHeader(){

const header = document.querySelector(".dashboard-header");

if(!header) return;

header.innerHTML=`

<div class="dashboard-topbar">

<div class="left">

<h2>
${t("Benvenuto","Welcome")}
<strong class="account-email" title="${escapeDashboardHTML(window.currentUser.email)}">
${escapeDashboardHTML(window.currentUser.email)}
</strong>
</h2>

</div>

<div class="right">

${
window.isDemoDashboard
? `
<a
href="#pricing"
class="btn-home"
style="
background:#10b981;
color:white;
font-weight:700;
">
🚀 Upgrade PRO
</a>
`
: ""
}

<a href="/" class="btn-home">
${t("Home","Home")}
</a>

<a href="/tool/" class="btn-home">
Tool
</a>

</div>

</div>

`;

}


// ================= REAL PORTFOLIO MANAGER =================

function renderPortfolioManager(portfolioAnalyses = []){
  const container = document.getElementById("portfolio-manager");
  if(!container) return;
  renderPortfolioManager.lastSnapshot={ownerUid:window.currentUser?.uid||null,rows:portfolioAnalyses.slice()};
  if(!renderPortfolioManager.listening && window.addEventListener){
    renderPortfolioManager.listening=true;
    window.addEventListener("rb_pms_data_updated",()=>{
      const saved=renderPortfolioManager.lastSnapshot;
      if(saved?.ownerUid && saved.ownerUid===window.currentUser?.uid && window.rbPMSData?.ownerUid===saved.ownerUid && window.rbPMSData.portalSnapshotReady===true)renderPortfolioManager(saved.rows);
    });
  }
  const directory=window.currentUser?.uid && window.rbPMSData?.ownerUid===window.currentUser.uid && window.rbPMSData.portalSnapshotReady===true
    ? (window.rbPMSData.propertyList||[]) : [];

  const linkedCount = portfolioAnalyses.filter(data => Boolean(data.propertyId)).length;
  const manualCount = portfolioAnalyses.length - linkedCount;

  const dataCoverage = summarizeInvestments(portfolioAnalyses).coverage;
  const summary = portfolioAnalyses.length
    ? t(
        `${portfolioAnalyses.length} ${portfolioAnalyses.length === 1 ? "immobile confermato" : "immobili confermati"} · ${linkedCount} PMS · ${manualCount} ${manualCount === 1 ? "manuale" : "manuali"}`,
        `${portfolioAnalyses.length} confirmed ${portfolioAnalyses.length === 1 ? "property" : "properties"} · ${linkedCount} PMS · ${manualCount} manual`
      )
    : t("Nessun immobile confermato", "No confirmed properties");

  const cards = portfolioAnalyses.map((data, index) => {
    const linked = Boolean(data.propertyId);
    const verifiedProperty=directory.find(p=>p.id===data.propertyId && p.analysisId===data.id);
    const propertyLabel=verifiedProperty?.name?escapeDashboardHTML(String(verifiedProperty.name)):null;
    const rawCity = String(data.city || t("Città non indicata", "City not specified"));
    const city = escapeDashboardHTML(rawCity.charAt(0).toUpperCase() + rawCity.slice(1));
    const price = financialNumber(data.price);
    const equity = financialNumber(data.equity);
    const roi = financialNumber(data.roi);
    const yearlyCashflow = financialNumber(data.net);
    const risk = financialNumber(data.risk);
    const complete = (price > 0 || (data.propertyMode === "owned" && price === 0)) && equity !== null && equity >= 0 && (equity === 0 || Number.isFinite(roi)) && Number.isFinite(yearlyCashflow);

    return `
      <article class="portfolio-manager__item">
        <div class="portfolio-manager__item-head">
          <div>
            <span class="portfolio-manager__origin portfolio-manager__origin--${linked ? "linked" : "manual"}">
              ${linked ? t("🏠 Collegato al PMS", "🏠 Linked to PMS") : t("📌 Inserimento manuale", "📌 Manual entry")}
            </span>
            <h3>${propertyLabel || `${t("Immobile", "Property")} ${index + 1}`} · ${city}</h3>
          </div>
          <span class="portfolio-manager__status portfolio-manager__status--${complete ? "complete" : "incomplete"}">
            ${complete ? t("✓ Dati completi", "✓ Complete data") : t("⚠ Dati da completare", "⚠ Data incomplete")}
          </span>
        </div>

        <div class="portfolio-manager__metrics">
          <div><span>${data.propertyMode === 'owned' ? t("Valore immobile", "Property value") : t("Prezzo", "Price")}</span><strong>${data.propertyMode === "owned" && price === 0 ? t("Non indicato", "Not provided") : formatCurrency(price)}</strong></div>
          <div><span>${t("Equity", "Equity")}</span><strong>${formatCurrency(equity)}</strong></div>
          <div><span>ROI</span><strong>${equity === 0 ? "N/A" : formatPercent(roi)}</strong></div>
          <div><span>${t("Cashflow mensile", "Monthly cash flow")}</span><strong>${formatCurrency(yearlyCashflow === null ? null : yearlyCashflow / 12)}</strong></div>
          <div><span>${t("Rischio", "Risk")}</span><strong>${Number.isFinite(risk) ? `${new Intl.NumberFormat(window.currentLang === "it" ? "it-IT" : "en-US", { maximumFractionDigits: 0 }).format(risk)}/100` : "--"}</strong></div>
        </div>

        <div class="portfolio-manager__footer">
          <span>${linked
            ? t("I dati finanziari sono gestiti dalla proprietà PMS collegata.", "Financial data is managed by the linked PMS property.")
            : t("Questa simulazione contribuisce ai totali del portafoglio.", "This simulation contributes to portfolio totals.")}
          </span>
          <button type="button" class="btn-dashboard" data-dashboard-report="true" data-analysis-id="${escapeDashboardHTML(data.id)}">${t("Report di questa analisi - Pro", "Report for this analysis - Pro")}</button>
          ${linked
            ? `<button type="button" class="btn-dashboard" data-property-id="${escapeDashboardHTML(data.propertyId)}" onclick="openPropertyEditor(this.dataset.propertyId)">✏️ ${t("Modifica immobile", "Edit property")}</button>`
            : `<button class="portfolio-analysis portfolio-manager__remove" data-id="${escapeDashboardHTML(data.id)}" data-active="true" data-linked="false">${t("Rimuovi dal portafoglio", "Remove from portfolio")}</button>`}
        </div>
      </article>
    `;
  }).join("");

  container.innerHTML = `
    <div class="portfolio-manager__header">
      <div>
        <span class="portfolio-manager__eyebrow">${t("PATRIMONIO CONFERMATO", "CONFIRMED PORTFOLIO")}</span>
        <h2>📂 ${t("Portafoglio investimenti", "Investment portfolio")}</h2>
        <p>${t(
          "Solo gli immobili confermati alimentano ROI, cashflow, equity e break-even.",
          "Only confirmed properties feed ROI, cash flow, equity and break-even."
        )}</p>
      </div>
      <strong class="portfolio-manager__summary">${summary}${portfolioAnalyses.length ? t(` · ROI ${dataCoverage.roi}/${portfolioAnalyses.length} · cashflow ${dataCoverage.cashflow}/${portfolioAnalyses.length} · equity ${dataCoverage.equity}/${portfolioAnalyses.length}`, ` · ROI ${dataCoverage.roi}/${portfolioAnalyses.length} · cash flow ${dataCoverage.cashflow}/${portfolioAnalyses.length} · equity ${dataCoverage.equity}/${portfolioAnalyses.length}`) : ""}</strong>
    </div>
    ${cards || `
      <div class="portfolio-manager__empty">
        <strong>${t("Il portafoglio è ancora vuoto", "Your portfolio is still empty")}</strong>
        <span>${t(
          "Aggiungi una simulazione oppure collegala a una proprietà PMS per rendere attivi i KPI.",
          "Add a simulation or link it to a PMS property to activate portfolio KPIs."
        )}</span>
      </div>
    `}
  `;
}

// ================= STATS =================

let lastStatsArguments=null;
function renderStats(count,totalROI,totalCapital,totalCashflow,portfolioAnalyses = []){
lastStatsArguments=Array.from(arguments);

// ================= SAFE CALC =================
const scenarioMetrics = summarizeInvestments(window.dashboardSimulations || []);
const portfolioMetrics = summarizeInvestments(portfolioAnalyses);
const avgROI = scenarioMetrics.averageROI;
const avgROIRounded = avgROI === null ? null : avgROI.toFixed(1);
const avgCashflow = scenarioMetrics.averageCashflow;
const confirmedCount = portfolioMetrics.count;
const confirmedEquity = portfolioMetrics.equity;
const confirmedYearlyCashflow = portfolioMetrics.cashflow;
const confirmedROI = portfolioMetrics.weightedROI;
const basis = portfolioBasis(portfolioAnalyses);
const basisText = (id,value,numeric=null) => {
 const el=document.getElementById(id);if(!el)return;
 el.textContent=value;
 // Text keeps its sign; colour only reinforces a verified numeric result.
 el.style.color=Number.isFinite(numeric)?(numeric<0?'#b91c1c':numeric>0?'#075b45':'#475569'):'#475569';
};
const basisAllowed = canViewDashboard();
basisText('rb161-capital-roi',basisAllowed ? formatPercent(basis.withCapitalROI===null?null:basis.withCapitalROI.toFixed(1)) : '🔒',basisAllowed?basis.withCapitalROI:null);
basisText('rb161-zero-cash',basisAllowed ? formatCurrency(basis.zeroCapitalAnnualCash===null?null:basis.zeroCapitalAnnualCash/12) : '🔒',basisAllowed?basis.zeroCapitalAnnualCash:null);
basisText('rb161-capital-coverage',basisAllowed ? t(`${basis.withCapitalCount} immobili · capitale ${formatCurrency(basis.capital)}`,`${basis.withCapitalCount} properties · capital ${formatCurrency(basis.capital)}`) : '');
basisText('rb161-zero-coverage',basisAllowed ? t(`${basis.zeroCapitalCount} immobili · capitale iniziale zero`,`${basis.zeroCapitalCount} properties · zero initial capital`) : '');
basisText('rb161-basis-missing',basisAllowed && basis.unknownCapitalCount ? t(`${basis.unknownCapitalCount} immobili esclusi dai due sottoinsiemi: capitale mancante o non valido.`,`${basis.unknownCapitalCount} properties excluded from both subsets: missing or invalid capital.`) : '');

const confirmedMonthlyCashflow = confirmedYearlyCashflow === null ? null : confirmedYearlyCashflow / 12;
const confirmedBreakEven = confirmedYearlyCashflow > 0 && confirmedEquity > 0
  ? confirmedEquity / confirmedYearlyCashflow
  : null;

  window.__lastAvgROI = avgROI;

// ================= MARKET =================
const selectedCity =
document.getElementById("city-select")?.value || "italy";

const cityMarket=illustrativeCityReference(window.marketData,selectedCity);
const marketROI=cityMarket?.roi??null;
const trend=marketROI===null?'':avgROI>=marketROI?'↑':'↓';

// ================= CALCOLI =================
const monthlyProfit = avgCashflow === null ? null : avgCashflow / 12;
const yearlyProfit = avgCashflow;

let breakEvenYears = "-";

if(avgCashflow > 0 && avgROI > 0){
  breakEvenYears =
    (avgROI > 0 ? 100 / avgROI : 0)
    .toFixed(1);
}

const breakEven = avgROI > 0 ? Math.round(100 / avgROI) : 0;

// ================= HERO =================
const dbRoi = document.getElementById("db-roi");
const dbProfit = document.getElementById("db-profit");
const dbStatus = document.getElementById("db-status");
const portfolioCount = document.getElementById("portfolio-count");  

const dbInvestments =
document.getElementById(
  "db-investments"
);  

if(dbRoi){
  dbRoi.innerText = formatPercent(avgROIRounded);
}
if(dbProfit) dbProfit.innerText = formatCurrency(monthlyProfit);

  if(portfolioCount){

  portfolioCount.innerText =
  count;

}

  if(dbInvestments){
  dbInvestments.innerText =
  count;
}

if(dbStatus){

  let status = avgROI === null ? t("Dati non disponibili", "Data unavailable") : t("Basso","Low");
let color = "#ef4444";

if(avgROI >= 10){
  status = t("Elevato","High");
  color = "#10b981";
}
else if(avgROI >= 5){
  status = t("Positivo","Positive");
  color = "#f59e0b";
}

  const h2 = dbStatus.querySelector("h2");
  if(h2) h2.innerText = status;

  dbStatus.style.background = `linear-gradient(135deg, ${color}, ${color}cc)`;
  dbStatus.style.boxShadow = `0 10px 30px ${color}55`;
  dbStatus.style.color = "white";
}

const kpiRoi = document.getElementById("kpi-roi");
const kpiCash = document.getElementById("kpi-cash");
const kpiInvest = document.getElementById("kpi-invest");
const kpiBreak = document.getElementById("kpi-break");  

// ================= KPI GRID =================

const canViewDashboardData =
  canViewDashboard();

if(kpiRoi){
  kpiRoi.innerText = confirmedCount
    ? formatPercent(confirmedROI === null ? null : confirmedROI.toFixed(1))
    : "--";
}

if(kpiCash){
  kpiCash.innerText =
    canViewDashboardData
      ? (confirmedCount ? formatCurrency(confirmedMonthlyCashflow) : "--")
      : "🔒";
}

if(kpiInvest){
  kpiInvest.innerText =
    canViewDashboardData
      ? (confirmedCount ? formatCurrency(confirmedEquity) : "--")
      : "🔒";
}
  
if(kpiBreak){
  kpiBreak.innerText =
    canViewDashboardData
      ? (confirmedCount ? (confirmedYearlyCashflow === null || confirmedEquity === null ? "--" : confirmedEquity === 0 ? "N/A" : confirmedBreakEven === null ? t("Non raggiunto","Not reached") : formatYears(confirmedBreakEven.toFixed(1))) : "--")
      : "🔒";
}
// ================= PORTFOLIO =================
const roiEl = document.getElementById("portfolio-roi");
if(roiEl){
  roiEl.textContent = confirmedCount
    ? formatPercent(confirmedROI === null ? null : confirmedROI.toFixed(1))
    : "--";
}

const cashEl =
document.getElementById("portfolio-cashflow");
  
if(cashEl){
  cashEl.textContent =
    canViewDashboardData
      ? (confirmedCount ? formatCurrency(confirmedMonthlyCashflow) : "--")
      : "🔒";
}

const capEl =
document.getElementById("portfolio-capital");

if(capEl){
  capEl.textContent =
    canViewDashboardData
      ? (confirmedCount ? formatCurrency(confirmedEquity) : "--")
      : "🔒";
}

const countEl = document.getElementById("portfolio-count");
if(countEl) countEl.textContent = confirmedCount;

const investmentScore =
calculateInvestmentScore(
    avgROI,
    window.dashboardSimulations
);

updateDynamicTexts();


// =====================================
// 🤖 AI EXECUTIVE INSIGHT
// =====================================

const aiInsight =
document.getElementById("dashboard-ai-insight");

if(aiInsight){

let insight = "";
let color = "#10b981";
let icon = "🟢";

if(avgROI === null){
insight = t("ROI non disponibile o non applicabile: controlla il capitale e le ipotesi delle analisi salvate.", "ROI is unavailable or not applicable: check capital and saved analysis assumptions.");
}else{
insight = t("Il ROI degli scenari deriva dalle ipotesi salvate. Il riferimento interno ha costi e leva non documentati: non consente di giudicare la performance. Verifica ricavi, costi, capitale e finanziamento di ogni immobile.", "Scenario ROI derives from saved assumptions. The internal reference has undocumented costs and leverage: it cannot assess performance. Review revenue, costs, capital and financing for each property.");
}
color = "#64748b"; icon = "⚪";

aiInsight.innerHTML = `

<div class="analysis-card">

<div style="
display:flex;
justify-content:space-between;
align-items:center;
margin-bottom:18px;
">

<div>

<div style="
font-size:12px;
font-weight:700;
color:#64748b;
text-transform:uppercase;
letter-spacing:.8px;
">

${t("Sintesi delle simulazioni salvate", "Saved simulations summary")}

</div>

<h3 style="
margin:6px 0 0;
font-size:26px;
font-weight:800;
color:${color};
">

${icon} ${investmentScore === null ? "--" : `${investmentScore}/100`}

</h3>

</div>

<div style="
font-size:14px;
font-weight:700;
color:${color};
">

${formatPercent(avgROIRounded)} ROI

</div>

</div>

<p style="
margin:0;
font-size:15px;
line-height:1.7;
color:#475569;
">

${insight}

</p>

</div>

`;

}


const kpiContainer =
document.getElementById("dashboard-kpi");

if(kpiContainer){

kpiContainer.innerHTML = `

<div class="stats-card">
<h3 style="
font-size:13px;
color:#64748b;
font-weight:500;
margin-bottom:6px;
text-transform:uppercase;
letter-spacing:0.5px;
">
${t("Volume analizzato","Analyzed volume")}
</h3>

<div style="
font-size:34px;
font-weight:900;
letter-spacing:-0.5px;
">
${formatCurrency(scenarioMetrics.price)}
</div>
</div>


<div class="stats-card">
<h3 style="
font-size:13px;
color:#64748b;
font-weight:500;
margin-bottom:6px;
text-transform:uppercase;
letter-spacing:0.5px;
">
${t("ROI equity medio degli scenari","Average scenario equity ROI")} · ${scenarioMetrics.coverage.roi}/${scenarioMetrics.count}
</h3>

<div style="
font-size:34px;
font-weight:900;
letter-spacing:-0.5px;
color:#64748b;
">
${formatPercent(avgROIRounded)} ${avgROI === null ? "" : trend}
</div>
</div>


<div class="stats-card">
<h3 style="
font-size:13px;
color:#64748b;
font-weight:500;
margin-bottom:6px;
text-transform:uppercase;
letter-spacing:0.5px;
">
${t("Analisi salvate","Saved analyses")}
</h3>

<div style="
font-size:34px;
font-weight:900;
letter-spacing:-0.5px;
">
${count}
</div>
</div>


<div class="stats-card">
<h3 style="
font-size:13px;
color:#64748b;
font-weight:500;
margin-bottom:6px;
text-transform:uppercase;
letter-spacing:0.5px;
">
${t("Investment Score","Investment Score")} · ${scenarioMetrics.coverage.score}/${scenarioMetrics.count}
</h3>

<div style="
font-size:34px;
font-weight:900;
letter-spacing:-0.5px;
color:#2563eb;
">
${
(isPro() || isInvestor())
? (investmentScore === null ? "--" : `${investmentScore}/100`)
: "🔒"
}
</div>
</div>

`;
}

// ================= MARKET =================
const performanceEl = document.getElementById("market-performance");
const userRoiEl = document.getElementById("user-roi-benchmark");

if(userRoiEl){
  userRoiEl.textContent = formatPercent(avgROIRounded);
  userRoiEl.style.color = "#64748b";
}

if(performanceEl){
  performanceEl.textContent = avgROI === null || marketROI === null ? t("Riferimento non disponibile", "Reference unavailable") : avgROI >= marketROI
    ? t("Sopra il riferimento dimostrativo","Above the illustrative reference")
    : t("Sotto il riferimento dimostrativo","Below the illustrative reference");

  performanceEl.style.color = "#64748b";
}

// ================= FINAL BLOCK =================
const statsContainer = document.getElementById("dashboard-stats");
if(!statsContainer) return;

statsContainer.innerHTML = `

<div class="analysis-card">
<h3>${t("Account","Account")}</h3>

<div class="metric">
<span>${t("Utente","User")}</span>
<strong>${escapeDashboardHTML(window.currentUser.email)}</strong>
</div>

<div class="metric">
<span>${t("Piano","Plan")}</span>
<strong style="color:${isPro() ? "#10b981" : "#64748b"};">
${window.currentPlan === "pro_yearly" ? t("PRO ANNUALE", "PRO ANNUAL") : isPro() ? "PRO" : escapeDashboardHTML(window.currentPlan.toUpperCase())}
</strong>
</div>
</div>

<div class="analysis-card">

<h3>
${t("ROI equity medio degli scenari","Average scenario equity ROI")} · ${scenarioMetrics.coverage.roi}/${scenarioMetrics.count}
</h3>

<strong style="
font-size:22px;
color:#64748b;
">
${formatPercent(avgROIRounded)}
</strong>

<div style="
margin-top:8px;
font-size:13px;
font-weight:600;
color:#64748b;
">

🔥 ${
avgROI === null || marketROI === null ? t("Riferimento non disponibile", "Reference unavailable") : avgROI >= marketROI
? `+${(avgROI - marketROI).toFixed(1)} ${t("punti percentuali", "percentage points")} ${t(
"rispetto all’ipotesi interna; basi non comparabili",
"relative to the internal assumption; bases not comparable"
)}`
: `-${(marketROI - avgROI).toFixed(1)} ${t("punti percentuali", "percentage points")} ${t(
"rispetto all’ipotesi interna; basi non comparabili",
"relative to the internal assumption; bases not comparable"
)}`
}

</div>

</div>

<div class="analysis-card">

<h3>
${t("Profitto annuo medio per scenario","Average annual profit per scenario")}
</h3>

<strong>
${formatCurrency(yearlyProfit)}
</strong>

<div style="
margin-top:8px;
font-size:13px;
font-weight:600;
color:#10b981;
">

💰 ${t(
"stima per singola analisi, non reddito del patrimonio",
"estimate per analysis, not portfolio income"
)}

</div>

</div>

<div class="analysis-card">
<h3>${t("Recupero equity indicativo","Illustrative equity payback")}</h3>
<strong>${breakEvenYears} ${t("anni","years")}</strong>
</div>

`;

// ================= ANIMATION =================
setTimeout(()=>{
  document.querySelectorAll(".stats-card").forEach((card,i)=>{
    card.style.opacity=0;
    card.style.transform="translateY(10px)";

    setTimeout(()=>{
      card.style.transition="all 0.4s ease";
      card.style.opacity=1;
      card.style.transform="translateY(0)";
    }, i*120);

  });
},100);

  updateDynamicTexts();

}

function updateDynamicTexts(){

  const avgROI = financialNumber(window.__lastAvgROI);
  const roiMsg = document.getElementById("roi-message");

  if(!roiMsg) return;

  if(avgROI === null){
    roiMsg.innerText = t("ROI non disponibile o non applicabile", "ROI unavailable or not applicable");
  }else if(avgROI >= 10){

    roiMsg.innerText = t(
      "Rendimento dello scenario elevato",
      "High estimated scenario return"
    );

  }else if(avgROI >= 5){

    roiMsg.innerText = t(
      "Rendimento dello scenario positivo",
      "Positive estimated scenario return"
    );

  }else{

    roiMsg.innerText = t(
      "⚠️ ROI basso",
      "⚠️ Low ROI"
    );

  }

}

// ================= LANGUAGE REFRESH =================

function reloadDashboardLanguage(){

  if(!window.currentUser) return;

  loadDashboard();

}


// ================= LANGUAGE LIVE GLOBAL FIX =================

document.addEventListener("rb_language_changed", () => {

  
  loadDashboard({languageOnly:true});

});


// ================= INIT =================
if(window.__dashboardAuthInit){
  dashboardDebug("Dashboard auth già inizializzato → skip");
}else{
  window.__dashboardAuthInit = true;

window.addEventListener("DOMContentLoaded", () => {

  onAuthStateChanged(auth, async (user) => {
    window.rbConfirmedPortfolio = null;
    window.rbRenovationRecoveryData = null;
    const recoveryPanel=document.getElementById("renovation-recovery");
    if(recoveryPanel){recoveryPanel.hidden=true;recoveryPanel.innerHTML="";}

    // ================= USER NON LOGGATO =================
    if(!user){

  window.currentPlan = "demo";

  await loadDashboard();

  return;
}

    // ================= USER OK =================
    window.dispatchEvent(new Event('rb_pms_context_changed'));
    window.currentUser = user;
    
    try{

      // ================= GET PLAN =================
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if(auth.currentUser?.uid !== user.uid) return;

      if(userDoc.exists()){
        const data = userDoc.data();
        window.rbAccountData=data; window.rbAccountOwner=user.uid;
        window.currentPlan = resolveAccountPlan(data, window.location.hostname);
        window.rbNotificationPreferences = data.notificationPreferences || {};
      }else{
        window.currentPlan = "free";
        window.rbNotificationPreferences = {};
      }

      
      // 🔥 SYNC HEADER + UI
      document.dispatchEvent(new Event("rb_plan_ready"));

      const plan = String(window.currentPlan || "").toLowerCase();

      // ================= FREE ACCESS CONTROL =================
      if(plan === "free"){

  
  window.isDemoData = true;
  window.isDemoDashboard = true;

}
      // ================= FLAGS =================
      const pro =
        plan === "pro" ||
        plan === "pro_yearly";

      const isInvestor =
        plan === "investor";

      if(isInvestor){
        
      }

      // ================= READY =================
      document.dispatchEvent(new Event("rb_auth_ready"));

      // ================= LOAD DASHBOARD =================
await loadDashboard();

// 🔥 POPUP DOPO RENDER (fix reale)
triggerPlanPopup(plan);

      // ================= PRO =================
      if(pro){

  
  window.isDemoData = false;
  window.isDemoDashboard = false;

  unlockProContent();

  document.body.classList.add("is-pro");

  window.__dashboardLoaded = false;
  window.__forceReload = true;

  await loadDashboard();

  return;
}

      
// ================= INVESTOR =================
if(isInvestor){

  
  window.isDemoData = false;
  window.isDemoDashboard = false;

  document.body.classList.add("is-investor");

  return;
}

          } catch(err){
      dashboardError(
  "Dashboard initialization failed",
  err
);
    }

  }); // chiude onAuthStateChanged

}); // chiude DOMContentLoaded

} // chiude __dashboardAuthInit
  
// ================= CITY DISTRIBUTION =================

function renderCityDistribution(analyses){

  const container = document.getElementById("city-distribution-chart");
  if(typeof Chart !== "undefined") Chart.getChart?.("cityChart")?.destroy();
  if(!container) return;

  if(!analyses || analyses.length === 0){
    container.innerHTML = "";
    return;
  }

  const cityCount = Object.create(null);

  analyses.forEach(a=>{
    const city = a.city || t("Città non indicata","City unspecified");

    if(!cityCount[city]){
      cityCount[city] = 0;
    }

    cityCount[city]++;
  });

  const labels = Object.keys(cityCount);
  const values = Object.values(cityCount);

  // 🔥 RESET CANVAS
  container.innerHTML = '<canvas id="cityChart"></canvas>';

  const total = document.createElement("p");
  total.textContent = t("Totale scenari", "Total scenarios") + ": " + analyses.length;
  container.appendChild(total);
  const ctx = document.getElementById("cityChart").getContext("2d");

  new Chart(ctx,{
    type:"doughnut",
    data:{
      labels:labels,
      datasets:[{
        data:values,
        backgroundColor:[
          "#10b981",
          "#3b82f6",
          "#f59e0b",
          "#6366f1",
          "#ef4444"
        ],
        borderWidth:0
      }]
    },
    options:{
      responsive:true,
      plugins:{
        legend:{position:"bottom"}
      },
      cutout:"65%"
    }
  });

}
// ===============================
// CASHFLOW PROJECTION CHART
// ===============================

let cashflowChartInstance = null;
function renderCashflowChart(){
  const container = document.getElementById("cashflow-chart-container");
  if(!container) return;
  if(cashflowChartInstance){ cashflowChartInstance.destroy(); cashflowChartInstance = null; }
  const scenarios = (window.dashboardSimulations || []).slice(0, 10);
  const coverage=document.getElementById('cashflow-chart-coverage');
  if(coverage){coverage.hidden=true;coverage.textContent='';}
  if(!scenarios.length){
    container.textContent = t("Nessuno scenario salvato.", "No saved scenarios.");
    return;
  }
  container.innerHTML = '<canvas id="cashflowChart"></canvas>';
  const canvas = document.getElementById("cashflowChart");
  canvas.height = 300;
  const amounts = scenarios.map(scenarioCashflow);
  const missing = amounts.filter(value => value === null).length;
  if(missing && coverage){
    coverage.textContent=t(`${missing} scenari senza cashflow verificabile: N/D, esclusi dalle barre.`, `${missing} scenarios have no verifiable cashflow: N/A, omitted from bars.`);
    coverage.hidden=false;
  }
  cashflowChartInstance = new Chart(canvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: scenarios.map((item, index) => `${index + 1} · ${item.city || t("Scenario", "Scenario")}${amounts[index]===null ? t(" · N/D", " · N/A") : ""}`),
      datasets: [{
        label: t("Cashflow annuo stimato per scenario (€)", "Estimated annual cashflow per scenario (€)"),
        data: amounts,
        backgroundColor: amounts.map(value => value >= 0 ? "#087f5b" : "#b4533c"),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {legend: {display: false}, tooltip: {callbacks: {label: context => formatCurrency(context.parsed.y)}}},
      scales: {y: {beginAtZero: true, title: {display: true, text: t("€ / anno", "€ / year")}}}
    }
  });
}

// ===============================
// INVESTMENT INSIGHT ENGINE
// ===============================

function portfolioNarrative(rows){
  const facts = interpretPortfolio(rows);
  const content = {
    empty: [t("Portafoglio da costruire", "Build your portfolio"), t("Conferma una simulazione nel portafoglio o collegala a una proprietà PMS per attivare la sintesi.", "Confirm a simulation in your portfolio or link it to a PMS property to activate the summary."), "#64748b"],
    incomplete: [t("Dati del patrimonio incompleti", "Incomplete portfolio data"), t("Completa ROI equity, capitale proprio e cashflow degli immobili confermati. Non è possibile interpretare il rendimento complessivo con i dati attuali.", "Complete equity ROI, invested equity and cash flow for confirmed properties. The current data does not support an overall return interpretation."), "#64748b"],
    loss: [t("Patrimonio con rendimento negativo", "Portfolio with negative return"), t("ROI o cashflow complessivo sono negativi nelle ipotesi salvate. Verifica gli immobili in perdita, i costi e il finanziamento prima di considerare nuovi investimenti.", "Overall ROI or cash flow is negative under the saved assumptions. Review loss-making properties, costs and financing before considering new investments."), "#ef4444"],
    balanced: [t("Patrimonio in equilibrio", "Portfolio at break-even"), t("Almeno uno tra ROI e cashflow complessivo è pari a zero. Non emerge un margine positivo su entrambi gli indicatori: verifica la tenuta in uno scenario prudente.", "At least one of overall ROI and cash flow is zero. Both indicators do not show a positive margin: check resilience under conservative assumptions."), "#f59e0b"],
    attention: [t("Patrimonio positivo, criticità da verificare", "Positive portfolio, issues to review"), t("Il totale è positivo, ma almeno un immobile ha cashflow negativo o rischio elevato. L'aggregato può nascondere una criticità: verifica ogni immobile.", "The total is positive, but at least one property has negative cash flow or high risk. The aggregate can hide an issue: review each property."), "#f59e0b"],
    financed: [t("Patrimonio senza capitale proprio", "Portfolio with no invested equity"), t("ROI equity non applicabile: il capitale proprio totale è zero. Il cashflow resta disponibile; verifica il suo segno, la leva e la copertura delle rate. Questo caso non è un dato mancante.", "Equity ROI is not applicable: total invested equity is zero. Cash flow remains available; review its sign, leverage and debt coverage. This is not missing data."), "#64748b"],
    positive: [t("Patrimonio con margine positivo stimato", "Portfolio with an estimated positive margin"), t("ROI e cashflow complessivo sono positivi nelle ipotesi salvate. Verifica costi, occupazione e finanziamento in scenari prudenti; il risultato non dimostra incassi reali.", "Overall ROI and cash flow are positive under the saved assumptions. Check costs, occupancy and financing under conservative scenarios; this does not establish actual receipts."), "#10b981"]
  };
  const [title,text,color] = content[facts.status];
  return {...facts,title,text,color};
}

function renderInsight(rows = []){
  const container = document.getElementById("investment-insight");
  if(!container) return;
  const facts = portfolioNarrative(rows);
  container.innerHTML = `<h3 style="color:${facts.color}">${facts.title}</h3>
    <p style="margin-top:10px;color:#475569;font-size:14px">${facts.text}</p>
    <p style="margin-top:8px;color:#64748b;font-size:13px">${t("Ambito: patrimonio confermato · ipotesi finanziarie salvate, non risultati operativi PMS.", "Scope: confirmed portfolio · saved financial assumptions, not PMS operating results.")}</p>`;
}

function renderInvestmentIntelligence(rows = []){
  const container = document.getElementById("investment-intelligence-content");
  const status = document.getElementById("investment-intelligence-status");
  if(!container) return;
  const facts = portfolioNarrative(rows);
  if(status) status.textContent = facts.metrics.count ? t("● PATRIMONIO CONFERMATO", "● CONFIRMED PORTFOLIO") : t("● IN ATTESA DI DATI", "● AWAITING DATA");
  if(!isPro() && !isInvestor()){
    if(status) status.textContent = t("● ANTEPRIMA DEMO", "● DEMO PREVIEW");
    container.innerHTML = `<p>${t("La demo mostra dati di esempio. Con Investor puoi interpretare il tuo patrimonio confermato e individuare immobili da verificare. Pro aggiunge PDF e dashboard-report.", "The demo shows sample data. With Investor you can interpret your confirmed portfolio and identify properties to review. Pro adds PDFs and dashboard reports.")}</p><button type="button" onclick="goToUpgrade()" style="background:#10b981;border:none;padding:10px 14px;border-radius:8px;color:white;font-weight:600;cursor:pointer;">${t("Confronta Investor e Pro", "Compare Investor and Pro")}</button>`;
    return;
  }
  const {metrics} = facts;
  container.innerHTML = `<h3 style="color:${facts.color}">${facts.title}</h3><p>${facts.text}</p>
    <div class="metric"><span>${t("Immobili confermati", "Confirmed properties")}</span><strong>${metrics.count}</strong></div>
    <div class="metric"><span>${rows.some(row=>row.propertyMode==="owned") ? t("ROI sul capitale indicato totale", "Return on total entered capital") : t("ROI sul capitale proprio totale", "Return on total invested equity")}</span><strong>${metrics.equity === 0 ? "N/A" : formatPercent(metrics.weightedROI)}</strong></div>
    <p style="font-size:12px;color:#64748b">${t("Cashflow complessivo diviso per il capitale indicato totale. Include anche gli scenari con capitale zero. Per le case già possedute, il capitale di avvio esclude il valore della casa: se mescoli acquisti e case già possedute, questo indicatore non misura il rendimento dell’intero patrimonio e non consente di confrontare le due basi.", "Total cashflow divided by total entered capital. Includes zero-capital scenarios. For already owned properties, startup capital excludes the house value: when purchases and owned homes are combined, this indicator does not measure return on the entire property asset and does not compare the two capital bases.")}</p>
    <div class="metric"><span>${t("Cashflow annuo stimato", "Estimated annual cash flow")}</span><strong>${formatCurrency(metrics.cashflow)}</strong></div>
    <div class="metric"><span>${t("Rischio medio riconosciuto", "Recognized average risk")} · ${facts.riskCount}/${metrics.count}</span><strong>${facts.averageRisk === null ? "--" : `${Math.round(facts.averageRisk)}/100`}</strong></div>
    <div class="metric"><span>${t("Immobili con cashflow negativo", "Properties with negative cash flow")}</span><strong>${facts.negativeCashflows} · ${t("dati disponibili", "available data")} ${metrics.coverage.cashflow}/${metrics.count}</strong></div>
    <p style="font-size:13px;color:#64748b">${t("Fonte: simulazioni salvate collegate al patrimonio confermato. Rischio medio: media semplice degli indici disponibili, non probabilità di perdita o misura della diversificazione. I dati mancanti non sono stimati.", "Source: saved simulations linked to the confirmed portfolio. Average risk: simple mean of available indices, not a loss probability or a diversification measure. Missing data is not estimated.")}</p>`;
}

// ===============================
// ROI OPTIMIZER ENGINE
// ===============================

function renderROIOptimizer(count,totalROI,totalCapital){  

const container = document.getElementById("roi-optimizer");
if(!container) return;

const avgROI = count ? (totalROI/count) : 0;

const marketROI = 8.4;

/* simulazioni semplici */

let occupancyNeeded = 65;
let adrNeeded = 120;
let priceReduction = 0;

if(avgROI < marketROI){

const gap = marketROI - avgROI;

occupancyNeeded = Math.min(85, Math.round(65 + gap * 1.5));
adrNeeded = Math.round(120 + gap * 5);
priceReduction = Math.min(20, Math.round(gap * 2));

}

/* revenue needed */

const revenueNeeded = Math.round(
adrNeeded * occupancyNeeded * 365 / 100
);  

container.innerHTML = `

<h3>💡 ${t("Ipotesi illustrative sui ricavi","Illustrative revenue assumptions")}</h3>

<p style="margin-top:10px;color:#475569;font-size:14px">
${t(
"Esempio aritmetico sui ricavi: non risolve il ROI o la rata del tuo scenario. Parte da occupazione 65%, tariffa 120 EUR e obiettivo illustrativo 8,4%; le variazioni dipendono da soglie interne, non dalla domanda locale.",
"Arithmetic revenue example: it does not solve your scenario ROI or mortgage payment. Starts from 65% occupancy, EUR120 rate and an illustrative 8.4% target; adjustments follow internal thresholds, not local demand."
)}
</p>

<div class="metric">
<span>${t("Occupazione di esempio","Example occupancy")}</span>
<strong>${occupancyNeeded}%</strong>
</div>

<div class="metric">
<span>${t("Prezzo notte di esempio","Example nightly rate")}</span>
<strong>€${adrNeeded}</strong>
</div>

<div class="metric">
<span>${t("Ricavo annuo dello scenario","Scenario annual revenue")}</span>
<strong>${formatCurrency(revenueNeeded)}</strong>
</div>

<div style="margin-top:12px;color:#64748b;font-size:13px">

${t(
"Variazione illustrativa del prezzo (non una proposta di acquisto)",
"Illustrative price variation (not a purchase offer)"
)}

<strong>${priceReduction}%</strong>

</div>

`;

}

// ===============================
// ROI TARGET CALCULATOR
// ===============================

function scenarioContext(result){
  if(!result) return t("Nessuna simulazione disponibile", "No simulation available");
  const city = escapeDashboardHTML(String(result.city || t("Città non indicata", "City unspecified")));
  const date = escapeDashboardHTML(formatDate(result.createdAt));
  return `${t("Simulazione più recente", "Latest simulation")} · ${city} · ${date} · ROI equity ${formatPercent(result.roi)}`;
}

function renderROITargetCalculator(analyses){
  const container = document.getElementById("roi-target-calculator");
  if(!container) return;
  const selected = analyses?.[0];
  if(!selected){ container.innerHTML = ""; return; }
  const targetROI = 10;
  const result = targetEquity(selected,targetROI);
  const value = result.status === "ready" ? formatCurrency(result.equity) : "--";
  const explanation = result.status === "nonpositive"
    ? t("Con cashflow nullo o negativo, un ROI positivo non è ottenibile riducendo soltanto l'equity a cashflow invariato. Rivedi ricavi, costi e finanziamento nel simulatore.", "With zero or negative cash flow, a positive ROI cannot be achieved solely by reducing equity at unchanged cash flow. Review revenue, costs and financing in the simulator.")
    : result.status === "missing"
    ? t("Servono equity positiva e cashflow annuo riconosciuto per calcolare il target. I dati mancanti non vengono stimati.", "Positive equity and a recognized annual cash flow are required to calculate the target. Missing data is not estimated.")
    : t("Equity teorica = cashflow annuo salvato ÷ 10%. È un rapporto aritmetico, non una proposta di prezzo o mutuo: cambiare equity e finanziamento può cambiare il cashflow e richiede una nuova simulazione.", "Theoretical equity = saved annual cash flow ÷ 10%. This is an arithmetic ratio, not a price or mortgage offer: changing equity and financing can change cash flow and requires a new simulation.");
  container.innerHTML = `<h3>🎯 ${t("Equity teorica al ROI target", "Theoretical equity at target ROI")}</h3>
    <p style="font-size:13px;color:#64748b">${scenarioContext(selected)}</p>
    <div style="font-size:26px;font-weight:700;color:#2563eb">${value}</div>
    <p style="font-size:13px;color:#64748b;margin-top:6px">${explanation}</p>`;
}

// ===============================
// REVENUE SIMULATOR
// ===============================

function renderRevenueSimulator(){

const container = document.getElementById("revenue-simulator");
if(!container) return;

container.innerHTML = `

<h3>📈 ${t("Simulatore ricavi B&B","B&B Revenue Simulator")}</h3>

<div style="margin-top:12px">

<label style="font-size:13px">${t("Occupazione","Occupancy")}</label>
<input type="range" id="occ-slider" min="30" max="90" value="65" style="width:100%">
<div id="occ-value">65%</div>

</div>

<div style="margin-top:12px">

<label style="font-size:13px">${t("Prezzo medio notte","Average nightly rate")}</label>
<input type="range" id="adr-slider" min="50" max="300" value="120" style="width:100%">
<div id="adr-value">€120</div>

</div>

<div style="margin-top:16px;font-size:20px;font-weight:700;color:#2563eb">

<span id="revenue-result">€0</span>

</div>

<div style="font-size:12px;color:#64748b">
${t("Ricavo annuo stimato","Estimated yearly revenue")}
</div>

`;  

updateRevenue();

document.getElementById("occ-slider").addEventListener("input", updateRevenue);
document.getElementById("adr-slider").addEventListener("input", updateRevenue);

}

function updateRevenue(){

const occSlider = document.getElementById("occ-slider");
const adrSlider = document.getElementById("adr-slider");

if(!occSlider || !adrSlider) return;

const occ = occSlider.value;
const adr = adrSlider.value;

document.getElementById("occ-value").textContent = occ + "%";
document.getElementById("adr-value").textContent = "€" + adr;

const revenue = Math.round(adr * occ * 365 / 100);

document.getElementById("revenue-result").textContent =
formatCurrency(revenue);

}

async function deleteAnalysis(e){

const btn = e.target.closest(".delete-analysis");
if(!btn) return;

e.preventDefault();
e.stopPropagation();

const id = btn.dataset.id;

const confirmDelete = confirm(
window.currentLang === "en"
? "Delete this analysis?"
: "Eliminare questa analisi?"
);

if(!confirmDelete) return;

try{

if(!window.currentUser){
  alert("Sessione non valida. Ricarica la pagina.");
  return;
}

const ref = doc(db,"analyses",id);

await runTransaction(db,async tx=>{
  const snap=await tx.get(ref);
  if(!snap.exists())return;
  if(snap.data().uid!==window.currentUser.uid)throw Error("ANALYSIS_OWNER_MISMATCH");
  if(snap.data().propertyId)throw Error("ANALYSIS_LINKED");
  tx.delete(ref);
});



// 🔥 reset dashboard cache
window.__dashboardLoaded = false;
window.__forceReload = true;

await loadDashboard();

}catch(err){

  if(err.message!=="ANALYSIS_LINKED")alert(t("Eliminazione non confermata. Ricarica la dashboard per verificare lo stato prima di riprovare.","Deletion not confirmed. Reload the dashboard to check the current state before retrying."));
  if(err.message==="ANALYSIS_LINKED")alert(t("Questa analisi è collegata a una proprietà. Scollegala da Modifica immobile prima di eliminarla.","This analysis is linked to a property. Unlink it in Edit property before deleting it."));
  dashboardError(
    "Delete error:",
    err
  );

}

}

async function togglePortfolioAnalysis(e){

const btn = e.target.closest(".portfolio-analysis");
if(!btn) return;

e.preventDefault();
e.stopPropagation();

if(!window.currentUser){
  alert(t("Sessione non valida. Ricarica la pagina.", "Invalid session. Reload the page."));
  return;
}

const id = btn.dataset.id;
const isActive = btn.dataset.active === "true";

if(btn.dataset.linked === "true") return;

// Strategic analyses create an actual property through the existing saved batch.
// The portfolio manager keeps its separate remove-scenario action.
if(btn.dataset.action === "create-property"){
  await window.openPropertyFromAnalysis(id);
  return;
}

try{
  btn.disabled = true;

  await updateDoc(
    doc(db, "analyses", id),
    { isPortfolio: !isActive }
  );

  window.__dashboardLoaded = false;
  window.__forceReload = true;
  await loadDashboard();

}catch(err){
  btn.disabled = false;
  dashboardError("Portfolio update error", err);
  alert(t(
    "Impossibile aggiornare il portafoglio. Riprova.",
    "Unable to update the portfolio. Please try again."
  ));
}

}

// ================= DOWNLOAD REPORT DASHBOARD =================

function downloadReport(){ handleReportClick(); }

// Report snapshots require a completed PMS read for the same authenticated owner.
async function getOwnedReportPMS(ownerUid){
  const ready = pms => pms && pms.ownerUid === ownerUid && pms.portalSnapshotReady === true;
  if(!ready(window.rbPMSData)) await loadPMSStats();
  if(auth.currentUser?.uid !== ownerUid || window.currentUser?.uid !== ownerUid || !ready(window.rbPMSData)){
    throw new Error("report/pms_snapshot_unavailable");
  }
  return window.rbPMSData;
}

window.rbBuildPMSOperationalReport = function({month,period,propertyIds}={}){
 const ownerUid=auth.currentUser?.uid;
 if(!ownerUid||window.currentUser?.uid!==ownerUid||!canUseFirestorePMS())throw Error('PMS_REPORT_UNAVAILABLE');
 return ownedPMSReport({snapshot:window.rbPMSData,ownerUid,month,period,propertyIds});
};

// Operational exports are independent of saved investment simulations.
window.openPMSReportDialog = async function(propertyId=''){
  const ownerUid=auth.currentUser?.uid;
  const allowed=()=>auth.currentUser?.uid===ownerUid && window.currentUser?.uid===ownerUid && canExportPMSReport(window.currentUser,window.getUserAccess?.()||{});
  if(!ownerUid || !allowed()){
    if(typeof window.rbShowSalesPause==='function' && window.rbLiveSalesPaused?.()) window.rbShowSalesPause('pro',{reason:'report'});
    else if(typeof startPlanPurchase==='function') startPlanPurchase('pro');
    return;
  }
  try{
    await loadPMSStats({fresh:true});
    if(!allowed())return;
    const snapshot=await getOwnedReportPMS(ownerUid);
    const snapshotAt=new Date().toISOString();
    if(!allowed())return;
    if(propertyId && !snapshot.propertyList?.some(p=>p.id===propertyId))throw Error('REPORT_PROPERTY_NOT_FOUND');
    document.getElementById('pms-operational-export-dialog')?.remove();
    const modal=document.createElement('dialog');modal.id='pms-operational-export-dialog';
    modal.style.cssText='margin:auto;inset:0;font-family:inherit;border:1px solid #dbe5e1;border-radius:18px;padding:24px;width:min(460px,90vw);max-height:85vh;overflow:auto;color:#0f172a;';
    const add=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;modal.appendChild(e);return e;};
    const title=add('h2',t('Report operativo PMS','PMS operations report'));title.id='pms-export-title';modal.setAttribute('aria-labelledby',title.id);
    add('p',t('Esporta dati registrati di proprietà, prenotazioni e lavori. Non serve una simulazione. Ricavi e utile sono misure diverse.','Export recorded property, booking and renovation data. No simulation is required. Revenue and profit are different measures.'));
    const scopeLabel=add('label',t('Ambito del report','Report scope'));scopeLabel.htmlFor='pms-export-scope';
    const scope=add('select');scope.id=scopeLabel.htmlFor;scope.style.cssText='display:block;width:100%;margin:8px 0 16px;padding:10px;';
    for(const p of [{id:'',name:t('Tutte le proprietà','All properties')},...snapshot.propertyList]){const o=document.createElement('option');o.value=p.id;o.textContent=p.name+(p.city?' - '+p.city:'');scope.appendChild(o);}scope.value=propertyId;
    const monthLabel=add('label',t('Mese di competenza','Reporting month'));monthLabel.htmlFor='pms-export-month';
    const month=add('input');month.type='month';month.id=monthLabel.htmlFor;const now=new Date();month.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');month.style.cssText='display:block;width:100%;box-sizing:border-box;margin:8px 0 16px;padding:10px;';
    add('p',t('PDF riservato a Pro. Non include nomi degli ospiti, ROI, cashflow, stime fiscali o previsioni.','Pro-only PDF. Excludes guest names, ROI, cashflow, tax estimates and forecasts.'));
    const status=add('p');status.setAttribute('role','status');
    const close=add('button',t('Chiudi','Close'));close.type='button';
    const download=add('button',t('Scarica PDF operativo','Download operations PDF'));download.type='button';download.className='btn-dashboard';download.style.marginLeft='12px';
    const cleanup=()=>{document.removeEventListener('rb_auth_ready',onAuth);document.removeEventListener('rb_language_changed',onLanguage);modal.remove();};
    const onAuth=()=>{if(!allowed())cleanup();};const onLanguage=()=>cleanup();
    document.addEventListener('rb_auth_ready',onAuth);document.addEventListener('rb_language_changed',onLanguage);
    close.onclick=()=>modal.close();modal.addEventListener('close',cleanup,{once:true});
    download.onclick=async()=>{
      download.disabled=true;status.textContent=t('Preparazione report...','Preparing report...');
      try{
        if(!allowed())throw Error('REPORT_ACCESS_CHANGED');
        const report=buildPMSOperationalReport({snapshot,ownerUid,propertyId:scope.value,month:month.value,generatedAt:snapshotAt});
        const JsPDF=window.jspdf?.jsPDF;if(!JsPDF)throw Error('PDF_UNAVAILABLE');
        const pdf=renderPMSOperationalPDF(report,{jsPDF:JsPDF,lang:window.currentLang});
        if(!allowed())throw Error('REPORT_ACCESS_CHANGED');
        const suffix=report.scope==='property'?'Proprieta':'Portfolio';
        pdf.save('RendimentoBB-PMS-'+suffix+'-'+report.month+'.pdf');
        status.textContent=t('Report generato dai dati registrati.','Report generated from recorded data.');
      }catch(error){status.textContent=t('Report non disponibile: verifica mese, accesso e dati, poi riprova.','Report unavailable: check month, access and records, then retry.');}
      finally{download.disabled=false;}
    };
    document.body.appendChild(modal);modal.showModal();
  }catch(error){alert(t('Impossibile leggere i dati PMS. Ricarica e riprova.','Unable to read PMS data. Reload and retry.'));}
};

// Fresh, owner-scoped inputs; raw analyses preserve absent values instead of normalized zeros.
window.openPropertyPerformance = async function(propertyId=''){
  const ownerUid=auth.currentUser?.uid;
  const allowed=()=>Boolean(ownerUid && auth.currentUser?.uid===ownerUid && window.currentUser?.uid===ownerUid && canExportPMSReport(window.currentUser,window.getUserAccess?.()||{}));
  if(!allowed()){
    if(typeof window.rbShowSalesPause==='function')window.rbShowSalesPause('pro',{reason:'report'});
    return;
  }
  try{
    await loadPMSStats({fresh:true});
    if(!allowed())return;
    const snapshot=await getOwnedReportPMS(ownerUid);
    const result=await getDocsFromServer(query(collection(db,'analyses'),where('uid','==',ownerUid)));
    if(!allowed())return;
    const analyses=result.docs.map(item=>({...item.data(),id:item.id}));
    showPropertyPerformance({snapshot,analyses,ownerUid,propertyId,allowed,lang:window.currentLang,
      jsPDF:window.jspdf?.jsPDF,onEdit:id=>window.openPropertyEditor(id),
      subscribeAuth:callback=>onAuthStateChanged(auth,callback)});
  }catch(error){alert(t('Analisi non disponibile: verifica accesso e connessione, poi riprova.','Analysis unavailable: check access and connection, then retry.'));}
};

// ================= REPORT CLICK HANDLER (FIX FLOW) =================
async function handleReportClick(){
  const analysisId=arguments[0]||"";

  const access=window.getUserAccess?.()||{};
  const isPro=canExportPMSReport(window.currentUser,access);

  // 🔒 NON PRO → upgrade
  if(!isPro){

    window.rbShowSalesPause?.('pro',{reason:'report'});

    return;
  }

  // ✅ PRO → DASHBOARD REPORT
  const data = analysisId ? (window.dashboardSimulations||[]).find(item=>item.id===analysisId) : window.bestInvestmentData;
  const price = Number(data?.propertyPrice ?? data?.price);
  if(!data || !Number.isFinite(price) || price < 0 || (price === 0 && data.propertyMode !== "owned" && data.assumptions?.source !== "owned_property")){
    alert(t(
      "Salva una simulazione valida prima di aprire il report professionale.",
      "Save a valid simulation before opening the professional report."
    ));
    return;
  }
  const reportOwner = auth.currentUser?.uid;
  if(!reportOwner) return;

  // Il report finanziario non dipende dalla disponibilità dei dati PMS.
  // Se lo snapshot operativo non è pronto, il report si apre senza inventare
  // metriche PMS; la pagina report gestisce i dati operativi assenti.
  let reportPMS = null;
  let reporting = null;
  try{
    await loadPMSStats({fresh:true});
    const pms = await getOwnedReportPMS(reportOwner);
    const records=await getDocsFromServer(query(collection(db,'analyses'),where('uid','==',reportOwner)));
    if(auth.currentUser?.uid!==reportOwner||window.currentUser?.uid!==reportOwner)return;
    reporting=buildReportContext({ownerUid:reportOwner,snapshot:pms,analyses:records.docs.map(item=>({...item.data(),id:item.id}))});
    reportPMS = {
      properties: Number(pms.properties || 0),
      bookings: Number(pms.bookings || 0),
      totalRevenue: Number(pms.totalRevenue || 0),
      occupancy: Number(pms.occupancy || 0),
      adr: Number(pms.adr || 0),
      revpar: Number(pms.revpar || 0),
      guests: Number(pms.guests || 0),
      attentionCount: Number(pms.attentionCount || 0),
      arrivalsToday: Number(pms.arrivalsToday || 0),
      departuresToday: Number(pms.departuresToday || 0),
      renovationList: Array.isArray(pms.renovationList)
        ? pms.renovationList.slice(0, 30).map(item => ({
            propertyName: String(item.propertyName || "").slice(0, 120),
            city: String(item.city || "").slice(0, 80),
            status: String(item.status || "").slice(0, 40),
            progressPercent: Number(item.progressPercent || 0),
            plannedTotal: Number(item.plannedTotal || 0),
            actualSpent: Number(item.actualSpent || 0),
            controlLevel: String(item.controlLevel || "").slice(0, 30)
          }))
        : []
    };
  }catch(error){
    dashboardDebug("Optional PMS snapshot unavailable for investment report", error);
  }
  // Non procedere se la sessione è cambiata durante la lettura asincrona.
  if(auth.currentUser?.uid !== reportOwner || window.currentUser?.uid !== reportOwner || !canExportPMSReport(window.currentUser,window.getUserAccess?.()||{})) return;
  const choices = [data, ...(window.dashboardSimulations || []).filter(item => item !== data)];
  if(!analysisId && reporting){
    const linked = new Set(reportCatalogue(reporting,reportOwner)
      .filter(entry => entry.linkState === 'linked').map(entry => entry.id));
    const index = choices.findIndex(item => {
      const amount = Number(item.propertyPrice ?? item.price);
      return linked.has(item.id) && Number.isFinite(amount) &&
        (amount > 0 || (amount === 0 && (item.propertyMode === 'owned' || item.assumptions?.source === 'owned_property')));
    });
    if(index > 0) choices.unshift(...choices.splice(index,1));
  }
  window.RBReportCache.write(
    reportOwner,
    choices,
    {generatedAt: new Date().toISOString(), ...(reportPMS ? {pms: reportPMS} : {}), ...(reporting?{reporting}:{})},
    sessionStorage, localStorage
  );

  const params = new URLSearchParams({source: "dashboard"});

  window.location.href =
    "/dashboard-report/?" + params.toString();
}


// ================= GLOBAL CLICK HANDLER =================

document.addEventListener("click",(e)=>{

  if(e.target.closest(".portfolio-analysis")){
    togglePortfolioAnalysis(e);
  }

  if(e.target.closest(".delete-analysis")){
    deleteAnalysis(e);
  }

  if(e.target.closest("#download-report, [data-dashboard-report='true']")){
    handleReportClick(e.target.closest("#download-report, [data-dashboard-report='true']")?.dataset.analysisId || "");
  }

});

// ================= UPGRADE =================
window.goToUpgrade = function(){

  const access = window.getUserAccess?.();

  if(!access){
    window.location.href = "/#pricing";
    return;
  }

  // 🔒 NON LOGGATO → INVESTOR
  if(!access.isLogged || access.isFree){
    if(typeof startPlanPurchase === "function"){
      startPlanPurchase("investor");
    }else{
      window.location.href = "/#pricing";
    }
    return;
  }

  // 🟡 INVESTOR → PRO (🔥 FIX PRINCIPALE)
  if(access.isInvestor){
    if(typeof startPlanPurchase === "function"){
      startPlanPurchase("pro", {
  source: "dashboard",
  trigger: "roi_block",
});
    }else{
      window.location.href = "/#pricing";
    }
    return;
  }

  // 🟢 PRO → niente
  if(access.isPro || access.isAdmin){
    return;
  }

};

// ================= HERO MARKET BACKGROUND =================

function updateMarketHero(city){

city = referenceCity(safeCity(city));

const hero = document.getElementById("market-hero-bg");
const title = document.getElementById("market-hero-title");

if(!hero) return;

const images = {
roma:"/img/roma-dashboard.jpg",
napoli:"/img/napoli-dashboard.jpg",
milano:"/img/milano-dashboard.jpg",
firenze:"/img/firenze-dashboard.jpg"
};

const names = {
roma:"Roma",
napoli:"Napoli",
milano:"Milano",
firenze:"Firenze"
};

/* ================= HERO CONTENT ================= */

const HERO_CONTENT = {
roma:["Scenario illustrativo su Roma", "Verifica prezzi e domanda nella zona", "Confronta ricavi, costi e finanziamento"],
napoli:["Scenario illustrativo su Napoli", "Verifica prezzi e domanda nella zona", "Confronta ricavi, costi e finanziamento"],
milano:["Scenario illustrativo su Milano", "Verifica prezzi e domanda nella zona", "Confronta ricavi, costi e finanziamento"],
firenze:["Scenario illustrativo su Firenze", "Verifica prezzi e domanda nella zona", "Confronta ricavi, costi e finanziamento"]
};

/* ================= MARKET STATS ================= */

const market = illustrativeCityReference(window.marketData,city);

const stats = document.querySelector(".market-hero-stats");

if(stats&&!market)stats.textContent=t("Dati territoriali non disponibili per la città selezionata", "Territorial data unavailable for the selected city");
if(stats && market){

stats.innerHTML = `
<div>
<div style="font-size:13px;color:#64748b">
${t("ROI equity medio degli scenari","Average scenario equity ROI")}
</div>
<div style="font-size:22px;font-weight:600;color:#10b981">
${market.roi}%
</div>
</div>

<div>
<div style="font-size:13px;color:#64748b">
${t("Occupazione","Occupancy")}
</div>
<div style="font-size:22px;font-weight:600">
${market.occupancy}%
</div>
</div>

<div>
<div style="font-size:13px;color:#64748b">
${t("Prezzo medio notte","Average nightly rate")}
</div>
<div style="font-size:22px;font-weight:600">
€${market.adr}
</div>
</div>
`;
}

const image=images[city];hero.style.backgroundImage=image?`url('${image}')`:'none';
const chosen=document.getElementById('city-select');const cityName=names[city]||chosen?.selectedOptions?.[0]?.textContent||city;
if(title)title.innerText=t('Scenari per ','Scenarios for ')+cityName;

/* ================= DESCRIZIONE RANDOM ================= */

const subtitle = hero.querySelector("div div:nth-child(2)");

if(subtitle && !HERO_CONTENT[city]) subtitle.innerText=t("Costruisci lo scenario con i dati del tuo immobile; nessun benchmark locale disponibile.","Build a scenario using your property inputs; no local benchmark available.");
if(subtitle && HERO_CONTENT[city]){

const randomText =
HERO_CONTENT[city][Math.floor(Math.random()*HERO_CONTENT[city].length)];

subtitle.innerText = randomText;

}
  
}

// ================= VERDICT ENGINE =================

function generateInvestmentVerdict(result){
  if(!result) return null;
  const roi = financialNumber(result.roi);
  const cashflow = financialNumber(result.net ?? result.cashflow);
  const risk = financialNumber(result.risk);
  const zeroCapital=financialNumber(result.equity)===0;
  if(zeroCapital&&cashflow!==null&&risk!==null&&risk>=0&&risk<=100){
    const owned=result.propertyMode==='owned';
    return {type:'capital_zero',color:cashflow<0||risk>=70?'#ef4444':'#64748b',title:t('ROI sul capitale non applicabile','Return on capital not applicable'),subtitle:t('CAPITALE INDICATO PARI A ZERO','ZERO ENTERED CAPITAL'),action:t('Verifica cashflow, costi e finanziamento','Check cash flow, costs and financing'),message:(owned?t('Immobile già posseduto: il valore della casa resta escluso dal capitale di avvio. ','Already owned property: the house value stays outside startup capital. '):t('Scenario senza capitale proprio indicato. ','Scenario with no entered equity. '))+t('Il ROI e il recupero del capitale non sono calcolabili su una base zero. Cashflow e rischio disponibili restano valutabili nelle ipotesi salvate; non sono risultati operativi verificati.','ROI and capital recovery cannot be calculated on a zero base. Available cash flow and risk can still be reviewed under saved assumptions; they are not verified operating results.')};
  }
  if(roi === null || cashflow === null || risk === null || risk < 0 || risk > 100){
    return {type:"incomplete",color:"#64748b",title:t("Dati dello scenario incompleti", "Incomplete scenario data"),subtitle:t("COMPLETA I DATI", "COMPLETE THE DATA"),action:t("Completa ROI, cashflow e rischio", "Complete ROI, cash flow and risk"),message:t("Non è possibile formulare una sintesi coerente con i dati riconosciuti. I valori mancanti non sono considerati zero.", "The recognized data does not support a coherent summary. Missing values are not treated as zero.")};
  }
  // A saved score assessment is authoritative; do not reclassify it from ROI alone.
  const canonical = String(result.verdict ?? '').trim().toUpperCase();
  if(['BUY','ACQUISTA'].includes(canonical)){
    return {type:'excellent',color:'#10b981',title:t('Scenario favorevole nelle ipotesi','Favorable scenario under assumptions'),subtitle:t('ESITO DEL MODELLO SALVATO','SAVED MODEL ASSESSMENT'),action:t('Verifica le ipotesi prudenti','Check conservative assumptions'),message:t('Valutazione della singola simulazione salvata. Verifica costi, domanda e finanziamento prima di decidere.','Assessment of the individual saved simulation. Verify costs, demand and financing before deciding.')};
  }
  if(['WAIT','WATCH','ATTENDI'].includes(canonical)){
    return {type:'good',color:'#f59e0b',title:t('Ipotesi da verificare','Assumptions to review'),subtitle:t('ESITO DEL MODELLO SALVATO','SAVED MODEL ASSESSMENT'),action:t('Confronta uno scenario prudente','Compare a conservative scenario'),message:t('Il modello salvato richiede una verifica delle ipotesi, anche con ROI e cashflow positivi.','The saved model requires a review of assumptions, even with positive ROI and cashflow.')};
  }
  if(['AVOID','NO_BUY','EVITA'].includes(canonical)){
    return {type:'risk',color:'#ef4444',title:t('Scenario critico nelle ipotesi','Critical scenario under assumptions'),subtitle:t('ESITO DEL MODELLO SALVATO','SAVED MODEL ASSESSMENT'),action:t('Rivedi le ipotesi prima di decidere','Review assumptions before deciding'),message:t('Il modello salvato rileva criticità: rivedi costi, domanda e finanziamento.','The saved model identifies issues: review costs, demand and financing.')};
  }
  if(roi < 0 || cashflow < 0 || risk >= 70){
    return {type:"risk",color:"#ef4444",title:t("Scenario con criticità", "Scenario with issues"),subtitle:t("VERIFICA PERDITE E RISCHIO", "REVIEW LOSSES AND RISK"),action:t("Rivedi le ipotesi prima di decidere", "Review assumptions before deciding"),message:t("Lo scenario ha ROI negativo, cashflow negativo o un indice di rischio elevato. Il solo ROI positivo non compensa queste criticità.", "The scenario has negative ROI, negative cash flow or a high risk index. Positive ROI alone does not offset these issues.")};
  }
  if(roi >= 10 && cashflow > 0){
    return {type:"excellent",color:"#10b981",title:t("Scenario con indicatori positivi", "Scenario with positive indicators"),subtitle:t("SCENARIO FAVOREVOLE NEL MODELLO", "FAVORABLE SCENARIO UNDER THE MODEL"),action:t("Verifica le ipotesi prudenti", "Check conservative assumptions"),message:t("ROI equity almeno 10%, cashflow positivo e rischio inferiore a 70/100 nelle ipotesi salvate. Non è un confronto con dati di mercato verificati né una garanzia di rendimento.", "Equity ROI of at least 10%, positive cash flow and risk below 70/100 under saved assumptions. This is not a comparison with verified market data or a return guarantee.")};
  }
  return {type:"good",color:"#f59e0b",title:t("Scenario da approfondire", "Scenario to review"),subtitle:t("VERIFICA MARGINE E SOSTENIBILITÀ", "CHECK MARGIN AND SUSTAINABILITY"),action:t("Confronta uno scenario prudente", "Compare a conservative scenario"),message:t("ROI e cashflow non sono negativi, ma il margine richiede un approfondimento. Verifica costi, occupazione e finanziamento prima di decidere.", "ROI and cash flow are not negative, but the margin requires further review. Check costs, occupancy and financing before deciding.")};
}

// ================= VERDICT RENDER =================

function renderInvestmentVerdict(result){

const container = document.getElementById("investment-verdict");
if(!container) return;

const verdict = generateInvestmentVerdict(result);
if(!verdict){ container.innerHTML = ""; return; }

container.innerHTML = `

<div style="display:flex;flex-direction:column;gap:10px;">
<p style="font-size:13px;color:#64748b">${scenarioContext(result)} · ${t("Verdetto della singola simulazione, non del patrimonio", "Single-simulation assessment, not a portfolio assessment")}</p>

<h2 style="
font-size:30px;
font-weight:900;
color:${verdict.color};
letter-spacing:-0.5px;
">
${verdict.title}
</h2>

<div style="
font-size:20px;
font-weight:800;
color:${verdict.color};
margin-top:6px;
">
${verdict.subtitle}

</div>

${
!(isPro() || isInvestor())
? `
<div style="
margin-top:16px;
padding:16px;
border-radius:12px;
background:linear-gradient(135deg,#f8fafc,#eef2f7);
text-align:center;
">

<div style="font-size:14px;font-weight:600;margin-bottom:8px">
💡 ${t(
  "Esplora lo scenario dimostrativo",
  "Explore the illustrative scenario"
)}
</div>

<div style="font-size:13px;color:#64748b;margin-bottom:12px">
${t(
  "Con Investor confronti le tue ipotesi e gestisci gli immobili nel PMS.",
  "With Investor you compare your assumptions and manage properties in the PMS."
)}
</div>

<button onclick="goToUpgrade()" style="
background:#10b981;
color:white;
border:none;
padding:12px 16px;
border-radius:10px;
font-weight:700;
cursor:pointer;
">
🚀 ${t(
"Confronta Investor e Pro",
"Compare Investor and Pro"
)}
</button>

</div>
`
: ""
}

<div style="
font-size:14px;
color:#64748b;
line-height:1.6;
font-weight:500;
">

${t("Sintesi delle ipotesi salvate: non certifica incassi reali né costituisce una valutazione bancaria.", "Summary of saved assumptions: it does not certify actual receipts or constitute a bank assessment.")}

</div>

<div style="font-size:15px;margin-top:6px;color:#0f172a;">
${verdict.message}
</div>

<div style="margin-top:12px;font-weight:600;">
👉 ${t("Consiglio","Advice")}: ${verdict.action}
</div>

${
!(isPro() || isInvestor())
? `
<div style="
margin-top:16px;
padding:14px;
border-radius:12px;
background:linear-gradient(135deg,#0f172a,#1e293b);
color:white;
text-align:center;
">

<div style="font-size:13px;margin-bottom:8px">
${t(
"Vuoi sapere come migliorare questo investimento?",
"Want to improve this investment?"
)}
</div>

<button onclick="goToUpgrade()" style="
background:#10b981;
border:none;
padding:10px 14px;
border-radius:8px;
color:white;
font-weight:600;
cursor:pointer;
">
${t("Confronta Investor e Pro","Compare Investor and Pro")}
</button>

</div>
`
: `
<div style="
margin-top:12px;
padding:12px;
border-radius:10px;
background:rgba(16,185,129,0.08);
font-size:13px;
color:#065f46;
">
💡 ${t(
"Verifica tariffe, occupazione, costi e finanziamento con ipotesi prudenti. Con capitale zero, il ROI non è applicabile.",
"Check rates, occupancy, costs and financing under conservative assumptions. With zero capital, ROI is not applicable."
)}
</div>
`
}

</div>
`;

}

function showGuestPopup(){

  closeAllOverlays(); // 🔥 FIX VERO

  const popup = document.createElement("div");
  popup.id = "guest-popup";

  popup.innerHTML = `

  <div style="
    position:fixed;
    inset:0;
    background:rgba(15,23,42,0.65);
    backdrop-filter:blur(6px);
    display:flex;
    align-items:center;
    justify-content:center;
    z-index:999999;
    animation:fadeIn 0.25s ease;
  ">

    <div style="
      background:white;
      padding:30px;
      border-radius:16px;
      max-width:420px;
      width:90%;
      text-align:center;
      box-shadow:0 30px 80px rgba(0,0,0,0.25);
      position:relative;
    ">

      <!-- ❌ CLOSE -->
      <button onclick="document.getElementById('guest-popup').remove()" style="
        position:absolute;
        top:12px;
        right:12px;
        background:none;
        border:none;
        font-size:18px;
        cursor:pointer;
        color:#64748b;
      ">✕</button>

      <!-- 🚀 TITLE -->
      <h2 style="margin-bottom:10px;font-size:22px;font-weight:700;">
        🚀 ${t("Scopri la tua redditività reale","Discover your real ROI")}
      </h2>

      <!-- 💬 SUB -->
      <p style="color:#64748b;font-size:14px;margin-bottom:20px;line-height:1.5">
        ${t(
        "Accedi per salvare le analisi, confrontare gli scenari e consultare i risultati nella dashboard.",
        "Sign in to save analyses, compare scenarios and review results in your dashboard."
        )}
      </p>

      <!-- CTA -->
      <div style="
        display:flex;
        flex-direction:column;
        gap:12px;
      ">

        <!-- LOGIN -->
        <button onclick="window.location.href='/login/'" style="
          background:#10b981;
          color:white;
          border:none;
          padding:14px;
          border-radius:10px;
          font-weight:700;
          cursor:pointer;
          font-size:14px;
          box-shadow:0 10px 25px rgba(16,185,129,0.3);
          transition:0.2s;
        ">
          🔓 ${t("Accedi e analizza","Login & analyze")}
        </button>

        <!-- REGISTER -->
        <button onclick="window.location.href='/login/'" style="
          background:#0f172a;
          color:white;
          border:none;
          padding:14px;
          border-radius:10px;
          font-weight:700;
          cursor:pointer;
          font-size:14px;
        ">
          🚀 ${t("Registrati gratis","Create free account")}
        </button>

        <!-- GUEST -->
        <button onclick="document.getElementById('guest-popup').remove()" style="
          background:none;
          border:none;
          color:#64748b;
          margin-top:6px;
          cursor:pointer;
          font-size:12px;
        ">
          ${t("Continua senza account","Continue as guest")}
        </button>

      </div>

      <!-- TRUST -->
      <div style="
        margin-top:18px;
        font-size:11px;
        color:#94a3b8;
      ">
        ${t(
        "Nessuna carta richiesta • Accesso immediato",
        "No credit card required • Instant access"
        )}
      </div>

    </div>
  </div>

  <style>
  @keyframes fadeIn{
    from{opacity:0; transform:scale(0.98);}
    to{opacity:1; transform:scale(1);}
  }
  </style>

  `;

  document.body.appendChild(popup);
}

function showInvestorOverlay(){

  closeAllOverlays();

  const best = window.bestInvestmentData || {};
  const roi = best.roi || 0;
  const price = best.price || 0;

  const potentialProfit =
  Number(best.net || 0);

  // 🔥 SOURCE OF TRUTH
  const isInvestor = window.RB_USER?.isInvestor;

  const overlay = document.createElement("div");
  overlay.id = "investor-overlay";

  overlay.innerHTML = `
<div style="
  position:fixed;
  inset:0;
  background:radial-gradient(circle at center, rgba(15,23,42,0.78), rgba(15,23,42,0.95));
  backdrop-filter:blur(10px);
  display:flex;
  align-items:center;
  justify-content:center;
  z-index:999999;
">

  <div style="
    background:white;
    padding:36px;
    border-radius:20px;
    max-width:440px;
    width:92%;
    text-align:center;
    box-shadow:0 50px 120px rgba(0,0,0,0.4);
    position:relative;
    animation:fadeIn 0.35s ease;
  ">

    <!-- CLOSE -->
    <button onclick="document.getElementById('investor-overlay').remove()" style="
      position:absolute;
      top:14px;
      right:14px;
      border:none;
      background:none;
      font-size:18px;
      cursor:pointer;
      color:#94a3b8;
    ">✕</button>

    <!-- BADGE -->
    <div style="
      font-size:12px;
      color:#f59e0b;
      font-weight:700;
      margin-bottom:8px;
      letter-spacing:0.6px;
    ">
      ⚠️ ${t("ATTENZIONE","WARNING")}
    </div>

    <!-- TITLE DINAMICO -->
    <h2 style="
      font-size:26px;
      font-weight:900;
      line-height:1.25;
      margin-bottom:10px;
      letter-spacing:-0.5px;
    ">
      ${t(
        isInvestor
          ? "Stai perdendo dati critici"
          : "Stai prendendo una decisione alla cieca",
        isInvestor
          ? "You are missing critical data"
          : "You are making a blind investment decision"
      )}
    </h2>

    <!-- SUB -->
    <p style="
      font-size:14px;
      color:#64748b;
      margin-bottom:20px;
      line-height:1.5;
    ">
      ${t(
        "Valuta tutti i dati disponibili prima di prendere una decisione di investimento.",
        "Review all available data before making an investment decision."
      )}
    </p>

    <!-- MONEY BLOCK -->
    <div style="
      background:linear-gradient(135deg,#ecfdf5,#f0fdf4);
      border-radius:16px;
      padding:22px;
      margin-bottom:16px;
      box-shadow:inset 0 1px 0 rgba(255,255,255,0.6);
    ">

      <div id="rb-profit-number" style="
        font-size:42px;
        font-weight:900;
        color:#10b981;
        margin-bottom:6px;
        letter-spacing:-1px;
      ">
        ${formatCurrency(0)}
      </div>

      <div style="
        font-size:13px;
        color:#065f46;
        font-weight:600;
      ">
        ${t(
          "profitto annuo dello scenario demo",
          "annual profit of the demo scenario"
        )}
      </div>

      <!-- 🔥 NUOVO TRIGGER PSICOLOGICO -->
      <div style="
        font-size:12px;
        color:#ef4444;
        margin-top:8px;
        font-weight:600;
      ">
        ${
          isInvestor
          ? t(
              "Stai vedendo solo una parte dei dati reali",
              "You are seeing only a fraction of real data"
            )
          : t(
              "Dato stimato senza analisi completa",
              "Estimated data without full analysis"
            )
        }
      </div>

    </div>

    <!-- URGENCY -->
    <div style="
      font-size:13px;
      color:#ef4444;
      margin-bottom:18px;
      font-weight:600;
    ">
      ⚠️ ${t(
        "Senza analisi avanzata potresti sovrastimare i guadagni",
        "Without advanced analysis you may overestimate profits"
      )}
    </div>

    <!-- EXPLANATION -->
    <div style="
      font-size:13px;
      color:#475569;
      margin-bottom:24px;
      line-height:1.5;
    ">
      ${t(
        "Stai decidendo senza dati su prezzo, occupazione e rischio reale.",
        "You are deciding without real data on pricing, occupancy and risk."
      )}
    </div>

    <!-- CTA -->
    <button onclick="goToUpgrade()" style="
      background:linear-gradient(135deg,#10b981,#34d399);
      color:white;
      border:none;
      padding:16px;
      border-radius:14px;
      font-weight:900;
      cursor:pointer;
      width:100%;
      font-size:16px;
      box-shadow:0 15px 35px rgba(16,185,129,0.45);
      transition:all 0.2s ease;
    ">
      🚀 ${
        isInvestor
        ? t("Passa a PRO e sblocca tutto","Upgrade to PRO and unlock everything")
        : t("Sblocca analisi reale","Unlock real analysis")
      }
    </button>

    <!-- TRUST -->
    <div style="
      margin-top:16px;
      font-size:11px;
      color:#94a3b8;
    ">
      ${t(
        "Accesso immediato • Nessuna carta richiesta",
        "Instant access • No credit card required"
      )}
    </div>

  </div>
</div>

<style>
@keyframes fadeIn{
  from{opacity:0; transform:scale(0.96);}
  to{opacity:1; transform:scale(1);}
}
</style>
`;

  document.body.appendChild(overlay);

  // 🔥 ANIMAZIONE NUMERO
  setTimeout(()=>{
    const el = document.getElementById("rb-profit-number");
    if(!el) return;

    let current = 0;
    const target = potentialProfit;
    const step = target / 25;

    const interval = setInterval(()=>{
      current += step;

      if(current >= target){
        current = target;
        clearInterval(interval);
      }

      el.innerText = formatCurrency(Math.round(current));
    }, 20);

  }, 300);

}
function unlockProContent(){

  
  // 🔥 rimuove blur SOLO dagli elementi giusti (non tutto il DOM)
  const ids = [
    "roi-chart-container",
    "cashflow-chart-container",
    "city-roi-chart",
    "city-distribution-chart",
    "roi-optimizer",
    "investment-ranking",
    "best-investment"
  ];

  ids.forEach(id=>{
    const el = document.getElementById(id);
    if(!el) return;

    el.style.filter = "none";
    el.style.pointerEvents = "auto";
    el.style.opacity = "1";

    el.classList.remove("pro-lock");
    el.classList.remove("pro-blur");
  });

  // 🔥 IMPORTANTISSIMO → rimuove blur dal MAIN (overlay effect)
  const main = document.querySelector("main");
  if(main){
    main.style.filter = "none";
    main.style.pointerEvents = "auto";
    main.style.opacity = "1";
  }

  // 🔥 chiude overlay se aperto
  const overlay = document.getElementById("pro-overlay");
  if(overlay){
    overlay.style.display = "none";
  }

}

function renderUpgradeTrigger(best){
  const container = document.getElementById("upgrade-trigger");
  if(!container) return;
  container.style.display = "none";
  container.innerHTML = "";
  if(isPro() || isInvestor()) return;
  container.style.display = "block";
  container.innerHTML = `<div style="background:linear-gradient(135deg,#0f172a,#1e293b);color:white;padding:22px;border-radius:18px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,0.25);">
    <div style="font-size:20px;font-weight:700;margin-bottom:10px">${t("Dalla demo al tuo patrimonio", "From the demo to your portfolio")}</div>
    <div style="font-size:14px;opacity:0.85;margin-bottom:16px">${t("Qui esplori dati dimostrativi. Con Investor salvi le tue simulazioni, colleghi gli immobili e gestisci il PMS.", "Here you explore illustrative data. With Investor you save your simulations, link properties and manage the PMS.")}</div>
    <div style="font-size:13px;color:#94a3b8;margin-bottom:18px">${t("Pro aggiunge PDF e dashboard-report. Le simulazioni sono stime, non promesse di guadagno.", "Pro adds PDFs and dashboard reports. Simulations are estimates, not earnings promises.")}</div>
    <button type="button" onclick="goToUpgrade()" style="background:#10b981;border:none;padding:14px 20px;border-radius:12px;font-weight:700;cursor:pointer;font-size:15px;">${t("Confronta Investor e Pro", "Compare Investor and Pro")}</button>
  </div>`;
}

// ================= ROI MARKET COMPARISON =================

function renderROIMarketComparison(rows = []){
  const container = document.getElementById("roi-market-comparison");
  if(!container) return;
  const metrics = summarizeInvestments(rows);
  const reference = 8.4; // Existing illustrative value, not a verified market feed.
  const diff = metrics.weightedROI === null ? null : metrics.weightedROI - reference;
  container.innerHTML = `<h3>📊 ${t("Patrimonio e riferimento dimostrativo", "Portfolio and illustrative reference")}</h3>
    <div style="margin-top:14px;font-size:28px;font-weight:700;color:#64748b;">${diff === null ? "--" : `${diff >= 0 ? "+" : ""}${new Intl.NumberFormat(window.currentLang === "it" ? "it-IT" : "en-US", {maximumFractionDigits:1}).format(diff)} ${t("punti percentuali", "percentage points")}`}</div>
    <p style="margin-top:6px;color:#64748b;font-size:14px">${diff === null ? t("Conferma gli immobili e completa ROI ed equity per rendere disponibile il confronto.", "Confirm properties and complete ROI and equity to enable the comparison.") : t("Scarto aritmetico tra ROI equity ponderato del patrimonio e riferimento di esempio 8,4%. Fonte, periodo, zona, tipologia e capienza non documentati; costi e leva del riferimento ignoti. Le basi non sono comparabili: lo scarto non valuta la performance.", "Arithmetic difference between portfolio equity-weighted ROI and the 8.4% sample reference. Reference source, period, district, type and capacity undocumented; reference costs and leverage unknown. Bases are not comparable: this gap does not assess performance.")}</p>`;
}
function lockInvestorPreview(){

const elementsToBlur = [

  "roi-target-calculator",
  "cashflow-chart-container",
  "investment-insight",
  "city-distribution-chart",
  "executive-summary",
  "pms-performance-chart",
  "properties-list"

];

  elementsToBlur.forEach(id=>{

  const el = document.getElementById(id);

  if(!el) return;

  el.style.filter = "blur(6px)";
  el.style.pointerEvents = "none";
  el.style.userSelect = "none";
  el.classList.add("rb-locked");
  el.style.opacity = "0.65";

});

  // ❌ NON bloccare tutta la dashboard
// showProOverlay();

// ✅ SOLO teaser, niente overlay globale

  // 🔥 SOLO QUI CONTROLLO DUPLICAZIONE
  if(document.getElementById("investor-banner")) return;

  const banner = document.createElement("div");
  banner.id = "investor-banner";

  banner.innerHTML = `
  <div style="
  position:fixed;
  bottom:20px;
  left:50%;
  transform:translateX(-50%);
  background:#0f172a;
  color:white;
  padding:14px 20px;
  border-radius:12px;
  box-shadow:0 10px 30px rgba(0,0,0,0.3);
  z-index:10000;
  font-size:14px;
  ">

  👀 ${t(
  "Modalità preview attiva – stai vedendo solo il 30% dei dati",
  "Preview mode active – you are seeing only 30% of the data"
  )}

  </div>
  `;

  document.body.appendChild(banner);
}

// =====================================
// 🏠 PROPERTY MODAL
// =====================================

function updatePropertyTouristTaxVisibility(){
  const enabled = document.getElementById("property-tourist-tax-enabled")?.value === "true";
  const fields = document.getElementById("property-tourist-tax-fields");
  if(fields) fields.style.display = enabled ? "block" : "none";
}

window.openPropertyFromAnalysis = async function(analysisId){
  if(!window.currentUser || !canUseFirestorePMS()) return;
  const analysis = (window.dashboardSimulations || []).find(item => item.id === analysisId);
  if(!analysis) return;
  if(analysis.propertyId){
    await window.openPropertyEditor(analysis.propertyId);
    return;
  }
  window.openPropertyModal();
  window.pendingPropertyAnalysisId = analysis.id;
  const select = document.getElementById("property-analysis");
  if(select){ select.value = analysis.id; updateAnalysisPreview(select); }
  const city = document.getElementById("property-city");
  if(city) city.value = analysis.city || "";
  const name = document.getElementById("property-name");
  if(name) name.focus();
};

window.openPropertyModal = function(){

window.pendingPropertyAnalysisId = null;
window.editingPropertyId = null;

const title = document.getElementById("property-modal-title");
if(title){
  title.textContent = t("🏠 Nuova proprietà", "🏠 New Property");
}

["property-name", "property-city", "property-address", "property-price"]
  .forEach(id => {
    const field = document.getElementById(id);
    if(field) field.value = "";
  });

const touristTaxEnabled = document.getElementById("property-tourist-tax-enabled");
if(touristTaxEnabled) touristTaxEnabled.value = "false";
document.getElementById("property-tourist-tax-rate").value = "";
document.getElementById("property-tourist-tax-currency").value = "EUR";
document.getElementById("property-tourist-tax-max-nights").value = "0";
document.getElementById("property-tourist-tax-min-age").value = "0";
document.getElementById("property-tourist-tax-collection").value = "checkin";
updatePropertyTouristTaxVisibility();

const modal =
document.getElementById(
"property-modal"
);

if(modal){

const analysisSelect = document.getElementById("property-analysis");
if(analysisSelect) analysisSelect.value = "";
populatePropertyAnalysisSelect();

modal.style.display = "flex";

}

};

window.openPropertyEditor = async function(id){

  if(!window.currentUser || !id || !canUseFirestorePMS()) return;

  const propertySnap = await getDoc(doc(db, "properties", id));
  if(!propertySnap.exists()) return;

  const data = propertySnap.data();
  window.editingPropertyId = id;

  populatePropertyAnalysisSelect();

  const title = document.getElementById("property-modal-title");
  if(title){
    title.textContent = t("🏠 Modifica proprietà", "🏠 Edit Property");
  }

  document.getElementById("property-name").value = data.name || "";
  document.getElementById("property-city").value = data.city || "";
  document.getElementById("property-address").value = data.address || "";
  document.getElementById("property-price").value = data.priceNight || "";
  document.getElementById("property-analysis").value = data.analysisId || "";
  updateAnalysisPreview(document.getElementById("property-analysis"));

  const touristTax = data.touristTaxConfig || {};
  document.getElementById("property-tourist-tax-enabled").value = touristTax.enabled ? "true" : "false";
  document.getElementById("property-tourist-tax-rate").value = touristTax.ratePerGuestNight || "";
  document.getElementById("property-tourist-tax-currency").value = touristTax.currency || "EUR";
  document.getElementById("property-tourist-tax-max-nights").value = Number(touristTax.maxTaxableNights || 0);
  document.getElementById("property-tourist-tax-min-age").value = Number(touristTax.minimumTaxableAge || 0);
  document.getElementById("property-tourist-tax-collection").value = touristTax.collectionTime || "checkin";
  updatePropertyTouristTaxVisibility();

  const modal = document.getElementById("property-modal");
  if(modal) modal.style.display = "flex";
};

function updateAnalysisPreview(select){
  const output = document.getElementById("property-analysis-preview");
  if(output) output.textContent = select.value ? select.selectedOptions?.[0]?.textContent || "" : "";
}

function populatePropertyAnalysisSelect(){

  const select = document.getElementById("property-analysis");
  if(!select) return;

  const currentValue = select.value;
  const analyses = Array.isArray(window.dashboardSimulations)
    ? window.dashboardSimulations
    : [];

  select.replaceChildren();

  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = t("Solo gestione PMS", "PMS management only");
  select.appendChild(emptyOption);

  analyses.forEach((data,index) => {
    const option = document.createElement("option");
    const date = scenarioCreatedTime(data.scenarioDate);
    const reference = [index + 1, data.scenarioName, date ? formatDate(date) : t("Data assente","Date unavailable"), "#" + String(data.id).slice(-6)].filter(Boolean).join(" · ");
    option.value = data.id;
    option.textContent = `${reference} · ${String(data.city || "-").toUpperCase()} · ${formatCurrency(data.price)} · ROI ${formatPercent(data.roi)}`;
    select.appendChild(option);
  });

  if(analyses.some(data => data.id === currentValue)){
    select.value = currentValue;
  }

  updateAnalysisPreview(select);
  if(!select.dataset.citySync){
    select.dataset.citySync = "true";
    select.addEventListener("change", () => {
      updateAnalysisPreview(select);
      const cityInput = document.getElementById("property-city");
      if(!cityInput || cityInput.value.trim()) return;
      const selected = (window.dashboardSimulations || [])
        .find(data => data.id === select.value);
      if(selected?.city) cityInput.value = selected.city;
    });
  }
}

window.closePropertyModal = function(){

window.pendingPropertyAnalysisId = null;
const modal =
document.getElementById(
"property-modal"
);

if(modal){

modal.style.display = "none";

}

};

// =====================================
// 🛠️ RENOVATION PLANNER
// =====================================

window.currentRenovationProperty = null;

const toRenovationAmount = value => {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? Math.max(0, amount) : 0;
};

const renovationCategoryOptions = selected => [
  ["structure", "Struttura", "Structure"],
  ["systems", "Impianti", "Systems"],
  ["bathroom", "Bagno", "Bathroom"],
  ["kitchen", "Cucina", "Kitchen"],
  ["finishes", "Finiture", "Finishes"],
  ["furniture", "Arredi", "Furniture"],
  ["energy", "Efficienza energetica", "Energy efficiency"],
  ["outdoor", "Spazi esterni", "Outdoor areas"],
  ["permits", "Pratiche e permessi", "Permits"],
  ["other", "Altro", "Other"]
].map(([value, it, en]) =>
  `<option value="${value}" ${selected === value ? "selected" : ""}>${t(it, en)}</option>`
).join("");

const renovationStatusOptions = selected => [
  ["planned", "Da iniziare", "To start"],
  ["in_progress", "In corso", "In progress"],
  ["completed", "Completato", "Completed"],
  ["cancelled", "Annullato", "Cancelled"]
].map(([value, it, en]) =>
  `<option value="${value}" ${selected === value ? "selected" : ""}>${t(it, en)}</option>`
).join("");

window.addRenovationItem = function(item = {}){
  const container = document.getElementById("renovation-items");
  if(!container) return;
  if(container.children.length >= 30){
    alert(t(
      "Puoi inserire al massimo 30 interventi per immobile.",
      "You can add up to 30 work items per property."
    ));
    return;
  }

  const row = document.createElement("div");
  row.className = "renovation-item-row";
  row.dataset.itemId = String(item.id || "");
  row.style.cssText = "display:grid;grid-template-columns:minmax(130px,.8fr) minmax(200px,1.7fr) minmax(105px,.7fr) minmax(105px,.7fr) minmax(125px,.8fr) 42px;gap:8px;align-items:end;padding:12px;border:1px solid #e2e8f0;border-radius:13px;background:#fff;";
  row.innerHTML = `
    <div><label style="font-size:11px;" data-it="Categoria" data-en="Category">${t("Categoria", "Category")}</label><select class="renovation-item-category" style="width:100%;height:42px;border:1px solid #cbd5e1;border-radius:9px;padding:0 8px;background:#fff;">${renovationCategoryOptions(item.category || "structure")}</select></div>
    <div><label style="font-size:11px;" data-it="Descrizione" data-en="Description">${t("Descrizione", "Description")}</label><input class="renovation-item-description" maxlength="120" value="${escapeDashboardHTML(item.description || "")}" data-it-placeholder="Es. rifacimento bagno" data-en-placeholder="E.g. bathroom renovation" placeholder="${t("Es. rifacimento bagno", "E.g. bathroom renovation")}" style="width:100%;height:42px;border:1px solid #cbd5e1;border-radius:9px;padding:0 9px;"></div>
    <div><label style="font-size:11px;" data-it="Preventivo €" data-en="Estimate €">${t("Preventivo €", "Estimate €")}</label><input class="renovation-item-estimated" type="number" min="0" step="0.01" inputmode="decimal" value="${Math.max(0, Number(item.estimatedCost || 0)) || ""}" style="width:100%;height:42px;border:1px solid #cbd5e1;border-radius:9px;padding:0 9px;"></div>
    <div><label style="font-size:11px;" data-it="Effettivo €" data-en="Actual €">${t("Effettivo €", "Actual €")}</label><input class="renovation-item-actual" type="number" min="0" step="0.01" inputmode="decimal" value="${Math.max(0, Number(item.actualCost || 0)) || ""}" style="width:100%;height:42px;border:1px solid #cbd5e1;border-radius:9px;padding:0 9px;"></div>
    <div><label style="font-size:11px;" data-it="Stato" data-en="Status">${t("Stato", "Status")}</label><select class="renovation-item-status" style="width:100%;height:42px;border:1px solid #cbd5e1;border-radius:9px;padding:0 8px;background:#fff;">${renovationStatusOptions(item.status || "planned")}</select></div>
    <button type="button" class="renovation-item-remove" title="${t("Rimuovi", "Remove")}" aria-label="${t("Rimuovi intervento", "Remove work item")}" style="width:42px;height:42px;border:0;border-radius:9px;background:#fee2e2;color:#b91c1c;cursor:pointer;font-size:16px;">🗑️</button>
  `;
  row.querySelectorAll("input,select").forEach(field =>
    field.addEventListener("input", window.updateRenovationSummary)
  );
  row.querySelector(".renovation-item-remove")?.addEventListener("click", () => {
    row.remove();
    window.updateRenovationSummary();
  });
  container.appendChild(row);
  window.updateRenovationSummary();
};

function collectRenovationItems(){
  return Array.from(document.querySelectorAll("#renovation-items .renovation-item-row"))
    .map(row => ({
      id: row.dataset.itemId || (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`),
      category: row.querySelector(".renovation-item-category")?.value || "other",
      description: row.querySelector(".renovation-item-description")?.value?.trim().slice(0, 120) || "",
      estimatedCost: toRenovationAmount(row.querySelector(".renovation-item-estimated")?.value),
      actualCost: toRenovationAmount(row.querySelector(".renovation-item-actual")?.value),
      status: row.querySelector(".renovation-item-status")?.value || "planned"
    }));
}

function calculateRenovationMetrics(){
  const property = window.currentRenovationProperty?.data || {};
  const items = collectRenovationItems();
  const estimatedSubtotal = items.reduce((sum, item) => sum + item.estimatedCost, 0);
  const actualSpent = items.reduce((sum, item) => sum + item.actualCost, 0);
  const contingencyPercent = Math.min(50, Math.max(0, Number(
    document.getElementById("renovation-contingency")?.value || 0
  )));
  const contingencyAmount = estimatedSubtotal * contingencyPercent / 100;
  const plannedTotal = estimatedSubtotal + contingencyAmount;
  const completedItems = items.filter(item => item.status === "completed").length;
  const progressPercent = items.length ? Math.round(completedItems / items.length * 100) : 0;
  const currentADR = toRenovationAmount(property.priceNight);
  const targetADR = toRenovationAmount(document.getElementById("renovation-target-adr")?.value);
  const occupancy = Math.min(100, Math.max(0, Number(property.investmentSnapshot?.occupancy || 0)));
  const annualRevenueUplift = occupancy > 0
    ? Math.max(0, targetADR - currentADR) * 365 * occupancy / 100
    : 0;
  const renovationROI = plannedTotal > 0 ? annualRevenueUplift / plannedTotal * 100 : 0;
  const currentValue = toRenovationAmount(property.investmentSnapshot?.propertyPrice);
  const targetValue = toRenovationAmount(document.getElementById("renovation-target-value")?.value);
  const overallStatus = document.getElementById("renovation-status")?.value || "planning";
  const startDate = document.getElementById("renovation-start-date")?.value || "";
  const endDate = document.getElementById("renovation-end-date")?.value || "";
  const todayISO = getLocalISODate();
  const daysRemaining = endDate
    ? Math.ceil((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${todayISO}T00:00:00Z`)) / 86400000)
    : null;
  const budgetUsagePercent = plannedTotal > 0 ? actualSpent / plannedTotal * 100 : 0;
  const controlCodes = [];

  if(plannedTotal > 0 && actualSpent > plannedTotal) controlCodes.push("over_budget");
  else if(budgetUsagePercent >= 90 && progressPercent < 100) controlCodes.push("budget_near_limit");
  if(endDate && endDate < todayISO && progressPercent < 100) controlCodes.push("overdue");
  if(startDate && startDate > todayISO && progressPercent > 0) controlCodes.push("progress_before_start");
  if(overallStatus === "planning" && progressPercent > 0) controlCodes.push("status_not_updated");
  if(overallStatus === "completed" && progressPercent < 100) controlCodes.push("completion_mismatch");

  const controlLevel = controlCodes.some(code => ["over_budget", "overdue"].includes(code))
    ? "critical"
    : controlCodes.length
      ? "attention"
      : "on_track";

  return {
    items,
    estimatedSubtotal,
    contingencyPercent,
    contingencyAmount,
    plannedTotal,
    actualSpent,
    variance: actualSpent - plannedTotal,
    completedItems,
    progressPercent,
    currentADR,
    targetADR,
    occupancy,
    annualRevenueUplift,
    renovationROI,
    currentValue,
    targetValue,
    valueUplift: Math.max(0, targetValue - currentValue),
    budgetUsagePercent,
    daysRemaining,
    controlLevel,
    controlCodes
  };
}

window.updateRenovationSummary = function(){
  const summary = document.getElementById("renovation-summary");
  if(!summary) return;
  const metrics = calculateRenovationMetrics();
  document.getElementById("renovation-close")?.setAttribute("aria-label",t("Chiudi","Close"));
  const actuals = Array.from(document.querySelectorAll("#renovation-items .renovation-item-actual"));
  const recorded = actuals.filter(field => field.value.trim() !== "").length;
  const cards = [
    [t("Budget con imprevisti", "Budget incl. contingency"), formatCurrency(metrics.plannedTotal)],
    [t("Spese registrate", "Recorded expenses") + " (" + recorded + "/" + actuals.length + ")",
      recorded ? formatCurrency(metrics.actualSpent) : t("Nessuna spesa inserita","No expenses entered")],
    [t("Avanzamento", "Progress"), `${metrics.progressPercent}%`],
    [t("Ricavi annui aggiuntivi", "Additional annual revenue"), metrics.occupancy ? formatCurrency(metrics.annualRevenueUplift) : "—"],
    [t("Rendimento lordo stimato", "Estimated gross return"), metrics.occupancy && metrics.plannedTotal ? formatPercent(metrics.renovationROI) : "—"],
    [t("Aumento valore stimato", "Estimated value increase"), metrics.currentValue && metrics.targetValue ? formatCurrency(metrics.valueUplift) : "—"]
  ];
  summary.innerHTML = cards.map(([label, value]) => `
    <div style="padding:12px;border:1px solid #dbeafe;border-radius:12px;background:#f8fafc;">
      <div style="font-size:11px;color:#64748b;">${label}</div>
      <strong style="display:block;margin-top:5px;color:#0f172a;font-size:16px;">${value}</strong>
    </div>
  `).join("");
  const controlAlert = document.getElementById("renovation-control-alert");
  if(controlAlert){
    const messages = {
      over_budget: t("Budget superato: verifica costi e varianti.", "Budget exceeded: review costs and change orders."),
      budget_near_limit: t("Budget utilizzato oltre il 90% con lavori ancora aperti.", "More than 90% of the budget is used while work remains open."),
      overdue: t("Data di fine superata con lavori non completati.", "Completion date has passed while work remains incomplete."),
      progress_before_start: t("Risultano lavori completati prima della data di inizio prevista.", "Completed work is recorded before the planned start date."),
      status_not_updated: t("Lavori avviati: aggiorna lo stato generale da Pianificazione a In corso.", "Work has started: update the overall status from Planning to In progress."),
      completion_mismatch: t("Il piano risulta completato ma alcuni interventi sono ancora aperti.", "The plan is marked completed while some work items remain open.")
    };
    const palette = metrics.controlLevel === "critical"
      ? {background:"#fef2f2", border:"#fecaca", color:"#991b1b", icon:"🚨", title:t("Priorità alta", "High priority")}
      : metrics.controlLevel === "attention"
        ? {background:"#fffbeb", border:"#fde68a", color:"#92400e", icon:"⚠️", title:t("Da verificare", "Review needed")}
        : {background:"#ecfdf5", border:"#a7f3d0", color:"#065f46", icon:"✅", title:t("Cantiere sotto controllo", "Renovation on track")};
    const detail = metrics.controlCodes.length
      ? metrics.controlCodes.map(code => messages[code]).filter(Boolean).join(" ")
      : t("Budget, avanzamento e calendario risultano coerenti.", "Budget, progress and schedule are consistent.");
    controlAlert.style.background = palette.background;
    controlAlert.style.border = `1px solid ${palette.border}`;
    controlAlert.style.color = palette.color;
    controlAlert.innerHTML = `<strong>${palette.icon} ${palette.title}</strong><div style="margin-top:3px;">${detail}</div>`;
  }
  const note = document.getElementById("renovation-financial-note");
  if(note){
    note.textContent = metrics.occupancy
      ? t(
          "Stima indicativa basata sull’occupazione dell’analisi collegata e sull’aumento ADR. Non rappresenta utile netto garantito.",
          "Indicative estimate based on linked-analysis occupancy and ADR increase. It is not guaranteed net profit."
        )
      : t(
          "Collega un’analisi finanziaria alla proprietà per stimare ricavi aggiuntivi e rendimento lordo dei lavori.",
          "Link a financial analysis to the property to estimate additional revenue and gross renovation return."
        );
  }
};

window.openRenovationPlanner = async function(propertyId){
  if(!window.currentUser || !propertyId) return;
  try{
    const propertySnap = await getDoc(doc(db, "properties", propertyId));
    if(!propertySnap.exists()) return;
    const data = propertySnap.data();
    const plan = data.renovationPlan || {};
    window.currentRenovationProperty = { id: propertyId, data };

    document.getElementById("renovation-property-name").textContent = `${data.name || "-"} · ${data.city || "-"}`;
    document.getElementById("renovation-status").value = plan.status || "planning";
    document.getElementById("renovation-start-date").value = plan.startDate || "";
    document.getElementById("renovation-end-date").value = plan.endDate || "";
    document.getElementById("renovation-contingency").value = Number(plan.contingencyPercent ?? 10);
    document.getElementById("renovation-target-adr").value = Number(plan.targetADR || data.priceNight || 0) || "";
    document.getElementById("renovation-target-value").value = Number(plan.targetValue || data.investmentSnapshot?.propertyPrice || 0) || "";
    document.getElementById("renovation-notes").value = plan.notes || "";

    const itemsContainer = document.getElementById("renovation-items");
    itemsContainer.replaceChildren();
    const items = Array.isArray(plan.items) ? plan.items.slice(0, 30) : [];
    if(items.length) items.forEach(item => window.addRenovationItem(item));
    else window.addRenovationItem();

    ["renovation-status", "renovation-start-date", "renovation-end-date", "renovation-contingency", "renovation-target-adr", "renovation-target-value"]
      .forEach(id => {
        const field = document.getElementById(id);
        if(field && !field.dataset.renovationBound){
          field.dataset.renovationBound = "true";
          field.addEventListener("input", window.updateRenovationSummary);
        }
      });
    window.updateRenovationSummary();
    document.getElementById("renovation-modal").style.display = "flex";
  }catch(error){
    dashboardError("Renovation plan load failed", error);
    alert(t("Impossibile aprire il piano di ristrutturazione.", "Unable to open the renovation plan."));
  }
};

window.closeRenovationModal = function(){
  const modal = document.getElementById("renovation-modal");
  if(modal) modal.style.display = "none";
  window.currentRenovationProperty = null;
};

window.saveRenovationPlan = async function(){
  const current = window.currentRenovationProperty;
  if(!current?.id || !window.currentUser) return;
  const startDate = document.getElementById("renovation-start-date")?.value || "";
  const endDate = document.getElementById("renovation-end-date")?.value || "";
  if(startDate && endDate && endDate < startDate){
    alert(t("La data di fine deve essere successiva alla data di inizio.", "The completion date must be after the start date."));
    return;
  }
  const metrics = calculateRenovationMetrics();
  const incompleteItem = metrics.items.find(item =>
    !item.description && (item.estimatedCost > 0 || item.actualCost > 0)
  );
  if(incompleteItem){
    alert(t("Aggiungi una descrizione agli interventi con un costo.", "Add a description to work items with a cost."));
    return;
  }
  const items = metrics.items.filter(item => item.description || item.estimatedCost || item.actualCost);
  const plan = {
    version: "1.0",
    status: document.getElementById("renovation-status")?.value || "planning",
    startDate,
    endDate,
    contingencyPercent: metrics.contingencyPercent,
    targetADR: metrics.targetADR,
    targetValue: metrics.targetValue,
    notes: document.getElementById("renovation-notes")?.value?.trim().slice(0, 1000) || "",
    items,
    metrics: {
      estimatedSubtotal: metrics.estimatedSubtotal,
      contingencyAmount: metrics.contingencyAmount,
      plannedTotal: metrics.plannedTotal,
      actualSpent: metrics.actualSpent,
      variance: metrics.variance,
      completedItems: metrics.completedItems,
      progressPercent: metrics.progressPercent,
      currentADR: metrics.currentADR,
      occupancy: metrics.occupancy,
      annualRevenueUplift: metrics.annualRevenueUplift,
      renovationROI: metrics.renovationROI,
      currentValue: metrics.currentValue,
      valueUplift: metrics.valueUplift,
      budgetUsagePercent: metrics.budgetUsagePercent,
      daysRemaining: metrics.daysRemaining,
      controlLevel: metrics.controlLevel,
      controlCodes: metrics.controlCodes
    },
    updatedAt: new Date().toISOString()
  };
  const button = document.getElementById("renovation-save-button");
  if(button){
    button.disabled = true;
    button.textContent = t("Salvataggio…", "Saving…");
  }
  try{
    await updateDoc(doc(db, "properties", current.id), { renovationPlan: plan });
    current.data.renovationPlan = plan;

    const liveRenovationEntry = {
      propertyId: current.id,
      propertyName: String(current.data.name || "-").slice(0, 120),
      city: String(current.data.city || "-").slice(0, 80),
      status: plan.status,
      startDate: plan.startDate,
      endDate: plan.endDate,
      itemsCount: plan.items.length,
      completedItems: plan.metrics.completedItems,
      progressPercent: plan.metrics.progressPercent,
      plannedTotal: plan.metrics.plannedTotal,
      actualSpent: plan.metrics.actualSpent,
      variance: plan.metrics.variance,
      currentADR: plan.metrics.currentADR,
      targetADR: plan.targetADR,
      annualRevenueUplift: plan.metrics.annualRevenueUplift,
      renovationROI: plan.metrics.renovationROI,
      currentValue: plan.metrics.currentValue,
      targetValue: plan.targetValue,
      valueUplift: plan.metrics.valueUplift,
      budgetUsagePercent: plan.metrics.budgetUsagePercent,
      daysRemaining: plan.metrics.daysRemaining,
      controlLevel: plan.metrics.controlLevel,
      controlCodes: plan.metrics.controlCodes
    };

    const existingRenovations = Array.isArray(window.rbPMSData?.renovationList)
      ? window.rbPMSData.renovationList
      : [];
    const entryIndex = existingRenovations.findIndex(entry => entry.propertyId === current.id);
    const nextRenovations = [...existingRenovations];

    if(entryIndex >= 0) nextRenovations[entryIndex] = liveRenovationEntry;
    else nextRenovations.push(liveRenovationEntry);

    window.rbPMSData = {
      ...(window.rbPMSData || {}),
      renovationList: nextRenovations,
      renovationCount: nextRenovations.length
    };

    window.dispatchEvent(new CustomEvent("rb_pms_data_updated", {detail: window.rbPMSData}));
    await loadProperties();
    alert(t("Piano di ristrutturazione salvato.", "Renovation plan saved."));
    window.closeRenovationModal();
  }catch(error){
    dashboardError("Renovation plan save failed", error);
    alert(t("Impossibile salvare il piano. Riprova.", "Unable to save the plan. Please try again."));
  }finally{
    if(button){
      button.disabled = false;
      button.textContent = t("💾 Salva piano", "💾 Save plan");
    }
  }
};

document.addEventListener("rb_language_changed", () => {
  const modal = document.getElementById("renovation-modal");
  if(!window.currentRenovationProperty || modal?.style.display !== "flex") return;
  const items = collectRenovationItems();
  const actualInputs = Array.from(document.querySelectorAll("#renovation-items .renovation-item-actual"), input=>input.value);
  const container = document.getElementById("renovation-items");
  if(!container) return;
  container.replaceChildren();
  items.forEach(item => window.addRenovationItem(item));
  document.querySelectorAll("#renovation-items .renovation-item-actual").forEach((input,index)=>{input.value=actualInputs[index]??"";});
  window.updateRenovationSummary();
});

// =====================================
// 🏠 PMS INIT
// =====================================
let pmsUIReady=false,pmsAccessLoadVersion=0;
async function refreshPMSAfterAccess(){
  if(!pmsUIReady||!window.currentPlan)return;
  const version=++pmsAccessLoadVersion,owner=window.currentUser?.uid||null;
  const state=document.getElementById('pms-load-state');
  const setState=(it,en)=>{if(state){state.dataset.it=it;state.dataset.en=en;state.textContent=t(it,en);}};
  setState('Caricamento dei dati PMS…','Loading PMS data…');
  for(const id of ['pms-total-properties','pms-total-bookings','pms-total-revenue','pms-occupancy','pms-adr','pms-revpar']){const e=document.getElementById(id);if(e)e.textContent='—';}
  const results=await Promise.allSettled([loadProperties(),loadPMSStats()]);
  if(version!==pmsAccessLoadVersion||(window.currentUser?.uid||null)!==owner)return;
  if(results.some(r=>r.status==='rejected')){
    setState('Dati PMS non disponibili. Ricarica la pagina per riprovare. Gli indicatori mancanti non indicano valori pari a zero.','PMS data unavailable. Reload the page to retry. Missing indicators do not mean zero values.');
    for(const id of ['pms-total-properties','pms-total-bookings','pms-total-revenue','pms-occupancy','pms-adr','pms-revpar']){const e=document.getElementById(id);if(e)e.textContent=t('N/D','N/A');}
  }else setState('','');
}
document.addEventListener('rb_auth_ready',refreshPMSAfterAccess);

document.addEventListener(
  "DOMContentLoaded",
  ()=>{

    const openBtn =
    document.getElementById(
      "open-property-modal"
    );

    if(openBtn){

      openBtn.addEventListener(
        "click",
        openPropertyModal
      );

    }

    // 🌍 BILINGUA

    if(window.applyStaticTranslations){

      window.applyStaticTranslations();

    }

    const touristTaxEnabled = document.getElementById("property-tourist-tax-enabled");
    if(touristTaxEnabled && !touristTaxEnabled.dataset.visibilityReady){
      touristTaxEnabled.dataset.visibilityReady = "true";
      touristTaxEnabled.addEventListener("change", updatePropertyTouristTaxVisibility);
    }

    setTimeout(()=>{

      // Access may resolve before or after this UI setup; readiness joins them below.

// =====================================
// ➕ BOOKING FORM OPEN
// =====================================

window.loadCurrentPropertyTouristTax = async function(propertyId = window.currentPropertyId){
  const viewVersion = window.rbBookingViewVersion || 0;
  const propertyRequest = (window.rbPropertyLoadVersion || 0) + 1;
  window.rbPropertyLoadVersion = propertyRequest;
  if(!propertyId){
    window.currentPropertyTouristTaxConfig = null;
    window.currentPropertyData = null;
    return null;
  }

  // Free/guest dashboards use local demo data and must never query
  // Firestore properties, which are intentionally protected by rules.
  if(isDemo() || !canUseFirestorePMS()){
    window.dispatchEvent(new Event('rb_pms_context_changed'));
    window.currentPropertyId = propertyId;
    window.currentPropertyData = null;
    window.currentPropertyTouristTaxConfig = null;
    return null;
  }

  const propertySnap = await getDoc(
    doc(db, "properties", propertyId)
  );
  if(viewVersion !== (window.rbBookingViewVersion || 0) || propertyRequest !== window.rbPropertyLoadVersion) return null;
  const propertyData = propertySnap.exists() ? propertySnap.data() : null;
  window.dispatchEvent(new Event('rb_pms_context_changed'));
  window.currentPropertyId = propertyId;
  window.currentPropertyData = propertyData;
  window.currentPropertyTouristTaxConfig = propertyData?.touristTaxConfig || null;
  return window.currentPropertyTouristTaxConfig;
};

const getPricingMarket = cityValue => {
  const city = String(cityValue || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const aliases = {
    roma: "rome",
    rome: "rome",
    napoli: "naples",
    naples: "naples",
    milano: "milan",
    milan: "milan",
    firenze: "florence",
    florence: "florence"
  };
  return Object.hasOwn(window.marketData || {}, aliases[city] || city) ? window.marketData[aliases[city] || city] : null;
};

window.getBookingStayMetrics = () => {
  const checkin = document.getElementById("booking-checkin")?.value;
  const checkout = document.getElementById("booking-checkout")?.value;
  const start = checkin ? new Date(`${checkin}T12:00:00`) : null;
  const end = checkout ? new Date(`${checkout}T12:00:00`) : null;

  if(!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start){
    return null;
  }

  const nights = stayNights(checkin, checkout);
  if(!nights) return null;
  const weekendNights = weekendStayNights(checkin, checkout);

  return { checkin, checkout, start, end, nights, weekendNights };
};

window.updateBookingPricingSuggestion = function(){
  const box = document.getElementById("booking-pricing-box");
  const metrics = window.getBookingStayMetrics();
  if(!box || !metrics){
    if(box) box.style.display = "none";
    return null;
  }

  const property = window.currentPropertyData || {};
  const market = getPricingMarket(property.city || property.investmentSnapshot?.city);
  const currentTotal = Math.max(0, Number(document.getElementById("booking-total")?.value || 0));
  const propertyADR = Math.max(0, Number(property.priceNight || 0));
  const currentADR = metrics.nights ? currentTotal / metrics.nights : 0;
  const baseADR = propertyADR || currentADR || Number(market?.adr || 120);
  const marketADR = Math.max(0, Number(market?.adr || 0));
  const referenceADR = marketADR
    ? (baseADR * 0.7) + (marketADR * 0.3)
    : baseADR;

  const month = metrics.start.getMonth() + 1;
  const automaticSeason = [6, 7, 8, 9].includes(month)
    ? "high"
    : [3, 4, 5, 10].includes(month)
      ? "medium"
      : "low";
  const seasonField = document.getElementById("booking-pricing-season");
  const seasonMode = seasonField?.value || "auto";
  const seasonLevel = seasonMode === "auto" ? automaticSeason : seasonMode;
  const seasonFactors = {
    high: 1.15,
    medium: 1.07,
    low: 0.92
  };
  const seasonFactor = seasonFactors[seasonLevel] || 1;
  const weekendFactor = 1 + ((metrics.weekendNights / metrics.nights) * 0.12);
  const lengthFactor = metrics.nights >= 14 ? 0.92 : metrics.nights >= 7 ? 0.95 : metrics.nights === 1 ? 1.10 : 1;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const leadDays = calendarDayDifference(getLocalISODate(today), metrics.checkin);
  const leadFactor = leadDays >= 0 && leadDays <= 3 ? 0.92 : leadDays >= 60 ? 1.03 : 1;

  const rawSuggestedADR = referenceADR * seasonFactor * weekendFactor * lengthFactor * leadFactor;
  const minimumADR = Math.max(1, baseADR * 0.75);
  const maximumADR = Math.max(minimumADR, baseADR * 1.45);
  const suggestedADR = Math.round(Math.min(maximumADR, Math.max(minimumADR, rawSuggestedADR)));
  const suggestedTotal = suggestedADR * metrics.nights;
  const comparisonTotal = baseADR * metrics.nights;
  const delta = suggestedTotal - comparisonTotal;
  const deltaPercent = comparisonTotal ? Math.round((delta / comparisonTotal) * 100) : 0;

  const reasons = [];
  if(marketADR) reasons.push(t(`Ipotesi tabella pricing PMS ${formatCurrency(marketADR)}`, `PMS pricing table assumption ${formatCurrency(marketADR)}`));
  const seasonLabels = {
    high: t("Alta stagione", "High season"),
    medium: t("Media stagione", "Mid season"),
    low: t("Bassa stagione", "Low season")
  };
  reasons.push(seasonLabels[seasonLevel]);
  if(metrics.weekendNights) reasons.push(t(`${metrics.weekendNights} notti weekend`, `${metrics.weekendNights} weekend nights`));
  if(lengthFactor < 1) reasons.push(t("Sconto soggiorno lungo", "Long-stay discount"));
  if(lengthFactor > 1) reasons.push(t("Premio soggiorno di una notte", "One-night stay premium"));
  if(leadFactor < 1) reasons.push(t("Correzione last minute", "Last-minute adjustment"));
  if(leadFactor > 1) reasons.push(t("Prenotazione con largo anticipo", "Early-booking adjustment"));

  box.style.display = "block";
  box.dataset.suggestedAdr = String(suggestedADR);
  box.dataset.suggestedTotal = String(suggestedTotal);
  box.dataset.baseAdr = String(Math.round(baseADR));
  box.dataset.marketAdr = String(Math.round(marketADR));
  box.dataset.seasonMode = seasonMode;
  box.dataset.seasonLevel = seasonLevel;
  box.dataset.seasonFactor = String(seasonFactor);

  const baseEl = document.getElementById("booking-pricing-base");
  const suggestedEl = document.getElementById("booking-pricing-suggested");
  const impactEl = document.getElementById("booking-pricing-impact");
  const reasonsEl = document.getElementById("booking-pricing-reasons");
  const statusEl = document.getElementById("booking-pricing-status");
  const applyButton = document.getElementById("booking-pricing-apply");
  const seasonResult = document.getElementById("booking-pricing-season-result");
  const applied = box.dataset.applied === "true" && currentTotal === suggestedTotal;
  if(baseEl) baseEl.textContent = formatCurrency(baseADR);
  if(suggestedEl) suggestedEl.textContent = formatCurrency(suggestedADR);
  if(impactEl){
    const nightlyDelta=suggestedADR-baseADR;
    impactEl.textContent = t(
      `${nightlyDelta >= 0 ? "+" : ""}${formatCurrency(nightlyDelta)}/notte · ${delta >= 0 ? "+" : ""}${formatCurrency(delta)} su ${metrics.nights} notti (${deltaPercent >= 0 ? "+" : ""}${deltaPercent}%)`,
      `${nightlyDelta >= 0 ? "+" : ""}${formatCurrency(nightlyDelta)}/night · ${delta >= 0 ? "+" : ""}${formatCurrency(delta)} over ${metrics.nights} nights (${deltaPercent >= 0 ? "+" : ""}${deltaPercent}%)`
    );
    impactEl.dataset.positive = String(delta >= 0);
  }
  if(reasonsEl) reasonsEl.textContent = reasons.join(" · ") + " — " + t("Regola interna: base immobile/soggiorno (altrimenti 120 EUR); se esiste un riferimento pricing PMS, peso 70% base e 30% tabella. Alta giugno-settembre ×1,15; media marzo-maggio e ottobre ×1,07; altri mesi ×0,92. Weekend fino a +12%; durata, anticipo e limiti 75–145% della base. Nessuna previsione della domanda. Fonte, periodo, zona, tipologia e capienza del riferimento non documentati.", "Internal rule: property/stay base (otherwise EUR120); if a PMS pricing reference exists, 70% base and 30% table. High June–September ×1.15; medium March–May and October ×1.07; other months ×0.92. Weekend up to +12%; length, lead time and bounds 75–145% of base. No demand prediction. Reference source, period, district, type and capacity undocumented.");
  if(seasonResult){
    seasonResult.textContent = seasonMode === "auto"
      ? t(`Regola dei mesi: ${seasonLabels[seasonLevel]}`, `Month rule: ${seasonLabels[seasonLevel]}`)
      : t("Impostazione manuale", "Manual setting");
  }
  if(statusEl){
    statusEl.textContent = applied ? t("Applicato", "Applied") : t("Da confermare", "To confirm");
    statusEl.dataset.applied = String(applied);
  }
  if(applyButton){
    const italianLabel = applied ? "✓ Tariffa applicata" : "✓ Conferma e applica tariffa";
    const englishLabel = applied ? "✓ Rate applied" : "✓ Confirm and apply rate";
    applyButton.dataset.it = italianLabel;
    applyButton.dataset.en = englishLabel;
    applyButton.textContent = t(italianLabel, englishLabel);
    applyButton.disabled = applied;
    applyButton.setAttribute("aria-pressed", String(applied));
  }

  return { baseADR, marketADR, suggestedADR, suggestedTotal, delta, deltaPercent, seasonMode, seasonLevel, seasonFactor, metrics };
};

window.applyBookingPricingSuggestion = function(){
  const suggestion = window.updateBookingPricingSuggestion();
  const totalField = document.getElementById("booking-total");
  const box = document.getElementById("booking-pricing-box");
  if(!suggestion || !totalField || !box) return;

  totalField.value = String(suggestion.suggestedTotal);
  box.dataset.applied = "true";

  const revenueEl = document.getElementById("booking-live-revenue");
  const nightsEl = document.getElementById("booking-live-nights");
  const adrEl = document.getElementById("booking-live-adr");
  if(revenueEl) revenueEl.textContent = formatCurrency(suggestion.suggestedTotal);
  if(nightsEl) nightsEl.textContent = String(suggestion.metrics.nights);
  if(adrEl) adrEl.textContent = formatCurrency(suggestion.suggestedADR);

  window.updateBookingPricingSuggestion();
  document.getElementById("booking-pricing-apply")?.blur();
};

window.getTouristTaxCurrencySymbol = function(currency){
  return currency === "USD" ? "$" : currency === "GBP" ? "£" : "€";
};

window.updateBookingsPropertyContext = function(){
  const context = document.getElementById("bookings-property-context");
  if(!context) return;

  if(window.bookingsAllPropertiesView && window.bookingsPropertyFilter === "all"){
    const italianLabel = "🏘️ Tutte le strutture";
    const englishLabel = "🏘️ All properties";
    context.dataset.it = italianLabel;
    context.dataset.en = englishLabel;
    context.textContent = window.t(italianLabel, englishLabel);
    return;
  }

  const property = window.currentPropertyData || {};
  const name = String(property.name || "").trim();
  const city = String(property.city || "").trim();
  const propertyLabel = [name, city].filter(Boolean).join(" · ");

  const italianLabel = propertyLabel
    ? `🏠 Struttura: ${propertyLabel}`
    : "🏠 Struttura selezionata";
  const englishLabel = propertyLabel
    ? `🏠 Property: ${propertyLabel}`
    : "🏠 Selected property";

  context.dataset.it = italianLabel;
  context.dataset.en = englishLabel;
  context.textContent = window.t(italianLabel, englishLabel);
};

window.updateBookingTouristTax = function(){
  const config = window.currentPropertyTouristTaxConfig;
  const box = document.getElementById("booking-tourist-tax-box");
  if(!box) return;

  if(!config?.enabled){
    box.style.display = "none";
    return;
  }

  box.style.display = "block";
  const checkin = document.getElementById("booking-checkin")?.value;
  const checkout = document.getElementById("booking-checkout")?.value;
  const guests = Math.max(0, Math.floor(Number(
    document.getElementById("booking-guests")?.value || 0
  )));
  const taxableGuestsField = document.getElementById("booking-taxable-guests");

  if(taxableGuestsField && taxableGuestsField.dataset.manual !== "true"){
    taxableGuestsField.value = String(guests);
  }

  const taxableGuests = Math.min(
    guests,
    Math.max(0, Math.floor(Number(taxableGuestsField?.value || 0)))
  );
  if(taxableGuestsField && Number(taxableGuestsField.value) > guests){
    taxableGuestsField.value = String(guests);
  }

  let stayNights = 0;
  if(checkin && checkout){
    stayNights = calendarBookingNights({checkin, checkout});
  }

  const maxNights = Math.max(0, Number(config.maxTaxableNights || 0));
  const taxableNights = maxNights > 0
    ? Math.min(stayNights, maxNights)
    : stayNights;
  const amount = taxableGuests * taxableNights * Number(config.ratePerGuestNight || 0);
  const symbol = window.getTouristTaxCurrencySymbol(config.currency);
  const amountField = document.getElementById("booking-tourist-tax-amount");
  const ruleField = document.getElementById("booking-tourist-tax-rule");

  if(amountField) amountField.textContent = `${symbol}${amount.toFixed(2)}`;
  if(ruleField){
    ruleField.textContent = window.t(
      `${symbol}${Number(config.ratePerGuestNight || 0).toFixed(2)} × ${taxableGuests} ospiti × ${taxableNights} notti tassabili · età minima ${Number(config.minimumTaxableAge || 0)}`,
      `${symbol}${Number(config.ratePerGuestNight || 0).toFixed(2)} × ${taxableGuests} guests × ${taxableNights} taxable nights · minimum age ${Number(config.minimumTaxableAge || 0)}`
    );
  }

  box.dataset.amount = String(amount);
  box.dataset.taxableNights = String(taxableNights);
};

window.updateBookingGuestRegistration = function(){
  const totalGuests = Math.max(0, Math.floor(Number(
    document.getElementById("booking-guests")?.value || 0
  )));
  const receivedField = document.getElementById("booking-documents-received");
  const authorityField = document.getElementById("booking-authority-status");
  const summary = document.getElementById("booking-registration-summary");
  const progress = document.getElementById("booking-registration-progress");
  if(!receivedField || !authorityField || !summary || !progress) return;

  let documentsReceived = Math.max(0, Math.floor(Number(receivedField.value || 0)));
  if(!Number.isFinite(documentsReceived)) documentsReceived=0;
  receivedField.max=String(totalGuests);
  receivedField.disabled=totalGuests===0;
  if(documentsReceived > totalGuests){
    documentsReceived = totalGuests;
    receivedField.value = String(totalGuests);
  }

  const documentsComplete = totalGuests > 0 && documentsReceived === totalGuests;
  const reportingComplete = ["submitted", "not_required"].includes(authorityField.value);
  const complete = documentsComplete && reportingComplete;

  summary.textContent = complete
    ? window.t("Completata", "Completed")
    : window.t("Da completare", "To complete");
  summary.style.background = complete ? "#dcfce7" : "#fef3c7";
  summary.style.color = complete ? "#166534" : "#92400e";
  progress.textContent = totalGuests===0 ? window.t(
    "Indica prima il numero di ospiti. Nessun documento previsto finché il numero non è definito.",
    "Enter the guest count first. No document count is expected until it is defined."
  ) : window.t(
    `${documentsReceived} di ${totalGuests} documenti ricevuti${reportingComplete ? " · comunicazione completata" : " · comunicazione da completare"}`,
    `${documentsReceived} of ${totalGuests} documents received${reportingComplete ? " · reporting completed" : " · reporting to complete"}`
  );
};

window.updateBookingCleaning = function(){
  const requiredField = document.getElementById("booking-cleaning-required");
  const statusField = document.getElementById("booking-cleaning-status");
  const dateField = document.getElementById("booking-cleaning-date");
  const assigneeField = document.getElementById("booking-cleaning-assignee");
  const summary = document.getElementById("booking-cleaning-summary");
  const progress = document.getElementById("booking-cleaning-progress");
  if(!requiredField || !statusField || !dateField || !summary || !progress) return;

  const required = requiredField.value !== "false";
  document.querySelectorAll(".booking-cleaning-field").forEach(field => {
    field.style.display = required ? "block" : "none";
  });

  if(!required){
    summary.textContent = window.t("Non richiesta", "Not required");
    summary.style.background = "#e2e8f0";
    summary.style.color = "#475569";
    progress.textContent = window.t("Nessuna pulizia prevista.", "No cleaning planned.");
    return;
  }

  const status = statusField.value || "pending";
  const state = {
    pending: { it: "Da pianificare", en: "To schedule", background: "#fef3c7", color: "#92400e" },
    scheduled: { it: "Programmata", en: "Scheduled", background: "#dbeafe", color: "#1d4ed8" },
    completed: { it: "Completata", en: "Completed", background: "#dcfce7", color: "#166534" }
  }[status] || { it: "Da pianificare", en: "To schedule", background: "#fef3c7", color: "#92400e" };

  summary.textContent = window.t(state.it, state.en);
  summary.style.background = state.background;
  summary.style.color = state.color;

  const scheduledDate = dateField.value;
  const localizedDate = scheduledDate
    ? new Date(`${scheduledDate}T12:00:00`).toLocaleDateString(
        window.currentLanguage === "en" ? "en-GB" : "it-IT"
      )
    : window.t("data da definire", "date to be set");
  const assignee = assigneeField?.value?.trim();

  if(status === "completed"){
    progress.textContent = window.t("Turnover completato.", "Turnover completed.");
  }else if(status === "scheduled"){
    progress.textContent = window.t(
      `Pulizia programmata per il ${localizedDate}${assignee ? ` · ${assignee}` : ""}.`,
      `Cleaning scheduled for ${localizedDate}${assignee ? ` · ${assignee}` : ""}.`
    );
  }else{
    progress.textContent = window.t(
      `Pulizia da organizzare per il ${localizedDate}.`,
      `Cleaning to organize for ${localizedDate}.`
    );
  }
};

window.updateBookingGuestIssue = function(){
  const activeField = document.getElementById("booking-guest-issue-active");
  const priorityField = document.getElementById("booking-guest-issue-priority");
  const statusField = document.getElementById("booking-guest-issue-status");
  const summary = document.getElementById("booking-guest-issue-summary");
  const progress = document.getElementById("booking-guest-issue-progress");
  if(!activeField || !priorityField || !statusField || !summary || !progress) return;

  const active = activeField.value === "true";
  document.querySelectorAll(".booking-guest-issue-field").forEach(field => {
    field.style.display = active ? "block" : "none";
  });

  if(!active){
    summary.textContent = window.t("Nessuna segnalazione", "No issue");
    summary.style.background = "#e2e8f0";
    summary.style.color = "#475569";
    progress.textContent = window.t(
      "Nessun problema comunicato dall’ospite.",
      "No issue reported by the guest."
    );
    return;
  }

  const status = statusField.value || "open";
  const priority = priorityField.value || "medium";
  const statusState = {
    open: { it: "Aperta", en: "Open", background: "#fee2e2", color: "#b91c1c" },
    in_progress: { it: "In gestione", en: "In progress", background: "#fef3c7", color: "#92400e" },
    resolved: { it: "Risolta", en: "Resolved", background: "#dcfce7", color: "#166534" }
  }[status];
  const priorityLabels = {
    low: window.t("bassa", "low"),
    medium: window.t("media", "medium"),
    high: window.t("alta", "high"),
    urgent: window.t("urgente", "urgent")
  };

  summary.textContent = window.t(statusState.it, statusState.en);
  summary.style.background = statusState.background;
  summary.style.color = statusState.color;
  progress.textContent = window.t(
    `Priorità ${priorityLabels[priority] || priorityLabels.medium}.`,
    `Priority: ${priorityLabels[priority] || priorityLabels.medium}.`
  );
};

async function hashGuestPortalToken(token){
  const bytes = new TextEncoder().encode(String(token || ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

function createGuestPortalToken(){
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

window.updateGuestIssuePortalStatus = function(guestPortal = {}){
  const copyButton = document.getElementById("booking-guest-portal-copy");
  const whatsappButton = document.getElementById("booking-guest-portal-whatsapp");
  const emailButton = document.getElementById("booking-guest-portal-email");
  const qrButton = document.getElementById("booking-guest-portal-qr");
  const qrPanel = document.getElementById("booking-guest-portal-qr-panel");
  const revokeButton = document.getElementById("booking-guest-portal-revoke");
  const status = document.getElementById("booking-guest-portal-status");
  if(!copyButton || !revokeButton || !status) return;

  const generatedLink = copyButton.dataset.portalLink || "";
  copyButton.style.display = generatedLink ? "inline-flex" : "none";
  if(whatsappButton) whatsappButton.style.display = generatedLink ? "inline-flex" : "none";
  if(emailButton) emailButton.style.display = generatedLink ? "inline-flex" : "none";
  if(qrButton) qrButton.style.display = generatedLink ? "inline-flex" : "none";
  if(!generatedLink && qrPanel) qrPanel.style.display = "none";

  const expiryTimestamp = Date.parse(guestPortal.expiresAt || "");
  const isExpired = Number.isFinite(expiryTimestamp) && expiryTimestamp <= Date.now();
  const isActive = guestPortal.enabled === true && !isExpired;
  revokeButton.style.display = guestPortal.enabled === true ? "inline-flex" : "none";

  const expiryDate = Number.isFinite(expiryTimestamp)
    ? new Date(expiryTimestamp).toLocaleDateString(
        window.currentLanguage === "en" ? "en-GB" : "it-IT"
      )
    : "";

  if(generatedLink){
    status.textContent = window.t(
      `Link creato${expiryDate ? ` · valido fino al ${expiryDate}` : ""}. Copialo ora.`,
      `Link created${expiryDate ? ` · valid until ${expiryDate}` : ""}. Copy it now.`
    );
  }else if(isActive){
    status.textContent = window.t(
      `Link attivo${expiryDate ? ` fino al ${expiryDate}` : ""}. Generane uno nuovo per sostituirlo.`,
      `Link active${expiryDate ? ` until ${expiryDate}` : ""}. Create a new one to replace it.`
    );
  }else if(isExpired){
    status.textContent = window.t(
      `Link scaduto${expiryDate ? ` il ${expiryDate}` : ""}. Generane uno nuovo per riattivare l’accesso.`,
      `Link expired${expiryDate ? ` on ${expiryDate}` : ""}. Create a new one to restore access.`
    );
  }else{
    status.textContent = window.t("Nessun link attivo", "No active link");
  }
};

window.createGuestIssuePortalLink = async function(){
  if(!requirePMSWriteAccess()) return;
  const booking = window.currentSelectedBooking;
  if(!window.pmsEditingBooking || !booking?.id){
    alert(window.t(
      "Salva prima la prenotazione, poi genera il link ospite.",
      "Save the booking before creating the guest link."
    ));
    return;
  }

  const token = createGuestPortalToken();
  const tokenHash = await hashGuestPortalToken(token);
  const checkout = new Date(`${booking.checkout || ""}T23:59:59`);
  const expiresAt = Number.isNaN(checkout.getTime())
    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    : new Date(checkout.getTime() + 2 * 24 * 60 * 60 * 1000);
  const guestPortal = {
    enabled: true,
    tokenHash,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString()
  };

  const createButton = document.getElementById("booking-guest-portal-create");
  if(createButton) createButton.disabled = true;
  try{
    await updateDoc(doc(db, "bookings", booking.id), { guestPortal });
    booking.guestPortal = guestPortal;
    const portalLink = `${window.location.origin}/guest-report/#${booking.id}.${token}`;
    const copyButton = document.getElementById("booking-guest-portal-copy");
    if(copyButton) copyButton.dataset.portalLink = portalLink;
    window.updateGuestIssuePortalStatus(guestPortal);
  }catch(error){
    dashboardError("Guest portal link creation failed", error);
    alert(window.t(
      "Impossibile creare il link ospite. Riprova.",
      "Unable to create the guest link. Please try again."
    ));
  }finally{
    if(createButton) createButton.disabled = false;
  }
};

window.copyGuestIssuePortalLink = async function(){
  const copyButton = document.getElementById("booking-guest-portal-copy");
  const portalLink = copyButton?.dataset.portalLink || "";
  if(!portalLink) return;
  try{
    await navigator.clipboard.writeText(portalLink);
    alert(window.t("Link ospite copiato.", "Guest link copied."));
  }catch(_error){
    window.prompt(window.t("Copia questo link:", "Copy this link:"), portalLink);
  }
};

function getGuestPortalShareMessage(portalLink){
  const booking = window.currentSelectedBooking || {};
  const firstName = String(booking.guestName || "").trim().split(/\s+/)[0];
  const greeting = firstName
    ? window.t(`Ciao ${firstName},`, `Hello ${firstName},`)
    : window.t("Ciao,", "Hello,");
  return window.t(
    `${greeting}\nDurante il soggiorno puoi usare questo collegamento personale per segnalarci rapidamente qualsiasi problema:\n${portalLink}\nIl link è riservato: non condividerlo con altre persone.`,
    `${greeting}\nDuring your stay, use this personal link to report any issue quickly:\n${portalLink}\nThis link is private: please do not share it with anyone else.`
  );
}

window.shareGuestIssuePortalWhatsApp = function(){
  if(!requirePMSWriteAccess()) return;
  const portalLink = document.getElementById("booking-guest-portal-copy")?.dataset.portalLink || "";
  if(!portalLink) return;
  const savedPhone = String(
    document.getElementById("booking-guest-phone")?.value ||
    window.currentSelectedBooking?.guestContact?.phone || ""
  ).trim();
  const phone = savedPhone.replace(/[^\d]/g, "");
  if(!phone){
    alert(window.t(
      "Inserisci e salva il numero WhatsApp dell’ospite nella prenotazione.",
      "Enter and save the guest's WhatsApp number in the booking."
    ));
    return;
  }
  window.open(
    `https://wa.me/${phone}?text=${encodeURIComponent(getGuestPortalShareMessage(portalLink))}`,
    "_blank",
    "noopener,noreferrer"
  );
};

window.shareGuestIssuePortalEmail = function(){
  if(!requirePMSWriteAccess()) return;
  const portalLink = document.getElementById("booking-guest-portal-copy")?.dataset.portalLink || "";
  if(!portalLink) return;
  const email = String(
    document.getElementById("booking-guest-email")?.value ||
    window.currentSelectedBooking?.guestContact?.email || ""
  ).trim();
  if(!email){
    alert(window.t(
      "Inserisci e salva l’email dell’ospite nella prenotazione.",
      "Enter and save the guest's email address in the booking."
    ));
    return;
  }
  const subject = window.t(
    "Il tuo portale ospite RendimentoBB",
    "Your RendimentoBB guest portal"
  );
  window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(getGuestPortalShareMessage(portalLink))}`;
};

function getGuestPortalQRCodeImage(){
  const container = document.getElementById("booking-guest-portal-qr-code");
  return container?.querySelector("canvas")?.toDataURL("image/png") ||
    container?.querySelector("img")?.src || "";
}

window.showGuestIssuePortalQR = function(){
  const portalLink = document.getElementById("booking-guest-portal-copy")?.dataset.portalLink || "";
  const panel = document.getElementById("booking-guest-portal-qr-panel");
  const container = document.getElementById("booking-guest-portal-qr-code");
  if(!portalLink || !panel || !container) return;
  if(typeof window.QRCode !== "function"){
    alert(window.t(
      "Impossibile caricare il generatore QR. Controlla la connessione e riprova.",
      "Unable to load the QR generator. Check your connection and try again."
    ));
    return;
  }
  container.replaceChildren();
  new window.QRCode(container, {
    text: portalLink,
    width: 220,
    height: 220,
    colorDark: "#0f172a",
    colorLight: "#ffffff",
    correctLevel: window.QRCode.CorrectLevel.M
  });
  panel.style.display = "block";
  panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
};

window.hideGuestIssuePortalQR = function(){
  const panel = document.getElementById("booking-guest-portal-qr-panel");
  if(panel) panel.style.display = "none";
};

window.downloadGuestIssuePortalQR = function(){
  const imageUrl = getGuestPortalQRCodeImage();
  if(!imageUrl) return;
  const guestName = String(window.currentSelectedBooking?.guestName || "ospite")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "ospite";
  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = `rendimentobb-portale-${guestName}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

window.printGuestIssuePortalQR = function(){
  const imageUrl = getGuestPortalQRCodeImage();
  if(!imageUrl) return;
  const booking = window.currentSelectedBooking || {};
  const guestName = String(booking.guestName || window.t("Ospite", "Guest"));
  const title = window.t("Portale ospite RendimentoBB", "RendimentoBB guest portal");
  const instruction = window.t(
    "Scansiona il QR per segnalare rapidamente un problema durante il soggiorno.",
    "Scan the QR code to report an issue quickly during your stay."
  );
  const printWindow = window.open("", "_blank");
  if(!printWindow) return;
  printWindow.opener = null;
  printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeDashboardHTML(title)}</title><style>body{font-family:Arial,sans-serif;text-align:center;padding:40px;color:#0f172a}h1{color:#047857}img{width:280px;height:280px;margin:18px}.note{max-width:520px;margin:auto;line-height:1.5;color:#475569}</style></head><body><h1>RendimentoBB</h1><h2>${escapeDashboardHTML(guestName)}</h2><img src="${imageUrl}" alt="QR"><p class="note">${escapeDashboardHTML(instruction)}</p><script>window.onload=()=>window.print()<\/script></body></html>`);
  printWindow.document.close();
};

window.revokeGuestIssuePortalLink = async function(){
  if(!requirePMSWriteAccess()) return;
  const booking = window.currentSelectedBooking;
  if(!window.pmsEditingBooking || !booking?.id) return;
  const confirmed = window.confirm(window.t(
    "Disattivare il link ospite? Il collegamento già inviato smetterà subito di funzionare.",
    "Disable the guest link? Any link already shared will stop working immediately."
  ));
  if(!confirmed) return;

  const guestPortal = {
    enabled: false,
    tokenHash: "",
    expiresAt: "",
    revokedAt: new Date().toISOString()
  };
  const revokeButton = document.getElementById("booking-guest-portal-revoke");
  if(revokeButton) revokeButton.disabled = true;
  try{
    await updateDoc(doc(db, "bookings", booking.id), { guestPortal });
    booking.guestPortal = guestPortal;
    const copyButton = document.getElementById("booking-guest-portal-copy");
    if(copyButton) copyButton.dataset.portalLink = "";
    window.updateGuestIssuePortalStatus(guestPortal);
  }catch(error){
    dashboardError("Guest portal link revocation failed", error);
    alert(window.t("Impossibile disattivare il link.", "Unable to disable the link."));
  }finally{
    if(revokeButton) revokeButton.disabled = false;
  }
};

window.openBookingModal = async function(){
    if(!requirePMSWriteAccess()) return false;
    if(window.closeBookingForm?.() === false) return false;
    const viewVersion = (window.rbBookingViewVersion || 0) + 1;
    window.rbBookingViewVersion = viewVersion;
    const previousForm = document.getElementById('booking-form-container');
    if(previousForm) previousForm.style.display = 'none';

    await window.loadCurrentPropertyTouristTax();
    if(viewVersion !== window.rbBookingViewVersion) return;

    const form =
        document.getElementById(
            "booking-form-container"
        );

    if(!form) return;

    const title = form.querySelector("h3");
    if(title){
      title.textContent = t("✨ Nuova Prenotazione", "✨ New Booking");
    }

    const fields = {
      property: document.getElementById("booking-property"),
      guest: document.getElementById("booking-guest"),
      guestPhone: document.getElementById("booking-guest-phone"),
      guestEmail: document.getElementById("booking-guest-email"),
      checkin: document.getElementById("booking-checkin"),
      checkout: document.getElementById("booking-checkout"),
      guests: document.getElementById("booking-guests"),
      total: document.getElementById("booking-total"),
      status: document.getElementById("booking-status"),
      source: document.getElementById("booking-source")
    };

    [fields.guest, fields.guestPhone, fields.guestEmail, fields.checkin, fields.checkout, fields.guests, fields.total]
      .forEach(field => {
        if(field){
          field.value = "";
          field.removeAttribute("readonly");
        }
      });

    if(fields.status) fields.status.value = "arrival";
    if(fields.source) fields.source.value = "direct";
    await window.loadBookingPropertyOptions?.(
      window.currentPropertyId,
      window.bookingsAllPropertiesView === true
    );
    if(viewVersion !== window.rbBookingViewVersion) return;
    const pricingSeason = document.getElementById("booking-pricing-season");
    if(pricingSeason) pricingSeason.value = "auto";

    const taxableGuests = document.getElementById("booking-taxable-guests");
    if(taxableGuests){
      taxableGuests.value = "";
      taxableGuests.dataset.manual = "false";
    }
    const taxStatus = document.getElementById("booking-tourist-tax-status");
    if(taxStatus) taxStatus.value = "pending";
    const taxMethod = document.getElementById("booking-tourist-tax-method");
    if(taxMethod) taxMethod.value = "cash";
    window.updateBookingTouristTax();

    const documentsReceived = document.getElementById("booking-documents-received");
    if(documentsReceived) documentsReceived.value = "0";
    const authorityStatus = document.getElementById("booking-authority-status");
    if(authorityStatus) authorityStatus.value = "pending";
    window.updateBookingGuestRegistration();

    const cleaningRequired = document.getElementById("booking-cleaning-required");
    const cleaningStatus = document.getElementById("booking-cleaning-status");
    const cleaningDate = document.getElementById("booking-cleaning-date");
    const cleaningAssignee = document.getElementById("booking-cleaning-assignee");
    if(cleaningRequired) cleaningRequired.value = "true";
    if(cleaningStatus) cleaningStatus.value = "pending";
    if(cleaningDate){
      cleaningDate.value = fields.checkout?.value || "";
      cleaningDate.dataset.manual = "false";
    }
    if(cleaningAssignee) cleaningAssignee.value = "";
    window.updateBookingCleaning();

    const issueActive = document.getElementById("booking-guest-issue-active");
    const issueCategory = document.getElementById("booking-guest-issue-category");
    const issuePriority = document.getElementById("booking-guest-issue-priority");
    const issueStatus = document.getElementById("booking-guest-issue-status");
    const issueNote = document.getElementById("booking-guest-issue-note");
    if(issueActive) issueActive.value = "false";
    if(issueCategory) issueCategory.value = "maintenance";
    if(issuePriority) issuePriority.value = "medium";
    if(issueStatus) issueStatus.value = "open";
    if(issueNote) issueNote.value = "";
    window.updateBookingGuestIssue();
    const guestPortalCopy = document.getElementById("booking-guest-portal-copy");
    if(guestPortalCopy) guestPortalCopy.dataset.portalLink = "";
    window.updateGuestIssuePortalStatus();

    const liveRevenue = document.getElementById("booking-live-revenue");
    const liveNights = document.getElementById("booking-live-nights");
    const liveAdr = document.getElementById("booking-live-adr");
    if(liveRevenue) liveRevenue.textContent = formatCurrency(0);
    if(liveNights) liveNights.textContent = "0";
    if(liveAdr) liveAdr.textContent = formatCurrency(0);

    const pricingBox = document.getElementById("booking-pricing-box");
    if(pricingBox){
      pricingBox.style.display = "none";
      pricingBox.dataset.applied = "false";
    }

    setBookingToggleState(true);


    updateBookingTotal();
    window.captureBookingFormBaseline?.();
    form.style.display =
        "flex";
    revealBookingForm(form);


    window.pmsEditingBooking =
        false;

    window.currentSelectedBooking = null;
renderBookingTaskTracking(null);




};

// =====================================
// ❌ CLOSE BOOKING FORM ONLY
// =====================================

function bookingFormSnapshot(){
  const form = document.getElementById('booking-form-container');
  return JSON.stringify(Array.from(form?.querySelectorAll('input,select,textarea') || []).map(field => [field.id,field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value]));
}
window.captureBookingFormBaseline = function(){ window.rbBookingFormBaseline = bookingFormSnapshot(); };
window.hasUnsavedBookingChanges = function(){
  const form = document.getElementById('booking-form-container');
  return !!form && form.style.display !== 'none' && typeof window.rbBookingFormBaseline === 'string' && window.rbBookingFormBaseline !== bookingFormSnapshot();
};
window.canLeaveBookingForm = function(){
  return !window.hasUnsavedBookingChanges() || confirm(window.t('Ci sono modifiche non salvate. Vuoi uscire e scartarle? Premi Annulla per tornare alla scheda e salvarle.','There are unsaved changes. Leave and discard them? Press Cancel to return to the booking and save them.'));
};
window.addEventListener?.('beforeunload', event => {
  if(!window.hasUnsavedBookingChanges()) return;
  event.preventDefault(); event.returnValue = '';
});

window.closeBookingForm = function(discardConfirmed = false){
    if(!discardConfirmed && !window.canLeaveBookingForm()) return false;
    window.rbBookingViewVersion = (window.rbBookingViewVersion || 0) + 1;

    const form =
        document.getElementById(
            "booking-form-container"
        );

    if(form){

        form.style.display = "none";

    }

    window.pmsEditingBooking = false;
    window.currentSelectedBooking = null;
renderBookingTaskTracking(null);

    window.rbBookingFormBaseline = null;
    setBookingToggleState(false);
    return true;

};
      
      // =====================================
      // ❌ BOOKING FORM CLOSE
      // =====================================

      window.closeBookingModal = function(discardConfirmed = false){
        return window.closeBookingForm(discardConfirmed);
      };

      pmsUIReady=true;
      refreshPMSAfterAccess();
    },1500);

});

// =====================================
// 🌍 PMS LANGUAGE REFRESH
// =====================================

document.addEventListener(
  "rb_language_changed",
  ()=>{

    if(
      window.applyStaticTranslations
    ){
      window.applyStaticTranslations();
    }

    if(
      typeof loadProperties ===
      "function"
    ){
      loadProperties();
    }

    if(
      window.currentPropertyId
      &&
      typeof loadBookings ===
      "function"
    ){
      loadBookings(currentBookingsScope());
    }

    window.updateBookingTouristTax?.();
    window.updateBookingGuestRegistration?.();
    window.updateBookingCleaning?.();
    window.updateBookingPricingSuggestion?.();

  }
);
// =====================================
// 🔒 PRO PMS ACCESS
// =====================================

document.addEventListener("rb_plan_ready", ()=>{

  const plan =
    String(window.currentPlan || "")
    .toLowerCase();

  if(
    plan === "demo" || plan === "free"
  ){

    window.isDemoData = true;
    window.isDemoDashboard = true;

    
  }else{

    window.isDemoData = false;
    window.isDemoDashboard = false;

    
  }

const showPMS =
  canUsePMS();

const showReports =
  canExportPDF();


// =====================================
// 🏨 PMS
// =====================================

document
.querySelectorAll(".pro-pms-only")
.forEach(el=>{

  el.style.display =
    showPMS
      ? ""
      : "none";

});

// =====================================
// 📄 REPORT PRO
// =====================================

document
.querySelectorAll(".pro-report-only")
.forEach(el=>{

  el.style.display =
    showReports
      ? ""
      : "none";

});

});

window.addEventListener(
  "analysisSaved",
  () => {

   
    if(
      typeof loadUserAnalyses === "function"
    ){
      loadUserAnalyses();
    }

  }
);

// The shared language refresh above reloads the active bookings scope once.

// =====================================
// 🔒 FIRESTORE PMS ACCESS
// =====================================

function canUseFirestorePMS(){

  const access =
    window.getUserAccess?.() || {};

  return (
    access.isPro ||
    access.isInvestor ||
    access.isAdmin
  );

}

// A display-only demo identity is not a Firebase-authenticated account.
function pmsWriteRestriction(){
  if(isDemo() || window.isDemoData === true) return "demo_readonly";
  const user=window.currentUser;
  if(!user || typeof user.getIdToken !== "function" || auth.currentUser?.uid !== user.uid) return "unauthorized";
  return canUseFirestorePMS() ? null : "plan_required";
}

function requirePMSWriteAccess(){
  const restriction=pmsWriteRestriction();
  if(!restriction) return true;
  bookingOperationError({code:`booking/${restriction}`});
  return false;
}

function renderBookingWriteAccess(){
  const restricted=!!pmsWriteRestriction();
  const note=document.getElementById("booking-demo-notice");
  if(note) note.hidden=!restricted;
  for(const id of ["toggle-booking-form","booking-save-button","booking-import-open"]){
    const button=document.getElementById(id);
    if(button){button.disabled=restricted;if(restricted)button.setAttribute("aria-describedby","booking-demo-notice");else button.removeAttribute("aria-describedby");}
  }
  const demoLink=document.getElementById("booking-demo-link");
  if(demoLink)demoLink.href=window.currentLang === "en" ? "/en/demo/hospitality-pms/" : "/demo/hospitality-pms/";
}

// =====================================
// 🏠 SAVE PROPERTY
// =====================================

window.saveProperty = async function(){

  try{

    if(!window.currentUser){
      alert(
  t(
    "Accesso richiesto",
    "Login required"
  )
);
      return;
    }

    const name =
      document.getElementById("property-name")?.value?.trim();

    const city =
      document.getElementById("property-city")?.value?.trim();

    const address =
      document.getElementById("property-address")?.value?.trim();

    const priceNight =
      Number(
        document.getElementById("property-price")?.value || 0
      );

    const touristTaxEnabled =
      document.getElementById("property-tourist-tax-enabled")?.value === "true";
    const touristTaxRate = Number(
      document.getElementById("property-tourist-tax-rate")?.value || 0
    );
    const touristTaxMaxNights = Math.max(0, Math.floor(Number(
      document.getElementById("property-tourist-tax-max-nights")?.value || 0
    )));
    const touristTaxMinimumAge = Math.max(0, Math.floor(Number(
      document.getElementById("property-tourist-tax-min-age")?.value || 0
    )));
    const touristTaxCurrency =
      document.getElementById("property-tourist-tax-currency")?.value || "EUR";
    const touristTaxCollectionTime =
      document.getElementById("property-tourist-tax-collection")?.value || "checkin";

    const analysisId =
      document.getElementById("property-analysis")?.value || "";

    const linkedAnalysis = analysisId
      ? (window.dashboardSimulations || []).find(data => data.id === analysisId)
      : null;

    const editingPropertyId = window.editingPropertyId || null;
    const showCreatedProperty = window.pendingPropertyAnalysisId === analysisId && !!analysisId;

    if(!name){
      alert(
  t(
    "Nome proprietà obbligatorio",
    "Property name required"
  )
);
      return;
    }

    if(touristTaxEnabled && touristTaxRate <= 0){
      alert(t(
        "Inserisci un importo valido per la tassa di soggiorno.",
        "Enter a valid tourist tax amount."
      ));
      return;
    }

    if(canUseFirestorePMS()){

  const propertyData = {

      uid: window.currentUser.uid,

      name,
      city,
      address,
      priceNight,

      touristTaxConfig: {
        enabled: touristTaxEnabled,
        ratePerGuestNight: touristTaxEnabled ? touristTaxRate : 0,
        currency: touristTaxCurrency,
        maxTaxableNights: touristTaxMaxNights,
        minimumTaxableAge: touristTaxMinimumAge,
        collectionTime: touristTaxCollectionTime
      },

      analysisId: linkedAnalysis?.id || null,

      investmentSnapshot: linkedAnalysis ? {
        propertyPrice: Number(linkedAnalysis.price || 0),
        equity: Number(linkedAnalysis.equity || 0),
        roi: Number(linkedAnalysis.roi || 0),
        realROI: Number(linkedAnalysis.realROI || 0),
        annualCashflow: Number(linkedAnalysis.net || 0),
        risk: Number(linkedAnalysis.risk || 0),
        occupancy: Number(linkedAnalysis.occupancy || 0),
        city: linkedAnalysis.city || city || ""
      } : null,

      updatedAt:
        serverTimestamp()

    };

  if(linkedAnalysis){
    const propertiesSnap = await getDocs(
      query(
        collection(db, "properties"),
        where("uid", "==", window.currentUser.uid)
      )
    );

    const alreadyLinked = propertiesSnap.docs.some(
      item => item.id !== editingPropertyId && item.data().analysisId === linkedAnalysis.id
    );

    if(alreadyLinked){
      alert(t(
        "Questa analisi è già collegata a una proprietà.",
        "This analysis is already linked to a property."
      ));
      return;
    }

    const propertyRef = editingPropertyId ? doc(db,"properties",editingPropertyId) : doc(collection(db,"properties"));
    if(!editingPropertyId)propertyData.createdAt=serverTimestamp();
    await saveLinkedProperty({
      runTransaction:callback=>runTransaction(db,callback),
      propertyRef,analysisRef:doc(db,"analyses",linkedAnalysis.id),
      analysisRefForId:id=>doc(db,"analyses",id),uid:window.currentUser.uid,propertyData,isNewProperty:!editingPropertyId
    });
  }else if(editingPropertyId){
    await saveUnlinkedProperty({
      runTransaction:callback=>runTransaction(db,callback),
      propertyRef:doc(db,"properties",editingPropertyId),analysisRefForId:id=>doc(db,"analyses",id),
      uid:window.currentUser.uid,propertyData
    });
  }else{
    propertyData.createdAt = serverTimestamp();
    await addDoc(collection(db, "properties"), propertyData);
  }

}else{

 
}

    closePropertyModal();

    document.getElementById("property-name").value = "";
    document.getElementById("property-city").value = "";
    document.getElementById("property-address").value = "";
    document.getElementById("property-price").value = "";
    document.getElementById("property-analysis").value = "";
    document.getElementById("property-tourist-tax-enabled").value = "false";
    document.getElementById("property-tourist-tax-rate").value = "";
    document.getElementById("property-tourist-tax-currency").value = "EUR";
    document.getElementById("property-tourist-tax-max-nights").value = "0";
    document.getElementById("property-tourist-tax-min-age").value = "0";
    document.getElementById("property-tourist-tax-collection").value = "checkin";
    updatePropertyTouristTaxVisibility();
    window.editingPropertyId = null;

    await loadProperties();
    await loadPMSStats();

    window.__dashboardLoaded = false;
    window.__forceReload = true;
    await loadDashboard();
    if(showCreatedProperty) window.showPMSTab("properties");

  }catch(err){

    alert(err.code==="property/analysis_already_linked" ? t("Analisi già collegata a un’altra proprietà. Aggiorna la dashboard e scegli un’analisi diversa.","Analysis already linked to another property. Refresh the dashboard and select a different analysis.") : t("Immobile non salvato. Verifica la connessione, aggiorna la dashboard e riprova.","Property not saved. Check your connection, refresh the dashboard and retry."));
    dashboardError(
      "PROPERTY SAVE ERROR:",
      err
    );

  }

};

if(canUseFirestorePMS()){


  

}else{

  
}

// Initial PMS queries run after both authentication and booking UI readiness.

// =====================================
// 🏠 LOAD PROPERTIES
// =====================================

async function loadProperties(){

  const container =
    document.getElementById(
      "properties-list"
    );

  if(!container) return;

  if(!canUseFirestorePMS()){
    window.rbRenovationRecoveryData=null;
    const recovery = document.getElementById("renovation-recovery");
    if(recovery){recovery.hidden=true;recovery.innerHTML="";}

    container.innerHTML = `

<div class="property-card">

<h3>
🏠 Napoli Centro Storico
</h3>

<div class="metric">
<span>Città</span>
<strong>Napoli</strong>
</div>

<div class="metric">
<span>Prezzo notte</span>
<strong>€112</strong>
</div>

<div class="metric">
<span>Occupazione</span>
<strong>78%</strong>
</div>

<div class="metric">
<span>RevPAR</span>
<strong>€87</strong>
</div>

<div class="metric">
<span>Ricavi</span>
<strong>€2.980</strong>
</div>

<div style="
display:flex;
gap:10px;
margin-top:15px;
">

<button
class="btn-dashboard"
onclick="openBookings('demo-property')">

Prenotazioni

</button>

</div>

</div>

`;

return;

}

  if(!window.currentUser) return;

  const q =
    query(
      collection(db,"properties"),
      where(
        "uid",
        "==",
        window.currentUser.uid
      )
    );

  const propertyOwnerUid = window.currentUser.uid;
  const snap =
    await getDocs(q);

  if(window.currentUser?.uid !== propertyOwnerUid || !canUseFirestorePMS()) return;
  const recoveryProperties=snap.docs.map(d=>({...d.data(),id:d.id}));
  window.rbRenovationRecoveryData={ownerUid:propertyOwnerUid,loadedAt:new Date().toISOString(),...renovationRecovery(recoveryProperties)};
  const recovery = document.getElementById("renovation-recovery");
  if(recovery){
    recovery.hidden=false;
    recovery.innerHTML=renovationRecoveryHTML(recoveryProperties,window.currentLang);
  }

  if(snap.empty){

    container.innerHTML = `
      <div
      class="analysis-card"
      style="
      border:1px dashed #cbd5e1;
      text-align:center;
      ">
      ${t(
  "Nessuna proprietà presente",
  "No properties found"
)}
      </div>
    `;

    return;
  }

  let html = "";

  for (const docItem of snap.docs){

const data =
    docItem.data();

const investment =
  data.investmentSnapshot || null;
const linkedInvestment = (window.dashboardSimulations || []).find(item => item.id === data.analysisId);
const investmentOwned = linkedInvestment?.propertyMode === "owned" || linkedInvestment?.assumptions?.source === "owned_property";
const investmentROIAvailable = investment && Number.isFinite(Number(investment.equity)) && Number(investment.equity) > 0 && Number.isFinite(Number(investment.roi));

const renovation =
  data.renovationPlan || null;

const bookingsSnap =
  await getDocs(
    query(
      collection(db,"bookings"),
      where(
        "uid",
        "==",
        window.currentUser.uid
      ),
      where(
        "propertyId",
        "==",
        docItem.id
      )
    )
  );

  const activeBookingDocs =
    bookingsSnap.docs.filter(
      item => isConfirmedBooking(item.data())
    );

  const bookingsCount =
    activeBookingDocs.length;

let totalNights = 0;
let occupiedNightsThisMonth = 0;
let realRevenue = 0;
let revenueThisMonth = 0;
let totalGuests = 0;  

activeBookingDocs.forEach(b=>{

  const booking =
    b.data();

  realRevenue +=
  Number(
    booking.totalAmount || 0
  );

  totalGuests +=
Number(
  booking.guests || 0
);

  const nights = calendarBookingNights(booking);

  totalNights += nights;
  revenueThisMonth += getBookingRevenueInMonth(booking);
  occupiedNightsThisMonth += getBookingNightsInMonth(
    booking.checkin,
    booking.checkout
  );

});

if(window.currentUser?.uid!==propertyOwnerUid||!canUseFirestorePMS())return;
const cardNow=new Date(),cardMonth=cardNow.getFullYear()+'-'+String(cardNow.getMonth()+1).padStart(2,'0');
const cardMetrics=ownedPMSReport({snapshot:{ownerUid:propertyOwnerUid,isDemo:false,portalSnapshotReady:true,propertyList:[{id:docItem.id,name:String(data.name||'')}],portalBookingList:bookingsSnap.docs.map(b=>({...b.data(),propertyId:docItem.id})),renovationList:[]},ownerUid:propertyOwnerUid,month:cardMonth}).rows[0];
const occupancy=Math.round(cardMetrics.occupancy);
const occupancyStatus=t('Dati prenotati del mese · disponibilita da verificare','Monthly booked data · verify availability');
const adrThisMonth=cardMetrics.adr;
const revpar=cardMetrics.revpar;

html += `

<div class="property-card">

<div style="
display:flex;
justify-content:space-between;
align-items:flex-start;
gap:18px;
margin-bottom:22px;
">

<div style="flex:1;">

<div style="
display:flex;
align-items:center;
gap:10px;
margin-bottom:8px;
">

<div style="
width:52px;
height:52px;
border-radius:14px;
background:linear-gradient(135deg,#10b981,#059669);
display:flex;
align-items:center;
justify-content:center;
font-size:24px;
color:white;
box-shadow:0 8px 20px rgba(16,185,129,.25);
">

🏠

</div>

<div>

<h3 style="
margin:0;
font-size:22px;
font-weight:800;
color:#0f172a;
line-height:1.2;
">

${escapeDashboardHTML(data.name || "-")}

</h3>

<div style="
margin-top:4px;
font-size:14px;
color:#64748b;
display:flex;
align-items:center;
gap:6px;
">

📍 ${escapeDashboardHTML(data.city || "-")}

</div>

</div>

</div>

</div>

<div style="
display:flex;
flex-direction:column;
align-items:flex-end;
gap:8px;
">

<div style="
padding:8px 14px;
border-radius:999px;
background:#f1f5f9;

font-weight:700;
font-size:13px;

color:#475569;
">

${occupancyStatus}

</div>

<div style="
font-size:12px;
color:#64748b;
font-weight:600;
">

${bookingsCount}
${t(
"prenotazioni",
"bookings"
)}

</div>

</div>

</div>

${investment ? `
<div style="
margin-bottom:18px;
padding:14px 16px;
border:1px solid #a7f3d0;
border-radius:14px;
background:#ecfdf5;
display:flex;
justify-content:space-between;
align-items:center;
gap:12px;
flex-wrap:wrap;
">
  <div>
    <strong style="display:block;color:#047857;font-size:13px;">
      ${t("Analisi finanziaria collegata", "Financial analysis linked")}
    </strong>
    <span style="color:#64748b;font-size:12px;">
      ${t("Ipotesi salvate per Dashboard e Autopilot", "Saved assumptions for Dashboard and Autopilot")}
    </span>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <span style="padding:6px 9px;border-radius:999px;background:white;color:#0f172a;font-size:12px;font-weight:700;">
      ${investmentOwned ? t("ROI di avvio", "Startup ROI") : "ROI"} ${investmentROIAvailable ? formatPercent(investment.roi) : "N/A"}
    </span>
    <span style="padding:6px 9px;border-radius:999px;background:white;color:#0f172a;font-size:12px;font-weight:700;">
      ${investmentOwned ? t("Capitale di avvio", "Startup capital") : t("Capitale indicato", "Entered capital")} ${formatCurrency(investment.equity)}
    </span>
  </div>
</div>
` : propertyFinancialGuidanceHTML(docItem.id, window.currentLang)}

${renovation ? `
<div style="margin-bottom:18px;padding:14px 16px;border:1px solid #ddd6fe;border-radius:14px;background:#faf5ff;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
  <div>
    <strong style="display:block;color:#6d28d9;font-size:13px;">🛠️ ${t("Ristrutturazione", "Renovation")}</strong>
    <span class="rb159-renovation-meta" style="color:#475569;font-size:13px;">
      ${t("Avanzamento", "Progress")} ${Math.max(0, Number(renovation.metrics?.progressPercent || 0))}% ·
      ${t("Budget", "Budget")} ${formatCurrency(renovation.metrics?.plannedTotal || 0)}
    </span>
  </div>
  <span style="padding:6px 9px;border-radius:999px;background:#ede9fe;color:#5b21b6;font-size:12px;font-weight:800;">
    ${{planning:t("Pianificazione","Planning"),approved:t("Approvata","Approved"),in_progress:t("In corso","In progress"),paused:t("In pausa","Paused"),completed:t("Completata","Completed")}[renovation.status] || t("Pianificazione","Planning")}
  </span>
</div>
` : ""}

        <div style="
margin-top:18px;
padding:18px;
background:linear-gradient(180deg,#f8fafc,#ffffff);
border:1px solid #e2e8f0;
border-radius:18px;
">

<div style="
display:flex;
align-items:center;
gap:8px;
font-size:14px;
font-weight:600;
color:#64748b;
margin-bottom:18px;
">

📍

<span>

${escapeDashboardHTML(data.address || "-")}

</span>

</div>

<div class="property-kpi-grid">

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("Tariffa base", "Base nightly rate")}
</div>

<div class="property-kpi-value">
€${escapeDashboardHTML(data.priceNight || 0)}
</div>

</div>

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("Occupazione · mese corrente","Occupancy · current month")}
</div>

<div class="property-kpi-value">
${occupancy}%
</div>

</div>

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("RevPAR · mese corrente", "RevPAR · current month")}
</div>

<div class="property-kpi-value">
${revpar===null?t('N/D','N/A'):formatCurrency(revpar)}
</div>

</div>

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("Prenotazioni","Bookings")}
</div>

<div class="property-kpi-value">
${bookingsCount}
</div>

</div>

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("Ospiti","Guests")}
</div>

<div class="property-kpi-value">
${totalGuests}
</div>

</div>

<div class="property-kpi-card">

<div class="property-kpi-label">
${t("Notti","Nights")}
</div>

<div class="property-kpi-value">
${totalNights}
</div>

</div>

</div>

<div class="property-revenue-card" style="
margin-top:22px;
padding:24px;
border-radius:22px;
background:linear-gradient(135deg,#10b981,#059669);
color:white;
position:relative;
overflow:hidden;
box-shadow:0 18px 45px rgba(16,185,129,.28);
">

<div class="property-revenue-icon" style="
position:absolute;
right:24px;
top:50%;

transform:translateY(-50%);

width:86px;
height:86px;

border-radius:50%;

background:
radial-gradient(
circle at 30% 30%,
rgba(255,255,255,.28),
rgba(255,255,255,.05)
);

border:1px solid rgba(255,255,255,.18);

backdrop-filter:blur(8px);

display:flex;
align-items:center;
justify-content:center;

pointer-events:none;
">

<svg
width="36"
height="36"
viewBox="0 0 24 24"
fill="none"
stroke="rgba(255,255,255,.92)"
stroke-width="2"
stroke-linecap="round"
stroke-linejoin="round">

<path d="M12 1v22"/>

<path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>

</svg>

</div>

<div style="
font-size:13px;
font-weight:600;
opacity:.9;
text-transform:uppercase;
letter-spacing:.8px;
">

${t(
"Ricavi registrati · tutti i periodi",
"Recorded revenue · all periods"
)}

</div>

<div style="
margin-top:8px;
font-size:38px;
font-weight:900;
letter-spacing:-1px;
line-height:1;
">

${formatCurrency(realRevenue)}

</div>

<p style="font-size:12px;opacity:.9;margin-top:12px">${t("KPI mensili: importi prenotazioni ripartiti per notte; una unità disponibile per immobile. Non certificano incassi.", "Monthly KPIs: booking amounts allocated per night; one available unit per property. They do not certify receipts.")}</p>
<div class="property-revenue-meta" style="
margin-top:18px;
display:flex;
justify-content:space-between;
align-items:center;
font-size:13px;
opacity:.92;
">

<div>
<strong>${bookingsCount}</strong>
<span>${t("Prenotazioni","Bookings")}</span>
</div>

<div>
<strong>${occupancy}%</strong>
<span>${t("Occupazione · mese corrente","Occupancy · current month")}</span>
</div>

<div>
<strong>${t("ADR · mese corrente","ADR · current month")}</strong>
<span>${formatCurrency(adrThisMonth)}</span>
</div>

</div>

</div>

</div>

        <div
style="
display:flex;
gap:12px;
margin-top:22px;
flex-wrap:wrap;
">

<button
class="btn-dashboard"
style="
flex:1;
height:48px;
font-weight:700;
border-radius:12px;
"
data-property-id="${escapeDashboardHTML(docItem.id)}"
onclick="openBookings(this.dataset.propertyId)">

📅 ${t(
"Prenotazioni",
"Bookings"
)}

</button>

<button
class="btn-dashboard"
style="flex:1;min-width:150px;height:48px;font-weight:700;border-radius:12px;border:1px solid #8b5cf6;background:#faf5ff;color:#6d28d9;"
data-property-id="${escapeDashboardHTML(docItem.id)}"
onclick="openRenovationPlanner(this.dataset.propertyId)">

🛠️ ${renovation
  ? t("Ristrutturazione", "Renovation")
  : t("Pianifica lavori", "Plan renovation")}

</button>

<button type="button" class="btn-dashboard" style="flex:1;min-width:140px;height:48px;" data-property-id="${escapeDashboardHTML(docItem.id)}" onclick="openPropertyPerformance(this.dataset.propertyId)">${t("Analisi e PDF - Pro", "Analysis and PDF - Pro")}</button>

<button
class="btn-dashboard"
style="
flex:1;
height:48px;
font-weight:700;
border-radius:12px;
"
data-property-id="${escapeDashboardHTML(docItem.id)}"
onclick="openPropertyEditor(this.dataset.propertyId)">

✏️ ${t("Modifica immobile", "Edit property")}

</button>

<button
class="btn-dashboard"
style="
width:48px;
height:48px;
padding:0;
border-radius:12px;
background:#fee2e2;
color:#991b1b;
"

data-property-id="${escapeDashboardHTML(docItem.id)}"
onclick="deleteProperty(this.dataset.propertyId)">

🗑️

</button>

</div>

      </div>

    `;

  }

  container.innerHTML = html;

}

// =====================================
// 🏠 DELETE PROPERTY
// =====================================

window.deleteProperty = async function(id){
  if(!id || !window.currentUser || !confirm(t("Eliminare proprietà?", "Delete property?"))) return;
  return runBookingOperation(`property:${id}`,async()=>{
    try{await mutatePMS("delete_property",{propertyId:id});}
    catch(error){dashboardError("Property deletion failed",error);bookingOperationError(error);return;}
    try{
      await loadProperties();
      await loadPMSStats();
      window.__dashboardLoaded=false;
      window.__forceReload=true;
      await loadDashboard();
    }catch(error){
      dashboardError("Property deleted; refresh failed",error);
      alert(t("Proprietà eliminata. Aggiorna la pagina per ricaricare i dati.", "Property deleted. Refresh the page to reload data."));
    }
  });
};

// =====================================
// 📅 CLOSE BOOKINGS MODAL
// =====================================

window.closeBookingsModal = function(){
  if(window.closeBookingForm?.() === false) return;

  const modal =
    document.getElementById(
      "bookings-modal"
    );

  if(modal){
    modal.style.display = "none";
  }
  if(window.rbBookingsReturnFocus?.isConnected) window.rbBookingsReturnFocus.focus();
};

// Close only the top PMS surface; existing dirty-form checks still apply.
document.addEventListener("keydown", event => {
  if(event.key !== "Escape" || event.defaultPrevented) return;
  if(document.activeElement?.closest?.("#rb-chatbot-window.open")) return;
  const form=document.getElementById("booking-form-container");
  const modal=document.getElementById("bookings-modal");
  if(form && form.style.display !== "none" && form.getClientRects().length){
    event.preventDefault();window.closeBookingForm?.();
  }else if(modal && modal.style.display !== "none" && modal.getClientRects().length){
    event.preventDefault();window.closeBookingsModal();
  }
});

// =====================================
// ✏️ OPEN BOOKING FROM SAVED LIST
// =====================================

window.goToBookingSection = function(section){
  const form=document.getElementById('booking-form-container');
  if(!form || form.style.display==='none') return false;
  const ids={stay:'booking-stay-heading',documents:'booking-guest-registration-box',tax:'booking-tourist-tax-box',cleaning:'booking-cleaning-box',issue:'booking-guest-issue-box'};
  const target=document.getElementById(ids[section]);
  const message=document.getElementById('booking-section-message');
  if(!target || target.style.display==='none'){
    if(message) message.textContent=window.t('Questa sezione non si applica alla prenotazione con i dati attuali.','This section does not apply to the booking with its current details.');
    return false;
  }
  if(message) message.textContent='';
  target.scrollIntoView({behavior:'instant',block:'start',inline:'nearest'});
  target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
  return true;
};

window.openBookingForEdit = async function(id, section){
  const booking = (window.currentBookingsData || []).find(item => item.id === id);
  if(!booking) return false;
  if(await window.showBookingDetails(booking) === false) return false;
  const sections = {
    documents: 'booking-guest-registration-box', authority: 'booking-guest-registration-box',
    tax: 'booking-tourist-tax-box', cleaning: 'booking-cleaning-box', issue: 'booking-guest-issue-box',
    stay:'booking-stay-heading'
  };
  const targetId = sections[section];
  if(!targetId) return true;
  window.requestAnimationFrame(() => {
    const form = document.getElementById('booking-form-container');
    const target = document.getElementById(targetId);
    if(!form || form.style.display === 'none' || window.currentSelectedBooking?.id !== id || !target || target.style.display === 'none') return;
    target.scrollIntoView({behavior:'instant', block:'start', inline:'nearest'});
    target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});
  });
  return true;
};

window.loadBookingPropertyOptions = async function(selectedPropertyId, editable = false){
  const viewVersion = window.rbBookingViewVersion || 0;
  const field = document.getElementById("booking-property-field");
  const select = document.getElementById("booking-property");
  if(!field || !select || !window.currentUser) return;

  field.style.display = "block";
  select.disabled = true;

  // Existing booking details use a locked property selector. The property
  // was just loaded for its tax rule: avoid fetching the entire directory.
  if(!editable && window.currentPropertyId === selectedPropertyId && window.currentPropertyData){
    const property = window.currentPropertyData;
    const label = [property.name, property.city].filter(Boolean).join(' · ') || window.t('Struttura attuale','Current property');
    select.innerHTML = `<option value="${escapeDashboardHTML(selectedPropertyId)}">${escapeDashboardHTML(label)}</option>`;
    select.value = selectedPropertyId;
    select.style.background = '#f8fafc';
    return;
  }

  try{
    const propertiesSnap = await getDocs(
      query(
        collection(db, "properties"),
        where("uid", "==", window.currentUser.uid)
      )
    );

    if(viewVersion !== (window.rbBookingViewVersion || 0)) return;
    select.innerHTML = propertiesSnap.docs.map(propertyDoc => {
      const property = propertyDoc.data() || {};
      const label = [property.name, property.city].filter(Boolean).join(" · ") ||
        window.t("Struttura senza nome", "Unnamed property");
      return `<option value="${escapeDashboardHTML(propertyDoc.id)}">${escapeDashboardHTML(label)}</option>`;
    }).join("");

    select.value = selectedPropertyId || "";
    select.disabled = !editable || propertiesSnap.empty;
    select.style.background = select.disabled ? "#f8fafc" : "#ffffff";
  }catch(error){
    if(viewVersion !== (window.rbBookingViewVersion || 0)) return;
    dashboardError("Booking property options load failed", error);
    select.innerHTML = `<option value="${escapeDashboardHTML(selectedPropertyId || "")}">${window.t("Struttura attuale", "Current property")}</option>`;
    select.value = selectedPropertyId || "";
  }
};

window.changeBookingProperty = async function(){
  if(!window.pmsEditingBooking) return;
  const propertyId = document.getElementById("booking-property")?.value || "";
  if(!propertyId) return;
  await window.loadCurrentPropertyTouristTax(propertyId);
  window.updateBookingTouristTax();
};

// =====================================
// 📌 SHOW BOOKING DETAILS
// =====================================

window.showBookingDetails = async function(booking){
    if(window.closeBookingForm?.() === false) return false;
    const viewVersion = (window.rbBookingViewVersion || 0) + 1;
    window.rbBookingViewVersion = viewVersion;
    const previousForm = document.getElementById('booking-form-container');
    if(previousForm) previousForm.style.display = 'none';

    await window.loadCurrentPropertyTouristTax(
      booking.propertyId || window.currentPropertyId
    );
    if(viewVersion !== window.rbBookingViewVersion) return;


    const modal =
        document.getElementById(
            "booking-form-container"
        );


    if(!modal){

        dashboardError(
            "❌ Booking modal not found"
        );

        return;

    }


    const title =
        modal.querySelector("h3");


    if(title){

        title.dataset.it =
            "📌 Dettaglio Prenotazione";

        title.dataset.en =
            "📌 Booking Details";

        title.textContent =
            window.t(
                "📌 Dettaglio Prenotazione",
                "📌 Booking Details"
            );

    }





    window.pmsEditingBooking = true;

window.currentSelectedBooking = booking;
renderBookingTaskTracking(booking);
    window.bookingOriginPropertyId = booking.propertyId || window.currentPropertyId;
    await window.loadBookingPropertyOptions?.(window.bookingOriginPropertyId, false);
    if(viewVersion !== window.rbBookingViewVersion) return;
    const bookingProperty = document.getElementById("booking-property");
    if(bookingProperty) bookingProperty.onchange = window.changeBookingProperty;

    const guest =
        document.getElementById(
            "booking-guest"
        );

    const guestPhone = document.getElementById("booking-guest-phone");
    const guestEmail = document.getElementById("booking-guest-email");


    const checkin =
        document.getElementById(
            "booking-checkin"
        );


    const checkout =
        document.getElementById(
            "booking-checkout"
        );



    if(guest){

        guest.value =
            booking.guestName || "";

    }

    if(guestPhone){
        guestPhone.value = booking.guestContact?.phone || "";
    }

    if(guestEmail){
        guestEmail.value = booking.guestContact?.email || "";
    }



    if(checkin){

        checkin.value =
            booking.checkin || "";

    }



    if(checkout){

        checkout.value =
            booking.checkout || "";

    }


    const guests =
        document.getElementById(
            "booking-guests"
        );


    const total =
        document.getElementById(
            "booking-total"
        );


    const status =
        document.getElementById(
            "booking-status"
        );


    const source =
        document.getElementById(
            "booking-source"
        );


    if(guests){

        guests.value =
            Number(booking.guests || 1);

    }


    if(total){

        total.value =
            Number(booking.totalAmount || 0);

    }


    if(status){

        status.value =
            booking.status || "arrival";

    }


    if(source){

        source.value =
            booking.source || "direct";

    }

    const pricingSeason = document.getElementById("booking-pricing-season");
    if(pricingSeason){
      pricingSeason.value = booking.pricingAssistant?.seasonMode || "auto";
    }

    const savedTouristTax = booking.touristTax || {};
    const taxableGuestsField = document.getElementById("booking-taxable-guests");
    const touristTaxStatus = document.getElementById("booking-tourist-tax-status");
    const touristTaxMethod = document.getElementById("booking-tourist-tax-method");

    if(taxableGuestsField){
      taxableGuestsField.value = savedTouristTax.taxableGuests ?? Number(booking.guests || 0);
      taxableGuestsField.dataset.manual = "true";
    }
    if(touristTaxStatus){
      touristTaxStatus.value = savedTouristTax.status || "pending";
    }
    if(touristTaxMethod){
      touristTaxMethod.value = savedTouristTax.paymentMethod || "cash";
    }
    window.updateBookingTouristTax();

    const savedGuestRegistration = booking.guestRegistration || {};
    const documentsReceived = document.getElementById("booking-documents-received");
    const authorityStatus = document.getElementById("booking-authority-status");
    if(documentsReceived){
      documentsReceived.value = String(Math.max(0, Number(savedGuestRegistration.documentsReceived || 0)));
    }
    if(authorityStatus){
      authorityStatus.value = savedGuestRegistration.authorityStatus || "pending";
    }
    window.updateBookingGuestRegistration();

    const savedCleaning = booking.cleaning || {};
    const cleaningRequired = document.getElementById("booking-cleaning-required");
    const cleaningStatus = document.getElementById("booking-cleaning-status");
    const cleaningDate = document.getElementById("booking-cleaning-date");
    const cleaningAssignee = document.getElementById("booking-cleaning-assignee");
    if(cleaningRequired){
      cleaningRequired.value = savedCleaning.required === false ? "false" : "true";
    }
    if(cleaningStatus){
      cleaningStatus.value = savedCleaning.status === "not_required"
        ? "pending"
        : savedCleaning.status || "pending";
    }
    if(cleaningDate){
      cleaningDate.value = savedCleaning.scheduledDate || booking.checkout || "";
      cleaningDate.dataset.manual = savedCleaning.scheduledDate ? "true" : "false";
    }
    if(cleaningAssignee){
      cleaningAssignee.value = savedCleaning.assignee || "";
    }
    window.updateBookingCleaning();

    const savedGuestIssue = booking.guestIssue || {};
    const issueActive = document.getElementById("booking-guest-issue-active");
    const issueCategory = document.getElementById("booking-guest-issue-category");
    const issuePriority = document.getElementById("booking-guest-issue-priority");
    const issueStatus = document.getElementById("booking-guest-issue-status");
    const issueNote = document.getElementById("booking-guest-issue-note");
    if(issueActive) issueActive.value = savedGuestIssue.active === true ? "true" : "false";
    if(issueCategory) issueCategory.value = savedGuestIssue.category || "maintenance";
    if(issuePriority) issuePriority.value = savedGuestIssue.priority || "medium";
    if(issueStatus) issueStatus.value = savedGuestIssue.status || "open";
    if(issueNote) issueNote.value = savedGuestIssue.note || "";
    window.updateBookingGuestIssue();
    const guestPortalCopy = document.getElementById("booking-guest-portal-copy");
    if(guestPortalCopy) guestPortalCopy.dataset.portalLink = "";
    window.updateGuestIssuePortalStatus(booking.guestPortal || {});



    const nightsField =
        document.getElementById(
            "booking-live-nights"
        );


    const amountField =
        document.getElementById(
            "booking-live-revenue"
        );


    const adrField =
        document.getElementById(
            "booking-live-adr"
        );


    const bookingNights = calendarBookingNights(booking);



    if(amountField){

        amountField.textContent =
            "€" + (booking.totalAmount || 0);

    }



    if(nightsField){

        nightsField.textContent =
            bookingNights;

    }



    if(adrField){

        const adr =
            bookingNights
            ? booking.totalAmount / bookingNights
            : 0;


        adrField.textContent =
            "€" + adr.toFixed(0);

    }

    const pricingBox = document.getElementById("booking-pricing-box");
    if(pricingBox) pricingBox.dataset.applied = String(booking.pricingAssistant?.applied === true);
    window.updateBookingPricingSuggestion();

  const ai =
window.getBookingExecutiveAnalysis
    ? window.getBookingExecutiveAnalysis(booking)
    : null;

let executive =
document.getElementById(
    "booking-executive-summary"
);

if(!executive){

    executive =
    document.createElement("div");

    executive.id =
    "booking-executive-summary";

    executive.style.marginTop = "20px";

    modal.appendChild(executive);

}

executive.innerHTML = ai ? `

<div style="
background:linear-gradient(135deg,#0f172a,#1e293b);
border-radius:18px;
padding:22px;
color:#fff;
box-shadow:0 10px 30px rgba(15,23,42,.25);
">

<div style="
display:flex;
justify-content:space-between;
align-items:flex-start;
gap:20px;
margin-bottom:22px;
flex-wrap:wrap;
">

<div>

<div style="
font-size:12px;
opacity:.70;
text-transform:uppercase;
letter-spacing:1.2px;
font-weight:700;
">

EXECUTIVE ANALYSIS

</div>

<div style="
font-size:30px;
font-weight:800;
margin-top:6px;
line-height:1.2;
">

${ai.verdict}

</div>

<div style="
margin-top:10px;
font-size:14px;
opacity:.80;
">

${window.t(
"Analisi strategica della prenotazione",
"Strategic booking analysis"
)}

</div>

</div>

<div style="
display:flex;
flex-direction:column;
align-items:center;
background:rgba(16,185,129,.12);
border:1px solid rgba(16,185,129,.35);
padding:14px 18px;
border-radius:14px;
min-width:110px;
">

<div style="
font-size:11px;
text-transform:uppercase;
opacity:.70;
">

${window.t("Score","Score")}

</div>

<div style="
font-size:34px;
font-weight:800;
color:#34d399;
margin-top:4px;
">

${ai.bookingScore}

</div>

</div>

</div>

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
gap:14px;
">

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="font-size:11px;opacity:.65;text-transform:uppercase;">
💰 ${window.t("Ricavi","Revenue")}
</div>

<div style="margin-top:8px;font-size:18px;font-weight:700;">
${ai.revenueQuality}
</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="font-size:11px;opacity:.65;text-transform:uppercase;">
📈 ${window.t("Occupazione","Occupancy")}
</div>

<div style="margin-top:8px;font-size:18px;font-weight:700;">
${ai.occupancyImpact}
</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="font-size:11px;opacity:.65;text-transform:uppercase;">
⭐ ${window.t("Recensioni","Reviews")}
</div>

<div style="margin-top:8px;font-size:18px;font-weight:700;">
${ai.reviewPotential}
</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="font-size:11px;opacity:.65;text-transform:uppercase;">
🚀 ${window.t("Upsell","Upsell")}
</div>

<div style="margin-top:8px;font-size:18px;font-weight:700;">
${ai.upsellOpportunity}
</div>

</div>

</div>

<div style="
margin-top:22px;
padding:18px;
background:rgba(255,255,255,.08);
border-radius:14px;
border-left:4px solid #10b981;
">

<div style="
font-size:13px;
font-weight:700;
margin-bottom:10px;
">

🧠 ${window.t("Executive Summary","Executive Summary")}

</div>

<div style="
font-size:15px;
line-height:1.7;
opacity:.96;
">

${ai.executiveSummary}

</div>

</div>

<div style="
margin-top:18px;
padding:18px;
background:rgba(255,255,255,.06);
border-radius:14px;
">

<div style="
font-size:13px;
font-weight:700;
margin-bottom:8px;
">

${window.t("Analisi strategica","Strategic analysis")}

</div>

<div style="
font-size:14px;
line-height:1.7;
opacity:.95;
">

${ai.suggestion}

</div>

</div>

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
gap:14px;
margin-top:22px;
">

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="
font-size:11px;
opacity:.65;
text-transform:uppercase;
">

🔥 ${window.t("Priorità","Priority")}

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:#fbbf24;
">

${ai.priority}

</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="
font-size:11px;
opacity:.65;
text-transform:uppercase;
">

🎯 ${window.t(
"Azione consigliata",
"Recommended Action"
)}

</div>

<div style="
margin-top:8px;
font-size:14px;
line-height:1.6;
font-weight:700;
">

${ai.recommendedAction}

</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="
font-size:11px;
opacity:.65;
text-transform:uppercase;
">

💡 ${window.t(
"Perché questo punteggio",
"Why this score"
)}

</div>

<div style="
margin-top:10px;
font-size:14px;
line-height:1.8;
">

${ai.why.map(item=>`✔ ${item}`).join("<br>")}

</div>

</div>

<div style="
background:rgba(255,255,255,.06);
padding:16px;
border-radius:12px;
">

<div style="
font-size:11px;
opacity:.65;
text-transform:uppercase;
">

📊 ${window.t(
"Livello decisionale",
"Decision Level"
)}

</div>

<div style="
margin-top:8px;
font-size:16px;
font-weight:700;
color:#34d399;
">

${ai.bookingScore>=90
? window.t("Premium","Premium")
: ai.bookingScore>=75
? window.t("Ottimo","Excellent")
: ai.bookingScore>=60
? window.t("Buono","Good")
: ai.bookingScore>=40
? window.t("Da monitorare","Monitor")
: window.t("Critico","Critical")
}

</div>

</div>

</div>

</div>

` : "";

// L'analisi completa precedente duplicava le informazioni e rendeva
// il dettaglio troppo lungo. Il riepilogo compatto viene mostrato
// solo quando l'utente richiede "Analisi prenotazione".
executive.innerHTML = "";
executive.style.display = "none";

document
    .getElementById("booking-ai-result")
    ?.remove();
  
// =====================================
// 🎯 BOOKING ACTIONS
// =====================================

let actions =
document.getElementById(
    "booking-smart-actions"
);


if(!actions){

    actions =
    document.createElement("div");

    actions.id =
    "booking-smart-actions";

    actions.style.display =
    "flex";

    actions.style.gap =
    "10px";

    actions.style.marginTop =
    "20px";

    actions.style.paddingTop =
    "15px";

    actions.style.borderTop =
    "1px solid #e2e8f0";


    modal.appendChild(actions);

}


actions.innerHTML = `

<button
data-it="✏️ Abilita modifica"
data-en="✏️ Enable editing"
style="
flex:1;
padding:12px;
border-radius:12px;
border:none;
background:#10b981;
color:white;
font-weight:700;
cursor:pointer;
"
onclick="editBooking('${booking.id || ""}')">

${window.t("✏️ Abilita modifica", "✏️ Enable editing")}

</button>


<button
data-it="Analisi prenotazione"
data-en="Booking analysis"
style="
flex:1;
padding:12px;
border-radius:12px;
border:none;
background:#0f172a;
color:white;
font-weight:700;
cursor:pointer;
"
onclick="analyzeBookingAI('${booking.id || ""}')">

${window.t("Analisi prenotazione", "Booking analysis")}

</button>


<button
style="
width:50px;
border-radius:12px;
border:none;
background:#fee2e2;
color:#991b1b;
font-weight:700;
cursor:pointer;
"
onclick="deleteBooking('${booking.id || ""}')">

${window.t('Elimina prenotazione', 'Delete booking')}

</button>

`;
  
    window.captureBookingFormBaseline?.();
    modal.style.display = 'flex';
    setBookingToggleState(true);
    revealBookingForm(modal);
};

// =====================================
// ✏️ EDIT BOOKING
// =====================================

window.editBooking = function(){

    
    window.pmsEditingBooking = true;

    const guest =
        document.getElementById("booking-guest");

    const checkin =
        document.getElementById("booking-checkin");

    const checkout =
        document.getElementById("booking-checkout");

    guest?.removeAttribute("readonly");
    checkin?.removeAttribute("readonly");
    checkout?.removeAttribute("readonly");
    const property = document.getElementById("booking-property");
    if(property) property.disabled = false;

    guest?.focus();

};

// =====================================
// 🧠 AI BOOKING DECISION ENGINE
// =====================================

window.getBookingExecutiveAnalysis = function(booking){

    if(!booking) return null;

    const lang =
    window.currentLang === "en"
        ? "en"
        : "it";

    const nights = calendarBookingNights(booking);

    const revenue =
        Number(booking.totalAmount || 0);

    const adr =
        nights > 0
        ? revenue / nights
        : 0;

    const status =
        booking.status || "arrival";

    const guests =
    Number(
        booking.guests ||
        booking.people ||
        1
    );

const source =
    (
        booking.source ||
        booking.channel ||
        "direct"
    ).toLowerCase();

const cleaning =
    Number(
        booking.cleaningFee || 0
    );

const totalRevenue =
    revenue + cleaning;

  // =====================================
// EXECUTIVE BOOKING SCORING
// =====================================

let bookingScore = 50;

// ADR
if (adr >= 180) bookingScore += 15;
else if (adr >= 130) bookingScore += 10;
else if (adr >= 90) bookingScore += 5;
else bookingScore -= 5;

// Stay length
if (nights >= 7) bookingScore += 12;
else if (nights >= 4) bookingScore += 8;
else if (nights === 1) bookingScore -= 8;

// Guests
if (guests >= 4) bookingScore += 6;
else if (guests === 1) bookingScore -= 3;

// Booking source
if (source === "direct") bookingScore += 10;
else if (
    source.includes("airbnb") ||
    source.includes("booking")
) bookingScore += 4;

// Cleaning
if (cleaning > 0) bookingScore += 2;

bookingScore = Math.max(0, Math.min(100, bookingScore));

// =====================================
// AI CONFIDENCE ENGINE
// =====================================

let confidence = 100;

// Missing revenue
if (revenue <= 0) confidence -= 25;

// Missing nights
if (nights <= 0) confidence -= 20;

// Missing guest
if (!booking.guestName) confidence -= 10;

// Unknown source
if (!source) confidence -= 8;

// Missing status
if (!status) confidence -= 5;

// Penalità se ADR poco realistico
if (adr < 30 || adr > 1000) confidence -= 15;

confidence = Math.max(50, Math.min(100, confidence));  

// =====================================
// EXECUTIVE RISK ENGINE
// =====================================

let riskScore = 0;

// ADR basso
if (adr < 90) riskScore += 20;

// Soggiorno breve
if (nights <= 2) riskScore += 15;

// OTA
if (
    source.includes("airbnb") ||
    source.includes("booking")
){
    riskScore += 15;
}

// Prenotazione cancellata
if(status === "cancelled"){
    riskScore += 40;
}

// Nessun ricavo
if(revenue <= 0){
    riskScore += 30;
}

riskScore = Math.min(100,riskScore);

let riskLevel;

if(riskScore>=70){

    riskLevel =
        lang==="it"
        ? "Alto"
        : "High";

}
else if(riskScore>=40){

    riskLevel =
        lang==="it"
        ? "Medio"
        : "Medium";

}
else{

    riskLevel =
        lang==="it"
        ? "Basso"
        : "Low";

}    

let analysis = {

    bookingScore,

    revenueQuality: "",

    occupancyImpact: "",

    reviewPotential: "",

    upsellOpportunity: "",

    verdict: "",

    executiveSummary: "",

    priority: "",

    recommendedAction: "",

    suggestion: ""

};

if (bookingScore >= 90) {

    analysis.revenueQuality =
        lang === "it" ? "Eccellente" : "Excellent";

    analysis.occupancyImpact =
        lang === "it" ? "Molto Alta" : "Very High";

    analysis.reviewPotential =
        lang === "it" ? "Molto Alta" : "Very High";

    analysis.upsellOpportunity =
        lang === "it"
            ? "Late Check-out"
            : "Late Checkout";

    analysis.verdict =
        lang === "it"
            ? "🟢 Prenotazione Premium"
            : "🟢 Premium Booking";

    analysis.executiveSummary =
        lang === "it"
            ? "Prenotazione ad altissimo valore."
            : "Very high value booking.";

    analysis.priority =
        lang === "it"
            ? "Alta"
            : "High";

    analysis.recommendedAction =
        lang === "it"
            ? "Fidelizza questo ospite."
            : "Retain this guest.";

    analysis.suggestion =
        lang === "it"
            ? "Proponi servizi premium ed early check-in."
            : "Offer premium services and early check-in.";

}
else if (bookingScore >= 70) {

    analysis.revenueQuality =
        lang === "it" ? "Ottima" : "Great";

    analysis.occupancyImpact =
        lang === "it" ? "Alta" : "High";

    analysis.reviewPotential =
        lang === "it" ? "Alta" : "High";

    analysis.upsellOpportunity =
        lang === "it"
            ? "Colazione"
            : "Breakfast";

    analysis.verdict =
        lang === "it"
            ? "🟢 Profilo economico positivo"
            : "🟢 Positive economic profile";

    analysis.executiveSummary =
        lang === "it"
            ? "Prenotazione con ottima redditività."
            : "Profitable booking.";

    analysis.priority =
        lang === "it"
            ? "Media"
            : "Medium";

    analysis.recommendedAction =
        lang === "it"
            ? "Proponi un upsell."
            : "Offer an upsell.";

    analysis.suggestion =
        lang === "it"
            ? "Buona prenotazione con margini interessanti."
            : "Good booking with interesting margins.";

}
else {

    analysis.revenueQuality =
        lang === "it" ? "Bassa" : "Low";

    analysis.occupancyImpact =
        lang === "it" ? "Limitata" : "Limited";

    analysis.reviewPotential =
        lang === "it" ? "Media" : "Medium";

    analysis.upsellOpportunity =
        lang === "it"
            ? "Nessuna"
            : "None";

    analysis.verdict =
        lang === "it"
            ? "🟡 Da Monitorare"
            : "🟡 Monitor";

    analysis.executiveSummary =
    lang === "it"
        ? `Prenotazione da €${totalRevenue.toFixed(0)} con ${nights} ${nights === 1 ? "notte" : "notti"}.
Valore ${totalRevenue >= 1000 ? "elevato" : totalRevenue >= 500 ? "intermedio" : "contenuto"} ma con margini migliorabili.`
        : `Booking worth €${totalRevenue.toFixed(0)} over ${nights} ${nights === 1 ? "night" : "nights"}.
${totalRevenue >= 1000 ? "High" : totalRevenue >= 500 ? "Medium" : "Limited"} value with room for optimisation.`;

    analysis.priority =
        lang === "it"
            ? "Alta"
            : "High";

    analysis.recommendedAction =
        lang === "it"
            ? "Rivedi la strategia tariffaria."
            : "Review pricing strategy.";

    analysis.suggestion =
    lang === "it"
        ? `L'ADR è di €${adr.toFixed(0)}. ${
            adr < 130
                ? "Aumentare la tariffa media potrebbe migliorare la redditività."
                : "La tariffa supera la soglia interna di esempio; confrontala con dati verificati della zona."
          }`
        : `Current ADR is €${adr.toFixed(0)}. ${
            adr < 130
                ? "Increasing the average daily rate could improve profitability."
                : "ADR exceeds the internal example threshold; compare it with verified local data."
          }`;

}

  analysis.why = [];
  analysis.actions = [];

if (adr < 130) {

    analysis.why.push(
        lang === "it"
            ? "ADR sotto la soglia interna di esempio (€130)"
            : "ADR below the internal example threshold (€130)"
    );

    analysis.actions.push(
        lang === "it"
            ? "Simula una variazione di ADR di €10 e verifica domanda e disponibilità"
            : "Simulate a €10 ADR change and verify demand and availability"
    );

}

if (nights <= 2) {

    analysis.why.push(
        lang === "it"
            ? "Soggiorno breve"
            : "Short stay"
    );

    analysis.actions.push(
        lang === "it"
            ? "Proponi il late check-out"
            : "Offer late check-out"
    );

}

if (["airbnb", "booking", "vrbo"].includes(source)) {

    analysis.why.push(
        lang === "it"
            ? "Impatto delle commissioni OTA"
            : "OTA commission impact"
    );

    analysis.actions.push(
        lang === "it"
            ? "Promuovi la prenotazione diretta"
            : "Promote direct booking"
    );

}

if (guests >= 4) {

    analysis.why.push(
        lang === "it"
            ? "Alto valore del gruppo ospiti"
            : "High guest value"
    );

    analysis.actions.push(
        lang === "it"
            ? "Proponi il pacchetto colazione"
            : "Offer a breakfast package"
    );

}

if (status === "cancelled") {

    analysis.why.push(
        lang === "it"
            ? "Prenotazione cancellata"
            : "Booking cancelled"
    );

    analysis.actions.push(
        lang === "it"
            ? "Contatta l’ospite per tentare il recupero"
            : "Contact the guest to attempt recovery"
    );

}

if (!analysis.why.length) {

    analysis.why.push(
        lang === "it"
            ? "Profilo della prenotazione positivo"
            : "Healthy booking profile"
    );

}

if (!analysis.actions.length) {

    analysis.actions.push(
        lang === "it" ? "Nessuna variazione economica suggerita. Verifica le attività operative PMS." : "No economic change suggested. Review the PMS operational tasks."
    );

}

// =====================================
// BOOKING AI OBJECT (SSOT)
// =====================================

analysis.ai = {

    version: "2.0",

    score: bookingScore,

    confidence,

    risk: {

    score: riskScore,

    level: riskLevel

    },   

    decision: analysis.verdict,

    priority: analysis.priority,

    summary: analysis.executiveSummary,

    recommendation: analysis.recommendedAction,

    insight: analysis.suggestion,

    reasoning: analysis.why,

    actions: analysis.actions,

    revenue: {

        total: revenue,
        adr: adr,
        quality: analysis.revenueQuality

    },

    occupancy: {

        nights,
        impact: analysis.occupancyImpact

    },

    guest: {

        name: booking.guestName || "",
        guests,
        reviewPotential: analysis.reviewPotential

    },

    booking: {

        status,
        channel: source

    },

    upsell: {

        opportunity: analysis.upsellOpportunity

    }

};   

analysis.confidence = confidence;

analysis.riskScore = riskScore;

analysis.riskLevel = riskLevel;  

return analysis;

};


// =====================================
// 🤖 ANALYZE BOOKING AI 2.0
// =====================================

window.analyzeBookingAI = function(id){

   
      const box =
        document.getElementById(
            "booking-smart-actions"
        );


    if(!box) return;



    const booking =
        window.currentSelectedBooking;



    if(!booking){

        dashboardDebug(
            "⚠️ Booking data missing"
        );

        return;

    }



    const existing =
        document.getElementById(
            "booking-ai-result"
        );


    if(existing){

        existing.remove();

    }



    // ===============================
    // 📊 CALCOLO KPI
    // ===============================


    const nights = calendarBookingNights(booking);



    const revenue =
        Number(
            booking.totalAmount || 0
        );



    const adr =
        nights > 0
        ?
        revenue / nights
        :
        0;



    const channel =
        booking.source ||
        booking.channel ||
        "Direct";



    const status =
        booking.status ||
        "arrival";



// ===============================
// 🧠 EXECUTIVE AI DECISION ENGINE
// ===============================

const analysis =
    window.getBookingExecutiveAnalysis(
        booking
    );

const bookingScore =
    analysis.bookingScore;

const revenueQuality =
    analysis.revenueQuality;

const occupancyImpact =
    analysis.occupancyImpact;

const reviewPotential =
    analysis.reviewPotential;

const upsellOpportunity =
    analysis.upsellOpportunity;

const verdict =
    analysis.verdict;

const executiveSummary =
    analysis.executiveSummary;

const priority =
    analysis.priority;

const recommendedAction =
    analysis.recommendedAction;

const suggestion =
    analysis.suggestion;

const why =
    analysis.why || [];

const actions =
    analysis.actions || [];

    // ===============================
    // 🤖 BUILD AI CARD
    // ===============================


    const result =
    document.createElement("div");


    result.id =
    "booking-ai-result";



    result.style.marginTop =
        "15px";


    result.style.padding =
        "16px";


    result.style.borderRadius =
        "16px";


    result.style.background =
        "#f0fdf4";


    result.style.border =
        "1px solid #bbf7d0";



result.innerHTML = `

<div style="
background:linear-gradient(180deg,#ffffff,#f8fafc);
border:1px solid #e2e8f0;
border-radius:18px;
padding:22px;
box-shadow:0 10px 30px rgba(15,23,42,.08);
">

<!-- ===================================== -->
<!-- HEADER -->
<!-- ===================================== -->

<div style="
display:flex;
justify-content:space-between;
align-items:center;
gap:20px;
flex-wrap:wrap;
margin-bottom:24px;
">

<div>

<div style="
font-size:24px;
font-weight:800;
color:#0f172a;
">

🧠 ${window.t(
"Executive Booking Copilot",
"Executive Booking Copilot"
)}

</div>

<div style="
margin-top:6px;
font-size:14px;
color:#64748b;
">

${window.t(
"Lettura della prenotazione e regole interne di supporto",
"Booking review and internal support rules"
)}

</div>

</div>

<div style="
display:flex;
align-items:center;
gap:10px;
">

<div style="
padding:8px 14px;
background:#0f172a;
color:#34d399;
border-radius:999px;
font-size:12px;
font-weight:700;
border:1px solid rgba(52,211,153,.30);
">

${window.t(
"ANALISI VERIFICATA",
"VERIFIED ANALYSIS"
)}

</div>

</div>

</div>

<!-- ===================================== -->
<!-- EXECUTIVE KPI -->
<!-- ===================================== -->

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
gap:14px;
margin-bottom:24px;
">

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

${window.t(
"Punteggio",
"Score"
)}

</div>

<div style="
margin-top:8px;
font-size:28px;
font-weight:800;
color:#0f172a;
">

${bookingScore}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

${window.t(
"Ricavi",
"Revenue"
)}

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:#0f172a;
">

${revenueQuality}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

ADR

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:#0f172a;
">

€${adr.toFixed(0)}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

${window.t(
"Rischio",
"Risk"
)}

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:${
bookingScore>=80
? "#16a34a"
: bookingScore>=60
? "#ca8a04"
: "#dc2626"
};
">

${
bookingScore>=80
? window.t("Basso","Low")
: bookingScore>=60
? window.t("Medio","Medium")
: window.t("Alto","High")
}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

${window.t(
"Recensioni",
"Reviews"
)}

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:#0f172a;
">

${reviewPotential}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:14px;
padding:14px;
">

<div style="
font-size:11px;
text-transform:uppercase;
color:#64748b;
font-weight:700;
">

${window.t(
"Upsell",
"Upsell"
)}

</div>

<div style="
margin-top:8px;
font-size:18px;
font-weight:700;
color:#0f172a;
">

${upsellOpportunity}

</div>

</div>

</div>

<!-- ===================================== -->
<!-- BOOKING SNAPSHOT -->
<!-- ===================================== -->

<div style="
font-size:15px;
font-weight:800;
color:#0f172a;
margin-bottom:14px;
">

📋 ${window.t(
"Booking Snapshot",
"Booking Snapshot"
)}

</div>

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
gap:14px;
margin-bottom:26px;
">

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">👤 ${window.t("Ospite","Guest")}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#0f172a;">${escapeDashboardHTML(booking.guestName || "-")}</div>
</div>

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">🌙 ${window.t("Notti","Nights")}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#0f172a;">${nights}</div>
</div>

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">💰 ${window.t("Ricavo","Revenue")}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#16a34a;">€${revenue.toFixed(0)}</div>
</div>

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">🏠 ${window.t("Canale","Channel")}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#0f172a;">${escapeDashboardHTML(channel)}</div>
</div>

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">📌 ${window.t("Stato","Status")}</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#0f172a;">${escapeDashboardHTML(status)}</div>
</div>

<div style="background:white;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
<div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">📈 ADR</div>
<div style="margin-top:8px;font-size:16px;font-weight:700;color:#0f172a;">€${adr.toFixed(0)}</div>
</div>


<!-- ===================================== -->
<!-- EXECUTIVE DECISION -->
<!-- ===================================== -->

<hr style="
border:none;
border-top:1px solid #e2e8f0;
margin:26px 0;
">

<div style="
display:grid;
grid-template-columns:1.3fr .9fr;
gap:18px;
margin-bottom:22px;
">

<div style="
background:linear-gradient(135deg,#0f172a,#1e293b);
padding:22px;
border-radius:18px;
color:white;
">

<div style="
font-size:12px;
letter-spacing:1px;
opacity:.70;
text-transform:uppercase;
font-weight:700;
">

${window.t(
"Valutazione prenotazione",
"Booking assessment"
)}

</div>

<div style="
font-size:30px;
font-weight:800;
margin-top:10px;
line-height:1.2;
">

${verdict}

</div>

<div style="
margin-top:18px;
font-size:15px;
line-height:1.7;
opacity:.95;
">

${executiveSummary}

</div>

</div>

<div style="
background:white;
border:1px solid #e2e8f0;
border-radius:18px;
padding:22px;
">

<div style="
font-size:12px;
text-transform:uppercase;
font-weight:700;
color:#64748b;
">

${window.t(
"Priorità",
"Priority"
)}

</div>

<div style="
margin-top:10px;
font-size:24px;
font-weight:800;
color:#f59e0b;
">

${priority}

</div>

<div style="
margin-top:24px;
font-size:12px;
text-transform:uppercase;
font-weight:700;
color:#64748b;
">

${window.t(
"Azione consigliata",
"Recommended Action"
)}

</div>

<div style="
margin-top:8px;
font-size:15px;
font-weight:700;
color:#0f172a;
line-height:1.6;
">

${recommendedAction}

</div>

</div>

</div>

<!-- ===================================== -->
<!-- AI INSIGHT -->
<!-- ===================================== -->

<div style="
background:#f8fafc;
border:1px solid #e2e8f0;
border-left:5px solid #10b981;
border-radius:18px;
padding:20px;
margin-bottom:24px;
">

<div style="
font-size:14px;
font-weight:800;
color:#0f172a;
margin-bottom:10px;
">

💡 ${window.t(
"Sintesi strategica",
"Executive insight"
)}

</div>

<div style="
font-size:15px;
line-height:1.8;
color:#334155;
">

${suggestion}

</div>

</div>

<!-- ===================================== -->
<!-- AI REASONING + ACTIONS -->
<!-- ===================================== -->

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(300px,1fr));
gap:18px;
margin-top:24px;
">

<!-- AI Reasoning -->

<div style="
background:#ffffff;
border:1px solid #e2e8f0;
border-radius:18px;
padding:18px;
">

<div style="
font-size:14px;
font-weight:800;
color:#0f172a;
margin-bottom:14px;
">

${window.t(
"Motivazione",
"Rationale"
)}

</div>

${why.length
? why.map(item=>`

<div style="
display:flex;
align-items:flex-start;
gap:10px;
margin-bottom:12px;
">

<div style="
width:24px;
height:24px;
border-radius:50%;
background:#dcfce7;
display:flex;
align-items:center;
justify-content:center;
font-size:12px;
color:#16a34a;
font-weight:700;
flex-shrink:0;
">

✓

</div>

<div style="
font-size:14px;
line-height:1.7;
color:#334155;
">

${item}

</div>

</div>

`).join("")
: `<div style="color:#64748b;font-size:14px;">
${window.t(
"Nessuna criticità rilevata.",
"No issues detected."
)}
</div>`
}

</div>

<!-- Recommended Actions -->

<div style="
background:#ffffff;
border:1px solid #e2e8f0;
border-radius:18px;
padding:18px;
">

<div style="
font-size:14px;
font-weight:800;
color:#0f172a;
margin-bottom:14px;
">

🎯 ${window.t(
"Azioni Consigliate",
"Recommended Actions"
)}

</div>

${actions.length
? actions.map(action=>`

<div style="
display:flex;
align-items:flex-start;
gap:10px;
margin-bottom:12px;
">

<div style="
width:24px;
height:24px;
border-radius:50%;
background:#ecfeff;
display:flex;
align-items:center;
justify-content:center;
font-size:12px;
color:#0284c7;
font-weight:700;
flex-shrink:0;
">

➜

</div>

<div style="
font-size:14px;
line-height:1.7;
color:#334155;
">

${action}

</div>

</div>

`).join("")
: `<div style="color:#64748b;font-size:14px;">
${window.t(
"Nessuna variazione economica suggerita. Verifica le attività operative PMS.",
"No economic change suggested. Review the PMS operational tasks."
)}
</div>`
}

</div>

</div>

<!-- ===================================== -->
<!-- EXECUTIVE OPPORTUNITIES -->
<!-- ===================================== -->

<div style="
display:grid;
grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
gap:16px;
margin-top:22px;
">

<div style="
background:#ecfeff;
border:1px solid #bae6fd;
border-radius:16px;
padding:18px;
">

<div style="
font-size:12px;
text-transform:uppercase;
font-weight:700;
color:#0369a1;
">

🚀 ${window.t(
"Opportunità Upsell",
"Upsell Opportunity"
)}

</div>

<div style="
margin-top:10px;
font-size:17px;
font-weight:700;
color:#0f172a;
">

${upsellOpportunity}

</div>

</div>

<div style="
background:#f0fdf4;
border:1px solid #bbf7d0;
border-radius:16px;
padding:18px;
">

<div style="
font-size:12px;
text-transform:uppercase;
font-weight:700;
color:#15803d;
">

${window.t(
"Base della sintesi",
"Summary basis"
)}

</div>

<div style="
margin-top:10px;
font-size:28px;
font-weight:800;
color:#166534;
">

${window.t("Dati registrati", "Recorded data")}

</div>
<p style="font-size:12px;line-height:1.6;color:#475569;margin-top:12px">${window.t("Punteggio descrittivo basato su tariffa e durata. Non misura l’utile netto o il completamento degli adempimenti: verifica le attività operative PMS.", "Descriptive score based on rate and duration. It does not measure net profit or completed requirements: review the PMS operational tasks.")}</p>

</div>

</div>

</div>
`;


    result.style.width = "100%";
    result.style.boxSizing = "border-box";

    result.innerHTML = `
      <div style="background:#0f172a;color:#fff;border-radius:16px;padding:16px;box-shadow:0 10px 28px rgba(15,23,42,.16);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;">
          <div>
            <div style="font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;">
              ${window.t("Analisi prenotazione", "Booking analysis")}
            </div>
            <div style="font-size:22px;font-weight:800;margin-top:4px;">${verdict}</div>
          </div>
          <div style="text-align:center;background:rgba(16,185,129,.12);border:1px solid rgba(52,211,153,.35);border-radius:12px;padding:8px 12px;">
            <div style="font-size:10px;color:#94a3b8;">SCORE</div>
            <div style="font-size:26px;font-weight:800;color:#34d399;">${bookingScore}</div>
            <details style="font-size:13px;text-align:left"><summary>${window.t("Come si calcola","Scoring method")}</summary>
            ${window.t("Indice interno da 0 a 100. Parte da 50 e considera tariffa per notte, durata, ospiti, canale e pulizia. Sotto 130 € a notte, +10 € è una simulazione senza dati di domanda.","Internal index from 0 to 100. Starts at 50 and uses nightly rate, stay length, guests, channel and cleaning. Below €130 per night, +€10 is a simulation without demand data.")}</details>
          </div>
        </div>
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:13px;color:#cbd5e1;">
          <span>💰 €${revenue.toFixed(0)}</span>
          <span>🌙 ${nights} ${window.t("notti", "nights")}</span>
          <span>ADR €${adr.toFixed(0)}</span>
        </div>
        <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.12);font-size:14px;line-height:1.45;color:#f8fafc;">
          <strong style="color:#34d399;">${window.t("Azione:", "Action:")}</strong>
          ${actions[0] || recommendedAction}
        </div>
      </div>
    `;

    box.insertAdjacentElement("afterend", result);






};
// =====================================
// 📅 OPEN BOOKINGS
// =====================================

window.openBookings = async function(propertyId, bookingId = null, viewAllProperties = false){
  if(window.closeBookingForm?.() === false) return false;
  window.rbBookingsReturnFocus=document.activeElement;

  window.dispatchEvent(new Event('rb_pms_context_changed'));

  window.bookingsAllPropertiesView = viewAllProperties === true;
  window.dispatchEvent(new Event('rb_pms_context_changed'));
  window.bookingsPropertyFilter = viewAllProperties ? "all" : propertyId;


  // Salva la proprietà corrente
  if(propertyId){
    window.dispatchEvent(new Event('rb_pms_context_changed'));
    window.currentPropertyId = propertyId;
    await window.loadCurrentPropertyTouristTax(propertyId);
  }

  const propertyFilterWrap = document.getElementById("bookings-property-filter-wrap");
  const propertyFilter = document.getElementById("bookings-property-filter");
  if(propertyFilterWrap) propertyFilterWrap.style.display = viewAllProperties ? "block" : "none";
  if(propertyFilter && viewAllProperties){
    const directory = window.bookingPropertyDirectory || new Map();
    propertyFilter.innerHTML = `
      <option value="all">${window.t("Tutte le strutture", "All properties")}</option>
      ${[...directory.entries()].map(([id, data]) => `
        <option value="${escapeDashboardHTML(id)}">${escapeDashboardHTML(
          [data.name, data.city].filter(Boolean).join(" · ") || window.t("Struttura senza nome", "Unnamed property")
        )}</option>
      `).join("")}
    `;
    propertyFilter.value = "all";
  }

  window.updateBookingsPropertyContext();

  // Evidenzia la tab Prenotazioni
  renderBookingWriteAccess();
  document
    .querySelectorAll(".pms-tab")
    .forEach(tab=>tab.classList.remove("active"));

  document
    .getElementById("pms-tab-bookings")
    ?.classList.add("active");

  // Nasconde il form inizialmente
  const bookingForm =
    document.getElementById(
      "booking-form-container"
    );

  if(bookingForm){
    bookingForm.style.display = "none";
    setBookingToggleState(false);
  }

  // Apre il modal
  const modal =
    document.getElementById(
      "bookings-modal"
    );

  if(modal){
    modal.style.display = "flex";

  }else{
    dashboardError("❌ bookings-modal non trovato");
    return;
  }

  // Se esiste una proprietà caricata,
  // carica le prenotazioni
  if(window.currentPropertyId){
    await loadBookings(viewAllProperties ? "all" : window.currentPropertyId);

    if(bookingId){
      window.openBookingForEdit(bookingId);
    }
  }

  // Ricollega gli eventi del form
  setTimeout(()=>{
    const form = document.getElementById('booking-form-container');
    if(!form || form.dataset.pmsEventsReady === 'true') return;
    form.dataset.pmsEventsReady = 'true';

    document
      .getElementById("booking-checkin")
      ?.addEventListener(
        "change",
        updateBookingTotal
      );

    document
      .getElementById("booking-checkout")
      ?.addEventListener(
        "change",
        event => {
          updateBookingTotal();
          const cleaningDate = document.getElementById("booking-cleaning-date");
          if(cleaningDate && cleaningDate.dataset.manual !== "true"){
            cleaningDate.value = event.currentTarget.value || "";
          }
          window.updateBookingCleaning();
        }
      );

    document
      .getElementById("booking-guests")
      ?.addEventListener("input", () => {
        window.updateBookingTouristTax();
        window.updateBookingGuestRegistration();
      });

    const bookingTotalField = document.getElementById("booking-total");
    if(bookingTotalField && !bookingTotalField.dataset.pricingReady){
      bookingTotalField.dataset.pricingReady = "true";
      bookingTotalField.addEventListener("input", event => {
        const pricingBox = document.getElementById("booking-pricing-box");
        if(pricingBox) pricingBox.dataset.applied = "false";

        const metrics = window.getBookingStayMetrics();
        const enteredTotal = Math.max(0, Number(event.currentTarget.value || 0));
        if(metrics){
          const revenueEl = document.getElementById("booking-live-revenue");
          const nightsEl = document.getElementById("booking-live-nights");
          const adrEl = document.getElementById("booking-live-adr");
          if(revenueEl) revenueEl.textContent = formatCurrency(enteredTotal);
          if(nightsEl) nightsEl.textContent = String(metrics.nights);
          if(adrEl) adrEl.textContent = formatCurrency(enteredTotal / metrics.nights);
        }
        window.updateBookingPricingSuggestion();
      });
    }

    const pricingSeasonField = document.getElementById("booking-pricing-season");
    if(pricingSeasonField && !pricingSeasonField.dataset.pricingReady){
      pricingSeasonField.dataset.pricingReady = "true";
      pricingSeasonField.addEventListener("change", () => {
        const pricingBox = document.getElementById("booking-pricing-box");
        if(pricingBox) pricingBox.dataset.applied = "false";
        window.updateBookingPricingSuggestion();
      });
    }

    document
      .getElementById("booking-taxable-guests")
      ?.addEventListener("input", event => {
        event.currentTarget.dataset.manual = "true";
        window.updateBookingTouristTax();
      });

    document
      .getElementById("booking-documents-received")
      ?.addEventListener("input", window.updateBookingGuestRegistration);

    document
      .getElementById("booking-authority-status")
      ?.addEventListener("change", window.updateBookingGuestRegistration);

    document
      .getElementById("booking-cleaning-required")
      ?.addEventListener("change", window.updateBookingCleaning);

    document
      .getElementById("booking-cleaning-status")
      ?.addEventListener("change", window.updateBookingCleaning);

    document
      .getElementById("booking-cleaning-date")
      ?.addEventListener("change", event => {
        event.currentTarget.dataset.manual = "true";
        window.updateBookingCleaning();
      });

    document
      .getElementById("booking-cleaning-assignee")
      ?.addEventListener("input", window.updateBookingCleaning);

    document
      .getElementById("booking-guest-issue-active")
      ?.addEventListener("change", window.updateBookingGuestIssue);

    document
      .getElementById("booking-guest-issue-priority")
      ?.addEventListener("change", window.updateBookingGuestIssue);

    document
      .getElementById("booking-guest-issue-status")
      ?.addEventListener("change", window.updateBookingGuestIssue);

  },100);

  
};

// =====================================
// 🤖 OPEN BOOKING FROM HOSPITALITY COPILOT
// =====================================

window.openBookingFromCopilot = async function(
  bookingId,
  attentionCodes = [],
  actionType = "open_booking"
){

  const booking =
    (window.rbPMSData?.bookingList || [])
      .find(item => item.id === bookingId);

  if(!booking){
    return false;
  }

  await window.openBookings(
    booking.propertyId,
    bookingId
  );

  const focusTargets = {
    invalid_date_range: "booking-checkin",
    pending_booking: "booking-status",
    arrival_today: "booking-guest",
    departure_today: "booking-status",
    missing_guest_name: "booking-guest",
    missing_or_invalid_amount: "booking-total",
    tourist_tax_pending: "booking-tourist-tax-box",
    guest_registration_incomplete: "booking-guest-registration-box",
    cleaning_to_schedule: "booking-cleaning-box",
    guest_issue_open: "booking-guest-issue-box",
    guest_issue_urgent: "booking-guest-issue-box"
  };

  const focusTargetId =
    (Array.isArray(attentionCodes) ? attentionCodes : [])
      .map(code => focusTargets[code])
      .find(Boolean);

  if(focusTargetId){
    window.setTimeout(() => {
      const target = document.getElementById(focusTargetId);
      if(!target) return;

      target.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      const previousOutline = target.style.outline;
      const previousOutlineOffset = target.style.outlineOffset;
      target.style.outline = "3px solid #34d399";
      target.style.outlineOffset = "3px";

      window.setTimeout(() => {
        target.style.outline = previousOutline;
        target.style.outlineOffset = previousOutlineOffset;
      }, 2400);
    }, 350);
  }

  if(actionType === "manage_arrival"){
    window.setTimeout(() => {
      window.advanceBookingStatus?.(
        bookingId,
        "checkin"
      );
    }, 500);
  }

  if(actionType === "manage_departure"){
    window.setTimeout(() => {
      window.advanceBookingStatus?.(
        bookingId,
        "checkout"
      );
    }, 500);
  }

  return true;

};

// =====================================
// 📅 OPEN CURRENT BOOKINGS
// =====================================

window.openCurrentBookings = async function({fresh=false}={}){
  if(window.closeBookingForm?.() === false) return false;

  if(isDemo() || !canUseFirestorePMS()){

    window.dispatchEvent(new Event('rb_pms_context_changed'));

    window.currentPropertyId = "demo-property";
    await openBookings(window.currentPropertyId);
    return;

  }

  if(!window.currentUser){
    return;
  }

  const readBookings=fresh?getDocsFromServer:getDocs;
  const [propertiesSnap, bookingsSnap] = await Promise.all([
    readBookings(
      query(
        collection(db,"properties"),
        where("uid","==",window.currentUser.uid)
      )
    ),
    readBookings(
      query(
        collection(db,"bookings"),
        where("uid","==",window.currentUser.uid)
      )
    )
  ]);

  if(propertiesSnap.empty){
    alert("Nessuna proprietà trovata.");
    return;
  }

  const propertyIds = new Set(
    propertiesSnap.docs.map(docItem => docItem.id)
  );

  window.bookingPropertyDirectory = new Map(
    propertiesSnap.docs.map(docItem => [docItem.id, docItem.data() || {}])
  );

  const bookingsByProperty = new Map();

  bookingsSnap.docs.forEach(docItem => {
    const booking = docItem.data() || {};
    const propertyId = booking.propertyId;

    if(!propertyId || !propertyIds.has(propertyId)) return;
    if(isCancelledBooking(booking)) return;

    bookingsByProperty.set(
      propertyId,
      (bookingsByProperty.get(propertyId) || 0) + 1
    );
  });

  let propertyId = window.currentPropertyId;

  // Il tab globale "Prenotazioni" non deve restare bloccato su una
  // proprietà senza prenotazioni mentre la dashboard ne mostra altre.
  if(
    !propertyId ||
    !propertyIds.has(propertyId) ||
    !bookingsByProperty.has(propertyId)
  ){
    propertyId =
      [...bookingsByProperty.entries()]
        .sort((a,b) => b[1] - a[1])[0]?.[0] ||
      propertiesSnap.docs[0].id;
  }

  window.dispatchEvent(new Event('rb_pms_context_changed'));

  window.currentPropertyId = propertyId;
  await openBookings(propertyId, null, true);

};

window.filterBookingsByProperty = async function(propertyId){
  if(!window.bookingsAllPropertiesView) return;

  window.dispatchEvent(new Event('rb_pms_context_changed'));

  window.bookingsPropertyFilter = propertyId || "all";
  if(propertyId && propertyId !== "all"){
    window.dispatchEvent(new Event('rb_pms_context_changed'));
    window.currentPropertyId = propertyId;
    await window.loadCurrentPropertyTouristTax(propertyId);
  }

  window.updateBookingsPropertyContext();
  await loadBookings(propertyId === "all" ? "all" : propertyId);
};

// =====================================
// 📅 AUTO BOOKING CALCULATOR
// =====================================

function updateBookingTotal(){

  const checkin =
    document.getElementById(
      "booking-checkin"
    )?.value;

  const checkout =
    document.getElementById(
      "booking-checkout"
    )?.value;

  if(!checkin || !checkout){
    window.updateBookingTouristTax();
    window.updateBookingPricingSuggestion();
    return;
  }

  const nights = stayNights(checkin, checkout);

  const propertyCard =
    document.querySelector(
      ".property-card"
    );

  let adr = Math.max(0, Number(window.currentPropertyData?.priceNight || 0)) || 120;

  if(!window.currentPropertyData?.priceNight && propertyCard){

    const txt =
      propertyCard.innerText;

    const match =
      txt.match(/€(\d+)/);

    if(match){
      adr = Number(match[1]);
    }

  }

  const total =
    nights * adr;

  // =====================================
  // FORM TOTAL
  // =====================================

  const totalField =
    document.getElementById(
      "booking-total"
    );

  if(totalField){

    totalField.value =
      total;

  }

  // =====================================
  // LIVE KPI
  // =====================================

  const revenueEl =
    document.getElementById(
      "booking-live-revenue"
    );

  const nightsEl =
    document.getElementById(
      "booking-live-nights"
    );

  const adrEl =
    document.getElementById(
      "booking-live-adr"
    );

  if(revenueEl){

    revenueEl.innerText =
      formatCurrency(total);

  }

  if(nightsEl){

    nightsEl.innerText =
      nights;

  }

  if(adrEl){

    adrEl.innerText =
      formatCurrency(adr);

  }

  window.updateBookingTouristTax();
  const pricingBox = document.getElementById("booking-pricing-box");
  if(pricingBox) pricingBox.dataset.applied = "false";
  window.updateBookingPricingSuggestion();

}

// =====================================
// 📅 SAVE BOOKING
// =====================================

async function performSaveBooking(){
  if(!requirePMSWriteAccess()) return;

  const selectedPropertyId = document.getElementById("booking-property")?.value || window.currentPropertyId;
  const returnToAllProperties =
    window.bookingsAllPropertiesView === true &&
    window.bookingsPropertyFilter === "all";

if(!selectedPropertyId){

  alert(
    "Nessuna proprietà selezionata"
  );

  return;

}

  if(window.currentPropertyId !== selectedPropertyId){
    await window.loadCurrentPropertyTouristTax(selectedPropertyId);
  }

  const guest =
    document.getElementById(
      "booking-guest"
    )?.value?.trim();

  const guestPhone =
    document.getElementById("booking-guest-phone")?.value?.trim() || "";

  const guestEmail =
    document.getElementById("booking-guest-email")?.value?.trim().toLowerCase() || "";

  const checkin =
    document.getElementById(
      "booking-checkin"
    )?.value;

  const checkout =
    document.getElementById(
      "booking-checkout"
    )?.value;

  const guests =
    Number(
      document.getElementById(
        "booking-guests"
      )?.value || 0
    );

  const total =
    Number(
      document.getElementById(
        "booking-total"
      )?.value || 0
    );

  const status =
    document.getElementById(
      "booking-status"
    )?.value || "arrival";

  if(!guest){
    alert(t("Inserisci il nome dell’ospite.", "Enter the guest name."));
    return;
  }

  if(guestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)){
    alert(t("Inserisci un indirizzo email valido.", "Enter a valid email address."));
    return;
  }

  const guestContact = {
    phone: guestPhone.slice(0, 30),
    email: guestEmail.slice(0, 254)
  };

  if(
    stayNights(checkin, checkout) === 0
  ){
    alert(t(
      "Il check-out deve essere successivo al check-in.",
      "Check-out must be after check-in."
    ));
    return;
  }

  if(!Number.isInteger(guests) || guests < 1){
    alert(t("Inserisci almeno un ospite.", "Enter at least one guest."));
    return;
  }

  if(!Number.isFinite(total) || total <= 0){
    alert(t(
      "Inserisci un importo del soggiorno maggiore di zero.",
      "Enter a stay amount greater than zero."
    ));
    return;
  }

  const editingBookingId = window.pmsEditingBooking
    ? window.currentSelectedBooking?.id
    : null;
  if(!isKnownBookingStatus(status)){
    bookingOperationError({code:"booking/invalid_status"});
    return;
  }

  window.updateBookingTouristTax();
  const touristTaxConfig = window.currentPropertyTouristTaxConfig;
  const touristTaxBox = document.getElementById("booking-tourist-tax-box");
  const touristTax = touristTaxConfig?.enabled ? {
    enabled: true,
    taxableGuests: Math.max(0, Math.floor(Number(
      document.getElementById("booking-taxable-guests")?.value || 0
    ))),
    taxableNights: Math.max(0, Number(touristTaxBox?.dataset.taxableNights || 0)),
    ratePerGuestNight: Number(touristTaxConfig.ratePerGuestNight || 0),
    amount: Math.max(0, Number(touristTaxBox?.dataset.amount || 0)),
    currency: touristTaxConfig.currency || "EUR",
    minimumTaxableAge: Number(touristTaxConfig.minimumTaxableAge || 0),
    status: document.getElementById("booking-tourist-tax-status")?.value || "pending",
    paymentMethod: document.getElementById("booking-tourist-tax-method")?.value || "cash",
    collectionTime: touristTaxConfig.collectionTime || "checkin"
  } : {
    enabled: false,
    amount: 0
  };
  const documentsReceived = Math.min(
    guests,
    Math.max(0, Math.floor(Number(
      document.getElementById("booking-documents-received")?.value || 0
    )))
  );
  const authorityStatus = document.getElementById("booking-authority-status")?.value || "pending";
  const guestRegistration = {
    documentsReceived,
    authorityStatus,
    completed: documentsReceived === guests && ["submitted", "not_required"].includes(authorityStatus)
  };
  const cleaningRequired = document.getElementById("booking-cleaning-required")?.value !== "false";
  const cleaningStatus = cleaningRequired
    ? document.getElementById("booking-cleaning-status")?.value || "pending"
    : "not_required";
  const cleaningDate = cleaningRequired
    ? document.getElementById("booking-cleaning-date")?.value || checkout
    : "";
  const cleaningAssignee = document.getElementById("booking-cleaning-assignee")?.value?.trim() || "";
  const cleaning = {
    required: cleaningRequired,
    status: cleaningStatus,
    scheduledDate: cleaningDate,
    assignee: cleaningAssignee,
    completed: !cleaningRequired || cleaningStatus === "completed"
  };
  const guestIssueActive = document.getElementById("booking-guest-issue-active")?.value === "true";
  const guestIssueStatus = guestIssueActive
    ? document.getElementById("booking-guest-issue-status")?.value || "open"
    : "none";
  const guestIssue = {
    active: guestIssueActive,
    category: guestIssueActive
      ? document.getElementById("booking-guest-issue-category")?.value || "other"
      : "",
    priority: guestIssueActive
      ? document.getElementById("booking-guest-issue-priority")?.value || "medium"
      : "",
    status: guestIssueStatus,
    note: guestIssueActive
      ? document.getElementById("booking-guest-issue-note")?.value?.trim().slice(0, 500) || ""
      : "",
    resolved: !guestIssueActive || guestIssueStatus === "resolved"
  };
  const pricingBox = document.getElementById("booking-pricing-box");
  const stayMetrics = window.getBookingStayMetrics();
  const suggestedTotal = Math.max(0, Number(pricingBox?.dataset.suggestedTotal || 0));
  const pricingAssistant = pricingBox?.style.display !== "none" && stayMetrics ? {
    version: "assisted-v2",
    baseADR: Math.max(0, Number(pricingBox.dataset.baseAdr || 0)),
    marketADR: Math.max(0, Number(pricingBox.dataset.marketAdr || 0)),
    suggestedADR: Math.max(0, Number(pricingBox.dataset.suggestedAdr || 0)),
    suggestedTotal,
    seasonMode: pricingBox.dataset.seasonMode || "auto",
    seasonLevel: pricingBox.dataset.seasonLevel || "medium",
    seasonFactor: Math.max(0, Number(pricingBox.dataset.seasonFactor || 1)),
    finalADR: stayMetrics.nights ? Number((total / stayMetrics.nights).toFixed(2)) : 0,
    applied: pricingBox.dataset.applied === "true" && total === suggestedTotal
  } : null;

  if(authorityStatus === "submitted" && documentsReceived < guests){
    alert(t(
      "Non puoi indicare la comunicazione come inviata finché non risultano ricevuti i documenti di tutti gli ospiti.",
      "Reporting cannot be marked as submitted until documents have been received for every guest."
    ));
    return;
  }

  if(cleaningRequired && cleaningStatus === "scheduled" && !cleaningDate){
    alert(t(
      "Indica la data prevista per la pulizia programmata.",
      "Enter the scheduled cleaning date."
    ));
    return;
  }

  if(cleaningRequired && cleaningDate && cleaningDate < checkout){
    alert(t(
      "La pulizia di turnover non può precedere il check-out.",
      "Turnover cleaning cannot be scheduled before check-out."
    ));
    return;
  }

  const saveButton = document.getElementById("booking-save-button");
  if(saveButton){
    saveButton.disabled = true;
    saveButton.textContent = t("Salvataggio…", "Saving…");
  }

  let savedBookingId = window.pmsEditingBooking
    ? window.currentSelectedBooking?.id || ""
    : "";

  try{
  // The atomic API is authoritative; a separate availability preflight would
  // reject a retry when the first request committed but its response was lost.
  const result = await mutatePMS("save", {
    bookingId: editingBookingId || null,
    expectedVersion: editingBookingId ? Number(window.currentSelectedBooking?._pmsVersion || 0) : 0,
    data:{propertyId:selectedPropertyId,guestName:guest,guestContact,checkin,checkout,guests,totalAmount:total,
      touristTax,guestRegistration,cleaning,guestIssue,pricingAssistant,status,
      source:document.getElementById("booking-source")?.value || "direct"}
  });
  savedBookingId = result.bookingId;
  }catch(error){
    dashboardError("Booking save failed", error);
    if(saveButton){
      saveButton.disabled = false;
      saveButton.textContent = t("💾 Salva Prenotazione", "💾 Save Booking");
    }
    bookingOperationError(error);
    return;
  }

// =====================================
// 🤖 PMS AI REAL-TIME SYNC
// =====================================

window.dispatchEvent(
  new CustomEvent(
    "rb_booking_created",
    {
      detail:{
        propertyId:
          selectedPropertyId,

        guestName:
          guest,

        checkin,

        checkout,

        guests,

        totalAmount:
          total
      }
    }
  )
);

  let urgentEmailStatus = "";

  if(
    savedBookingId &&
    guestIssue.active === true &&
    guestIssue.priority === "urgent" &&
    guestIssue.status !== "resolved"
  ){
    if(window.rbNotificationPreferences?.pmsUrgentEmail === false){
      urgentEmailStatus = "disabled";
    }else try{
      const idToken = await window.currentUser.getIdToken();
      const notificationResponse = await fetch("/api/work-email", {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "Authorization":`Bearer ${idToken}`
        },
        body:JSON.stringify({
          bookingId:savedBookingId,
          lang:window.RB_LANG?.current === "en" ? "en" : "it"
        })
      });

      if(!notificationResponse.ok){
        dashboardError("Urgent host email notification failed");
        urgentEmailStatus = "failed";
      }else{
        const notificationResult = await notificationResponse.json();
        urgentEmailStatus = notificationResult.sent
          ? "sent"
          : notificationResult.duplicate
            ? "duplicate"
            : notificationResult.queued
              ? "queued"
              : notificationResult.success === false
                ? "failed"
                : "";
      }
    }catch(error){
      urgentEmailStatus = "failed";
      dashboardError("Urgent host email notification failed", error);
    }
  }

  if(saveButton){
    saveButton.disabled = false;
    saveButton.textContent = t("💾 Salva Prenotazione", "💾 Save Booking");
  }

  alert(
  t(
    status === "pending"
      ? "Richiesta salvata"
      : `Prenotazione salvata${urgentEmailStatus === "sent" ? " · Email urgente inviata all’host" : urgentEmailStatus === "duplicate" ? " · Avviso urgente già notificato" : urgentEmailStatus === "disabled" ? " · Email urgenti disattivate" : urgentEmailStatus === "queued" ? " · Email urgente in coda per il recupero" : urgentEmailStatus === "failed" ? " · Email urgente non inviata" : ""}`,
    status === "pending"
      ? "Request saved"
      : `Booking saved${urgentEmailStatus === "sent" ? " · Urgent email sent to the host" : urgentEmailStatus === "duplicate" ? " · Urgent alert already notified" : urgentEmailStatus === "disabled" ? " · Urgent emails disabled" : urgentEmailStatus === "queued" ? " · Urgent email queued for recovery" : urgentEmailStatus === "failed" ? " · Urgent email not sent" : ""}`
  )
);

  closeBookingModal(true);

  try{
    window.dispatchEvent(new Event('rb_pms_context_changed'));
    window.currentPropertyId = selectedPropertyId;
    await window.loadCurrentPropertyTouristTax(selectedPropertyId);
    if(window.bookingsAllPropertiesView && !returnToAllProperties){
      window.dispatchEvent(new Event('rb_pms_context_changed'));
      window.bookingsPropertyFilter = selectedPropertyId;
      const propertyFilter = document.getElementById("bookings-property-filter");
      if(propertyFilter) propertyFilter.value = selectedPropertyId;
    }
    window.updateBookingsPropertyContext?.();
    await loadBookings(returnToAllProperties ? "all" : selectedPropertyId);
    await loadPMSStats();
    await loadProperties();
  }catch(error){
    dashboardError("Booking saved but dashboard refresh failed", error);
  }

};

window.saveBooking = function(){
  const key = window.pmsEditingBooking && window.currentSelectedBooking?.id
    ? `booking:${window.currentSelectedBooking.id}` : "new-booking";
  return runBookingOperation(key, async () => {
    try{ return await performSaveBooking(); }
    catch(error){ dashboardError("Booking save failed", error); bookingOperationError(error); }
    finally{
      const button = document.getElementById("booking-save-button");
      if(button){ button.disabled = false; button.textContent = t("💾 Salva Prenotazione", "💾 Save Booking"); }
    }
  });
};

// =====================================
// 📅 LOAD BOOKINGS
// =====================================


const pmsEmailVerification=createEmailVerification({getUser:()=>auth.currentUser,send:sendEmailVerification,reload});
let pmsVerificationFeedback='';
function renderPMSEmailVerification(){
  const panel=document.getElementById("pms-email-verification");
  if(!panel)return;
  const user=auth.currentUser;
  panel.style.display=user && !isDemo()?"block":"none";
  if(!user || isDemo()){panel.replaceChildren();return;}
  const verified=user.emailVerified===true;
  const buttonStyle="border:1px solid #a7f3d0;border-radius:12px;background:#fff;color:#047857;padding:10px 12px;font-weight:800;cursor:pointer;white-space:normal;";
  panel.innerHTML=`<div style="padding:14px 16px;border:1px solid #cddcd2;border-radius:15px;background:#f0fdf4;margin-bottom:12px;overflow-wrap:anywhere;">
    <strong>${verified?t("Indirizzo email verificato", "Email address verified"):t("Verifica email per le notifiche attività", "Verify email for task notifications")}</strong>
    <div style="font-size:12px;margin:6px 0;">${escapeDashboardHTML(user.email || '')}</div>
    ${verified?'':`<p style="font-size:13px;margin:8px 0;">${t("Per ricevere le email di presa in carico e risoluzione, conferma il tuo indirizzo. Le attività restano salvate anche senza verifica.", "To receive task claim and resolution emails, confirm your address. Tasks remain saved without verification.")}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" onclick="sendPMSEmailVerification()" style="${buttonStyle}">${t("Invia email di verifica", "Send verification email")}</button>
      <button type="button" onclick="checkPMSEmailVerification()" style="${buttonStyle}">${t("Ho verificato: aggiorna", "I have verified: refresh")}</button>
    </div>`}
    <p role="status" aria-live="polite" style="font-size:13px;margin:8px 0 0;">${escapeDashboardHTML(pmsVerificationFeedback)}</p>
  </div>`;
}
async function runPMSEmailVerification(action){
  const panel=document.getElementById("pms-email-verification");
  panel?.querySelectorAll('button').forEach(button=>button.disabled=true);
  try{
    const result=await pmsEmailVerification[action]();
    pmsVerificationFeedback=result==='verified'?t("Verifica confermata. Le nuove notifiche attività possono essere inviate se la preferenza è attiva.", "Verification confirmed. New task notifications can be sent when the preference is enabled."):
      result==='sent'?t("Email di verifica inviata. Controlla anche lo spam, apri il link e premi Ho verificato: aggiorna. Le notifiche precedentemente bloccate non vengono reinviate automaticamente.", "Verification email sent. Check spam too, open the link and select I have verified: refresh. Previously blocked notifications are not resent automatically."):
      t("Indirizzo ancora non verificato: apri il link ricevuto e riprova.", "Address not yet verified: open the received link and try again.");
  }catch(error){
    pmsVerificationFeedback=['verification_cooldown','verification_busy','auth/too-many-requests'].includes(error.code || error.message)?t("Attendi almeno un minuto prima di richiedere un nuovo invio.", "Wait at least one minute before requesting another email."):t("Operazione non riuscita. Riprova; se persiste, esci e accedi nuovamente.", "Operation failed. Try again; if it persists, sign out and sign in again.");
    dashboardError("Email verification failed",error);
  }
  renderPMSEmailVerification();
}
window.sendPMSEmailVerification=()=>runPMSEmailVerification('send');
window.checkPMSEmailVerification=()=>runPMSEmailVerification('check');
document.addEventListener('rb_language_changed',()=>{pmsVerificationFeedback='';renderPMSEmailVerification();});

// Read-only account snapshot for chatbot facts after a filtered booking view.
// Reuse the canonical calendar and availability rules for read-only assistant queries.
window.rbPMSProfessionalTools={inspect:inspectProfessionalBookings,today:checklistDay};

window.rbRefreshPortalSnapshot=async function(){
  const owner=window.currentUser?.uid;
  if(!owner || auth.currentUser?.uid!==owner || !canUseFirestorePMS() || isDemo())return null;
  await loadPMSStats({fresh:true});
  const data=window.rbPMSData;
  if(window.currentUser?.uid!==owner || auth.currentUser?.uid!==owner || !canUseFirestorePMS() ||
    data?.ownerUid!==owner || data.portalSnapshotReady!==true || data.isDemo===true)return null;
  return data;
};

window.rbRefreshPMSForAutopilot=async function(){
  const owner=window.currentUser?.uid;
  await loadPMSStats({fresh:true});
  const data=window.rbPMSData;
  const demo=isDemo() || !canUseFirestorePMS();
  if(!data || window.currentUser?.uid!==owner || (demo?data.isDemo!==true:
    (!canUseFirestorePMS() || !data.portalSnapshotReady || data.ownerUid!==owner)))return null;
  const bookings=data.portalBookingList || data.bookingList;
  if(!Array.isArray(bookings))return null;
  return {plan:buildPMSDailyPlan(bookings,checklistDay()),isDemo:demo,
    syncedAt:data.lastBookingsSync?new Date(data.lastBookingsSync).toLocaleString(window.currentLang==='en'?'en-GB':'it-IT',{timeZone:'Europe/Rome'}):null};
};

window.addEventListener?.("rb:pms-autopilot-ready",()=>{
  for(const button of document.querySelectorAll("[data-wait-autopilot]")){
    button.disabled=false;
    button.removeAttribute("aria-busy");
    button.removeAttribute("data-wait-autopilot");
  }
});
function renderPMSPortalAlerts(pmsData = {}){
  renderPMSEmailVerification();
  const container = document.getElementById("pms-portal-alerts");
  if(!container) return;

  const bookingList = Array.isArray(pmsData.portalBookingList || pmsData.bookingList)
    ? (pmsData.portalBookingList || pmsData.bookingList)
    : [];
  const arrivalsToday = Math.max(0, Number(pmsData.arrivalsToday || 0));
  const departuresToday = Math.max(0, Number(pmsData.departuresToday || 0));
  const today=checklistDay();
  const plan=buildPMSDailyPlan(bookingList,today);
  const alerts=plan.tasks.map(task=>{
    const booking=bookingList.find(row=>row.id===task.bookingId);
    const labels={documents:window.t(`${Math.max(0,Number(booking.guests || 0)-Number(booking.guestRegistration?.documentsReceived || 0))} documenti ospiti mancanti`,`${Math.max(0,Number(booking.guests || 0)-Number(booking.guestRegistration?.documentsReceived || 0))} guest documents missing`),authority:window.t('Comunicazione autorità da gestire','Authority report to manage'),tax:window.t('Tassa di soggiorno da riscuotere','Tourist tax to collect'),cleaning:window.t('Pulizia da completare','Cleaning to complete'),issue:task.priority===0?window.t('Segnalazione ospite urgente','Urgent guest issue'):window.t('Segnalazione ospite aperta','Open guest issue')};
    const timing=task.group==='overdue'?window.t('Scaduta · verifica','Overdue · review'):task.group==='today'?window.t('Oggi','Today'):task.group==='undated'?window.t('Senza data · verifica','No date · review'):window.t('Problema aperto','Open issue');
    const reasons={documents:window.t('Documenti ancora incompleti: verifica quelli ricevuti.','Documents are incomplete: review those received.'),authority:window.t('La comunicazione risulta ancora da gestire nella checklist.','The checklist still shows the authority report as pending.'),tax:window.t('La tassa risulta ancora da riscuotere.','The tourist tax is still marked as uncollected.'),cleaning:window.t('La pulizia non risulta completata: verifica data e incaricato.','Cleaning is not marked complete: review the date and assignee.'),issue:window.t('La segnalazione è ancora aperta: verifica la nota e aggiorna lo stato.','The guest issue is still open: review the note and update its status.')};
    const actions={documents:window.t('Verifica documenti →','Review documents →'),authority:window.t('Verifica comunicazione →','Review report →'),tax:window.t('Gestisci tassa →','Manage tax →'),cleaning:window.t('Apri pulizia →','Open cleaning →'),issue:window.t('Gestisci problema →','Manage issue →')};
    return {...task,label:labels[task.code],timing,reason:reasons[task.code],action:actions[task.code],propertyName:booking.propertyName || ''};
  });
  const dueOperations=plan.operations;
  alerts.push(...dueOperations.map(row=>({...row,label:row.code==='arrival'?window.t('Arrivo da registrare','Arrival to register'):window.t('Check-out da registrare','Check-out to register'),timing:row.overdue?window.t('Arretrato · verifica','Overdue · review'):window.t('Oggi','Today'),reason:row.code==='arrival'?window.t('La data di arrivo è raggiunta; lo stato è ancora In arrivo.','The arrival date is reached; the status is still Arriving.'):window.t('La data di partenza è raggiunta; lo stato è ancora Check-in.','The departure date is reached; the status is still Check-in.'),action:window.t('Verifica soggiorno →','Review stay →'),propertyName:bookingList.find(b=>b.id===row.bookingId)?.propertyName || ''})));
  const priorityOrder=new Map(plan.items.map((item,index)=>[`${item.bookingId}:${item.code}`,index]));
  alerts.sort((a,b)=>priorityOrder.get(`${a.bookingId}:${a.code}`)-priorityOrder.get(`${b.bookingId}:${b.code}`));
  const urgentCount=alerts.filter(task=>task.code==='issue' && task.priority===0).length;
  const upcomingCount=plan.counts.upcoming;
  const operationalCount = alerts.length;
  const overdueCount=alerts.filter(item=>item.dueDate && item.dueDate<today).length;
  const inProgressCount=alerts.filter(item=>item.status==='in_progress').length;
  const autopilotButton=`<button type="button" class="pms-day-autopilot" ${typeof window.rbAskPMSAutopilot==="function"?"":'disabled aria-busy="true" data-wait-autopilot'} onclick="if(window.rbAskPMSAutopilot){window.rbAskPMSAutopilot()}else{alert(window.t('L’assistente si sta caricando. Riprova tra poco.','The assistant is loading. Please retry shortly.'))}">${window.t('✦ Autopilot · Cosa gestire prima?','✦ Autopilot · What should I manage first?')}</button>`;
  const preparationLabels={documents:window.t('Documenti mancanti','Missing documents'),authority:window.t('Comunicazione da verificare','Report to review'),tax:window.t('Tassa da riscuotere','Tax to collect'),cleaning:window.t('Pulizia prima dell’arrivo da completare','Pre-arrival cleaning incomplete'),issue:window.t('Segnalazione aperta','Open issue')};
  const weekHTML=`<details class="pms-week"><summary><span>${window.t('Prossimi 7 giorni · Preparazione arrivi','Next 7 days · Arrival preparation')}</span><small>${window.t(`${plan.week.arrivals.length} arrivi · ${plan.week.toPrepare} da verificare`,`${plan.week.arrivals.length} arrivals · ${plan.week.toPrepare} to review`)}</small></summary>
    <div class="pms-week-content"><p class="pms-day-caption">${plan.week.start} → ${plan.week.end} · ${window.t(`${plan.week.tasks.length} attività future in scadenza. Conteggi separati dalle attività di oggi.`,`${plan.week.tasks.length} future tasks due. Counts are separate from today's tasks.`)}</p>
    <div class="pms-week-arrivals">${plan.week.arrivals.slice(0,3).map(row=>`<article class="pms-week-arrival" data-pending="${!!(row.pending.length || row.guestDataIncomplete)}"><strong>${escapeDashboardHTML(row.guestName || window.t('Nome ospite mancante','Guest name missing'))}</strong><span>${escapeDashboardHTML(row.propertyName)} · ${window.t('Arrivo','Arrival')}: ${row.checkin}</span><p>${row.pending.length?row.pending.map(item=>escapeDashboardHTML(preparationLabels[item.code])+(item.code==='documents'?` (${item.missingDocuments})`:'')).join(' · '):window.t('Nessuna pendenza pre-arrivo rilevata nei dati salvati.','No pre-arrival tasks found in saved data.')}${row.guestDataIncomplete?` · ${window.t('Dati ospiti da verificare','Guest data to review')}`:''}</p><button type="button" data-booking-id="${escapeDashboardHTML(row.bookingId)}" onclick="openPMSUpcomingArrival(this.dataset.bookingId,this)">${window.t('Verifica arrivo →','Review arrival →')}</button></article>`).join('') || `<p class="pms-day-caption">${window.t('Nessun arrivo futuro rilevato in questo intervallo. Le attività di oggi restano nel riepilogo sopra.','No future arrivals found in this period. Today’s tasks remain in the summary above.')}</p>`}</div>
    ${plan.week.arrivals.length>3?`<p class="pms-day-caption">${window.t(`Altri ${plan.week.arrivals.length-3} arrivi nell’elenco prenotazioni.`,`${plan.week.arrivals.length-3} more arrivals in the booking list.`)}</p>`:''}
    <button type="button" class="pms-day-autopilot" ${typeof window.rbAskPMSAutopilot==="function"?"":'disabled aria-busy="true" data-wait-autopilot'} onclick="if(window.rbAskPMSAutopilot){window.rbAskPMSAutopilot('week')}else{alert(window.t('L’assistente si sta caricando. Riprova tra poco.','The assistant is loading. Please retry shortly.'))}">${window.t('✦ Autopilot · Prepara i prossimi 7 giorni','✦ Autopilot · Prepare the next 7 days')}</button></div></details>`;
  const overviewMetrics=[[window.t('Da gestire','To manage'),operationalCount],[window.t('Urgenti','Urgent'),urgentCount],[window.t('Con data superata','Past due date'),overdueCount],[window.t('In carico','In progress'),inProgressCount]];
  const overviewHtml=`<div class="pms-day-metrics">${overviewMetrics.map(([label,count],index)=>`<div${index===1 && count>0?' data-urgent="true"':''}><span>${label}</span><strong>${count}</strong></div>`).join('')}</div>`;
  const urgentEmailEnabled = window.rbNotificationPreferences?.pmsUrgentEmail !== false;
  const emailToggle = `
    <button type="button" onclick="togglePMSReminderEmail()" style="border:1px solid #cddcd2;border-radius:999px;background:#fff;color:#047857;padding:7px 10px;font-size:11px;font-weight:900;cursor:pointer;white-space:normal;">${window.rbNotificationPreferences?.pmsReminderEmail===true?window.t("Promemoria giornalieri attivi", "Daily reminders on"):window.t("Attiva promemoria giornalieri", "Enable daily reminders")}</button>
    <button type="button" onclick="togglePMSTaskEmail()" style="border:1px solid #cddcd2;border-radius:999px;background:#fff;color:#047857;padding:7px 10px;font-size:11px;font-weight:900;cursor:pointer;white-space:normal;">${window.rbNotificationPreferences?.pmsTaskEmail===true?window.t("Email attività attive", "Task emails on"):window.t("Attiva email attività", "Enable task emails")}</button>
    <button type="button" onclick="togglePMSUrgentEmail()" style="border:1px solid ${urgentEmailEnabled ? "#a7f3d0" : "#cbd5e1"};border-radius:999px;background:${urgentEmailEnabled ? "#ecfdf5" : "#f8fafc"};color:${urgentEmailEnabled ? "#047857" : "#64748b"};padding:7px 10px;font-size:11px;font-weight:900;cursor:pointer;white-space:nowrap;">
      ${urgentEmailEnabled ? "✉️ " + window.t("Email urgenti attive", "Urgent emails on") : "🔕 " + window.t("Email urgenti disattivate", "Urgent emails off")}
    </button>`;

  if(!operationalCount){
    container.innerHTML = `
      <div style="padding:15px 16px;border:1px solid #a7f3d0;border-radius:15px;background:#ecfdf5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:14px;font-weight:900;color:#065f46;">✅ ${window.t("Centro avvisi host", "Host alert centre")}</div>
          <div style="font-size:12px;color:#047857;margin-top:4px;">${window.t("Nessun problema o attività in scadenza oggi.", "No open issues or tasks due today.")}</div>
        </div>
        <span style="padding:7px 11px;border-radius:999px;background:#d1fae5;color:#065f46;font-size:11px;font-weight:900;">${upcomingCount ? window.t(`${upcomingCount} attività future`,`${upcomingCount} upcoming tasks`) : window.t("Tutto aggiornato", "All up to date")}</span>
        ${overviewHtml}
        ${autopilotButton}
        ${weekHTML}
        <button type="button" class="pms-day-all" onclick="openPMSAllTasks()">${window.t('Vedi tutte le attività →','View all tasks →')}</button>
        <details class="pms-email-settings"><summary>${window.t('Preferenze email e promemoria','Email and reminder preferences')}</summary><div>${emailToggle}</div></details>
      </div>`;
    return;
  }

  const palette = urgentCount
    ? { border:"#fecaca", background:"#fef2f2", color:"#991b1b", badge:"#fee2e2", icon:"🚨" }
    : { border:"#fde68a", background:"#fffbeb", color:"#92400e", badge:"#fef3c7", icon:"🔔" };
  const summaryParts = [];
  if(arrivalsToday) summaryParts.push(window.t(`${arrivalsToday} arrivi oggi`, `${arrivalsToday} arrivals today`));
  if(departuresToday) summaryParts.push(window.t(`${departuresToday} partenze oggi`, `${departuresToday} departures today`));
  if(alerts.length) summaryParts.push(window.t(`${alerts.length} operazioni e attività da gestire`, `${alerts.length} operations and tasks to manage`));
  const overdueOperations=dueOperations.filter(row=>row.overdue).length;
  if(overdueOperations)summaryParts.push(window.t(`${overdueOperations} arrivi/check-out arretrati`,`${overdueOperations} overdue arrivals/check-outs`));

  if(upcomingCount)summaryParts.push(window.t(`${upcomingCount} attività future`,`${upcomingCount} upcoming tasks`));

  container.innerHTML = `
    <div class="pms-day-overview" style="padding:15px 16px;border:1px solid ${palette.border};border-radius:15px;background:#fff;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:16px;font-weight:900;color:#142b25;">${palette.icon} ${window.t("Centro avvisi host · La tua giornata", "Host alert centre · Your day")}</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">${escapeDashboardHTML(summaryParts.join(" · "))}</div>
        </div>
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;"><span style="padding:7px 11px;border-radius:999px;background:${palette.badge};color:${palette.color};font-size:11px;font-weight:900;">
          ${urgentCount
            ? window.t(`${urgentCount} urgenti`, `${urgentCount} urgent`)
            : operationalCount === 1
              ? window.t("1 avviso", "1 alert")
              : window.t(`${operationalCount} avvisi`, `${operationalCount} alerts`)}
        </span></div>
      </div>
      <p class="pms-day-caption">${window.t("Prima verifica", "Review first")} · ${escapeDashboardHTML(alerts[0].label)}</p>
      ${overviewHtml}
      ${autopilotButton}
      ${weekHTML}
      <p class="pms-day-caption">${window.t('Il totale conta attività e operazioni, non prenotazioni. Urgenze, attività con data superata e attività in carico sono comprese nel totale. Le segnalazioni aperte compaiono anche per soggiorni futuri.','The total counts tasks and operations, not bookings. Urgent, past-due and in-progress tasks are included in the total. Open guest issues are included even for future stays.')}</p>
      ${alerts.length ? `
        <div style="display:grid;gap:7px;margin-top:11px;">
          ${alerts.slice(0,3).map(alert => `
            <button type="button" class="pms-alert-open" data-urgent="${alert.code==='issue' && alert.priority===0}" data-booking-id="${escapeDashboardHTML(alert.bookingId)}" data-task-code="${escapeDashboardHTML(alert.code)}" onclick="openPMSAlertBooking(this.dataset.bookingId,this,this.dataset.taskCode)" style="padding:12px;border-radius:10px;background:#f8fafc;border:1px solid #dce6df;font-size:13px;color:#0f172a;text-align:left;">
              <span><strong>${escapeDashboardHTML(alert.guestName)}</strong> · ${escapeDashboardHTML(alert.label)}</span>
              ${alert.propertyName?`<span class="pms-day-property">${escapeDashboardHTML(alert.propertyName)}</span>`:''}
              <span class="pms-day-reason">${escapeDashboardHTML(alert.reason)}</span>
              <span class="pms-day-timing">${escapeDashboardHTML(alert.timing)} · ${alert.status==='in_progress'?window.t('In carico','In progress'):window.t('Da gestire','To manage')}</span>
              <span class="pms-day-action">${alert.action}</span>
            </button>`).join("")}
        </div>` : ""}
      ${alerts.length>3?`<p class="pms-day-caption">${window.t(`Altre ${alerts.length-3} attività da gestire nella checklist.`,`${alerts.length-3} more tasks to manage in the checklist.`)}</p>`:''}
      <button type="button" class="pms-day-all" onclick="openPMSDailyChecklist()">
        ${window.t("Apri checklist di oggi →", "Open today's checklist →")}
      </button>
      <details class="pms-email-settings"><summary>${window.t('Preferenze email e promemoria','Email and reminder preferences')}</summary><div>${emailToggle}</div></details>
    </div>`;
}

window.openPMSUpcomingArrival=async function(id,button){
  if(button?.disabled)return false;
  if(button)button.disabled=true;
  try{
    if(await window.openPMSAllTasks({fresh:true})===false)return false;
    const plan=buildPMSDailyPlan(window.currentBookingsData || [],checklistDay());
    if(!plan.week.arrivals.some(row=>row.bookingId===id)){
      alert(window.t('Questo arrivo non è più tra quelli previsti nei prossimi 7 giorni. L’elenco è stato aggiornato.','This arrival is no longer expected in the next 7 days. The list has been refreshed.'));return false;
    }
    return await window.openBookingForEdit(id,'stay')!==false;
  }catch(error){
    dashboardError('PMS arrival preparation failed',error);
    if(button){alert(window.t('Impossibile aggiornare gli arrivi. Verifica la connessione e riprova.','Unable to refresh arrivals. Check your connection and retry.'));return false;}
    throw error;
  }
  finally{if(button)button.disabled=false;}
};

window.openPMSAutopilotTask=async function(id,section){
  if(!['documents','authority','tax','cleaning','issue','arrival','departure'].includes(section))return false;
  if(await window.openPMSDailyChecklist({fresh:true})===false)return false;
  const freshPlan=buildPMSDailyPlan(window.currentBookingsData || [],checklistDay());
  if(![...freshPlan.items,...freshPlan.week.tasks].some(item=>item.bookingId===id && item.code===section)){
    alert(window.t('Questa attività non è più presente nelle priorità. La checklist è stata aggiornata: chiedi un nuovo riepilogo all’Autopilot.','This task is no longer in the priorities. The checklist was refreshed: ask Autopilot for a new summary.'));
    return false;
  }
  return await window.openBookingForEdit(id,section)!==false;
};

window.openPMSAllTasks=async function({fresh=false}={}){
  window.rbChecklistFilter='all';window.rbChecklistSearch='';window.rbOperationFilter=null;
  return await window.openCurrentBookings({fresh});
};
window.openPMSDailyChecklist=async function({fresh=false}={}){
  window.rbChecklistFilter='daily';window.rbChecklistSearch='';window.rbOperationFilter='due';
  return await window.openCurrentBookings({fresh});
};
window.openPMSAlertBooking=async function(id,button,section){
  if(button?.disabled)return;
  if(button)button.disabled=true;
  try{
    if(await window.openPMSDailyChecklist() === false) return;
    if(!(window.currentBookingsData || []).some(booking=>booking.id===id)){
      alert(window.t('La prenotazione non è più disponibile. La checklist è stata aggiornata.','This booking is no longer available. The checklist has been refreshed.'));return;
    }
    await window.openBookingForEdit(id,section);
  }catch(error){dashboardError('PMS alert booking failed',error);alert(window.t('Impossibile aprire la prenotazione. Riprova.','Unable to open the booking. Please retry.'));}
  finally{if(button)button.disabled=false;}
};

window.togglePMSReminderEmail = async function(){
  if(!window.currentUser || isDemo())return;
  const next=window.rbNotificationPreferences?.pmsReminderEmail!==true;
  try{
    await updateDoc(doc(db,"users",window.currentUser.uid),{"notificationPreferences.pmsReminderEmail":next});
    window.rbNotificationPreferences={...(window.rbNotificationPreferences || {}),pmsReminderEmail:next};
    renderPMSPortalAlerts(window.rbPMSData || {});
    if(next)alert(t("Promemoria attivati: il controllo giornaliero riepiloga fino a 20 attività e operazioni aperte con data superata, di oggi e di domani. Le segnalazioni ospiti hanno avvisi separati. Massimo un riepilogo al giorno, all’esecuzione del controllo programmato.","Reminders enabled: the daily check summarizes up to 20 open tasks and operations that are overdue, due today or tomorrow. Guest issues use separate alerts. At most one summary per day, when the scheduled check runs."));
  }catch(error){dashboardError("Reminder preference failed",error);alert(t("Impossibile aggiornare la preferenza email.","Unable to update email preference."));}
};

window.togglePMSTaskEmail = async function(){
  if(!window.currentUser || isDemo())return;
  const next=window.rbNotificationPreferences?.pmsTaskEmail!==true;
  try{
    await updateDoc(doc(db,"users",window.currentUser.uid),{"notificationPreferences.pmsTaskEmail":next});
    window.rbNotificationPreferences={...(window.rbNotificationPreferences || {}),pmsTaskEmail:next};
    renderPMSPortalAlerts(window.rbPMSData || {});
  }catch(error){dashboardError("Task email preference failed",error);alert(t("Impossibile aggiornare la preferenza email.","Unable to update email preference."));}
};

window.togglePMSUrgentEmail = async function(){
  if(!window.currentUser || window.currentUser.uid === "demo-user") return;
  const currentValue = window.rbNotificationPreferences?.pmsUrgentEmail !== false;
  const nextValue = !currentValue;

  try{
    await updateDoc(doc(db, "users", window.currentUser.uid), {
      "notificationPreferences.pmsUrgentEmail":nextValue,
      "notificationPreferences.updatedAt":serverTimestamp()
    });
    window.rbNotificationPreferences = {
      ...(window.rbNotificationPreferences || {}),
      pmsUrgentEmail:nextValue
    };
    renderPMSPortalAlerts(window.rbPMSData || {});
  }catch(error){
    dashboardError("PMS notification preference update failed", error);
    alert(window.t(
      "Impossibile aggiornare la preferenza email.",
      "Unable to update the email preference."
    ));
  }
};

function renderTodayBookingOperations(bookings = []){
  const container = document.getElementById("booking-today-operations");
  if(!container) return;

  // RC181: the read-only demo has no verified operational task snapshot.
  // Do not turn an empty input list into an all-clear for fictional bookings.
  if(typeof isDemo === 'function' && isDemo()){
    window.rbChecklistBookings=[];
    const demoURL=window.currentLang === 'en' ? '/en/demo/hospitality-pms/' : '/demo/hospitality-pms/';
    container.innerHTML=`<div class="rb-source-note"><strong>${window.t('Anteprima prenotazioni · dati dimostrativi','Booking preview · demonstration data')}</strong><p>${window.t('Le priorità operative non sono calcolate in questa anteprima. Gli esempi qui sotto mostrano soggiorni e importi; non attestano che non ci siano attività da seguire.','Operational priorities are not calculated in this preview. The examples below show stays and amounts; they do not establish that no tasks need attention.')}</p><a href="${demoURL}">${window.t('Prova calendario e pulizie nella demo interattiva →','Try the calendar and cleaning tasks in the interactive demo →')}</a></div>`;
    return;
  }

  window.rbChecklistBookings=bookings;
  const today=checklistDay();
  const filter=window.rbChecklistFilter || 'daily';
  const search=window.rbChecklistSearch || '';


  const activeBookings = bookings.filter(
    booking => isConfirmedBooking(booking)
  );
  const dueOperations=bookingOperations(activeBookings,today);
  const arrivalsToday=dueOperations.filter(row=>row.code==='arrival');
  const departuresToday=dueOperations.filter(row=>row.code==='departure');
  const guestsInHouse=activeBookings.filter(booking=>String(booking.status || '').toLowerCase()==='checkin');
  const selectedOperations=operationSelection(activeBookings,today,window.rbOperationFilter || 'due');

  const operationCards = [
    {
      filter:"arrival",
      icon: "🛬",
      label: window.t("Arrivi da gestire", "Arrivals to manage"),
      count: arrivalsToday.length,
      names: arrivalsToday.map(booking => booking.guestName),
      color: "#2563eb",
      background: "#eff6ff"
    },
    {
      filter:"in_house",
      icon: "🏠",
      label: window.t("Ospiti con check-in registrato", "Guests with recorded check-in"),
      count: guestsInHouse.reduce(
        (total, booking) => total + Number(booking.guests || 0), 0
      ),
      names: guestsInHouse.map(booking => booking.guestName),
      color: "#075f46",
      background: "#ecfdf5"
    },
    {
      filter:"departure",
      icon: "🛫",
      label: window.t("Partenze da registrare", "Departures to register"),
      count: departuresToday.length,
      names: departuresToday.map(booking => booking.guestName),
      color: "#983500",
      background: "#fff7ed"
    }
  ];
  const pendingOperations = arrivalsToday.length + departuresToday.length;

  const labels = {
    documents: ["🪪",window.t("Documenti ospiti mancanti", "Missing guest documents")],
    authority: ["📤",window.t("Comunicazione autorità da gestire", "Authority report to manage")],
    tax: ["🏛️",window.t("Tassa di soggiorno da riscuotere", "Tourist tax to collect")],
    cleaning: ["🧹",window.t("Pulizia e turnover da gestire", "Cleaning and turnover to manage")],
    issue: ["🛎️",window.t("Segnalazione ospite aperta", "Open guest issue")]
  };
  const byId=new Map(bookings.map(booking=>[booking.id,booking]));
  const allTasks=dailyChecklist(bookings,today,'all');
  const priorityTasks = dailyChecklist(bookings,today,filter,search).map(task=>{
    const booking=byId.get(task.bookingId);
    let label=labels[task.code][1];
    if(task.code==="documents"){
      const count=Math.max(0,Number(booking.guests || 0)-Number(booking.guestRegistration?.documentsReceived || 0));
      label=window.t(`${count} documenti ospiti mancanti`, `${count} guest documents missing`);
    }
    if(task.code==="tax") label+=` · ${window.getTouristTaxCurrencySymbol(booking.touristTax.currency)}${Number(booking.touristTax.amount).toFixed(2)}`;
    if(task.code==="cleaning" && booking.cleaning?.assignee) label+=` · ${booking.cleaning.assignee}`;
    return {...task,date:task.dueDate,icon:task.priority===0?"🚨":labels[task.code][0],label};
  });

  const formatTaskTiming = date => {
    if(!date) return window.t("Senza scadenza", "No due date");
    const days = Math.round(
      (new Date(`${date}T12:00:00`) - new Date(`${today}T12:00:00`)) /
      (1000 * 60 * 60 * 24)
    );
    if(days < -1) return window.t(`Scaduta da ${Math.abs(days)} giorni`, `${Math.abs(days)} days overdue`);
    if(days === -1) return window.t("Scaduta ieri", "Due yesterday");
    if(days === 0) return window.t("Oggi", "Today");
    if(days === 1) return window.t("Domani", "Tomorrow");
    return window.t(`Tra ${days} giorni`, `In ${days} days`);
  };

  const priorityTasksHtml = priorityTasks.length ? `
    <div style="margin-top:12px;padding:13px 14px;border-radius:13px;background:#fff;border:1px solid #fde68a;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:9px;">
        <strong style="font-size:14px;color:#92400e;">${window.t("Da gestire", "To manage")}</strong>
        <span style="font-size:11px;font-weight:800;color:#92400e;">${priorityTasks.length}</span>
      </div>
      <div style="display:grid;gap:7px;max-height:360px;overflow-y:auto;">
        ${priorityTasks.map((task,index) => `
          ${index===0 || priorityTasks[index-1].group!==task.group ? `<div style="font-size:12px;font-weight:800;color:#475569;margin-top:8px;">${({issues:window.t("Problemi aperti","Open issues"),overdue:window.t("Scadute da verificare","Overdue · review"),today:window.t("Da gestire oggi","Due today"),undated:window.t("Senza data · verifica prenotazione","No date · review booking"),upcoming:window.t("Prossime attività","Upcoming tasks")})[task.group]}</div>` : ""}
          <div class="pms-task-row" data-urgent="${task.priority === 0}" style="padding:10px 11px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
            <button class="pms-task-open" type="button" data-booking-id="${escapeDashboardHTML(task.bookingId)}" data-task-code="${escapeDashboardHTML(task.code)}" onclick="openBookingForEdit(this.dataset.bookingId,this.dataset.taskCode)" style="flex:1 1 180px;min-width:0;border:0;background:transparent;cursor:pointer;color:#0f172a;text-align:left;font-size:12px;line-height:1.5;">
              <span class="pms-task-label">${task.icon} <strong>${escapeDashboardHTML(task.guestName)}</strong> · ${escapeDashboardHTML(task.label)}</span>
              <span class="pms-task-timing" style="font-size:11px;color:${task.date && task.date <= today ? "#dc2626" : "#0369a1"};">${formatTaskTiming(task.date)} →</span>
              <span class="pms-task-action">${({documents:window.t('Verifica documenti','Review documents'),authority:window.t('Verifica comunicazione','Review report'),tax:window.t('Gestisci tassa','Manage tax'),cleaning:window.t('Apri pulizia','Open cleaning'),issue:window.t('Gestisci problema','Manage issue')})[task.code]} →</span>
            </button>
            <button class="pms-task-state" type="button" onclick="setPMSTaskStatus('${escapeDashboardHTML(task.bookingId)}','${task.code}','${task.status==='in_progress'?'open':'in_progress'}')" style="border:1px solid #a7f3d0;border-radius:9px;padding:8px 10px;background:${task.status==='in_progress'?'#ecfdf5':'#fff'};color:#047857;font-size:11px;font-weight:800;cursor:pointer;">
              ${task.status==='in_progress'?window.t("In carico · Riapri", "In progress · Reopen"):window.t("Prendi in carico", "Take charge")}
            </button>
          </div>
        `).join("")}
      </div>
    </div>
  ` : `<p role="status" style="font-size:13px;color:#475569;">${window.t("Nessuna attività per questa selezione.","No tasks match this selection.")}</p>`;
  const totalOpenOperations = pendingOperations + allTasks.filter(task=>task.group!=="upcoming").length;

  const upcomingOperations = activeBookings.flatMap(booking => {
    const status = String(booking.status || "").toLowerCase();
    const events = [];

    if(status === "arrival" && booking.checkin >= today){
      events.push({
        type: "arrival",
        date: booking.checkin,
        bookingId: booking.id,
        guestName: booking.guestName || window.t("Ospite", "Guest")
      });
    }

    if(status === "checkin" && booking.checkout >= today){
      events.push({
        type: "departure",
        date: booking.checkout,
        bookingId: booking.id,
        guestName: booking.guestName || window.t("Ospite", "Guest")
      });
    }

    return events;
  }).sort((first, second) => first.date.localeCompare(second.date));

  const nextOperation = upcomingOperations[0] || null;
  let reminderHtml = "";

  if(nextOperation){
    const todayDate = new Date(`${today}T12:00:00`);
    const operationDate = new Date(`${nextOperation.date}T12:00:00`);
    const daysUntil = Math.round(
      (operationDate - todayDate) / (1000 * 60 * 60 * 24)
    );
    const formattedDate = new Intl.DateTimeFormat(
      window.RB_LANG?.current === "en" ? "en-GB" : "it-IT",
      { day: "numeric", month: "long" }
    ).format(operationDate);
    const timingLabel = daysUntil === 0
      ? window.t("oggi", "today")
      : daysUntil === 1
      ? window.t("domani", "tomorrow")
      : window.t(`tra ${daysUntil} giorni`, `in ${daysUntil} days`);
    const operationLabel = nextOperation.type === "arrival"
      ? window.t("Arrivo", "Arrival")
      : window.t("Partenza", "Departure");

    reminderHtml = `
      <div
        class="pms-next-reminder"
        data-upcoming="${daysUntil > 1}"
        role="button"
        tabindex="0"
        title="${window.t("Apri la prenotazione", "Open booking")}: ${escapeDashboardHTML(nextOperation.guestName)}"
        onclick="openBookingForEdit('${nextOperation.bookingId}')"
        onkeydown="if(event.key === 'Enter' || event.key === ' '){ event.preventDefault(); openBookingForEdit('${nextOperation.bookingId}'); }"
        style="margin-top:12px;padding:13px 14px;border-radius:13px;background:#0f172a;color:white;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;cursor:pointer;transition:transform .2s,box-shadow .2s;box-shadow:0 8px 20px rgba(15,23,42,.12);"
      >
        <div>
          <div style="font-size:11px;color:#93c5fd;font-weight:800;text-transform:uppercase;">🔔 ${window.t("Prossimo promemoria", "Next reminder")}</div>
          <div style="font-size:14px;font-weight:800;margin-top:4px;">
            ${operationLabel}: ${escapeDashboardHTML(nextOperation.guestName)}
          </div>
          <div style="font-size:11px;color:#67e8f9;font-weight:800;margin-top:5px;">
            ${window.t("Apri prenotazione", "Open booking")} →
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:14px;font-weight:800;">${formattedDate}</div>
          <div style="font-size:11px;color:#a7f3d0;margin-top:3px;">${timingLabel}</div>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div style="padding:16px;border:1px solid ${totalOpenOperations ? "#fde68a" : "#e2e8f0"};border-radius:16px;background:${totalOpenOperations ? "#fffbeb" : "#f8fafc"};">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
        <div>
          <div style="font-size:16px;font-weight:800;color:#0f172a;">${window.t("Tutto sotto controllo", "All under control")}</div>
          <div style="font-size:12px;color:#64748b;margin-top:3px;">${window.t("Prendi in carico le attività. Per risolverle, aggiorna i dati della prenotazione.", "Take charge of tasks. To resolve them, update the booking details.")}</div>
        </div>
        <span style="padding:7px 11px;border-radius:999px;background:${totalOpenOperations ? "#fef3c7" : "#e2e8f0"};color:${totalOpenOperations ? "#92400e" : "#475569"};font-size:11px;font-weight:800;">
          ${window.t(`Oggi e arretrati: ${totalOpenOperations}`, `Today and overdue: ${totalOpenOperations}`)}
        </span>
        <span class="pms-future-count">${window.t(`Attività future: ${allTasks.filter(task=>task.group==='upcoming').length}`, `Future tasks: ${allTasks.filter(task=>task.group==='upcoming').length}`)}</span>
      </div>
      <div class="pms-shortcuts">
        ${operationCards.map(card => `
          <button type="button" class="pms-operation-card" onclick="setPMSOperationFilter('${card.filter}')" aria-pressed="${window.rbOperationFilter===card.filter}" style="padding:13px;border-radius:13px;background:${card.background};border:1px solid ${card.color}22;">
            <div style="font-size:12px;font-weight:700;color:${card.color};">${card.icon} ${card.label}</div>
            <div style="font-size:24px;line-height:1;font-weight:900;color:#0f172a;margin-top:9px;">${card.count}</div>
            <div style="font-size:12px;color:#475569;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${card.names.length
                ? escapeDashboardHTML(card.names.join(", "))
                : window.t("Nessuna attività", "No activity")}
            </div>
            <div style="font-size:11px;margin-top:6px;">${window.t('Mostra prenotazioni →','Show bookings →')}</div>
          </button>
        `).join("")}
        ${[['urgent',window.t('Urgenti','Urgent')],['documents',window.t('Documenti','Documents')],['cleaning',window.t('Pulizie','Cleaning')]].map(([value,label])=>{
          const count=dailyChecklist(bookings,today,value).length;
          return `<button type="button" class="pms-operation-card pms-task-shortcut" data-urgent="${value==='urgent' && count>0}" aria-pressed="${filter===value}" onclick="setPMSChecklistFilter('${value}')"><span>${label}</span><strong>${count}</strong><small>${window.t('Mostra attività →','Show tasks →')}</small></button>`;
        }).join('')}
      </div>
      <p class="pms-shortcuts-note">${window.t('Arrivi e partenze includono gli arretrati. Documenti e pulizie includono anche le attività future. I conteggi indicano attività, salvo gli ospiti con check-in registrato.','Arrivals and departures include overdue bookings. Documents and cleaning include future tasks. Counts refer to tasks, except guests with recorded check-in.')}</p>
      <details class="pms-arrival-details" ${window.rbOperationFilter?'open':''}><summary>${window.t('Arrivi e partenze · oggi e arretrati','Arrivals and departures · today and overdue')} <strong>${pendingOperations}</strong></summary>
      <section style="margin-top:12px;padding:12px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;"><strong>${window.t('Arrivi e partenze da verificare','Arrivals and departures to review')}</strong><button type="button" onclick="setPMSOperationFilter('due')">${window.t('Oggi e arretrati','Today and overdue')}</button></div>
        <p style="font-size:12px;color:#64748b;">${window.t('Conteggi dai dati registrati: controlla gli arretrati prima di aggiornare lo stato.','Counts reflect saved records: review overdue bookings before changing status.')}</p>
        <div style="display:grid;gap:7px;max-height:230px;overflow:auto;">${selectedOperations.length?selectedOperations.map(row=>`<button type="button" class="pms-operation-open" data-booking-id="${escapeDashboardHTML(row.bookingId)}" onclick="openBookingForEdit(this.dataset.bookingId)"><strong>${escapeDashboardHTML(row.guestName)}</strong> · ${row.code==='arrival'?window.t('Arrivo da registrare','Arrival to register'):row.code==='departure'?window.t('Check-out da registrare','Check-out to register'):window.t('Check-in registrato','Recorded check-in')}<span style="display:block;font-size:12px;color:${row.overdue?'#b91c1c':'#475569'};">${escapeDashboardHTML(row.dueDate || '—')} · ${row.overdue?window.t('Arretrato · verifica prenotazione','Overdue · review booking'):row.code==='in_house'?window.t('Partenza prevista','Expected departure'):window.t('Oggi','Today')} →</span></button>`).join(''):window.t('Nessuna prenotazione per questa selezione.','No bookings match this selection.')}</div>
      </section>
      </details>
      <div class="pms-checklist-controls">
        <label>${window.t("Mostra","Show")}<select aria-label="${window.t('Filtro checklist','Checklist filter')}" onchange="setPMSChecklistFilter(this.value)">${[['daily',window.t('Oggi e avvisi','Today and alerts')],['urgent',window.t('Problemi urgenti','Urgent issues')],['all',window.t('Tutte le attività','All tasks')],['issue',window.t('Problemi ospiti','Guest issues')],['documents',window.t('Documenti mancanti','Missing documents')],['authority',window.t('Comunicazioni autorità','Authority reports')],['tax',window.t('Tassa di soggiorno','Tourist tax')],['cleaning',window.t('Pulizie','Cleaning')],['in_progress',window.t('In carico','In progress')]].map(([value,label])=>`<option value="${value}" ${filter===value?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>${window.t('Cerca ospite','Find guest')}<input type="search" value="${escapeDashboardHTML(search)}" placeholder="${window.t('Nome ospite','Guest name')}" onchange="setPMSChecklistSearch(this.value)" /></label>
      </div>
      <p style="font-size:12px;color:#64748b;">${window.t('Le attività scompaiono quando aggiorni i dati che le risolvono. La presa in carico indica chi sta intervenendo, non il completamento.','Tasks disappear when you update the underlying booking details. Taking charge does not complete a task.')}</p>
      ${priorityTasksHtml}
      ${reminderHtml}
      <details class="rb-flow-disclosure"><summary>${window.t("Assistenza Autopilot e report Pro","Autopilot assistance and Pro reports")}</summary><div class="rb-flow-content">      <section class="pms-autopilot-access" aria-label="${window.t('PMS Autopilot','PMS Autopilot')}">
        <div><strong>✦ PMS Autopilot</strong><p>${window.t('Considera tutte le strutture caricate, anche quando la lista è filtrata per un immobile. Le scorciatoie aprono la prenotazione indicata.','Includes all loaded properties, even when the list is filtered to one property. Shortcuts open the named booking.')}</p></div>
        <div class="pms-autopilot-periods">
          ${[['daily',window.t('Oggi · Priorità','Today · Priorities')],['tomorrow',window.t('Domani · Arrivi','Tomorrow · Arrivals')],['week',window.t('Prossimi 7 giorni','Next 7 days')]].map(([mode,label])=>`<button type="button" data-autopilot-period="${mode}" ${typeof window.rbAskPMSAutopilot==="function"?"":'disabled aria-busy="true" data-wait-autopilot'} onclick="if(window.rbAskPMSAutopilot){window.rbAskPMSAutopilot(this.dataset.autopilotPeriod)}else{alert(window.t('L’assistente si sta caricando. Riprova tra poco.','The assistant is loading. Please retry shortly.'))}">${label}</button>`).join('')}
        </div>
      </section>
      <section class="pms-autopilot-access" aria-label="Autopilot Report Pro">
        <div><strong>✦ Autopilot · Report Pro</strong><p>${window.t('Dalla simulazione all’andamento registrato: immobile, periodo, scostamenti e PDF IT/EN. Investor mantiene la gestione PMS; il percorso report integrato è Pro.','From simulation to recorded performance: property, period, variances and IT/EN PDFs. Investor keeps PMS management; the integrated report journey is Pro.')}</p></div>
        <div class="pms-autopilot-periods"><button type="button" onclick="if(window.rbAskProReportGuide){window.rbAskProReportGuide()}else{alert(window.t('L’assistente si sta caricando. Riprova tra poco.','The assistant is loading. Please retry shortly.'))}">${window.t('Spiegami il report integrato','Explain the integrated report')}</button>
        <button type="button" onclick="openPropertyPerformance()">${window.t('Scegli immobile e periodo · Pro','Choose property and period · Pro')}</button>
        ${!(window.getUserAccess?.()?.isPro||window.getUserAccess?.()?.isAdmin)?`<a href="/plan-interest.html?plan=pro">${window.t('Mi interessa Pro all’apertura','I’m interested in Pro when it opens')}</a>`:''}</div>
      </section>
</div></details>
    </div>
  `;
}

window.setPMSOperationFilter=function(value){window.rbOperationFilter=value;window.rbChecklistFilter='daily';renderTodayBookingOperations(window.rbChecklistBookings || []);};

window.setPMSChecklistFilter=function(value){window.rbChecklistFilter=value;window.rbOperationFilter=null;renderTodayBookingOperations(window.rbChecklistBookings || []);};
window.setPMSChecklistSearch=function(value){window.rbChecklistSearch=value;renderTodayBookingOperations(window.rbChecklistBookings || []);};

window.setPMSTaskStatus = async function(bookingId,taskCode,taskStatus){
  if(!window.currentUser || isDemo()) return;
  return runBookingOperation(`booking:${bookingId}`,async()=>{
    try{
      const current=await readFreshBooking(bookingId);
      const task=visiblePMSTasks({...current,id:bookingId}).find(item=>item.code===taskCode);
      if(!task) failBookingOperation("task_resolved");
      await mutatePMS("task",{bookingId,expectedVersion:Number(current._pmsVersion || 0),taskCode,taskStatus,taskFingerprint:task.fingerprint});
      await refreshAfterBookingMutation(current.propertyId);
    }catch(error){dashboardError("PMS task update failed",error);bookingOperationError(error);}
  });
};

async function loadBookings(propertyId){
  const bookingLoad=window.rbBookingTools?.beginLoad(propertyId);

  const list =
    document.getElementById(
      "bookings-list"
    );

  if(!list) return;

  for(const button of document.querySelectorAll('.booking-filter')){
    button.disabled = isDemo();
    button.setAttribute('aria-disabled', String(isDemo()));
    button.title = isDemo() ? t('Filtri non disponibili in questa vista demo. Prova la demo PMS interattiva.', 'Filters are unavailable in this demo view. Try the interactive PMS demo.') : '';
  }
  if(isDemo()){
    const bookings = window.rbBuildDemoPMS().currentBookings;
    renderTodayBookingOperations([]);
    list.innerHTML = `<p class="rb-source-note">${t("Prenotazioni dimostrative del mese corrente · sola lettura", "Illustrative bookings for the current month · read only")}</p><p class="rb-source-note">${t("I filtri di stato non sono disponibili in questa vista.","Status filters are unavailable in this view.")} <a href="${window.currentLang === 'en' ? '/en/demo/hospitality-pms/' : '/demo/hospitality-pms/'}">${t("Prova la demo PMS interattiva","Try the interactive PMS demo")}</a></p>` + bookings.map((item,index) => `
      <div class="analysis-card"><strong>${t("Ospite demo", "Demo guest")} ${index+1}</strong>
      <p>${item.checkin} → ${item.checkout}</p><span>${formatCurrency(item.totalAmount)} · ${item.nights} ${t("notti", "nights")}</span></div>
    `).join("");
    return;
  }

  if(!window.currentUser || !canUseFirestorePMS()) return;
  const bookingsOwnerUid = window.currentUser.uid;
  const showAllProperties = propertyId === "all";
  const q = showAllProperties
    ? query(
        collection(db,"bookings"),
        where("uid", "==", window.currentUser.uid)
      )
    : query(
        collection(db,"bookings"),
        where("uid", "==", window.currentUser.uid),
        where("propertyId", "==", propertyId)
      );

  const snap =
    await getDocs(q);
  if(window.currentUser?.uid !== bookingsOwnerUid || !canUseFirestorePMS() || (bookingLoad&&!window.rbBookingTools?.isCurrentLoad(bookingLoad))) return;

  const bookingsData = [];
  window.currentBookingsData = bookingsData;

  if(snap.empty){
    if(bookingLoad)window.rbBookingTools?.endLoad(bookingLoad,[]);

    renderTodayBookingOperations([]);
    renderPMSCalendar([]);

    list.innerHTML = `
      <div style="
      padding:10px;
      color:#475569;
      ">
      ${t(
  "Nessuna prenotazione",
  "No bookings found"
)}
      </div>
    `;

    return;
  }

    let html = "";

let totalGuests = 0;
let totalRevenue = 0;
let totalNights = 0;
let activeBookingsCount = 0;

// 🔥 STATISTICHE CANALI
let sourceStats = {};

  snap.forEach(docItem=>{

    const b =
      docItem.data();

    bookingsData.push({...b,id:docItem.id});

    const bookingProperty = showAllProperties
      ? window.bookingPropertyDirectory?.get(b.propertyId)
      : window.currentPropertyData;

    const isCancelled =
      isCancelledBooking(b);

    const isConfirmed =
      isConfirmedBooking(b);

    const source =
  b.source || "Unknown";

    const nights = calendarBookingNights(b);

if(isConfirmed && !sourceStats[source]){

  sourceStats[source] = {
    bookings:0,
    revenue:0
  };

}

if(isConfirmed){

activeBookingsCount++;

sourceStats[source].bookings++;

sourceStats[source].revenue +=
  Number(
    b.totalAmount || 0
  );

    totalGuests +=
      Number(b.guests || 0);

    totalRevenue +=
      Number(b.totalAmount || 0);

    totalNights += nights;

}

html += `

<div
class="pms-booking-card"
data-booking-id="${escapeDashboardHTML(docItem.id)}"
data-status="${escapeDashboardHTML(b.status)}"
${!isCancelled ? `
role="button"
tabindex="0"
title="${window.t("Apri dettaglio prenotazione", "Open booking details")}"
onclick="if(!event.target.closest('button,details')) openBookingForEdit('${docItem.id}')"
onkeydown="if((event.key === 'Enter' || event.key === ' ') && event.target === this){ event.preventDefault(); openBookingForEdit('${docItem.id}'); }"
` : ""}
style="
background:#ffffff;
border:1px solid #e2e8f0;
border-radius:20px;
padding:20px;
margin-bottom:14px;
box-shadow:0 8px 24px rgba(15,23,42,.05);
transition:.25s;
position:relative;
overflow:hidden;
cursor:${isCancelled ? "default" : "pointer"};
">

<div
style="
position:absolute;
left:0;
top:0;
bottom:0;
width:5px;
background:${
b.status === "cancelled"
? "#ef4444"
: b.status === "arrival"
? "#3b82f6"
: b.status === "checkin"
? "#2563eb"
: b.status === "checkout"
? "#f97316"
: b.status === "completed"
? "#8b5cf6"
: "#10b981"
};
">
</div>

<div
style="
display:flex;
justify-content:space-between;
align-items:flex-start;
gap:12px;
">

<div>

<div
style="
font-size:22px;
font-weight:800;
color:#0f172a;
line-height:1.2;
">
<span class="pms-card-guest">${escapeDashboardHTML(b.guestName)}</span>
${bookingIdentityHTML(docItem.id,t)}
${b.importReference?`<span class="rb-booking-import-provenance">${t('Importata da CSV','Imported from CSV')} · ${escapeDashboardHTML(b.importReference.source)} · ${escapeDashboardHTML(b.importReference.reference)}</span>`:''}
</div>

${bookingProperty?.name ? `
<div style="font-size:12px;color:#0f766e;margin-top:6px;font-weight:700;">
🏠 ${escapeDashboardHTML(
  [bookingProperty.name, bookingProperty.city]
    .filter(Boolean)
    .join(" · ")
)}
</div>
` : ""}

<div
style="
font-size:13px;
color:#475569;
margin-top:6px;
font-weight:600;
">

${window.t(
  "Canale",
  "Channel"
)}
:

${escapeDashboardHTML(
  b.source === "phone"
    ? window.t("Telefono", "Phone")
    : b.source === "direct"
    ? window.t("Diretta", "Direct")
    : b.source === "website"
    ? window.t("Sito Web", "Website")
    : b.source || window.t("Diretta", "Direct")
)}

•

${nights}

${window.t(
  nights === 1 ? "notte" : "notti",
  nights === 1 ? "night" : "nights"
)}

•

€${Number(
  b.totalAmount || 0
).toFixed(0)}

</div>

</div>

${(() => {

let bg="#dcfce7";
let color="#166534";
let label=window.t("Confermata", "Confirmed");

switch(b.status){

case "arrival":
bg="#dbeafe";
color="#1d4ed8";
label=window.t("In Arrivo", "Arriving");
break;

case "pending":
bg="#fef3c7";
color="#92400e";
label=window.t("Richiesta", "Request");
break;

case "checkin":
bg="#bfdbfe";
color="#1e40af";
label="Check-In";
break;

case "checkout":
bg="#fed7aa";
color="#8b2e0b";
label="Check-Out";
break;

case "completed":
bg="#ede9fe";
color="#7c3aed";
label=window.t("Completata", "Completed");
break;

case "cancelled":
bg="#fee2e2";
color="#b91c1c";
label=window.t("Cancellata", "Cancelled");
break;

}

return `
<span
style="
background:${bg};
color:${color};
padding:8px 14px;
border-radius:999px;
font-size:12px;
font-weight:700;
white-space:nowrap;
">
${label}
</span>
`;

})()}

</div>

<div
style="
margin-top:18px;
display:flex;
align-items:center;
justify-content:space-between;
padding:14px;
background:#f8fafc;
border-radius:14px;
">

<div>
<div style="font-size:12px;color:#526178;">
Check-In
</div>

<div style="
font-weight:700;
color:#0f172a;
">
<span class="pms-card-date">${escapeDashboardHTML(b.checkin)}</span>
</div>
</div>

<div style="
font-size:18px;
color:#526178;
">
→
</div>

<div style="text-align:right;">
<div style="
font-size:12px;
color:#526178;
">
Check-Out
</div>

<div style="
font-weight:700;
color:#0f172a;
">
<span class="pms-card-date">${escapeDashboardHTML(b.checkout)}</span>
</div>
</div>

</div>

<div
style="
display:grid;
grid-template-columns:repeat(3,1fr);
gap:10px;
margin-top:16px;
">

<div
style="
background:#f8fafc;
padding:12px;
border-radius:14px;
text-align:center;
">
<div style="font-size:12px;color:#526178;">
${window.t("Ospiti", "Guests")}
</div>
<div style="
font-size:18px;
font-weight:800;
color:#0f172a;
">
${Number(b.guests || 0)}
</div>
</div>

<div
style="
background:#f8fafc;
padding:12px;
border-radius:14px;
text-align:center;
">
<div style="
font-size:12px;
color:#526178;
">
${window.t("Notti", "Nights")}
</div>
<div style="
font-size:18px;
font-weight:800;
color:#0f172a;
">
${nights}
</div>
</div>

<div
style="
background:#ecfdf5;
padding:12px;
border-radius:14px;
text-align:center;
">
<div style="
font-size:12px;
color:#076647;
">
${window.t("Ricavo", "Revenue")}
</div>
<div style="
font-size:18px;
font-weight:800;
color:#076647;
">
€${Number(
b.totalAmount || 0
).toFixed(0)}
</div>
</div>

</div>

<div class="pms-booking-flags">
${visiblePMSTasks({...b,id:docItem.id}).map(task=>`<button type="button" class="pms-booking-flag" data-urgent="${task.priority===0}" data-booking-id="${escapeDashboardHTML(docItem.id)}" data-task-code="${task.code}" onclick="openBookingForEdit(this.dataset.bookingId,this.dataset.taskCode)">${({documents:window.t('Documenti mancanti','Missing documents'),authority:window.t('Comunicazione da gestire','Report pending'),tax:window.t('Tassa da riscuotere','Tax pending'),cleaning:window.t('Pulizia da gestire','Cleaning pending'),issue:task.priority===0?window.t('Problema urgente','Urgent issue'):window.t('Problema aperto','Open issue')})[task.code]} →</button>`).join('')}
</div>
<details class="pms-booking-extra"><summary>${window.t('Stati e dettagli operativi','Operational status and details')}</summary>
${(() => {
  const savedSeason = b.pricingAssistant?.seasonLevel;
  const checkinMonth = new Date(`${b.checkin || ""}T12:00:00`).getMonth() + 1;
  const fallbackSeason = [6, 7, 8, 9].includes(checkinMonth)
    ? "high"
    : [3, 4, 5, 10].includes(checkinMonth)
      ? "medium"
      : "low";
  const seasonLevel = ["high", "medium", "low"].includes(savedSeason)
    ? savedSeason
    : fallbackSeason;
  const seasonMode = b.pricingAssistant?.seasonMode || "auto";
  const seasonLabels = {
    high: window.t("Alta stagione", "High season"),
    medium: window.t("Media stagione", "Mid season"),
    low: window.t("Bassa stagione", "Low season")
  };
  const seasonStyles = {
    high: { icon: "☀️", background: "#fff7ed", border: "#fed7aa", color: "#c2410c" },
    medium: { icon: "🌤️", background: "#fefce8", border: "#fde68a", color: "#a16207" },
    low: { icon: "❄️", background: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" }
  };
  const style = seasonStyles[seasonLevel];
  const modeLabel = seasonMode === "auto"
    ? window.t("Automatica", "Automatic")
    : window.t("Manuale", "Manual");
  return `
    <div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:${style.background};border:1px solid ${style.border};display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <span style="font-size:12px;font-weight:700;color:#475569;">${style.icon} ${window.t("Stagione tariffaria", "Rate season")}</span>
      <strong style="font-size:12px;color:${style.color};text-align:right;">
        ${seasonLabels[seasonLevel]} · ${modeLabel}
      </strong>
    </div>
  `;
})()}

${b.status !== "pending" && b.touristTax?.enabled ? (() => {
  const taxStatusLabels = {
    pending: window.t("Da riscuotere", "To collect"),
    collected: window.t("Riscossa", "Collected"),
    exempt: window.t("Esente", "Exempt"),
    platform: window.t("Riscossa dal portale", "Collected by platform")
  };
  const taxStatus = b.touristTax.status || "pending";
  const taxSymbol = window.getTouristTaxCurrencySymbol(b.touristTax.currency);
  const isPending = taxStatus === "pending";
  return `
    <div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:${isPending ? "#fff7ed" : "#f0fdf4"};border:1px solid ${isPending ? "#fed7aa" : "#bbf7d0"};display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <span style="font-size:12px;font-weight:700;color:#475569;">🏛️ ${window.t("Tassa di soggiorno", "Tourist tax")}</span>
      <strong style="font-size:12px;color:${isPending ? "#c2410c" : "#15803d"};">
        ${taxSymbol}${Number(b.touristTax.amount || 0).toFixed(2)} · ${taxStatusLabels[taxStatus] || taxStatusLabels.pending}
      </strong>
    </div>
  `;
})() : ""}

${b.status !== "pending" ? (() => {
  const registration = b.guestRegistration || {};
  const documentsReceived = Math.max(0, Number(registration.documentsReceived || 0));
  const totalBookingGuests = Math.max(0, Number(b.guests || 0));
  const complete = registration.completed === true || (
    documentsReceived === totalBookingGuests &&
    ["submitted", "not_required"].includes(registration.authorityStatus)
  );
  return `
    <div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:${complete ? "#f0fdf4" : "#fffbeb"};border:1px solid ${complete ? "#bbf7d0" : "#fde68a"};display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <span style="font-size:12px;font-weight:700;color:#475569;">🪪 ${window.t("Registrazione ospiti", "Guest registration")}</span>
      <strong style="font-size:12px;color:${complete ? "#15803d" : "#b45309"};">
        ${complete
          ? window.t("Completata", "Completed")
          : window.t(`${documentsReceived}/${totalBookingGuests} documenti`, `${documentsReceived}/${totalBookingGuests} documents`)}
      </strong>
    </div>
  `;
})() : ""}

${b.status !== "pending" && b.cleaning ? (() => {
  const cleaningStatus = b.cleaning.required === false
    ? "not_required"
    : b.cleaning.status || "pending";
  const cleaningLabels = {
    pending: window.t("Da pianificare", "To schedule"),
    scheduled: window.t("Programmata", "Scheduled"),
    completed: window.t("Completata", "Completed"),
    not_required: window.t("Non richiesta", "Not required")
  };
  const complete = ["completed", "not_required"].includes(cleaningStatus);
  const scheduled = cleaningStatus === "scheduled";
  return `
    <div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:${complete ? "#f0fdf4" : scheduled ? "#eff6ff" : "#fffbeb"};border:1px solid ${complete ? "#bbf7d0" : scheduled ? "#bfdbfe" : "#fde68a"};display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <span style="font-size:12px;font-weight:700;color:#475569;">🧹 ${window.t("Pulizia e turnover", "Cleaning and turnover")}</span>
      <strong style="font-size:12px;color:${complete ? "#15803d" : scheduled ? "#1d4ed8" : "#b45309"};">
        ${cleaningLabels[cleaningStatus] || cleaningLabels.pending}
      </strong>
    </div>
  `;
})() : ""}

${taskProgressBadge({...b,id:docItem.id},t)}
${b.status !== "pending" && b.guestIssue?.active === true ? (() => {
  const issueStatus = b.guestIssue.status || "open";
  const issuePriority = b.guestIssue.priority || "medium";
  const statusLabels = {
    open: window.t("Aperta", "Open"),
    in_progress: window.t("In gestione", "In progress"),
    resolved: window.t("Risolta", "Resolved")
  };
  const priorityLabels = {
    low: window.t("Bassa", "Low"),
    medium: window.t("Media", "Medium"),
    high: window.t("Alta", "High"),
    urgent: window.t("Urgente", "Urgent")
  };
  const resolved = issueStatus === "resolved";
  const urgent = issuePriority === "urgent" && !resolved;
  return `
    <div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:${resolved ? "#f0fdf4" : urgent ? "#fef2f2" : "#fff7ed"};border:1px solid ${resolved ? "#bbf7d0" : urgent ? "#fecaca" : "#fed7aa"};display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <span style="font-size:12px;font-weight:700;color:#475569;">🛎️ ${window.t("Segnalazione ospite", "Guest issue")}</span>
      <strong style="font-size:12px;color:${resolved ? "#15803d" : urgent ? "#b91c1c" : "#c2410c"};text-align:right;">
        ${statusLabels[issueStatus] || statusLabels.open} · ${priorityLabels[issuePriority] || priorityLabels.medium}
      </strong>
    </div>
  `;
})() : ""}

</details>
${!isCancelled ? (() => {
  const nextStatusByCurrent = {
    pending: {
      status: "arrival",
      label: window.t("Conferma richiesta", "Confirm Request")
    },
    arrival: {
      status: "checkin",
      label: window.t("Registra Check-In", "Register Check-In")
    },
    checkin: {
      status: "checkout",
      label: window.t("Registra Check-Out", "Register Check-Out")
    },
    checkout: {
      status: "completed",
      label: window.t("Completa soggiorno", "Complete Stay")
    }
  };
  const nextStep = nextStatusByCurrent[b.status];

  if(!nextStep) return "";

  return `
  <button
  class="pms-card-next-action"
  onclick="advanceBookingStatus('${docItem.id}', '${nextStep.status}')"
  style="
  width:100%;
  margin-top:14px;
  padding:11px 14px;
  border:1px solid #0ea5e9;
  border-radius:12px;
  background:#f0f9ff;
  color:#0369a1;
  font-weight:800;
  cursor:pointer;
  "
  >
  ${nextStep.label} →
  </button>
  `;
})() : ""}

<div
style="
display:flex;
justify-content:space-between;
align-items:center;
margin-top:18px;
gap:10px;
">

<div
style="
font-size:13px;
font-weight:600;
color:#475569;
">

${b.source === "airbnb"
? "🏠 Airbnb"
: b.source === "booking"
? "🟦 Booking.com"
: b.source === "vrbo"
? "🏡 VRBO"
: b.source === "website"
? window.t("🌐 Sito Web", "🌐 Website")
: b.source === "phone"
? window.t("☎️ Telefono", "☎️ Phone")
: window.t("📞 Diretta", "📞 Direct")}

</div>

<div style="display:flex;gap:8px;align-items:center;">

${!isCancelled ? `
<button
onclick="openBookingForEdit('${docItem.id}')"
style="
padding:10px 14px;
border:1px solid #10b981;
border-radius:12px;
background:#ecfdf5;
color:#047857;
font-weight:700;
cursor:pointer;
">
${window.t("Apri scheda", "Open details")}
</button>

<button
onclick="cancelBooking('${docItem.id}')"
style="
padding:10px 14px;
border:1px solid #f59e0b;
border-radius:12px;
background:#fffbeb;
color:#b45309;
cursor:pointer;
font-size:12px;
font-weight:700;
white-space:nowrap;
">
${window.t("Annulla", "Cancel")}
</button>
` : ""}

<button
onclick="deleteBooking('${docItem.id}')"
title="${window.t("Elimina definitivamente", "Delete permanently")}"
aria-label="${window.t("Elimina definitivamente", "Delete permanently")}"
style="
width:38px;
height:38px;
border:none;
border-radius:12px;
background:#fee2e2;
color:#991b1b;
cursor:pointer;
font-size:16px;
">
🗑️
</button>

</div>

</div>

</div>

`;

    });

  // =====================================
// 🤖 AI HOSPITALITY COPILOT MEMORY
// Real bookings bridge PMS → Chatbot
// =====================================

window.currentBookingsData =
  bookingsData;

const copilotToday = getLocalISODate();

const normalizedBookings =
  bookingsData.map(booking => {

    const bookingProperty =
      window.bookingPropertyDirectory?.get(
        booking.propertyId
      ) ||
      (
        booking.propertyId === window.currentPropertyId
          ? window.currentPropertyData
          : null
      ) ||
      {};

    const checkin =
      String(
        booking.checkin || ""
      );

    const checkout =
      String(
        booking.checkout || ""
      );

    const checkinDate =
      new Date(checkin);

    const checkoutDate =
      new Date(checkout);

    const hasValidDates = stayNights(checkin, checkout) > 0;

    const calculatedNights = stayNights(checkin, checkout);

    const totalAmount =
      Number(
        booking.totalAmount || 0
      );

    const attentionCodes = [];

    const isCancelled =
      isCancelledBooking(booking);

    if(!isCancelled && !hasValidDates){

      attentionCodes.push(
        "invalid_date_range"
      );

    }

    if(
      !isCancelled &&
      String(
        booking.status || ""
      ).toLowerCase() ===
      "pending"
    ){

      attentionCodes.push(
        "pending_booking"
      );

    }

    if(
      !isCancelled &&
      String(
        booking.status || "arrival"
      ).toLowerCase() ===
      "arrival" &&
      checkin === copilotToday
    ){

      attentionCodes.push(
        "arrival_today"
      );

    }

    if(
      !isCancelled &&
      String(
        booking.status || "arrival"
      ).toLowerCase() ===
      "checkin" &&
      checkout === copilotToday
    ){

      attentionCodes.push(
        "departure_today"
      );

    }

    if(
      !isCancelled &&
      !booking.guestName
    ){

      attentionCodes.push(
        "missing_guest_name"
      );

    }

    if(!isCancelled && totalAmount <= 0){

      attentionCodes.push(
        "missing_or_invalid_amount"
      );

    }

    if(
      !isCancelled &&
      booking.touristTax?.enabled === true &&
      String(booking.touristTax.status || "pending") === "pending"
    ){

      attentionCodes.push(
        "tourist_tax_pending"
      );

    }

    const guestRegistration =
      booking.guestRegistration || {};

    const documentsReceived =
      Math.max(0, Number(guestRegistration.documentsReceived || 0));

    const authorityStatus =
      String(guestRegistration.authorityStatus || "pending");

    const registrationComplete =
      guestRegistration.completed === true ||
      (
        documentsReceived >= Number(booking.guests || 0) &&
        ["submitted", "not_required"].includes(authorityStatus)
      );

    if(!isCancelled && !registrationComplete){

      attentionCodes.push(
        "guest_registration_incomplete"
      );

    }

    if(
      !isCancelled &&
      booking.cleaning?.required !== false &&
      !["scheduled", "completed"].includes(
        String(booking.cleaning?.status || "pending")
      )
    ){

      attentionCodes.push(
        "cleaning_to_schedule"
      );

    }

    const guestIssue = booking.guestIssue || {};
    if(
      !isCancelled &&
      guestIssue.active === true &&
      String(guestIssue.status || "open") !== "resolved"
    ){
      attentionCodes.push(
        String(guestIssue.priority || "medium") === "urgent"
          ? "guest_issue_urgent"
          : "guest_issue_open"
      );
    }

    if(
      ["completed", "cancelled"].includes(
        String(booking.status || "").toLowerCase()
      )
    ){

      attentionCodes.length = 0;

    }

    return {

      id:
        booking.id,

      propertyId:
        booking.propertyId ||
        propertyId,

      propertyName:
        String(
          bookingProperty.name || ""
        ),

      propertyCity:
        String(
          bookingProperty.city || ""
        ),

      guestName:
        booking.guestName ||
        "",

      checkin,

      checkout,

      nights:
        calculatedNights,

      guests:
        Number(
          booking.guests || 0
        ),

      _pmsVersion: Number(booking._pmsVersion || 0),
      totalAmount,
      amountRecognized: booking.totalAmount != null && booking.totalAmount !== "" && Number.isFinite(Number(booking.totalAmount)),

      nightlyRate:
        calculatedNights > 0
          ? totalAmount /
            calculatedNights
          : 0,

      source:
        String(
          booking.source ||
          "direct"
        ).toLowerCase(),

      status:
        String(
          booking.status ||
          "confirmed"
        ).toLowerCase(),

      pricingAssistant:
        booking.pricingAssistant
          ? {
              seasonMode: booking.pricingAssistant.seasonMode || "auto",
              seasonLevel: booking.pricingAssistant.seasonLevel || "medium",
              suggestedADR: Number(booking.pricingAssistant.suggestedADR || 0),
              suggestedTotal: Number(booking.pricingAssistant.suggestedTotal || 0),
              finalADR: Number(booking.pricingAssistant.finalADR || 0),
              applied: booking.pricingAssistant.applied === true
            }
          : null,

      touristTax: booking.touristTax || null,
      guestRegistration: booking.guestRegistration || null,
      cleaning: booking.cleaning || null,
      guestIssue: booking.guestIssue || null,
      autopilotTasks: booking.autopilotTasks || {},
      autopilotEvents: booking.autopilotEvents || [],

      validDateRange:
        Boolean(
          hasValidDates
        ),

      requiresAttention:
        attentionCodes.length > 0,

      attentionCodes

    };

  });

const attentionBookings =
  normalizedBookings.filter(
    booking =>
      booking.requiresAttention
  );

window.rbPMSData = {

  ...(
    window.rbPMSData || {}
  ),

  // A filtered booking view is not a complete account snapshot for reports.
  // Force getOwnedReportPMS to rebuild all operational totals before export.
  portalSnapshotReady: false,

  bookings:
    activeBookingsCount,

  bookingList:
    normalizedBookings,
  portalBookingList: showAllProperties ? normalizedBookings : [
    ...(window.rbPMSData?.portalBookingList || []).filter(item => item.propertyId !== propertyId),
    ...normalizedBookings
  ],

  attentionBookings,

  attentionCount:
    attentionBookings.length,

  lastBookingsSync:
    new Date()
      .toISOString()

};

window.dispatchEvent(
  new CustomEvent(
    "rb_pms_data_updated",
    {
      detail:
        window.rbPMSData
    }
  )
);


  const summary =
    document.getElementById(
      "booking-summary"
    );

  if(summary){

    summary.innerHTML = `

      <div class="analysis-card">
        📅 ${window.t(
          "Prenotazioni",
          "Bookings"
        )}
        <br>
        <strong>${activeBookingsCount}</strong>
      </div>

      <div class="analysis-card">
        👥 ${window.t(
          "Ospiti",
          "Guests"
        )}
        <br>
        <strong>${totalGuests}</strong>
      </div>

      <div class="analysis-card">
        💰 ${window.t(
          "Ricavi",
          "Revenue"
        )}
        <br>
        <strong>
        €${totalRevenue.toFixed(2)}
        </strong>
      </div>

      <div class="analysis-card">
        🌙 ${window.t(
          "Notti",
          "Nights"
        )}
        <br>
        <strong>${totalNights}</strong>
      </div>

    `;

  }

  const channelsEl =
  document.getElementById(
    "booking-channels"
  );

if(channelsEl){

  let channelsHtml = `

  <div class="analysis-card">

    <h4 style="
      margin-bottom:12px;
      font-size:14px;
      font-weight:700;
    ">
      📡 ${window.t(
        "Performance Canali",
        "Channel Performance"
      )}
    </h4>

  `;

  const channelNames = {

  airbnb:"🏠 Airbnb",

  booking:"🟦 Booking.com",

  vrbo:"🏡 VRBO",

  website:window.t("🌐 Sito Web", "🌐 Website"),

  direct:window.t("📞 Diretta", "📞 Direct"),

  phone:window.t("☎️ Telefono", "☎️ Phone")

};

  Object.entries(sourceStats)
  .sort((a,b)=>
    b[1].revenue - a[1].revenue
  )
  .forEach(([name,data])=>{

    channelsHtml += `

<div style="
padding:10px 0;
border-bottom:1px solid #e2e8f0;
">

<div style="
font-size:13px;
font-weight:700;
color:#0f172a;
margin-bottom:4px;
">
${escapeDashboardHTML(channelNames[name] || name)}
</div>

<div style="
display:flex;
justify-content:space-between;
font-size:12px;
color:#64748b;
">

<span>
${data.bookings} ${t("pren.","bookings")}
</span>

<span>
€${data.revenue.toFixed(0)}
</span>

</div>

</div>

`;

  });

  channelsHtml += `
  </div>
  `;

  channelsEl.innerHTML =
    channelsHtml;

}

  renderTodayBookingOperations(bookingsData);

  list.innerHTML = html;
  if(bookingLoad)window.rbBookingTools?.endLoad(bookingLoad,bookingsData);

  document
.querySelectorAll(
".booking-filter"
)
.forEach(btn=>{

btn.onclick = ()=>{

document
.querySelectorAll(
".booking-filter"
)
.forEach(b=>
b.classList.remove(
"active"
)
);

btn.classList.add(
"active"
);

filterBookings(
btn.dataset.filter
);

};

});

  renderPMSCalendar(bookingsData);

}

// =====================================
// 🚫 CANCEL BOOKING (KEEP HISTORY)
// =====================================

window.cancelBooking = async function(id){
  if(!id || !window.currentUser) return;
  return runBookingOperation(`booking:${id}`, async () => {
    if(!confirm(t("Annullare questa prenotazione? Rimarrà nello storico ma non sarà conteggiata nei risultati.", "Cancel this booking? It will remain in history but will not count toward performance."))) return;
    try{
      const current = await readFreshBooking(id);
      await mutatePMS("cancel",{bookingId:id,expectedVersion:Number(current._pmsVersion || 0)});
    }catch(error){ dashboardError("Booking cancellation failed", error); bookingOperationError(error); return; }
    await refreshAfterBookingMutation();
  });
};

// =====================================
// ➡️ ADVANCE BOOKING STATUS
// =====================================
window.advanceBookingStatus = async function(id, nextStatus){
  const labels = {
    arrival:t("In Arrivo", "Arriving"), checkin:"Check-In", checkout:"Check-Out", completed:t("Completato", "Completed")
  };
  if(!id || !window.currentUser || !labels[nextStatus]) return;
  if(window.currentSelectedBooking?.id === id && window.hasUnsavedBookingChanges?.()){
    alert(t("Salva o scarta le modifiche prima di cambiare lo stato della prenotazione.","Save or discard your edits before changing booking status.")); return;
  }
  return runBookingOperation(`booking:${id}`, async () => {
    const bookingDetailsVersion = window.rbBookingViewVersion || 0;
    const bookingDetailsWasOpen = window.currentSelectedBooking?.id === id && document.getElementById("booking-form-container")?.style.display !== "none";
    const confirmation = nextStatus === "arrival"
      ? t("Confermare la richiesta e trasformarla in prenotazione?", "Confirm this request and convert it into a booking?")
      : t(`Aggiornare la prenotazione allo stato ${labels[nextStatus]}?`, `Update this booking to ${labels[nextStatus]}?`);
    if(!confirm(confirmation)) return;
    try{
      // Read after confirmation: the user may leave the dialog open for minutes.
      const current = await readFreshBooking(id);
      if(!canAdvanceBooking(current.status, nextStatus)) failBookingOperation("stale_status");
      await verifyBookingAvailability({...current, status:nextStatus}, id);
      await mutatePMS("advance",{bookingId:id,nextStatus,expectedVersion:Number(current._pmsVersion || 0)});
    }catch(error){ dashboardError("Booking status update failed", error); bookingOperationError(error); return; }
    await refreshAfterBookingMutation();
    if(bookingDetailsWasOpen && bookingDetailsVersion === (window.rbBookingViewVersion || 0) && window.currentSelectedBooking?.id === id && document.getElementById("booking-form-container")?.style.display !== "none"){
      const refreshed = (window.currentBookingsData || []).find(booking => booking.id === id);
      if(refreshed) await window.showBookingDetails(refreshed);
    }
  });
};

// =====================================
// 🗑 DELETE BOOKING
// =====================================

window.deleteBooking = async function(id){
  if(!id || !window.currentUser) return;
  return runBookingOperation(`booking:${id}`,async()=>{
    if(!confirm(t("Eliminare definitivamente questa prenotazione? L’operazione non può essere annullata.", "Permanently delete this booking? This action cannot be undone."))) return;
    try{
      const current=await readFreshBooking(id);
      await mutatePMS("delete",{bookingId:id,expectedVersion:Number(current._pmsVersion || 0)});
    }catch(error){dashboardError("Booking deletion failed",error);bookingOperationError(error);return;}
    await refreshAfterBookingMutation();
  });
};

// =====================================
// 📊 PMS DASHBOARD KPI
// =====================================

async function loadPMSStats({fresh=false}={}){

  if(window.isDemoDashboard){
    const referenceDate = new Date();
    const fixture = window.rbBuildDemoPMS(referenceDate);
    const monthBookings = fixture.currentBookings;
    const nights = monthBookings.reduce((sum, item) => sum + getBookingNightsInMonth(item.checkin, item.checkout, referenceDate), 0);
    const revenue = monthBookings.reduce((sum, item) => sum + getBookingRevenueInMonth(item, referenceDate), 0);
    const days = new Date(referenceDate.getFullYear(), referenceDate.getMonth()+1, 0).getDate();
    const occupancy = Math.round(nights / days * 100);
    const adr = nights ? revenue / nights : 0;
    const today = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth()+1).padStart(2,"0")}-${String(referenceDate.getDate()).padStart(2,"0")}`;
    const arrivals = monthBookings.filter(item => item.checkin === today).length;
    const departures = monthBookings.filter(item => item.checkout === today).length;
    const inHouse = monthBookings.filter(item => item.checkin <= today && item.checkout > today).reduce((sum,item) => sum+item.guests,0);
    const setText = (id,value) => { const element = document.getElementById(id); if(element) element.innerText=value; };
    const values = {
      "pms-total-properties":1, "pms-total-bookings":monthBookings.length,
      "pms-total-revenue":formatCurrency(revenue), "pms-occupancy":formatPercent(occupancy),
      "pms-adr":formatCurrency(adr), "pms-revpar":formatCurrency(revenue/days),
      "pms-avgstay":(nights/monthBookings.length).toFixed(1),
      "pms-guests":monthBookings.reduce((sum,item)=>sum+item.guests,0),
      "pms-arrivals-today":arrivals, "pms-departures-today":departures,
      "pms-guests-in-house":inHouse, "pms-checkin-today":arrivals,
      "pms-checkout-today":departures, "pms-pending-bookings":0
    };
    Object.entries(values).forEach(([id,value]) => setText(id,value));
    for(const id of ["pms-guests","pms-avgstay"]){
      const label=document.getElementById(id)?.previousElementSibling;
      if(label) label.textContent=id==="pms-guests"?t("Ospiti · mese demo","Guests · demo month"):t("Permanenza media · mese demo","Average stay · demo month");
    }
    window.rbPMSData = {isDemo:true, propertyList:[{id:"demo-property", name:"Immobile demo",city:"Roma",acquisitionPrice:null}], properties:1, bookings:monthBookings.length,
      revenue, occupancy, adr, revpar:revenue/days, guests:inHouse,
      bookingList:monthBookings, attentionBookings:[], attentionCount:0,
      arrivalsToday:arrivals, departuresToday:departures, guestsInHouse:inHouse,
      arrivals, checkins:arrivals, checkouts:departures, pendingBookings:0};
    renderExecutiveSummary(window.rbPMSData);
    renderPMSPerformanceChart(fixture.bookings);
    window.dispatchEvent(new CustomEvent("rb_pms_data_updated", {detail:window.rbPMSData}));
    return;
  }

  if(!window.currentUser) return;
  if(!canUseFirestorePMS()) return;
  const pmsOwnerUid = window.currentUser.uid;
  const readStats=fresh?getDocsFromServer:getDocs;
  // In-memory read status only; no changes to Firestore records or permission checks.
  const snapshotLoad={ownerUid:pmsOwnerUid,status:'loading'};
  window.rbPMSSnapshotLoad=snapshotLoad;
  let propertiesSnap,bookingsSnap;
  try{

  propertiesSnap =
    await readStats(
      query(
        collection(db,"properties"),
        where(
          "uid",
          "==",
          pmsOwnerUid
        )
      )
    );

  if(window.currentUser?.uid!==pmsOwnerUid || window.rbPMSSnapshotLoad!==snapshotLoad || !canUseFirestorePMS())return;

  bookingsSnap =
    await readStats(
      query(
        collection(db,"bookings"),
        where(
          "uid",
          "==",
          pmsOwnerUid
        )
      )
    );

  }catch(error){
    if(window.currentUser?.uid===pmsOwnerUid && window.rbPMSSnapshotLoad===snapshotLoad){
      snapshotLoad.status='error';
      if(window.rbPMSData?.ownerUid===pmsOwnerUid)window.rbPMSData.portalSnapshotReady=false;
    }
    throw error;
  }
  if(window.rbPMSSnapshotLoad!==snapshotLoad) return;
  if(window.currentUser?.uid !== pmsOwnerUid || !canUseFirestorePMS()) return;

  const properties =
    propertiesSnap.size;

  const pmsPropertyDirectory = new Map(
    propertiesSnap.docs.map(
      propertyDoc => [
        propertyDoc.id,
        propertyDoc.data() || {}
      ]
    )
  );

  const renovationList = propertiesSnap.docs
    .map(propertyDoc => {
      const propertyData = propertyDoc.data() || {};
      const plan = propertyData.renovationPlan;

      if(!plan) return null;

      const metrics = plan.metrics || {};
      const planProgress = Number(metrics.progressPercent || 0);
      const planBudget = Number(metrics.plannedTotal || 0);
      const planSpent = Number(metrics.actualSpent || 0);
      const planStart = String(plan.startDate || "");
      const planEnd = String(plan.endDate || "");
      const planStatus = String(plan.status || "planning");
      const todayISO = getLocalISODate();
      const derivedControlCodes = [];

      if(planBudget > 0 && planSpent > planBudget) derivedControlCodes.push("over_budget");
      else if(planBudget > 0 && planSpent / planBudget * 100 >= 90 && planProgress < 100) derivedControlCodes.push("budget_near_limit");
      if(planEnd && planEnd < todayISO && planProgress < 100) derivedControlCodes.push("overdue");
      if(planStart && planStart > todayISO && planProgress > 0) derivedControlCodes.push("progress_before_start");
      if(planStatus === "planning" && planProgress > 0) derivedControlCodes.push("status_not_updated");
      if(planStatus === "completed" && planProgress < 100) derivedControlCodes.push("completion_mismatch");
      const derivedControlLevel = derivedControlCodes.some(code => ["over_budget", "overdue"].includes(code))
        ? "critical"
        : derivedControlCodes.length
          ? "attention"
          : "on_track";

      return {
        propertyId: propertyDoc.id,
        propertyName: String(propertyData.name || "-").slice(0, 120),
        city: String(propertyData.city || "-").slice(0, 80),
        status: planStatus,
        startDate: planStart,
        endDate: planEnd,
        itemsCount: Array.isArray(plan.items) ? plan.items.length : 0,
        completedItems: Number(metrics.completedItems || 0),
        progressPercent: planProgress,
        plannedTotal: planBudget,
        actualSpent: planSpent,
        variance: Number(metrics.variance || 0),
        currentADR: Number(metrics.currentADR || propertyData.priceNight || 0),
        targetADR: Number(metrics.targetADR || plan.targetADR || 0),
        annualRevenueUplift: Number(metrics.annualRevenueUplift || 0),
        renovationROI: Number(metrics.renovationROI || 0),
        currentValue: Number(metrics.currentValue || propertyData.investmentSnapshot?.propertyPrice || 0),
        targetValue: Number(metrics.targetValue || plan.targetValue || 0),
        valueUplift: Number(metrics.valueUplift || 0),
        budgetUsagePercent: planBudget > 0 ? planSpent / planBudget * 100 : 0,
        daysRemaining: planEnd ? Math.ceil((Date.parse(`${planEnd}T00:00:00Z`) - Date.parse(`${todayISO}T00:00:00Z`)) / 86400000) : null,
        controlLevel: derivedControlLevel,
        controlCodes: derivedControlCodes
      };
    })
    .filter(Boolean);

  const activeBookingDocs =
    bookingsSnap.docs.filter(
      docItem => !isCancelledBooking(docItem.data())
    );

  const confirmedBookingDocs =
    activeBookingDocs.filter(
      docItem => !isPendingBooking(docItem.data())
    );

  const bookings =
    confirmedBookingDocs.length;

  let revenue = 0;
  let totalNights = 0;
  let occupiedNightsThisMonth = 0;
  let revenueThisMonth = 0;

  let arrivalsToday = 0;
  let departuresToday = 0;
  let guestsInHouse = 0;

  let checkinToday = 0;
  let checkoutToday = 0;
  let pendingBookings = activeBookingDocs.filter(
    docItem => isPendingBooking(docItem.data())
  ).length;

  const today = getLocalISODate();

  confirmedBookingDocs.forEach(docItem=>{

    const b =
      docItem.data();

    revenue +=
      Number(
        b.totalAmount || 0
      );

    const nights = calendarBookingNights(b);

    totalNights += nights;
    const nightsThisMonth = getBookingNightsInMonth(
      b.checkin,
      b.checkout
    );
    occupiedNightsThisMonth += nightsThisMonth;
    revenueThisMonth += getBookingRevenueInMonth(b);

    // ======================
    // STATUS KPI
    // ======================

    if(
      b.status === "checkin"
    ){
      checkinToday++;
    }

    if(
      b.status === "checkout"
    ){
      checkoutToday++;
    }

    // ======================
    // ARRIVALS / DEPARTURES
    // ======================

    if(
      b.checkin === today
    ){
      arrivalsToday++;
    }

    if(
      b.checkout === today
    ){
      departuresToday++;
    }

    // ======================
    // GUESTS IN HOUSE
    // ======================

    if(
      b.checkin <= today &&
      b.checkout > today
    ){

      guestsInHouse +=
        Number(
          b.guests || 0
        );

    }

  });

  const adr =
    occupiedNightsThisMonth > 0
    ? revenueThisMonth / occupiedNightsThisMonth
    : 0;

  const avgStay =
    bookings > 0
    ? totalNights / bookings
    : 0;

  const daysInMonth =
    new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      0
    ).getDate();

  const occupancy =
    properties > 0
    ? Math.min(
        100,
        Math.round(
          (
            occupiedNightsThisMonth /
            (properties * daysInMonth)
          ) * 100
        )
      )
    : 0;

  const revpar = properties > 0 ? revenueThisMonth / (properties * daysInMonth) : 0;

  // ======================
  // KPI UPDATE
  // ======================

  const setText = (id,value)=>{

  const el =
    document.getElementById(id);

  if(el){

    el.innerText = value;

  }

};

setText(
  "pms-total-properties",
  properties
);

setText(
  "pms-total-bookings",
  bookings
);

setText(
  "pms-total-revenue",
  formatCurrency(revenueThisMonth)
);

setText(
  "pms-occupancy",
  occupancy + "%"
);

setText(
  "pms-adr",
  formatCurrency(adr)
);

setText(
  "pms-revpar",
  formatCurrency(revpar)
);

for(const id of ["pms-guests","pms-avgstay"]){
  const label=document.getElementById(id)?.previousElementSibling;
  if(label) label.textContent=id==="pms-guests"?window.t("Ospiti · confermate, tutti i periodi","Guests · confirmed, all periods"):window.t("Permanenza media · confermate, tutti i periodi","Average stay · confirmed, all periods");
}
setText(
  "pms-avgstay",
  new Intl.NumberFormat(window.currentLang === "en" ? "en-GB" : "it-IT", {minimumFractionDigits:1,maximumFractionDigits:1}).format(avgStay)
);

setText(
  "pms-guests",
  confirmedBookingDocs.reduce(
    (sum,d)=>
      sum +
      Number(
        d.data().guests || 0
      ),
    0
  )
);

setText(
  "pms-arrivals-today",
  arrivalsToday
);

setText(
  "pms-departures-today",
  departuresToday
);

setText(
  "pms-guests-in-house",
  guestsInHouse
);

setText(
  "pms-checkin-today",
  checkinToday
);

setText(
  "pms-checkout-today",
  checkoutToday
);

setText(
  "pms-pending-bookings",
  pendingBookings
);

  // ======================
  // PERFORMANCE CHART
  // ======================

  renderPMSPerformanceChart(
    activeBookingDocs.map(
      d => d.data()
    )
  );

// =====================================
// 🤖 CHATBOT PMS MEMORY
// Complete bridge available on dashboard load
// =====================================

const normalizedPMSBookings =
  bookingsSnap.docs.map(
    docItem => {

      const booking = {
        id:
          docItem.id,

        ...docItem.data()
      };

      const bookingProperty =
        pmsPropertyDirectory.get(
          booking.propertyId
        ) || {};

      const checkin =
        String(
          booking.checkin || ""
        );

      const checkout =
        String(
          booking.checkout || ""
        );

      const checkinDate =
        new Date(checkin);

      const checkoutDate =
        new Date(checkout);

      const hasValidDates = stayNights(checkin, checkout) > 0;

      const calculatedNights = stayNights(checkin, checkout);

      const totalAmount =
        Number(
          booking.totalAmount || 0
        );

      const attentionCodes = [];

      const isCancelled =
        isCancelledBooking(booking);

      if(!isCancelled && !hasValidDates){

        attentionCodes.push(
          "invalid_date_range"
        );

      }

      if(
        !isCancelled &&
        String(
          booking.status || ""
        ).toLowerCase() ===
        "pending"
      ){

        attentionCodes.push(
          "pending_booking"
        );

      }

      if(
        !isCancelled &&
        String(
          booking.status || "arrival"
        ).toLowerCase() ===
        "arrival" &&
        checkin === today
      ){

        attentionCodes.push(
          "arrival_today"
        );

      }

      if(
        !isCancelled &&
        String(
          booking.status || "arrival"
        ).toLowerCase() ===
        "checkin" &&
        checkout === today
      ){

        attentionCodes.push(
          "departure_today"
        );

      }

      if(!isCancelled && !booking.guestName){

        attentionCodes.push(
          "missing_guest_name"
        );

      }

      if(!isCancelled && totalAmount <= 0){

        attentionCodes.push(
          "missing_or_invalid_amount"
        );

      }

      if(
        !isCancelled &&
        booking.touristTax?.enabled === true &&
        String(booking.touristTax.status || "pending") === "pending"
      ){

        attentionCodes.push(
          "tourist_tax_pending"
        );

      }

      const guestRegistration =
        booking.guestRegistration || {};

      const documentsReceived =
        Math.max(0, Number(guestRegistration.documentsReceived || 0));

      const authorityStatus =
        String(guestRegistration.authorityStatus || "pending");

      const registrationComplete =
        guestRegistration.completed === true ||
        (
          documentsReceived >= Number(booking.guests || 0) &&
          ["submitted", "not_required"].includes(authorityStatus)
        );

      if(!isCancelled && !registrationComplete){

        attentionCodes.push(
          "guest_registration_incomplete"
        );

      }

      if(
        !isCancelled &&
        booking.cleaning?.required !== false &&
        !["scheduled", "completed"].includes(
          String(booking.cleaning?.status || "pending")
        )
      ){

        attentionCodes.push(
          "cleaning_to_schedule"
        );

      }

      const guestIssue = booking.guestIssue || {};
      if(
        !isCancelled &&
        guestIssue.active === true &&
        String(guestIssue.status || "open") !== "resolved"
      ){
        attentionCodes.push(
          String(guestIssue.priority || "medium") === "urgent"
            ? "guest_issue_urgent"
            : "guest_issue_open"
        );
      }

      if(
        ["completed", "cancelled"].includes(
          String(booking.status || "").toLowerCase()
        )
      ){

        attentionCodes.length = 0;

      }

      return {

        id:
          booking.id,

        propertyId:
          booking.propertyId || "",

        propertyName:
          String(
            bookingProperty.name || ""
          ),

        propertyCity:
          String(
            bookingProperty.city || ""
          ),

        guestName:
          booking.guestName || "",

        checkin,

        checkout,

        nights:
          calculatedNights,

        guests:
          Number(
            booking.guests || 0
          ),

        _pmsVersion: Number(booking._pmsVersion || 0),
        totalAmount,
        amountRecognized: booking.totalAmount != null && booking.totalAmount !== "" && Number.isFinite(Number(booking.totalAmount)),

        nightlyRate:
          calculatedNights > 0
            ? totalAmount /
              calculatedNights
            : 0,

        source:
          String(
            booking.source ||
            "direct"
          ).toLowerCase(),

        status:
          String(
            booking.status ||
            "confirmed"
          ).toLowerCase(),

        pricingAssistant:
          booking.pricingAssistant
            ? {
                seasonMode: booking.pricingAssistant.seasonMode || "auto",
                seasonLevel: booking.pricingAssistant.seasonLevel || "medium",
                suggestedADR: Number(booking.pricingAssistant.suggestedADR || 0),
                suggestedTotal: Number(booking.pricingAssistant.suggestedTotal || 0),
                finalADR: Number(booking.pricingAssistant.finalADR || 0),
                applied: booking.pricingAssistant.applied === true
              }
            : null,

        touristTax: booking.touristTax || null,

        guestRegistration: booking.guestRegistration || null,

        cleaning: booking.cleaning || null,

        guestIssue: booking.guestIssue || null,
        autopilotTasks: booking.autopilotTasks || {},
      autopilotEvents: booking.autopilotEvents || [],

        validDateRange:
          Boolean(
            hasValidDates
          ),

        requiresAttention:
          attentionCodes.length > 0,

        attentionCodes

      };

    }
  );

const pmsAttentionBookings =
  normalizedPMSBookings.filter(
    booking =>
      booking.requiresAttention
  );

window.rbPMSData = {

  ...(
    window.rbPMSData || {}
  ),

  ownerUid: pmsOwnerUid,
  isDemo:false,
  portalSnapshotReady: true,
  propertyList: propertiesSnap.docs.map(item => {
    const property = item.data() || {};
    const rawPrice = property.investmentSnapshot?.propertyPrice;
    return {id:item.id, name:String(property.name || ""), city:String(property.city || ""), analysisId:typeof property.analysisId === "string" ? property.analysisId : null,
      acquisitionPrice:rawPrice != null && rawPrice !== "" && Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : null};
  }),
  properties,

  renovationList,

  renovationCount:
    renovationList.length,

  bookings:
    bookings,

  revenue:
    revenueThisMonth,

  totalRevenue:
    revenue,
  occupancy,
  adr,
  revpar,
  avgStay,

  guests:
    confirmedBookingDocs.reduce(
      (sum,d)=>
        sum +
        Number(
          d.data().guests || 0
        ),
      0
    ),

  // Complete booking memory for Copilot
  bookingList:
    normalizedPMSBookings,
  portalBookingList: normalizedPMSBookings,

  attentionBookings:
    pmsAttentionBookings,

  attentionCount:
    pmsAttentionBookings.length,

  lastBookingsSync:
    new Date()
      .toISOString(),

  // Chatbot KPI compatibility
  arrivals:
    arrivalsToday,

  checkins:
    checkinToday,

  checkouts:
    checkoutToday,

  arrivalsToday,
  departuresToday,
  guestsInHouse,

  checkinToday,
  checkoutToday,
  pendingBookings

};

snapshotLoad.status='ready';

try{
 const reportMonth=new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0');
 const monthly=ownedPMSReport({snapshot:window.rbPMSData,ownerUid:pmsOwnerUid,month:reportMonth}).totals;
 Object.assign(window.rbPMSData,{revenue:monthly.revenue,occupancy:monthly.occupancy,adr:monthly.adr,revpar:monthly.revpar});
 const values={'pms-total-revenue':formatCurrency(monthly.revenue),'pms-occupancy':monthly.occupancy===null?t('N/D','N/A'):formatPercent(monthly.occupancy),'pms-adr':monthly.adr===null?t('N/D','N/A'):formatCurrency(monthly.adr),'pms-revpar':monthly.revpar===null?t('N/D','N/A'):formatCurrency(monthly.revpar)};
 for(const [id,value] of Object.entries(values)){const el=document.getElementById(id);if(el)el.innerText=value;}
}catch(error){dashboardError('PMS report model unavailable',error);}

renderPMSPortalAlerts(window.rbPMSData);

// =====================================
// 🤖 PMS AI INSIGHT
// =====================================

window.rbPMSInsight = {
 occupancy,bookings,attention:pendingBookings||0,
 message:t('Mese in corso: verifica calendario, importi e disponibilita prima di valutare prezzi o rendimento.','Current month: check calendar, amounts and availability before assessing prices or returns.')
};

dashboardDebug(
  "PMS insight prepared"
);


window.dispatchEvent(
  new CustomEvent(
    "rb_pms_data_updated",
    {
      detail:
        window.rbPMSData
    }
  )
);


dashboardDebug(
  "PMS context prepared"
);


renderExecutiveSummary({
  properties,
  bookings,
  revenue: revenueThisMonth,
  occupancy,
  adr,
  revpar,
  arrivalsToday,
  departuresToday,
  guestsInHouse
});

dashboardDebug(
  "PMS guest statistics prepared"
);


dashboardDebug(
  "PMS statistics prepared"
);

}
// =====================================
// 📈 PMS PERFORMANCE CHART
// =====================================

function renderPMSPerformanceChart(
  bookings
){

  const canvas =
    document.getElementById(
      "pms-performance-chart"
    );

  if(!canvas) return;
  const ownerUid=window.currentUser?.uid||null,demo=window.isDemoDashboard===true;
  window.rbPMSChartLayout?.destroy();

  const monthlyRevenue =
    Array(12).fill(0);

  const currentYear = new Date().getFullYear();

  bookings.forEach(b=>{
    if(!isConfirmedBooking(b)) return;
    if(!b.checkin || !b.checkout) return;

    for(let month = 0; month < 12; month++){
      monthlyRevenue[month] += getBookingRevenueInMonth(
        b,
        new Date(currentYear, month, 1)
      );
    }
  });

  const existing =
    Chart.getChart(canvas);

  if(existing){

    existing.destroy();

  }

  window.rbPMSChartLayout=managePMSChartLayout({canvas,valid:()=> (window.currentUser?.uid||null)===ownerUid && (window.isDemoDashboard===true)===demo,draw:()=>new Chart(canvas,{

    type:"bar",

    data:{

      labels: window.currentLang === "it"
        ? ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"]
        : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],

      datasets:[{

label:t("Ricavi","Revenue"),

data:monthlyRevenue,

backgroundColor:"#10b981",

borderRadius:12,

borderSkipped:false

}]

    },

    options:{

      responsive:true,
      animation:false,
      maintainAspectRatio:false,
      devicePixelRatio:Math.min(window.devicePixelRatio || 1, 2),

      plugins:{
        legend:{
          display:false
        }
      }

    }

  })});

}

function getDayBookingState(currentDate, bookingList, isEnglish){
  const bookings = bookingList.filter(booking =>
    isConfirmedBooking(booking) && booking.checkin && booking.checkout &&
    currentDate >= String(booking.checkin) && currentDate <= String(booking.checkout)
  );
  const isCheckin = bookings.some(booking => currentDate === String(booking.checkin));
  const isCheckout = bookings.some(booking => currentDate === String(booking.checkout));
  const isStay = bookings.some(booking => currentDate >= String(booking.checkin) && currentDate < String(booking.checkout));
  const color = isCheckout ? "#f97316" : isCheckin ? "#3b82f6" : isStay ? "#10b981" : "";
  const tooltip = bookings.map(booking => {
    const guest = booking.guestName || (isEnglish ? "Guest" : "Ospite");
    const event = currentDate === String(booking.checkout) ? (isEnglish ? "Departure" : "Partenza")
      : currentDate === String(booking.checkin) ? (isEnglish ? "Arrival" : "Arrivo")
      : (isEnglish ? "Stay" : "Soggiorno");
    return `${event}: ${guest}`;
  }).join(" · ");
  return {color, tooltip, bookingInfo: bookings.length === 1 ? bookings[0] : null,
    bookings, isCheckin, isCheckout, isStay};
}

function openCalendarDayBookings(bookings, isEnglish){
  if(bookings.length === 1){
    window.showBookingDetails?.(bookings[0]);
    return;
  }
  if(!bookings.length) return;
  const ownerUid = window.currentUser?.uid;
  document.getElementById("pms-calendar-booking-picker")?.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "pms-calendar-booking-picker";
  dialog.setAttribute("aria-labelledby", "pms-calendar-picker-title");
  dialog.style.cssText = "position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(560px,90vw);height:fit-content;max-height:80vh;overflow:auto;border:1px solid #dbe7e1;border-radius:20px;padding:24px;background:#fff;color:#153b30;box-shadow:0 20px 80px #0003";
  const title = document.createElement("h2");
  title.id = "pms-calendar-picker-title";
  title.textContent = isEnglish ? "Bookings on this day" : "Prenotazioni del giorno";
  dialog.append(title);
  const hint = document.createElement("p");
  hint.textContent = isEnglish ? "Choose the booking to view. Arrivals, stays and departures may belong to different properties."
    : "Scegli la prenotazione da vedere. Arrivi, soggiorni e partenze possono appartenere a strutture diverse.";
  dialog.append(hint);
  bookings.forEach(booking => {
    const property = window.rbPMSData?.propertyList?.find(item => item.id === booking.propertyId);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${booking.guestName || (isEnglish ? "Guest" : "Ospite")} · ${property?.name || booking.propertyName || (isEnglish ? "Property" : "Struttura")} · ${booking.checkin} → ${booking.checkout}`;
    button.style.cssText = "display:block;width:100%;margin:10px 0;padding:14px;text-align:left;border:1px solid #cfe4d9;border-radius:12px;background:#f3faf6;color:#153b30;cursor:pointer";
    button.onclick = () => {
      dialog.close();
      if(window.currentUser?.uid !== ownerUid) return;
      window.showBookingDetails?.(booking);
    };
    dialog.append(button);
  });
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = isEnglish ? "Close" : "Chiudi";
  close.style.cssText = "margin-top:8px;padding:10px 18px;border:1px solid #cfe4d9;border-radius:12px;background:#f3faf6;color:#153b30;font:inherit;font-weight:600;cursor:pointer";
  close.onclick = () => dialog.close();
  dialog.append(close);
  dialog.addEventListener("close", () => dialog.remove(), {once:true});
  document.body.append(dialog);
  dialog.showModal();
}

function renderPMSCalendar(bookings){

  const container =
    document.getElementById(
      "booking-calendar"
    );

  if(!container) return;

  const bookingList =
    Array.isArray(bookings)
      ? bookings
      : (
          window.currentBookingsData ||
          []
        );

  const today =
    new Date();

  if(
    !(
      window.pmsCalendarViewDate
      instanceof Date
    ) ||
    Number.isNaN(
      window.pmsCalendarViewDate
        .getTime()
    )
  ){

    window.pmsCalendarViewDate =
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      );

  }

  const viewDate =
    window.pmsCalendarViewDate;

  const year =
    viewDate.getFullYear();

  const month =
    viewDate.getMonth();

  const firstDay =
    new Date(
      year,
      month,
      1
    );

  const lastDay =
    new Date(
      year,
      month + 1,
      0
    );

  const daysInMonth =
    lastDay.getDate();

  const startDay =
    firstDay.getDay();

  const isEnglish =
    window.currentLang === "en";

  const monthNamesIT = [
    "Gennaio",
    "Febbraio",
    "Marzo",
    "Aprile",
    "Maggio",
    "Giugno",
    "Luglio",
    "Agosto",
    "Settembre",
    "Ottobre",
    "Novembre",
    "Dicembre"
  ];

  const monthNamesEN = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
  ];

  const weekdayNames =
    isEnglish
      ? [
          "S",
          "M",
          "T",
          "W",
          "T",
          "F",
          "S"
        ]
      : [
          "D",
          "L",
          "M",
          "M",
          "G",
          "V",
          "S"
        ];

  const selectedMonthName =
    isEnglish
      ? monthNamesEN[month]
      : monthNamesIT[month];

  const todayISO =
    [
      today.getFullYear(),
      String(
        today.getMonth() + 1
      ).padStart(2,"0"),
      String(
        today.getDate()
      ).padStart(2,"0")
    ].join("-");

  let html = `

  <div style="
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  margin-bottom:16px;
  ">

    <button
    id="pms-calendar-prev"
    type="button"
    aria-label="${
      isEnglish
        ? "Previous month"
        : "Mese precedente"
    }"
    style="
    width:42px;
    height:42px;
    border:1px solid #dbe4ee;
    border-radius:12px;
    background:#ffffff;
    color:#0f172a;
    font-size:24px;
    font-weight:700;
    cursor:pointer;
    box-shadow:
    0 4px 12px rgba(15,23,42,.06);
    ">
      ‹
    </button>

    <div style="
    display:flex;
    align-items:center;
    justify-content:center;
    gap:12px;
    flex-wrap:wrap;
    ">

      <div style="
      font-weight:800;
      text-align:center;
      color:#0f172a;
      font-size:16px;
      min-width:150px;
      ">
        ${selectedMonthName} ${year}
      </div>

      <button
      id="pms-calendar-today"
      type="button"
      style="
      border:1px solid #a7f3d0;
      border-radius:999px;
      padding:7px 13px;
      background:#ecfdf5;
      color:#047857;
      font-size:12px;
      font-weight:800;
      cursor:pointer;
      ">
        ${
          isEnglish
            ? "Today"
            : "Oggi"
        }
      </button>

    </div>

    <button
    id="pms-calendar-next"
    type="button"
    aria-label="${
      isEnglish
        ? "Next month"
        : "Mese successivo"
    }"
    style="
    width:42px;
    height:42px;
    border:1px solid #dbe4ee;
    border-radius:12px;
    background:#ffffff;
    color:#0f172a;
    font-size:24px;
    font-weight:700;
    cursor:pointer;
    box-shadow:
    0 4px 12px rgba(15,23,42,.06);
    ">
      ›
    </button>

  </div>

  <div style="
  display:grid;
  grid-template-columns:repeat(7,1fr);
  gap:4px;
  font-size:11px;
  text-align:center;
  color:#64748b;
  margin-bottom:6px;
  ">

    ${weekdayNames
      .map(
        dayName =>
          `<div>${dayName}</div>`
      )
      .join("")}

  </div>

  <div style="
  display:grid;
  grid-template-columns:repeat(7,1fr);
  gap:4px;
  ">
  `;

  for(
    let i = 0;
    i < startDay;
    i++
  ){

    html += `
      <div></div>
    `;

  }

  for(
    let day = 1;
    day <= daysInMonth;
    day++
  ){

    const currentDate =
      `${year}-${String(
        month + 1
      ).padStart(
        2,
        "0"
      )}-${String(
        day
      ).padStart(
        2,
        "0"
      )}`;

const dayState = getDayBookingState(
    currentDate,
    bookingList,
    isEnglish
);

const color = dayState.color;
const tooltip = dayState.tooltip;
const bookingInfo = dayState.bookingInfo;

const isCheckin = dayState.isCheckin;
const isCheckout = dayState.isCheckout;
const isStay = dayState.isStay;
    const isToday =
      currentDate === todayISO;

    html += `

<div
class="pms-calendar-day"
data-date="${currentDate}"
data-occupied="${color ? "true" : "false"}"
data-calendar-state="${isCheckout ? "departure" : isCheckin ? "arrival" : isStay ? "stay" : "available"}"
data-today="${isToday}"
data-bookings='${escapeDashboardHTML(JSON.stringify(dayState.bookings))}'
data-booking='${
  bookingInfo
    ? escapeDashboardHTML(
        JSON.stringify(bookingInfo)
      )
    : ""
}'
title="${
  escapeDashboardHTML(
    tooltip ||
    (
      isEnglish
        ? "Create booking"
        : "Crea prenotazione"
    )
  )
}"
style="
      height:42px;
      border-radius:10px;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:12px;
      font-weight:700;
      cursor:${
  color
    ? "default"
    : "pointer"
};
transition:
  transform .18s ease,
  box-shadow .18s ease;
      background:${
        color || "#f8fafc"
      };
      color:${
        color
          ? "#ffffff"
          : "#0f172a"
      };
      border:${
        isToday
          ? "2px solid #0f172a"
          : `1px solid ${
              color ||
              "#e2e8f0"
            }`
      };
      box-shadow:${
        isToday
          ? "0 0 0 3px rgba(15,23,42,.08)"
          : "none"
      };
      ">

<div style="
display:flex;
flex-direction:column;
align-items:center;
justify-content:center;
gap:2px;
width:100%;
height:100%;
">

<div>
${day}
</div>

${
dayState.bookings.length
?
`
<div style="
font-size:9px;
font-weight:700;
white-space:nowrap;
overflow:hidden;
max-width:90%;
text-overflow:ellipsis;
">
${escapeDashboardHTML(dayState.bookings.length > 1
  ? `${dayState.bookings.length} ${isEnglish ? "bookings" : "prenotazioni"}`
  : (bookingInfo.guestName || ""))}
</div>
`
:
""
}

</div>

</div>

    `;

  }

  html += `
    </div>
  `;

  container.innerHTML =
    html;

  const previousButton =
    document.getElementById(
      "pms-calendar-prev"
    );

  const nextButton =
    document.getElementById(
      "pms-calendar-next"
    );

  const todayButton =
    document.getElementById(
      "pms-calendar-today"
    );

  if(previousButton){

    previousButton.onclick =
      () => {

        window.pmsCalendarViewDate =
          new Date(
            year,
            month - 1,
            1
          );

        renderPMSCalendar(
          bookingList
        );

      };

  }

  if(nextButton){

    nextButton.onclick =
      () => {

        window.pmsCalendarViewDate =
          new Date(
            year,
            month + 1,
            1
          );

        renderPMSCalendar(
          bookingList
        );

      };

  }

  if(todayButton){

    todayButton.onclick =
      () => {

        window.pmsCalendarViewDate =
          new Date(
            today.getFullYear(),
            today.getMonth(),
            1
          );

        renderPMSCalendar(
          bookingList
        );

      };

  }

// =====================================
// 📅 RANGE SELECTION
// =====================================

window.pmsBookingSelection =
window.pmsBookingSelection || {

  selectingCheckout:false,

  checkin:null

};  

// =====================================
// ➕ PMS CALENDAR INTERACTION
// =====================================

container
  .querySelectorAll(
    ".pms-calendar-day"
  )
  .forEach(
    dayCell => {


      const isOccupied =
        dayCell.dataset.occupied === "true";


      // ===============================
      // HOVER EFFECT
      // ===============================

      dayCell.onmouseenter = () => {

          dayCell.style.transform =
              "translateY(-2px)";

          dayCell.style.boxShadow =
              "0 8px 18px rgba(16,185,129,.15)";

      };

      dayCell.onmouseleave = () => {

          dayCell.style.transform = "";

          dayCell.style.boxShadow = "none";

      };


      // ===============================
      // OCCUPIED BOOKING CLICK
      // ===============================

      if(isOccupied){

        dayCell.onclick =
          () => {

            try{
              const bookings = JSON.parse(dayCell.dataset.bookings || "[]");
              openCalendarDayBookings(bookings, isEnglish);
            }catch(error){

              dashboardError(
                "Booking JSON ERROR",
                error
              );

            }


          };


        return;

      }



      // ===============================
      // FREE DAY → NEW BOOKING
      // ===============================

      dayCell.onclick =
        () => {


          const selectedDate =
            dayCell.dataset.date;



          const checkinField =
            document.getElementById(
              "booking-checkin"
            );


          const checkoutField =
            document.getElementById(
              "booking-checkout"
            );



          window.pmsBookingSelection =
          window.pmsBookingSelection ||
          {

            selectingCheckout:false,

            checkin:null,

            checkout:null

          };



          // ===============================
          // FIRST CLICK CHECK-IN
          // ===============================

          if(
            !window.pmsBookingSelection.selectingCheckout
          ){


            window.pmsBookingSelection.checkin =
              selectedDate;


            window.pmsBookingSelection.selectingCheckout =
              true;



            if(checkinField){

              checkinField.value =
                selectedDate;

            }


            if(checkoutField){

              checkoutField.value =
                "";

            }


            renderPMSCalendar(
              bookingList
            );



            setTimeout(
              () => {

                const newCell =
                  container.querySelector(
                    `.pms-calendar-day[data-date="${selectedDate}"]`
                  );


                if(newCell){

                  newCell.style.outline =
                    "3px solid #10b981";

                  newCell.style.outlineOffset =
                    "-2px";

                }


              },
              0
            );



            return;

          }



          // ===============================
          // SECOND CLICK CHECK-OUT
          // ===============================


          window.pmsBookingSelection.checkout =
            selectedDate;



          if(checkoutField){

            checkoutField.value =
              selectedDate;

          }



          window.pmsBookingSelection.selectingCheckout =
            false;

        
          if(
            typeof window.openBookingModal === "function"
          ){

            window.openBookingModal();

          }



          checkinField?.dispatchEvent(
            new Event(
              "change",
              {
                bubbles:true
              }
            )
          );


        };


      }
  );

}
// =====================================
// 🔥 BOOKING FILTERS
// =====================================

window.filterBookings =
function(status){
if(window.rbBookingTools){window.rbBookingTools.filter(status);return;}

const cards =
document.querySelectorAll(
"#bookings-list > div"
);

cards.forEach(card=>{

const cardStatus =
card.dataset.status;

if(
status === "all"
){

card.style.display =
"block";

return;

}

card.style.display =
cardStatus === status
? "block"
: "none";

});

};

// =====================================
// 🧠 EXECUTIVE SUMMARY
// Silicon Valley 2026
// =====================================

function renderExecutiveSummary(data){
 const box=document.getElementById('executive-summary');if(!box)return;
 box.style.display='block';
 const snapshot=window.rbPMSData;
 if(window.isDemoDashboard===true && snapshot?.isDemo===true){box.innerHTML=demoPMSReviewHTML(snapshot,window.currentLang);return;}
 try{
  if(typeof window==='undefined'||typeof window.rbBuildPMSOperationalReport!=='function')throw Error('SNAPSHOT_UNAVAILABLE');
  const now=new Date(),month=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  const report=window.rbBuildPMSOperationalReport({month});
  box.innerHTML=pmsReviewHTML(report,window.currentLang);
 }catch(error){
  box.innerHTML='<h2>'+t('Performance operativa PMS','PMS Operating Performance')+'</h2><p style="padding:24px;background:#fff;border-radius:16px">'+t(
   'Riepilogo non disponibile: attendi il caricamento o ricarica la pagina. L’assenza del riepilogo non indica ricavi pari a zero.',
   'Summary unavailable: wait for loading or reload the page. A missing summary does not mean zero revenue.')+'</p>';
 }
}

document.addEventListener("rb_language_changed", () => {
  if(window.rbPMSData){
    renderExecutiveSummary(window.rbPMSData);
    renderPMSPortalAlerts(window.rbPMSData);
  }
});

// =====================================
// 🏨 PMS TABS
// =====================================

window.openPMSInvestmentTool = function(sectionId){
  if(!["revenue-simulator", "roi-market-comparison"].includes(sectionId)) return false;
  const section = document.getElementById(sectionId);
  if(!section) return false;
  window.showPMSTab("roi");
  requestAnimationFrame(()=>{
    const disclosure = section.closest?.("details");
    if(disclosure) disclosure.open = true;
    section.scrollIntoView({behavior:"smooth",block:"start"});
    section.setAttribute("tabindex","-1");
    section.focus({preventScroll:true});
  });
  return true;
};

window.showPMSTab = function(tab){

  const validTabs = [
    "dashboard",
    "properties",
    "roi"
  ];

  const selectedTab =
    validTabs.includes(tab)
      ? tab
      : "dashboard";

  document
    .querySelectorAll(".pms-tab")
    .forEach(button=>{

      button.classList.remove("active");

      button.setAttribute(
        "aria-selected",
        "false"
      );

    });

  const activeButton =
    document.getElementById(
      "pms-tab-" + selectedTab
    );

  if(activeButton){

    activeButton.classList.add("active");

    activeButton.setAttribute(
      "aria-selected",
      "true"
    );

  }

  const sections = {

    dashboard:
      document.getElementById(
        "pms-dashboard-section"
      ),

    properties:
      document.getElementById(
        "pms-properties-section"
      ),

    roi:
      document.getElementById(
        "pms-roi-section"
      ),

    investment:
      document.getElementById(
        "investment-workspace-section"
      )

  };

  Object
    .values(sections)
    .forEach(section=>{

      if(!section) return;

      section.hidden = true;
      section.style.display = "none";

    });

  if(selectedTab === "dashboard"){

    if(sections.dashboard){

      sections.dashboard.hidden = false;
      sections.dashboard.style.display = "grid";
      window.rbPMSChartLayout?.refresh();

    }

  }

  if(selectedTab === "properties"){

    if(sections.properties){

      sections.properties.hidden = false;
      sections.properties.style.display = "block";

    }

  }

  if(selectedTab === "roi"){

    [
      sections.roi,
      sections.investment
    ].forEach(section=>{

      if(!section) return;

      section.hidden = false;
      section.style.display = "block";

    });

    requestAnimationFrame(()=>{

      window.dispatchEvent(
        new Event("resize")
      );

    });

  }

};

document.addEventListener("DOMContentLoaded",()=>{

    showPMSTab("dashboard");

});

document.addEventListener("rb_language_changed",()=>renderBookingTaskTracking());

// Language refresh uses the existing PMS snapshot and keeps chart revenue unchanged.
function refreshPMSLanguage(){
  const pms = window.rbPMSData;
  if(!pms || (!pms.isDemo && pms.ownerUid !== window.currentUser?.uid)) return;
  for(const [id,value] of Object.entries({
    "pms-total-revenue":pms.revenue == null ? t("N/D","N/A") : formatCurrency(pms.revenue),
    "pms-adr":pms.adr == null ? t("N/D","N/A") : formatCurrency(pms.adr),
    "pms-revpar":pms.revpar == null ? t("N/D","N/A") : formatCurrency(pms.revpar),
    "pms-occupancy":pms.occupancy == null ? t("N/D","N/A") : formatPercent(pms.occupancy)
  })){
    const element = document.getElementById(id);
    if(element) element.innerText = value;
  }
  const canvas = document.getElementById("pms-performance-chart");
  canvas?.setAttribute('aria-label',t('Ricavi PMS mensili','Monthly PMS revenue'));
  const chart = canvas && Chart.getChart(canvas);
  if(chart){
    chart.data.labels = window.currentLang === "en"
      ? ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
      : ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
    chart.data.datasets.forEach(dataset => { dataset.label = t("Ricavi","Revenue"); });
    chart.update("none");
  }
  window.rbPMSChartLayout?.refresh();
}
document.addEventListener("rb_language_changed", refreshPMSLanguage);

function renderPMSStartGuide(){
 const box=document.getElementById('pms-start-guide');if(!box)return;
 const ownerUid=auth.currentUser?.uid;
 box.innerHTML=ownerUid===window.currentUser?.uid?pmsStartGuideHTML({snapshot:window.rbPMSData,ownerUid,access:window.getUserAccess?.()||{},lang:window.currentLang}):'';
 box.hidden=!box.innerHTML;
}
window.addEventListener('rb_pms_data_updated',renderPMSStartGuide);
document.addEventListener('rb_language_changed',renderPMSStartGuide);

installBookingImporter({
  t:(it,en)=>t(it,en),
  getContext:()=>{
    const ownerUid=window.currentUser?.uid,snapshot=window.rbPMSData||{};
    return bookingImportContext({userUid:ownerUid,authUid:auth.currentUser?.uid,allowed:!!canUseFirestorePMS(),demo:isDemo(),snapshot});
  },
  getBookings:async(ownerUid,propertyId)=>{
    if(window.currentUser?.uid!==ownerUid||auth.currentUser?.uid!==ownerUid||!canUseFirestorePMS())failBookingOperation('unauthorized');
    const snapshot=await getDocsFromServer(query(collection(db,'bookings'),where('uid','==',ownerUid),where('propertyId','==',propertyId)));
    if(window.currentUser?.uid!==ownerUid||auth.currentUser?.uid!==ownerUid)failBookingOperation('unauthorized');
    return snapshot.docs.map(item=>({...item.data(),id:item.id}));
  },
  save:values=>mutatePMS('save',values),
  refresh:refreshAfterBookingMutation
});

window.rbBookingTools=installBookingTools({
 t:(it,en)=>t(it,en),
 getSelected:()=>window.currentSelectedBooking,
 getContext:()=>({...bookingImportContext({userUid:window.currentUser?.uid,authUid:auth.currentUser?.uid,allowed:!!canUseFirestorePMS(),demo:isDemo(),snapshot:window.rbPMSData||{}}),scope:currentBookingsScope()})
});
