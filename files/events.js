// YUNO Events - catering and event management (stage 1: events, staff, attendance, salary).
// Independent of the cafe pages. Data lives under caterers/{business}/...
import {
  db, auth, firebaseConfig, initializeApp, getAuth, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where,
  onSnapshot, serverTimestamp, writeBatch, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  createUserWithEmailAndPassword, sendPasswordResetEmail
} from './fb.js';

export const PRODUCT = 'YUNO Events';          // change this one word to rename the product
const SKILLS = ['cook', 'server', 'helper', 'driver', 'other'];
const FACTOR = { present: 1, half: 0.5, absent: 0, checkedin: 0 };

// ---------- words (English / Malayalam) ----------
const T = {
  signin: ['Sign in', 'ലോഗിൻ'], loginId: ['Phone number or email', 'ഫോൺ നമ്പർ അല്ലെങ്കിൽ ഇമെയിൽ'], password: ['Password', 'പാസ്‌വേഡ്'],
  forgot: ['Forgot password?', 'പാസ്‌വേഡ് മറന്നോ?'], resetSent: ['Reset link sent to your email.', 'റീസെറ്റ് ലിങ്ക് ഇമെയിലിൽ അയച്ചു.'],
  resetNeedEmail: ['Type your email above first. Staff with only a phone number should ask the owner.', 'ആദ്യം ഇമെയിൽ ടൈപ്പ് ചെയ്യുക. ഫോൺ നമ്പർ മാത്രമുള്ളവർ ഉടമയോട് ചോദിക്കുക.'],
  loginBad: ['Wrong phone/email or password.', 'ഫോൺ/ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.'],
  noAccess: ['This login is not linked to a business yet. Ask your owner.', 'ഈ ലോഗിൻ ഒരു ബിസിനസ്സുമായി ബന്ധിപ്പിച്ചിട്ടില്ല. ഉടമയോട് ചോദിക്കുക.'],
  rulesOld: ['Access is blocked. The YUNO admin must publish the latest Firestore rules (firestore.rules) in Firebase, then try again.', 'പ്രവേശനം തടഞ്ഞു. YUNO അഡ്മിൻ ഏറ്റവും പുതിയ Firestore റൂൾസ് Firebase ൽ പബ്ലിഷ് ചെയ്യണം.'],
  switchAcct: ['Sign in with a different account', 'മറ്റൊരു അക്കൗണ്ടിൽ ലോഗിൻ ചെയ്യുക'], backAdmin: ['Back to YUNO admin', 'YUNO അഡ്മിനിലേക്ക്' ],
  signout: ['Sign out', 'ലോഗൗട്ട്'], home: ['Home', 'ഹോം'], events: ['Events', 'പരിപാടികൾ'], staff: ['Staff', 'സ്റ്റാഫ്'], salary: ['Salary', 'ശമ്പളം'],
  more: ['More', 'കൂടുതൽ'], work: ['My work', 'എന്റെ ജോലി'], mypay: ['My pay', 'എന്റെ ശമ്പളം'],
  upcoming: ['Upcoming events', 'വരുന്ന പരിപാടികൾ'], staffCount: ['Active staff', 'സ്റ്റാഫ്'], toPay: ['Salary to pay', 'കൊടുക്കാനുള്ള ശമ്പളം'], attn: ['Needs attention', 'ശ്രദ്ധിക്കുക'],
  allGood: ['All good. Nothing needs you right now.', 'എല്ലാം ശരി. ഇപ്പോൾ ഒന്നും ചെയ്യാനില്ല.'],
  needMore: ['needs {n} more staff', '{n} സ്റ്റാഫ് കൂടി വേണം'], notAccepted: ['{n} staff have not accepted yet', '{n} പേർ ഇതുവരെ സ്വീകരിച്ചിട്ടില്ല'],
  markAtt: ['Mark attendance', 'ഹാജർ രേഖപ്പെടുത്തുക'], newEvent: ['New event', 'പുതിയ പരിപാടി'], editEvent: ['Edit event', 'പരിപാടി തിരുത്തുക'],
  client: ['Client name', 'ക്ലയന്റിന്റെ പേര്'], clientPhone: ['Client phone', 'ക്ലയന്റ് ഫോൺ'], date: ['Date', 'തീയതി'], time: ['Time', 'സമയം'], venue: ['Venue', 'സ്ഥലം'],
  guests: ['Guests', 'അതിഥികൾ'], menu: ['Menu', 'മെനു'], staffNeeded: ['Staff needed', 'വേണ്ട സ്റ്റാഫ്'], status: ['Status', 'സ്ഥിതി'], notes: ['Notes', 'കുറിപ്പ്'],
  supervisor: ['Supervisor', 'സൂപ്പർവൈസർ'], none: ['None', 'ഇല്ല'], save: ['Save', 'സേവ്'], cancel: ['Cancel', 'വേണ്ട'], close: ['Close', 'അടയ്ക്കുക'], back: ['Back', 'പിന്നോട്ട്'],
  enquiry: ['Enquiry', 'അന്വേഷണം'], confirmed: ['Confirmed', 'ഉറപ്പിച്ചു'], done: ['Done', 'കഴിഞ്ഞു'], cancelled: ['Cancelled', 'റദ്ദാക്കി'],
  changed: ['Changed', 'മാറ്റം'], noEvents: ['No events yet.', 'ഇതുവരെ പരിപാടികളില്ല.'], past: ['Past events', 'കഴിഞ്ഞ പരിപാടികൾ'],
  needClientDate: ['Add the client name and date.', 'ക്ലയന്റിന്റെ പേരും തീയതിയും ചേർക്കുക.'], saved: ['Saved', 'സേവ് ചെയ്തു'], failed: ['Could not save. Check internet and try again.', 'സേവ് ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് നോക്കി വീണ്ടും ശ്രമിക്കുക.'],
  assign: ['Assign staff', 'സ്റ്റാഫിനെ ചേർക്കുക'], assigned: ['Assigned staff', 'ചേർത്ത സ്റ്റാഫ്'], noneAssigned: ['No staff assigned yet.', 'സ്റ്റാഫിനെ ചേർത്തിട്ടില്ല.'],
  invited: ['Waiting', 'മറുപടി കാത്ത്'], accepted: ['Accepted', 'സ്വീകരിച്ചു'], rejected: ['Rejected', 'നിരസിച്ചു'],
  alsoOn: ['Also on {x} that day', 'അന്ന് {x} ലും ഉണ്ട്'], sendWa: ['Send on WhatsApp', 'വാട്സാപ്പിൽ അയക്കുക'], sendUpdate: ['Send update', 'മാറ്റം അയക്കുക'],
  attendance: ['Attendance', 'ഹാജർ'], present: ['Present', 'ഹാജർ'], half: ['Half day', 'അര ദിവസം'], absent: ['Absent', 'ഇല്ല'], checkedin: ['Checked in', 'എത്തി'],
  extra: ['Extra pay', 'അധിക തുക'], extraHelp: ['Overtime or bonus for this event, in rupees.', 'ഓവർടൈം/ബോണസ് (രൂപ).'], amount: ['Amount', 'തുക'],
  addStaff: ['Add staff', 'സ്റ്റാഫിനെ ചേർക്കുക'], name: ['Name', 'പേര്'], phone: ['Phone (10 digits)', 'ഫോൺ (10 അക്കം)'], skill: ['Skill', 'ജോലി'],
  cook: ['Cook', 'പാചകം'], server: ['Server', 'വിളമ്പൽ'], helper: ['Helper', 'സഹായി'], driver: ['Driver', 'ഡ്രൈവർ'], other: ['Other', 'മറ്റുള്ളവ'],
  wage: ['Wage per day (₹)', 'ദിവസക്കൂലി (₹)'], role: ['Role', 'റോൾ'], roleStaff: ['Staff', 'സ്റ്റാഫ്'], roleSup: ['Supervisor', 'സൂപ്പർവൈസർ'], roleOwner: ['Owner', 'ഉടമ'],
  email: ['Email (optional)', 'ഇമെയിൽ (വേണമെങ്കിൽ)'], pw: ['Password (8+ letters)', 'പാസ്‌വേഡ് (8+ അക്ഷരം)'],
  createLogin: ['Create login', 'ലോഗിൻ ഉണ്ടാക്കുക'], needName: ['Add a name.', 'പേര് ചേർക്കുക.'], needPhone: ['Add a 10-digit phone number.', '10 അക്ക ഫോൺ നമ്പർ ചേർക്കുക.'],
  shortPw: ['Password needs 8 or more letters.', 'പാസ്‌വേഡിൽ 8 അക്ഷരം വേണം.'], haveLogin: ['This phone/email already has a login.', 'ഈ ഫോൺ/ഇമെയിലിന് ലോഗിൻ ഉണ്ട്.'],
  sendLogin: ['Send login on WhatsApp', 'ലോഗിൻ വാട്സാപ്പിൽ അയക്കുക'], created: ['Login created', 'ലോഗിൻ ഉണ്ടാക്കി'],
  deactivate: ['Remove from team', 'ടീമിൽ നിന്ന് മാറ്റുക'], reactivate: ['Add back', 'തിരികെ ചേർക്കുക'], inactive: ['Removed', 'മാറ്റി'],
  worked: ['worked', 'ജോലി ചെയ്തു'], missed: ['missed', 'വന്നില്ല'], declined: ['declined', 'നിരസിച്ചു'], perDay: ['per day', 'ദിവസം'],
  earned: ['Earned', 'സമ്പാദിച്ചത്'], paid: ['Paid', 'കൊടുത്തത്'], balance: ['Balance to pay', 'കൊടുക്കാനുള്ളത്'], advanceOut: ['Advance given', 'മുൻകൂർ കൊടുത്തത്'],
  addAdvance: ['Give advance', 'മുൻകൂർ കൊടുക്കുക'], addPay: ['Pay salary', 'ശമ്പളം കൊടുക്കുക'], payments: ['Payments', 'കൊടുത്തവ'], advance: ['Advance', 'മുൻകൂർ'], payment: ['Payment', 'ശമ്പളം'],
  noteOpt: ['Note (optional)', 'കുറിപ്പ് (വേണമെങ്കിൽ)'], needAmount: ['Type an amount.', 'തുക ടൈപ്പ് ചെയ്യുക.'], noWork: ['No work yet.', 'ജോലിയൊന്നുമില്ല.'],
  newInvites: ['New work for you', 'നിങ്ങൾക്കുള്ള പുതിയ ജോലി'], accept: ['Accept', 'സ്വീകരിക്കുക'], reject: ['Reject', 'നിരസിക്കുക'], yourWork: ['Your upcoming work', 'വരാനുള്ള ജോലി'],
  checkIn: ['I have arrived', 'ഞാൻ എത്തി'], consent: ['Also share my location with the supervisor (optional)', 'എന്റെ ലൊക്കേഷൻ സൂപ്പർവൈസറുമായി പങ്കിടുക (വേണമെങ്കിൽ)'],
  consentHelp: ['Your location is saved only once, at check-in, and only if you tick this box.', 'ലൊക്കേഷൻ ചെക്ക്-ഇൻ സമയത്ത് ഒരു തവണ മാത്രം, ടിക്ക് ചെയ്താൽ മാത്രം സേവ് ചെയ്യും.'],
  confirmIn: ['Confirm arrival', 'എത്തിയതായി ഉറപ്പിക്കുക'], waitingSup: ['Waiting for supervisor to confirm', 'സൂപ്പർവൈസർ ഉറപ്പിക്കാൻ കാത്തിരിക്കുന്നു'],
  language: ['Language', 'ഭാഷ'], backup: ['Download backup', 'ബാക്കപ്പ് ഡൗൺലോഡ്'], backupHelp: ['Saves all your events, staff, attendance and payments to your phone. Do this once a week.', 'എല്ലാ വിവരങ്ങളും ഫോണിൽ സേവ് ചെയ്യും. ആഴ്ചയിൽ ഒരിക്കൽ ചെയ്യുക.'],
  backupSalary: ['Download salary sheet', 'ശമ്പള ഷീറ്റ് ഡൗൺലോഡ്'], offline: ['Could not load. Check your internet.', 'ലോഡ് ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് നോക്കുക.'],
  waInvite: ['Hello {name}, work at {client} on {date} {time}, {venue}. Guests: {guests}. Open {link} to accept or reject.', 'ഹലോ {name}, {date} {time} ന് {venue} ൽ {client} പരിപാടിയിൽ ജോലി. അതിഥികൾ: {guests}. സ്വീകരിക്കാൻ/നിരസിക്കാൻ {link} തുറക്കുക.'],
  waUpdate: ['UPDATE for {client} ({date}): {text}. Please check {link}', 'മാറ്റം: {client} ({date}): {text}. {link} നോക്കുക'],
  waLogin: ['Your {product} login. Open {link}\nLogin: {id}\nPassword: {pw}', '{product} ലോഗിൻ. {link} തുറക്കുക\nലോഗിൻ: {id}\nപാസ്‌വേഡ്: {pw}'],
  chGuests: ['guests now {v}', 'അതിഥികൾ ഇപ്പോൾ {v}'], chDate: ['date now {v}', 'തീയതി {v}'], chTime: ['time now {v}', 'സമയം {v}'], chVenue: ['venue now {v}', 'സ്ഥലം {v}'], chMenu: ['menu changed', 'മെനു മാറി'],
  today: ['Today', 'ഇന്ന്'], checkedAt: ['arrived', 'എത്തി'], addedBy: ['Added', 'ചേർത്തു'], total: ['Total', 'ആകെ'], reliability: ['Record', 'റെക്കോർഡ്'],
  tapEdit: ['Edit staff', 'സ്റ്റാഫ് തിരുത്തുക'], wagesNote: ['Change affects new events only.', 'മാറ്റം പുതിയ പരിപാടികൾക്ക് മാത്രം.']
};
let lang = 'en';
try { lang = localStorage.getItem('uno.lang') === 'ml' ? 'ml' : 'en'; } catch (e) {}
const t = (k, v) => { let s = (T[k] || [k, k])[lang === 'ml' ? 1 : 0] || T[k][0]; if (v) Object.keys(v).forEach(x => { s = s.split('{' + x + '}').join(v[x]); }); return s; };

