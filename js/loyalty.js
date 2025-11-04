import { auth, db, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from './firebase-init.js';
import { doc, getDoc, onSnapshot, collection, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const MILESTONES = [
  { points: 100, label: 'Free styling' },
  { points: 190, label: 'Free haircut' },
  { points: 500, label: 'Free product' },
];

function renderMilestones(container, totalPoints) {
  container.innerHTML = '';
  MILESTONES.forEach(m => {
    const unlocked = totalPoints >= m.points;
    const el = document.createElement('div');
    el.className = `milestone${unlocked ? ' unlocked' : ''}`;
    el.innerHTML = `<div class="dot"></div><div><div style="font-weight:600;">${m.label}</div><div class="meta">${m.points} pts</div></div>`;
    container.appendChild(el);
  });
}

function progressToNext(points) {
  for (const m of MILESTONES) {
    if (points < m.points) return { current: points, target: m.points, label: m.label };
  }
  return { current: points, target: MILESTONES[MILESTONES.length - 1].points, label: 'Top reward reached' };
}

function updateProgressUI(points) {
  const progressBar = document.getElementById('progressBar');
  const progressLabel = document.getElementById('progressLabel');
  const { current, target, label } = progressToNext(points);
  const pct = Math.max(0, Math.min(100, Math.floor((current / target) * 100)));
  progressBar.style.width = pct + '%';
  progressLabel.innerHTML = `<span>${current} / ${target}</span><span>Next: ${label}</span>`;
}

function attachAuthUI() {
  const loginBtn = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  loginBtn.onclick = async () => {
    await signInWithPopup(auth, new GoogleAuthProvider());
  };
  logoutBtn.onclick = async () => { await signOut(auth); };
}

function renderLedger(listEl, transactions) {
  listEl.innerHTML = '';
  if (!transactions.length) {
    const empty = document.createElement('div');
    empty.className = 'ledger-item';
    empty.innerHTML = '<span>No activity yet</span><span class="meta">—</span>';
    listEl.appendChild(empty);
    return;
  }
  transactions.forEach(t => {
    const row = document.createElement('div');
    row.className = 'ledger-item';
    const date = t.timestamp?.toDate ? t.timestamp.toDate() : new Date();
    row.innerHTML = `<span>${t.description || t.serviceType || 'Service'}</span><span>+${t.points} pts · <span class="meta">${date.toLocaleDateString()}</span></span>`;
    listEl.appendChild(row);
  });
}

function subscribeUserLoyalty(uid) {
  const pointsPill = document.getElementById('points-pill');
  const milestonesEl = document.getElementById('milestones');
  const ledgerEl = document.getElementById('ledgerList');

  const userDocRef = doc(db, 'users', uid);
  const txQuery = query(collection(db, 'users', uid, 'loyaltyTransactions'), orderBy('timestamp', 'desc'), limit(10));

  const unsubUser = onSnapshot(userDocRef, (snap) => {
    const data = snap.data() || {};
    const points = Number(data.loyaltyPoints || 0);
    pointsPill.textContent = `Points: ${points}`;
    updateProgressUI(points);
    renderMilestones(milestonesEl, points);
  });

  const unsubTx = onSnapshot(txQuery, (qs) => {
    const txs = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    renderLedger(ledgerEl, txs);
  });

  return () => { unsubUser(); unsubTx(); };
}

function setAuthButtons(state) {
  const loginBtn = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  if (state === 'loggedOut') { loginBtn.style.display = 'inline-flex'; logoutBtn.style.display = 'none'; }
  if (state === 'loggedIn') { loginBtn.style.display = 'none'; logoutBtn.style.display = 'inline-flex'; }
}

let unsubscribe = null;
attachAuthUI();

onAuthStateChanged(auth, async (user) => {
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  if (!user) {
    setAuthButtons('loggedOut');
    updateProgressUI(0);
    const milestonesEl = document.getElementById('milestones');
    renderMilestones(milestonesEl, 0);
    const ledgerEl = document.getElementById('ledgerList');
    renderLedger(ledgerEl, []);
    return;
  }
  setAuthButtons('loggedIn');
  unsubscribe = subscribeUserLoyalty(user.uid);
});