// ---------- small helpers ----------
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupee = n => '\u20B9' + Math.round(Number(n) || 0).toLocaleString('en-IN');
let toastT;
function toast(m) { const el = $('#toast'); if (!el) return; el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const fd = s => { try { return new Date(s + 'T00:00:00').toLocaleDateString(lang === 'ml' ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return s; } };
const ph10 = v => String(v || '').replace(/\D/g, '').slice(-10);
export function loginEmail(v) {
  v = String(v || '').trim().toLowerCase();
  if (v.indexOf('@') > 0) return v;
  const d = ph10(v);
  return d.length === 10 ? d + '@staff.unoevents.app' : '';
}
const waLink = (phone, msg) => 'https://wa.me/91' + ph10(phone) + '?text=' + encodeURIComponent(msg);
const val = (f, n) => (f.elements[n] ? String(f.elements[n].value) : '');
const link = () => location.origin + '/events.html';

let helperAuth = null;
const maker = () => helperAuth || (helperAuth = getAuth(initializeApp(firebaseConfig, 'uno-maker')));

// ---------- state ----------
let hintName = '', hintBiz = '';
try { const q = new URLSearchParams(location.search); hintName = (q.get('n') || '').slice(0, 60); const bb = (q.get('b') || '').toLowerCase(); hintBiz = /^[a-z0-9][a-z0-9-]{1,39}$/.test(bb) ? bb : ''; } catch (x) {}
const S = { phase: 'auth', user: null, me: null, bizName: '', members: [], events: [], att: [], pays: [], tab: 'home', detail: null, err: '', busy: false };
let subs = [];
const stop = () => { subs.forEach(u => { try { u(); } catch (e) {} }); subs = []; };
const base = () => ['caterers', S.me.biz];
const colRef = n => collection(db, ...base(), n);
const isOwner = () => S.me && S.me.role === 'owner';
const isSup = () => S.me && S.me.role === 'supervisor';
const member = uid => S.members.find(m => m.id === uid) || { id: uid, name: '?', skill: 'other', wage: 0 };
const evOf = id => S.events.find(e => e.id === id);
const attId = (e, u) => e + '_' + u;
const attOf = (e, u) => S.att.find(a => a.id === attId(e, u));
const amt = a => (a.status in FACTOR && a.status !== 'checkedin') ? Math.round((a.wage || 0) * FACTOR[a.status]) + (Number(a.extra) || 0) : 0;
const finalised = a => a && a.status !== 'checkedin';
function money(uid) {
  const mine = S.att.filter(a => a.uid === uid), earned = mine.reduce((s, a) => s + amt(a), 0);
  const adv = S.pays.filter(p => p.uid === uid && p.type === 'advance').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pay = S.pays.filter(p => p.uid === uid && p.type === 'payment').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  return { earned, advance: adv, payment: pay, paid: adv + pay, balance: earned - adv - pay };
}
function record(uid) {
  return {
    worked: S.att.filter(a => a.uid === uid && (a.status === 'present' || a.status === 'half')).length,
    missed: S.att.filter(a => a.uid === uid && a.status === 'absent').length,
    declined: S.events.filter(e => e.assigned && e.assigned[uid] === 'rejected').length
  };
}
const byDate = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));
const live = e => e.status === 'enquiry' || e.status === 'confirmed';
const counts = e => { const v = Object.values(e.assigned || {}); return { total: v.length, accepted: v.filter(x => x === 'accepted').length }; };

// ---------- loading ----------
function snapList(ref, key, map) {
  subs.push(onSnapshot(ref, snap => { S[key] = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); if (map) S[key].sort(map); render(); },
    () => { toast(t('offline')); }));
}
function startSubs() {
  stop();
  const uid = S.user.uid;
  subs.push(onSnapshot(doc(db, ...base()), s => { S.bizName = s.exists() ? (s.data().name || '') : ''; render(); }, () => {}));
  if (isOwner()) {
    snapList(colRef('members'), 'members');
    snapList(colRef('events'), 'events');
    snapList(colRef('attendance'), 'att');
    snapList(colRef('payments'), 'pays', (a, b) => String(b.date).localeCompare(String(a.date)));
  } else if (isSup()) {
    snapList(colRef('members'), 'members');
    snapList(query(colRef('events'), where('supervisorUid', '==', uid)), 'events');
    snapList(query(colRef('attendance'), where('supervisorUid', '==', uid)), 'att');
  } else {
    S.members = [Object.assign({ id: uid }, S.me)];
    snapList(query(colRef('events'), where('staffIds', 'array-contains', uid)), 'events');
    snapList(query(colRef('attendance'), where('uid', '==', uid)), 'att');
    snapList(query(colRef('payments'), where('uid', '==', uid)), 'pays', (a, b) => String(b.date).localeCompare(String(a.date)));
  }
}
async function enter(u) {
  S.user = u; S.phase = 'loading'; render();
  try {
    const ix = await getDoc(doc(db, 'memberIndex', u.uid));
    if (!ix.exists()) {
      // The YUNO admin can open any business from the admin page without the owner's password.
      if (hintBiz) {
        let bs = null; try { bs = await getDoc(doc(db, 'caterers', hintBiz)); } catch (x) { bs = null; }
        if (bs && bs.exists()) { S.me = { biz: hintBiz, role: 'owner', name: 'YUNO Admin', admin: true }; S.tab = 'home'; S.detail = null; closeSheet(); S.phase = 'app'; startSubs(); render(); return; }
      }
      S.phase = 'noaccess'; render(); return;
    }
    const { biz } = ix.data();
    const m = await getDoc(doc(db, 'caterers', biz, 'members', u.uid));
    if (!m.exists() || m.data().active === false) { S.phase = 'noaccess'; render(); return; }
    S.me = Object.assign({ biz }, m.data());
    S.tab = isOwner() ? 'home' : isSup() ? 'events' : 'work'; S.detail = null; closeSheet();
    S.phase = 'app'; startSubs(); render();
  } catch (e) { S.phase = e && e.code === 'permission-denied' ? 'rules' : 'offline'; render(); }
}
onAuthStateChanged(auth, u => { if (!u) { stop(); S.user = null; S.me = null; S.phase = 'login'; render(); } else enter(u); });

// ---------- screens ----------
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 14.5h12v3.8a5.7 5.7 0 0 1-5.7 5.7h-.6A5.7 5.7 0 0 1 9 18.3z" fill="#fff"/><path d="M21 15.8h1.4a2.6 2.6 0 0 1 0 5.2H21" fill="none" stroke="#fff" stroke-width="2"/><path d="M12.6 10.9a3.4 3.4 0 0 1 4.8 0M10.4 8.4a6.6 6.6 0 0 1 9.2 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
function top() {
  return '<header class="topbar"><div class="in"><span class="brand">' + LOGO + 'YUNO<span class="brand-sub">' + esc(PRODUCT.replace(/^YUNO\s*/, '')) + '</span></span>' +
    '<span class="lang" role="group" aria-label="' + esc(t('language')) + '"><button data-act="lang" data-v="en" aria-pressed="' + (lang === 'en') + '">EN</button><button data-act="lang" data-v="ml" aria-pressed="' + (lang === 'ml') + '">മല</button></span></div></header>';
}
function loginView() {
  return top() + '<div class="login"><p class="kicker">' + esc(PRODUCT) + '</p><h1>' + esc(hintName || t('signin')) + '</h1><p class="kicker">' + esc(hintName ? t('signin') : '') + '</p><div class="card"><form id="login" novalidate><label class="field"><span>' + esc(t('loginId')) + '</span><input class="input" name="loginid" autocomplete="username" inputmode="email" autocapitalize="off" required></label>' +
    '<label class="field"><span>' + esc(t('password')) + '</span><input class="input" type="password" name="pw" autocomplete="current-password" required></label>' +
    (S.err ? '<p class="err" role="alert">' + esc(S.err) + '</p>' : '') +
    '<button class="btn accent" type="submit"' + (S.busy ? ' disabled' : '') + '>' + esc(t('signin')) + '</button></form>' +
    '<p class="note"><button class="link" data-act="forgot" type="button">' + esc(t('forgot')) + '</button></p></div></div>';
}
function tabsFor() {
  if (isOwner()) return [['home', 'home'], ['events', 'events'], ['staff', 'staff'], ['salary', 'salary'], ['more', 'more']];
  if (isSup()) return [['events', 'events'], ['more', 'more']];
  return [['work', 'work'], ['pay', 'mypay'], ['more', 'more']];
}
function shell(body) {
  const tabs = tabsFor();
  return top() + '<div class="wrap">' + body + '</div><nav class="tabs" aria-label="Main">' + tabs.map(x => '<button data-act="tab" data-v="' + x[0] + '"' + (S.tab === x[0] && !S.detail ? ' aria-current="page"' : '') + '>' + esc(t(x[1])) + '</button>').join('') + '</nav>';
}
function render() {
  const app = $('#app'); if (!app) return;
  document.documentElement.lang = lang;
  if (S.phase === 'auth' || S.phase === 'loading') { app.innerHTML = '<p class="loading">…</p>'; return; }
  if (S.phase === 'login') { app.innerHTML = loginView(); return; }
  if (S.phase === 'noaccess') { app.innerHTML = top() + '<div class="wrap"><div class="card"><h2>' + esc(t('noAccess')) + '</h2><p class="note" style="margin-bottom:14px">' + esc(S.user && S.user.email ? S.user.email : '') + '</p><button class="btn accent" data-act="signout">' + esc(t('switchAcct')) + '</button></div></div>'; return; }
  if (S.phase === 'rules') { app.innerHTML = top() + '<div class="wrap"><h2>' + esc(t('rulesOld')) + '</h2><p><button class="btn ghost small" data-act="signout">' + esc(t('signout')) + '</button></p></div>'; return; }
  if (S.phase === 'offline') { app.innerHTML = top() + '<div class="wrap"><h2>' + esc(t('offline')) + '</h2><p><button class="btn ghost small" data-act="signout">' + esc(t('signout')) + '</button></p></div>'; return; }
  let body = '';
  if (S.detail) body = detailView(S.detail);
  else if (S.tab === 'home') body = homeView();
  else if (S.tab === 'events') body = eventsView();
  else if (S.tab === 'staff') body = staffView();
  else if (S.tab === 'salary') body = salaryView();
  else if (S.tab === 'work') body = workView();
  else if (S.tab === 'pay') body = payView();
  else body = moreView();
  app.innerHTML = shell(body);
}
const statusTag = s => '<span class="tag ' + (s === 'confirmed' ? 'ok' : s === 'cancelled' ? 'bad' : 'mute') + '">' + esc(t(s)) + '</span>';
function eventRow(e) {
  const c = counts(e), dt = new Date(e.date + 'T00:00:00'), mo = isNaN(dt) ? '' : dt.toLocaleDateString(lang === 'ml' ? 'ml-IN' : 'en-IN', { month: 'short' });
  return '<li><button class="item ev" data-act="open" data-id="' + esc(e.id) + '"><span class="dateblock"><b>' + (isNaN(dt) ? '' : dt.getDate()) + '</b><i>' + esc(mo) + '</i></span><span class="evbody"><span class="t">' + esc(e.client) + statusTag(e.status) + (e.changes && e.changes.length && live(e) ? '<span class="tag warn">' + esc(t('changed')) + '</span>' : '') + '</span>' +
    '<span class="s">' + (e.time ? esc(e.time) + ' · ' : '') + (e.venue ? esc(e.venue) : '') + '</span>' +
    '<span class="s">' + esc(t('guests')) + ' ' + (Number(e.guests) || 0) + ' · ' + esc(t('staff')) + ' ' + c.accepted + '/' + (Number(e.staffNeeded) || 0) + '</span></span></button></li>';
}
function attention() {
  const out = [], td = today(), wk = addDays(td, 7);
  S.events.filter(e => live(e) && e.date <= wk && e.date >= td).sort(byDate).forEach(e => {
    const c = counts(e), need = Number(e.staffNeeded) || 0;
    if (c.total < need) out.push([e.id, e.client, t('needMore', { n: need - c.total })]);
    else if (c.accepted < need) out.push([e.id, e.client, t('notAccepted', { n: need - c.accepted })]);
  });
  S.events.filter(e => e.status === 'confirmed' && e.date < td && e.staffIds && e.staffIds.length).sort(byDate).forEach(e => {
    if (e.staffIds.some(u => !finalised(attOf(e.id, u)))) out.push([e.id, e.client, t('markAtt')]);
  });
  return out;
}
function homeView() {
  const td = today(), up = S.events.filter(e => live(e) && e.date >= td).sort(byDate);
  const toPay = S.members.filter(m => m.role !== 'owner').reduce((s, m) => s + Math.max(0, money(m.id).balance), 0);
  const at = attention();
  return '<h1>' + esc(S.bizName || PRODUCT) + '</h1><p class="kicker">' + esc(fd(td)) + '</p><hr class="rule">' +
    '<div class="stats"><div class="stat"><b>' + up.length + '</b><span>' + esc(t('upcoming')) + '</span></div><div class="stat"><b>' + S.members.filter(m => m.active !== false && m.role !== 'owner').length + '</b><span>' + esc(t('staffCount')) + '</span></div>' +
    '<div class="stat"><b class="money">' + rupee(toPay) + '</b><span>' + esc(t('toPay')) + '</span></div><div class="stat"><b>' + at.length + '</b><span>' + esc(t('attn')) + '</span></div></div>' +
    '<hr class="rule"><button class="btn accent" data-act="new-event">+ ' + esc(t('newEvent')) + '</button><hr class="rule"><h2>' + esc(t('attn')) + '</h2>' +
    (at.length ? at.map(a => '<div class="attn"><button class="link" data-act="open" data-id="' + esc(a[0]) + '"><b>' + esc(a[1]) + '</b> – ' + esc(a[2]) + '</button></div>').join('') : '<p class="empty">' + esc(t('allGood')) + '</p>') +
    (up.length ? '<hr class="rule"><h2>' + esc(t('upcoming')) + '</h2><ul class="list">' + up.slice(0, 4).map(eventRow).join('') + '</ul>' : '');
}
function eventsView() {
  const td = today(), all = S.events.slice(), up = all.filter(e => live(e) && e.date >= td).sort(byDate), past = all.filter(e => !(live(e) && e.date >= td)).sort((a, b) => byDate(b, a));
  return '<h1>' + esc(t('events')) + '</h1>' + (isOwner() ? '<p><button class="btn accent" data-act="new-event">+ ' + esc(t('newEvent')) + '</button></p>' : '') +
    (all.length ? '' : '<p class="empty">' + esc(t('noEvents')) + '</p>') +
    (up.length ? '<ul class="list">' + up.map(eventRow).join('') + '</ul>' : '') +
    (past.length ? '<hr class="rule"><h2>' + esc(t('past')) + '</h2><ul class="list">' + past.map(eventRow).join('') + '</ul>' : '');
}
function detailView(id) {
  const e = evOf(id); if (!e) return '<p class="empty">…</p>';
  const rows = Object.keys(e.assigned || {}).map(uid => ({ m: member(uid), st: e.assigned[uid], a: attOf(e.id, uid) }));
  const canMark = isOwner() || (isSup() && e.supervisorUid === S.user.uid);
  const supName = e.supervisorUid ? member(e.supervisorUid).name : t('none');
  return '<p class="back"><button class="link" data-act="back">← ' + esc(t('back')) + '</button></p><h1>' + esc(e.client) + '</h1><p class="kicker">' + esc(fd(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + ' ' + statusTag(e.status) + '</p>' +
    (e.changes && e.changes.length && live(e) ? '<div class="warnbox"><b>' + esc(t('changed')) + ':</b> ' + esc(e.changes[e.changes.length - 1].text) + '</div>' : '') +
    '<hr class="rule"><p>' + (e.venue ? esc(e.venue) + '<br>' : '') + esc(t('guests')) + ': <b>' + (Number(e.guests) || 0) + '</b> · ' + esc(t('staffNeeded')) + ': <b>' + (Number(e.staffNeeded) || 0) + '</b><br>' + esc(t('supervisor')) + ': ' + esc(supName) + '</p>' +
    (e.menu ? '<p class="note" style="white-space:pre-wrap">' + esc(e.menu) + '</p>' : '') + (e.notes ? '<p class="note" style="white-space:pre-wrap">' + esc(e.notes) + '</p>' : '') +
    (isOwner() ? '<div class="row"><button class="btn ghost" data-act="edit-event" data-id="' + esc(e.id) + '">' + esc(t('editEvent')) + '</button><button class="btn accent" data-act="assign" data-id="' + esc(e.id) + '">' + esc(t('assign')) + '</button></div>' : '') +
    '<hr class="rule"><h2>' + esc(t('assigned')) + '</h2>' + (rows.length ? '<ul class="list">' + rows.map(r => staffRow(e, r, canMark)).join('') + '</ul>' : '<p class="empty">' + esc(t('noneAssigned')) + '</p>');
}
function staffRow(e, r, canMark) {
  const a = r.a, uid = r.m.id, ch = e.changes && e.changes.length ? e.changes[e.changes.length - 1].text : '';
  const stCls = r.st === 'accepted' ? 'ok' : r.st === 'rejected' ? 'bad' : 'warn';
  let h = '<li class="stafrow"><span class="nm">' + esc(r.m.name) + '<span class="tag ' + stCls + '">' + esc(t(r.st)) + '</span></span><span class="s note">' + esc(t(r.m.skill || 'other')) + (a && a.status === 'checkedin' ? ' · ' + esc(t('checkedin')) : '') + (a && a.loc ? ' · 📍' : '') + '</span>';
  if (canMark) {
    h += '<div class="chips" style="margin:10px 0 4px">' + ['present', 'half', 'absent'].map(s => '<button class="chip" data-act="mark" data-id="' + esc(e.id) + '" data-uid="' + esc(uid) + '" data-v="' + s + '" aria-pressed="' + (!!a && a.status === s) + '">' + esc(t(s)) + '</button>').join('') +
      (finalised(a) && isOwner() ? '<button class="chip" data-act="extra" data-id="' + esc(e.id) + '" data-uid="' + esc(uid) + '">' + esc(t('extra')) + (a.extra ? ': ' + rupee(a.extra) : '') + '</button>' : '') + '</div>';
    if (finalised(a)) h += '<span class="s money">' + esc(t('amount')) + ': ' + rupee(amt(a)) + '</span>';
  }
  if (isOwner() && r.m.phone) {
    h += '<div style="margin-top:6px"><a class="link" target="_blank" rel="noopener" href="' + esc(waLink(r.m.phone, t('waInvite', { name: r.m.name, client: e.client, date: fd(e.date), time: e.time || '', venue: e.venue || '', guests: e.guests || 0, link: link() }))) + '">' + esc(t('sendWa')) + '</a>' +
      (ch ? ' · <a class="link" target="_blank" rel="noopener" href="' + esc(waLink(r.m.phone, t('waUpdate', { client: e.client, date: fd(e.date), text: ch, link: link() }))) + '">' + esc(t('sendUpdate')) + '</a>' : '') + '</div>';
  }
  return h + '</li>';
}
function staffView() {
  const list = S.members.filter(m => m.role !== 'owner').sort((a, b) => (b.active !== false) - (a.active !== false) || String(a.name).localeCompare(String(b.name)));
  return '<h1>' + esc(t('staff')) + '</h1><p><button class="btn accent" data-act="new-staff">+ ' + esc(t('addStaff')) + '</button></p>' +
    (list.length ? '<ul class="list">' + list.map(m => { const r = record(m.id); return '<li><button class="item" data-act="edit-staff" data-id="' + esc(m.id) + '"><span class="t">' + esc(m.name) + (m.role === 'supervisor' ? '<span class="tag mute">' + esc(t('roleSup')) + '</span>' : '') + (m.active === false ? '<span class="tag bad">' + esc(t('inactive')) + '</span>' : '') + '</span>' +
      '<span class="s">' + esc(t(m.skill || 'other')) + ' · ' + rupee(m.wage) + ' ' + esc(t('perDay')) + ' · ' + esc(m.phone || '') + '</span><span class="s">' + r.worked + ' ' + esc(t('worked')) + ' · ' + r.missed + ' ' + esc(t('missed')) + ' · ' + r.declined + ' ' + esc(t('declined')) + '</span></button></li>'; }).join('') + '</ul>' : '');
}
function salaryView() {
  const list = S.members.filter(m => m.role !== 'owner' && m.active !== false).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return '<h1>' + esc(t('salary')) + '</h1>' + (list.length ? '<ul class="list">' + list.map(m => { const k = money(m.id); return '<li><button class="item" data-act="salary" data-id="' + esc(m.id) + '"><span class="t">' + esc(m.name) + '</span><span class="s money">' + esc(t('earned')) + ' ' + rupee(k.earned) + ' · ' + esc(t('paid')) + ' ' + rupee(k.paid) + '</span><span class="s money"><b>' + esc(k.balance < 0 ? t('advanceOut') : t('balance')) + ': ' + rupee(Math.abs(k.balance)) + '</b></span></button></li>'; }).join('') + '</ul>' : '<p class="empty">' + esc(t('noWork')) + '</p>');
}
function workView() {
  const uid = S.user.uid, td = today();
  const mine = S.events.filter(e => e.assigned && e.assigned[uid] && live(e) && e.date >= addDays(td, -1)).sort(byDate);
  const inv = mine.filter(e => e.assigned[uid] === 'invited'), acc = mine.filter(e => e.assigned[uid] === 'accepted');
  return '<h1>' + esc(S.me.name) + '</h1><hr class="rule">' +
    (inv.length ? '<h2>' + esc(t('newInvites')) + '</h2>' + inv.map(e => '<div class="card"><span class="nm">' + esc(e.client) + '</span><span class="s note">' + esc(fd(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + (e.venue ? ' · ' + esc(e.venue) : '') + '</span><div class="row" style="margin-top:10px"><button class="btn accent" data-act="respond" data-id="' + esc(e.id) + '" data-v="accepted">' + esc(t('accept')) + '</button><button class="btn ghost" data-act="respond" data-id="' + esc(e.id) + '" data-v="rejected">' + esc(t('reject')) + '</button></div></div>').join('') + '<hr class="rule">' : '') +
    '<h2>' + esc(t('yourWork')) + '</h2>' + (acc.length ? acc.map(e => {
      const a = attOf(e.id, uid), ch = e.changes && e.changes.length ? e.changes[e.changes.length - 1].text : '';
      return '<div class="card"><span class="nm">' + esc(e.client) + '</span><span class="s note">' + esc(fd(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + (e.venue ? ' · ' + esc(e.venue) : '') + '</span>' +
        (ch ? '<div class="warnbox"><b>' + esc(t('changed')) + ':</b> ' + esc(ch) + '</div>' : '') +
        (a ? '<p class="note">' + esc(t(a.status === 'checkedin' ? 'waitingSup' : a.status)) + '</p>' : (e.date === td ? '<button class="btn accent" data-act="checkin" data-id="' + esc(e.id) + '">' + esc(t('checkIn')) + '</button>' : '')) + '</div>';
    }).join('') : '<p class="empty">' + esc(t('noWork')) + '</p>');
}
function payView() {
  const uid = S.user.uid, k = money(uid), mine = S.att.filter(a => finalised(a)).sort((a, b) => String(b.day).localeCompare(String(a.day)));
  return '<h1>' + esc(t('mypay')) + '</h1><div class="stats"><div class="stat"><b class="money">' + rupee(k.earned) + '</b><span>' + esc(t('earned')) + '</span></div><div class="stat"><b class="money">' + rupee(k.paid) + '</b><span>' + esc(t('paid')) + '</span></div></div>' +
    '<p style="margin:18px 0"><span class="note">' + esc(k.balance < 0 ? t('advanceOut') : t('balance')) + '</span><br><b class="money" style="font:700 38px var(--font);letter-spacing:-.04em">' + rupee(Math.abs(k.balance)) + '</b></p><hr class="rule">' +
    (mine.length ? '<ul class="list">' + mine.map(a => '<li class="sel"><label style="flex:1">' + esc((evOf(a.eventId) || { client: '' }).client) + '<br><span class="note">' + esc(fd(a.day)) + ' · ' + esc(t(a.status)) + '</span></label><b class="money">' + rupee(amt(a)) + '</b></li>').join('') + '</ul>' : '<p class="empty">' + esc(t('noWork')) + '</p>') +
    (S.pays.length ? '<hr class="rule"><h2>' + esc(t('payments')) + '</h2><ul class="list">' + S.pays.map(p => '<li class="sel"><label style="flex:1">' + esc(t(p.type)) + '<br><span class="note">' + esc(fd(p.date)) + (p.note ? ' · ' + esc(p.note) : '') + '</span></label><b class="money">' + rupee(p.amount) + '</b></li>').join('') + '</ul>' : '');
}
function moreView() {
  return '<h1>' + esc(t('more')) + '</h1><p class="kicker">' + esc(S.me.name) + ' · ' + esc(t(S.me.role === 'owner' ? 'roleOwner' : S.me.role === 'supervisor' ? 'roleSup' : 'roleStaff')) + '</p><hr class="rule">' +
    '<h3>' + esc(t('language')) + '</h3><div class="chips" style="margin-top:8px"><button class="chip" data-act="lang" data-v="en" aria-pressed="' + (lang === 'en') + '">English</button><button class="chip" data-act="lang" data-v="ml" aria-pressed="' + (lang === 'ml') + '">മലയാളം</button></div>' +
    (isOwner() ? '<hr class="rule"><p class="note">' + esc(t('backupHelp')) + '</p><div class="row"><button class="btn ghost" data-act="backup">' + esc(t('backup')) + '</button><button class="btn ghost" data-act="backup-csv">' + esc(t('backupSalary')) + '</button></div>' : '') +
    '<hr class="rule">' + (S.me.admin ? '<p><a class="btn accent" href="/admin">' + esc(t('backAdmin')) + '</a></p>' : '') + '<button class="btn ghost" data-act="signout">' + esc(t('signout')) + '</button>';
}

// ---------- sheets (pop-up forms) ----------
function sheet(html) { const s = $('#sheet'); s.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>'; s.hidden = false; const i = s.querySelector('input,select,textarea'); if (i && !('ontouchstart' in window)) { try { i.focus(); } catch (e) {} } }
function closeSheet() { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }
const fld = (label, inner) => '<label class="field"><span>' + esc(label) + '</span>' + inner + '</label>';
const inp = (name, v, extra) => '<input class="input" name="' + name + '" value="' + esc(v == null ? '' : v) + '" ' + (extra || '') + '>';
const errP = () => '<p class="err" role="alert" hidden></p>';
const showErr = (f, m) => { const p = f.querySelector('.err'); if (p) { p.textContent = m; p.hidden = !m; } };
const actions = label => '<div class="row"><button class="btn ghost" type="button" data-act="close-sheet">' + esc(t('cancel')) + '</button><button class="btn accent" type="submit">' + esc(label || t('save')) + '</button></div>';

function eventSheet(id) {
  const e = id ? evOf(id) : null, v = e || { status: 'enquiry', guests: '', staffNeeded: '' };
  const sups = S.members.filter(m => m.role === 'supervisor' && m.active !== false);
  sheet('<h2>' + esc(t(e ? 'editEvent' : 'newEvent')) + '</h2><form id="ev-form" data-id="' + esc(id || '') + '" novalidate>' +
    fld(t('client'), inp('client', v.client, 'required maxlength="80"')) + fld(t('clientPhone'), inp('clientPhone', v.clientPhone, 'type="tel" inputmode="tel" maxlength="15"')) +
    '<div class="row">' + fld(t('date'), inp('date', v.date, 'type="date" required')) + fld(t('time'), inp('time', v.time, 'type="time"')) + '</div>' +
    fld(t('venue'), inp('venue', v.venue, 'maxlength="120"')) +
    '<div class="row">' + fld(t('guests'), inp('guests', v.guests, 'type="number" min="0" inputmode="numeric"')) + fld(t('staffNeeded'), inp('staffNeeded', v.staffNeeded, 'type="number" min="0" inputmode="numeric"')) + '</div>' +
    fld(t('menu'), '<textarea class="input" name="menu" maxlength="1500">' + esc(v.menu || '') + '</textarea>') +
    fld(t('status'), '<select class="input" name="status">' + ['enquiry', 'confirmed', 'done', 'cancelled'].map(s => '<option value="' + s + '"' + (v.status === s ? ' selected' : '') + '>' + esc(t(s)) + '</option>').join('') + '</select>') +
    fld(t('supervisor'), '<select class="input" name="supervisorUid"><option value="">' + esc(t('none')) + '</option>' + sups.map(m => '<option value="' + esc(m.id) + '"' + (v.supervisorUid === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select>') +
    fld(t('notes'), '<textarea class="input" name="notes" maxlength="800">' + esc(v.notes || '') + '</textarea>') + errP() + actions() + '</form>');
}
async function saveEvent(f) {
  const id = f.dataset.id, old = id ? evOf(id) : null;
  const d = { client: val(f, 'client').trim(), clientPhone: ph10(val(f, 'clientPhone')), date: val(f, 'date'), time: val(f, 'time'), venue: val(f, 'venue').trim(),
    guests: Math.max(0, parseInt(val(f, 'guests'), 10) || 0), menu: val(f, 'menu').trim(), staffNeeded: Math.max(0, parseInt(val(f, 'staffNeeded'), 10) || 0),
    status: val(f, 'status'), supervisorUid: val(f, 'supervisorUid'), notes: val(f, 'notes').trim(), updatedAt: serverTimestamp() };
  if (!d.client || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) { showErr(f, t('needClientDate')); return; }
  try {
    if (old) {
      const ch = [];
      if (old.guests !== d.guests) ch.push(t('chGuests', { v: d.guests }));
      if (old.date !== d.date) ch.push(t('chDate', { v: fd(d.date) }));
      if ((old.time || '') !== d.time) ch.push(t('chTime', { v: d.time || '-' }));
      if ((old.venue || '') !== d.venue) ch.push(t('chVenue', { v: d.venue || '-' }));
      if ((old.menu || '') !== d.menu) ch.push(t('chMenu'));
      if (ch.length && old.staffIds && old.staffIds.length) d.changes = (old.changes || []).concat([{ at: Date.now(), text: ch.join('; ') }]).slice(-10);
      const b = writeBatch(db);
      b.update(doc(db, ...base(), 'events', id), d);
      if ((old.supervisorUid || '') !== d.supervisorUid) S.att.filter(a => a.eventId === id).forEach(a => b.update(doc(db, ...base(), 'attendance', a.id), { supervisorUid: d.supervisorUid }));
      await b.commit();
    } else {
      d.assigned = {}; d.staffIds = []; d.changes = []; d.createdAt = serverTimestamp();
      const r = await addDoc(colRef('events'), d); S.detail = r.id; S.tab = 'events';
    }
    closeSheet(); toast(t('saved')); render();
  } catch (e) { showErr(f, t('failed')); }
}
function conflicts(e, uid) {
  return S.events.filter(x => x.id !== e.id && x.date === e.date && x.status !== 'cancelled' && x.assigned && x.assigned[uid] && x.assigned[uid] !== 'rejected');
}
function assignSheet(id) {
  const e = evOf(id), cur = e.assigned || {};
  const list = S.members.filter(m => m.role !== 'owner' && (m.active !== false || cur[m.id])).sort((a, b) => SKILLS.indexOf(a.skill || 'other') - SKILLS.indexOf(b.skill || 'other') || String(a.name).localeCompare(String(b.name)));
  sheet('<h2>' + esc(t('assign')) + '</h2><p class="note">' + esc(e.client) + ' · ' + esc(fd(e.date)) + ' · ' + esc(t('staffNeeded')) + ' ' + (Number(e.staffNeeded) || 0) + '</p><form id="assign-form" data-id="' + esc(id) + '">' +
    (list.length ? list.map(m => { const c = conflicts(e, m.id), r = record(m.id);
      return '<div class="sel"><input type="checkbox" name="u" id="u-' + esc(m.id) + '" value="' + esc(m.id) + '"' + (cur[m.id] ? ' checked' : '') + '><label for="u-' + esc(m.id) + '">' + esc(m.name) + ' <span class="note">· ' + esc(t(m.skill || 'other')) + ' · ' + r.worked + ' ' + esc(t('worked')) + ', ' + r.missed + ' ' + esc(t('missed')) + '</span>' +
        (c.length ? '<br><span style="color:var(--butter-text);font-size:14px;font-weight:600">⚠ ' + esc(t('alsoOn', { x: c[0].client })) + '</span>' : '') + '</label></div>'; }).join('') : '<p class="empty">' + esc(t('staff')) + '?</p>') +
    errP() + actions() + '</form>');
}
async function saveAssign(f) {
  const id = f.dataset.id, e = evOf(id), old = e.assigned || {}, chosen = [...f.querySelectorAll('input[name=u]:checked')].map(x => x.value), assigned = {};
  chosen.forEach(u => { assigned[u] = old[u] || 'invited'; });
  try { await updateDoc(doc(db, ...base(), 'events', id), { assigned, staffIds: chosen, updatedAt: serverTimestamp() }); closeSheet(); toast(t('saved')); } catch (err) { showErr(f, t('failed')); }
}
function staffSheet(id) {
  const m = id ? member(id) : { role: 'staff', skill: 'helper', wage: '' };
  sheet('<h2>' + esc(t(id ? 'tapEdit' : 'addStaff')) + '</h2><form id="staff-form" data-id="' + esc(id || '') + '" novalidate>' +
    fld(t('name'), inp('name', m.name, 'maxlength="60" required')) + fld(t('phone'), inp('phone', m.phone, 'type="tel" inputmode="numeric" maxlength="15" required' + (id ? ' readonly' : ''))) +
    fld(t('skill'), '<select class="input" name="skill">' + SKILLS.map(s => '<option value="' + s + '"' + (m.skill === s ? ' selected' : '') + '>' + esc(t(s)) + '</option>').join('') + '</select>') +
    fld(t('wage'), inp('wage', m.wage, 'type="number" min="0" inputmode="numeric"')) + (id ? '<p class="note">' + esc(t('wagesNote')) + '</p>' : '') +
    (id ? '' : fld(t('role'), '<select class="input" name="role"><option value="staff">' + esc(t('roleStaff')) + '</option><option value="supervisor">' + esc(t('roleSup')) + '</option></select>') +
      fld(t('email'), inp('email', '', 'type="email" autocapitalize="off"')) + fld(t('pw'), inp('pw', '', 'type="text" autocapitalize="off" autocomplete="off"'))) +
    errP() + actions(id ? t('save') : t('createLogin')) + '</form>' +
    (id ? '<hr class="rule"><button class="btn ghost" data-act="toggle-active" data-id="' + esc(id) + '">' + esc(t(m.active === false ? 'reactivate' : 'deactivate')) + '</button>' : ''));
}
async function saveStaff(f) {
  const id = f.dataset.id, name = val(f, 'name').trim(), skill = val(f, 'skill'), wage = Math.max(0, parseInt(val(f, 'wage'), 10) || 0);
  if (!name) { showErr(f, t('needName')); return; }
  if (id) { try { await updateDoc(doc(db, ...base(), 'members', id), { name, skill, wage }); closeSheet(); toast(t('saved')); } catch (e) { showErr(f, t('failed')); } return; }
  const phone = ph10(val(f, 'phone')), email = val(f, 'email').trim().toLowerCase(), pw = val(f, 'pw'), role = val(f, 'role') === 'supervisor' ? 'supervisor' : 'staff';
  if (phone.length !== 10) { showErr(f, t('needPhone')); return; }
  if (pw.length < 8) { showErr(f, t('shortPw')); return; }
  const loginId = email || phone + '@staff.unoevents.app', shown = email || phone;
  const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
  try {
    const helper = maker(), cred = await createUserWithEmailAndPassword(helper, loginId, pw), uid = cred.user.uid;
    await signOut(helper);
    const b = writeBatch(db);
    b.set(doc(db, ...base(), 'members', uid), { name, phone, role, skill, wage, email, active: true, createdAt: serverTimestamp() });
    b.set(doc(db, 'memberIndex', uid), { biz: S.me.biz, role });
    await b.commit();
    sheet('<h2>' + esc(t('created')) + '</h2><p><b>' + esc(name) + '</b><br>' + esc(shown) + '</p><p><a class="btn accent" target="_blank" rel="noopener" href="' + esc(waLink(phone, t('waLogin', { product: PRODUCT, link: link(), id: shown, pw }))) + '">' + esc(t('sendLogin')) + '</a></p><p><button class="btn ghost" data-act="close-sheet">' + esc(t('close')) + '</button></p>');
  } catch (e) { btn.disabled = false; showErr(f, e && e.code === 'auth/email-already-in-use' ? t('haveLogin') : t('failed')); }
}
function salarySheet(uid) {
  const m = member(uid), k = money(uid), mine = S.att.filter(a => a.uid === uid && finalised(a)).sort((a, b) => String(b.day).localeCompare(String(a.day))), pays = S.pays.filter(p => p.uid === uid);
  sheet('<h2>' + esc(m.name) + '</h2><div class="stats"><div class="stat"><b class="money">' + rupee(k.earned) + '</b><span>' + esc(t('earned')) + '</span></div><div class="stat"><b class="money">' + rupee(k.paid) + '</b><span>' + esc(t('paid')) + '</span></div></div>' +
    '<p style="margin:14px 0"><span class="note">' + esc(k.balance < 0 ? t('advanceOut') : t('balance')) + '</span><br><b class="money" style="font:700 34px var(--font);letter-spacing:-.04em">' + rupee(Math.abs(k.balance)) + '</b></p>' +
    '<div class="row"><button class="btn ghost" data-act="pay-open" data-uid="' + esc(uid) + '" data-type="advance">' + esc(t('addAdvance')) + '</button><button class="btn accent" data-act="pay-open" data-uid="' + esc(uid) + '" data-type="payment">' + esc(t('addPay')) + '</button></div>' +
    (mine.length ? '<hr class="rule"><ul class="list">' + mine.map(a => '<li class="sel"><label style="flex:1">' + esc((evOf(a.eventId) || { client: '' }).client) + '<br><span class="note">' + esc(fd(a.day)) + ' · ' + esc(t(a.status)) + '</span></label><b class="money">' + rupee(amt(a)) + '</b></li>').join('') + '</ul>' : '') +
    (pays.length ? '<hr class="rule"><h3>' + esc(t('payments')) + '</h3><ul class="list">' + pays.map(p => '<li class="sel"><label style="flex:1">' + esc(t(p.type)) + '<br><span class="note">' + esc(fd(p.date)) + (p.note ? ' · ' + esc(p.note) : '') + '</span></label><b class="money">−' + rupee(p.amount) + '</b></li>').join('') + '</ul>' : '') +
    '<p style="margin-top:18px"><button class="btn ghost" data-act="close-sheet">' + esc(t('close')) + '</button></p>');
}
function paySheet(uid, type) {
  const k = money(uid);
  sheet('<h2>' + esc(t(type === 'advance' ? 'addAdvance' : 'addPay')) + ' – ' + esc(member(uid).name) + '</h2><form id="pay-form" data-uid="' + esc(uid) + '" data-type="' + esc(type) + '" novalidate>' +
    fld(t('amount') + ' (₹)', inp('amount', type === 'payment' && k.balance > 0 ? k.balance : '', 'type="number" min="1" inputmode="numeric" required')) + fld(t('noteOpt'), inp('note', '', 'maxlength="100"')) + errP() + actions() + '</form>');
}
async function savePay(f) {
  const amount = parseInt(val(f, 'amount'), 10);
  if (!(amount > 0)) { showErr(f, t('needAmount')); return; }
  try { await addDoc(colRef('payments'), { uid: f.dataset.uid, type: f.dataset.type, amount, date: today(), note: val(f, 'note').trim(), by: S.user.uid, createdAt: serverTimestamp() }); toast(t('saved')); salarySheet(f.dataset.uid); } catch (e) { showErr(f, t('failed')); }
}
function extraSheet(id, uid) {
  const a = attOf(id, uid);
  sheet('<h2>' + esc(t('extra')) + ' – ' + esc(member(uid).name) + '</h2><p class="note">' + esc(t('extraHelp')) + '</p><form id="extra-form" data-id="' + esc(id) + '" data-uid="' + esc(uid) + '" novalidate>' + fld(t('amount') + ' (₹)', inp('extra', a && a.extra ? a.extra : '', 'type="number" min="0" inputmode="numeric"')) + errP() + actions() + '</form>');
}
async function markAtt(id, uid, status) {
  const e = evOf(id), old = attOf(id, uid);
  const d = { eventId: id, uid, supervisorUid: e.supervisorUid || '', status, wage: old && old.wage != null ? old.wage : (Number(member(uid).wage) || 0), extra: old && old.extra ? old.extra : 0, day: e.date, by: S.user.uid, updatedAt: serverTimestamp() };
  try { await setDoc(doc(db, ...base(), 'attendance', attId(id, uid)), d, { merge: true }); } catch (err) { toast(t('failed')); }
}
async function saveExtra(f) {
  const id = f.dataset.id, uid = f.dataset.uid, x = Math.max(0, parseInt(val(f, 'extra'), 10) || 0);
  try { await setDoc(doc(db, ...base(), 'attendance', attId(id, uid)), { extra: x, updatedAt: serverTimestamp() }, { merge: true }); closeSheet(); toast(t('saved')); } catch (e) { showErr(f, t('failed')); }
}
function checkinSheet(id) {
  const e = evOf(id);
  sheet('<h2>' + esc(e.client) + '</h2><form id="checkin-form" data-id="' + esc(id) + '"><div class="sel"><input type="checkbox" name="consent" id="consent"><label for="consent">' + esc(t('consent')) + '</label></div><p class="note">' + esc(t('consentHelp')) + '</p>' + errP() + actions(t('confirmIn')) + '</form>');
}
async function saveCheckin(f) {
  const id = f.dataset.id, e = evOf(id), btn = f.querySelector('button[type=submit]'); btn.disabled = true;
  let loc = null;
  if (f.elements.consent.checked && navigator.geolocation) {
    loc = await new Promise(res => { try { navigator.geolocation.getCurrentPosition(p => res({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy) }), () => res(null), { timeout: 8000 }); } catch (x) { res(null); } });
  }
  const d = { eventId: id, uid: S.user.uid, supervisorUid: e.supervisorUid || '', status: 'checkedin', checkInAt: serverTimestamp(), day: e.date };
  if (loc) d.loc = loc;
  try { await setDoc(doc(db, ...base(), 'attendance', attId(id, S.user.uid)), d); closeSheet(); toast(t('saved')); } catch (err) { btn.disabled = false; showErr(f, t('failed')); }
}

// ---------- backup ----------
function download(name, text, mime) {
  const u = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
const csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
function backupJson() {
  download('uno-events-backup-' + today() + '.json', JSON.stringify({ app: PRODUCT, business: S.me.biz, savedOn: today(), members: S.members, events: S.events, attendance: S.att, payments: S.pays }, null, 1), 'application/json');
}
function backupCsv() {
  const rows = [['Name', 'Phone', 'Skill', 'Wage per day', 'Earned', 'Advance', 'Salary paid', 'Balance']];
  S.members.filter(m => m.role !== 'owner').forEach(m => { const k = money(m.id); rows.push([m.name, m.phone, m.skill, m.wage, k.earned, k.advance, k.payment, k.balance]); });
  download('uno-salary-' + today() + '.csv', '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv');
}

// ---------- events ----------
document.addEventListener('click', async ev => {
  const sh = $('#sheet'); if (ev.target === sh) { closeSheet(); return; }
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id, uid = b.dataset.uid, v = b.dataset.v;
  if (act === 'lang') { lang = v; try { localStorage.setItem('uno.lang', v); } catch (e) {} render(); }
  else if (act === 'tab') { S.tab = v; S.detail = null; render(); window.scrollTo(0, 0); }
  else if (act === 'open') { S.detail = id; render(); window.scrollTo(0, 0); }
  else if (act === 'back') { S.detail = null; render(); }
  else if (act === 'signout') { stop(); closeSheet(); try { await signOut(auth); } catch (e) {} }
  else if (act === 'close-sheet') closeSheet();
  else if (act === 'forgot') {
    const id2 = $('#login input[name=loginid]'), em = id2 ? id2.value.trim() : '';
    if (em.indexOf('@') < 1) { toast(t('resetNeedEmail')); return; }
    try { await sendPasswordResetEmail(auth, em); toast(t('resetSent')); } catch (e) { toast(t('resetSent')); }
  }
  else if (act === 'new-event') eventSheet(null);
  else if (act === 'edit-event') eventSheet(id);
  else if (act === 'assign') assignSheet(id);
  else if (act === 'mark') markAtt(id, uid, v);
  else if (act === 'extra') extraSheet(id, uid);
  else if (act === 'new-staff') staffSheet(null);
  else if (act === 'edit-staff') staffSheet(id);
  else if (act === 'toggle-active') { const m = member(id); try { await updateDoc(doc(db, ...base(), 'members', id), { active: m.active === false }); closeSheet(); toast(t('saved')); } catch (e) { toast(t('failed')); } }
  else if (act === 'salary') salarySheet(id);
  else if (act === 'pay-open') paySheet(uid, b.dataset.type);
  else if (act === 'respond') { try { await updateDoc(doc(db, ...base(), 'events', id), { ['assigned.' + S.user.uid]: v, updatedAt: serverTimestamp() }); toast(t('saved')); } catch (e) { toast(t('failed')); } }
  else if (act === 'checkin') checkinSheet(id);
  else if (act === 'backup') backupJson();
  else if (act === 'backup-csv') backupCsv();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault();
  const fid = f.getAttribute('id');
  if (fid === 'login') {
    const email = loginEmail(val(f, 'loginid')), pw = val(f, 'pw');
    if (!email || !pw) { S.err = t('loginBad'); render(); return; }
    S.err = ''; S.busy = true; render();
    try { await signInWithEmailAndPassword(auth, email, pw); S.busy = false; } catch (err) { S.busy = false; S.err = t('loginBad'); render(); }
  }
  else if (fid === 'ev-form') saveEvent(f);
  else if (fid === 'assign-form') saveAssign(f);
  else if (fid === 'staff-form') saveStaff(f);
  else if (fid === 'pay-form') savePay(f);
  else if (fid === 'extra-form') saveExtra(f);
  else if (fid === 'checkin-form') saveCheckin(f);
});
