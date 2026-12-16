import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, set, get, update, onValue, off, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAMapTijD3Gr1KcIORixvp-_9Inui3q0ZE",
  authDomain: "nxnxnx-84408.firebaseapp.com",
  databaseURL: "https://nxnxnx-84408-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "nxnxnx-84408",
  storageBucket: "nxnxnx-84408.firebasestorage.app",
  messagingSenderId: "296067369453",
  appId: "1:296067369453:web:69d2d5aa48d8f59c067fe4",
  measurementId: "G-1EXSWRQ5J4"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getDatabase(app);

// ===== HELPERS =====
function generateUID() {
  const n = Math.floor(1000000 + Math.random() * 9000000);
  return "SB" + n;
}

async function hashPass(pass) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(String(pass || "") + "ck111_salt")
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function phoneToKey(phone) {
  return "ph_" + String(phone || "").replace(/\D/g, "");
}

function emailToKey(email) {
  return "gm_" + String(email || "").trim().toLowerCase().replace(/[@.]/g, "_");
}

function accountIsBlocked(user) {
  if (!user) return false;
  const state = String(user.accountStatus || "").toLowerCase();
  return (
    user.banned === true ||
    user.isBlocked === true ||
    user.isBanned === true ||
    state === "blocked" ||
    state === "banned"
  );
}

function accountBlockMessage(user) {
  return (
    String((user && (user.banMessage || user.homeMessage)) || "").trim() ||
    "আপনার অ্যাকাউন্ট ব্যান করা হয়েছে। আপনি এই অ্যাকাউন্টে খেলতে পারবেন না।"
  );
}

// ===== REGISTER =====
window.firebaseRegister = async function (phone, pass, extra = {}) {
  const cleanPhone = String(phone || "").trim();
  const cleanPass = String(pass || "");
  if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 6) {
    return { success: false, message: "সঠিক মোবাইল নম্বর দিন!" };
  }
  if (cleanPass.length < 4) {
    return { success: false, message: "পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে!" };
  }

  const phoneKey = phoneToKey(cleanPhone);
  const phoneRef = ref(db, "users_phone/" + phoneKey);
  const snap = await get(phoneRef);
  if (snap.exists()) {
    return { success: false, message: "এই মোবাইল নম্বর দিয়ে আগেই একাউন্ট আছে!" };
  }

  let uid = generateUID();
  for (let i = 0; i < 5; i++) {
    const checkUser = await get(ref(db, "users/" + uid));
    if (!checkUser.exists()) break;
    uid = generateUID();
  }

  const hashed = await hashPass(cleanPass);
  const now = new Date().toISOString();
  const userData = {
    uid,
    phone: cleanPhone,
    name: String(extra?.name || "").trim(),
    pass: hashed,
    balance: 0,
    accountStatus: "active",
    status: "ACTIVE",
    created_at: now,
    last_login: now
  };

  await set(ref(db, "users/" + uid), userData);
  await set(phoneRef, { uid });
  return { success: true, uid, user: userData };
};

// ===== LOGIN =====
window.firebaseLogin = async function (phone, pass) {
  const phoneKey = phoneToKey(phone);
  const phoneSnap = await get(ref(db, "users_phone/" + phoneKey));
  if (!phoneSnap.exists()) {
    return { success: false, message: "মোবাইল নম্বর বা পাসওয়ার্ড ভুল!" };
  }

  const uid = phoneSnap.val()?.uid;
  if (!uid) {
    return { success: false, message: "একাউন্ট পাওয়া যায়নি!" };
  }

  const userSnap = await get(ref(db, "users/" + uid));
  if (!userSnap.exists()) {
    return { success: false, message: "একাউন্ট পাওয়া যায়নি!" };
  }

  const user = userSnap.val();
  if (accountIsBlocked(user)) {
    return { success: false, message: accountBlockMessage(user) };
  }

  const hashed = await hashPass(pass);
  if (user.pass !== hashed) {
    return { success: false, message: "মোবাইল নম্বর বা পাসওয়ার্ড ভুল!" };
  }

  await update(ref(db, "users/" + uid), { last_login: new Date().toISOString() });
  return { success: true, uid, user };
};

// ===== GOOGLE AUTH =====
window.firebaseGoogleAuth = async function (email, name) {
  const emailKey = emailToKey(email);
  const emailRef = ref(db, "users_email/" + emailKey);
  const emailSnap = await get(emailRef);
  const now = new Date().toISOString();

  let uid;
  let isNew = false;

  if (emailSnap.exists()) {
    uid = emailSnap.val()?.uid;
    const bSnap = await get(ref(db, "users/" + uid));
    if (bSnap.exists()) {
      const u = bSnap.val();
      if (accountIsBlocked(u)) {
        return { success: false, message: accountBlockMessage(u) };
      }
      await update(ref(db, "users/" + uid), {
        last_login: now,
        ...(name ? { name } : {})
      });
    }
  } else {
    uid = generateUID();
    isNew = true;
    const userData = {
      uid,
      email: String(email || "").trim(),
      name: String(name || "").trim(),
      balance: 0,
      accountStatus: "active",
      status: "ACTIVE",
      created_at: now,
      last_login: now
    };
    await set(ref(db, "users/" + uid), userData);
    await set(emailRef, { uid });
  }

  return { success: true, uid, new: isNew };
};

// ===== INIT USER DATA & BALANCE =====
window.firebaseInit = async function (uid) {
  if (!uid) return { balance: 0, last_known_balance: 0, balance_valid: false };
  const snap = await get(ref(db, "users/" + uid));
  if (!snap.exists()) {
    return { balance: 0, last_known_balance: 0, balance_valid: true, status: "ACTIVE" };
  }
  const user = snap.val();
  const bal = Number(user.balance) || 0;
  const blocked = accountIsBlocked(user);
  return {
    uid,
    name: user.name || "",
    phone: user.phone || "",
    email: user.email || "",
    balance: bal,
    last_known_balance: bal,
    balance_valid: true,
    banned: blocked,
    blocked,
    banMessage: blocked ? accountBlockMessage(user) : "",
    homeMessage: user.homeMessageEnabled === false ? "" : String(user.homeMessage || ""),
    turnover: user.turnover || {
      required: Number(user.turnoverRequired) || 0,
      completed: Number(user.turnoverCompleted) || 0,
      message: String(user.turnoverMessage || "")
    },
    status: user.status || "ACTIVE"
  };
};

// ===== GET BALANCE =====
window.firebaseGetBalance = async function (uid) {
  if (!uid) return { balance: 0, last_known_balance: 0, balance_valid: false };
  const snap = await get(ref(db, "users/" + uid + "/balance"));
  const val = snap.exists() ? Number(snap.val()) || 0 : 0;
  return { balance: val, last_known_balance: val, balance_valid: true };
};

// ===== LIVE BALANCE SUBSCRIBER =====
window.firebaseWatchBalance = function (uid, callback) {
  if (!uid || typeof callback !== "function") return () => {};
  const balRef = ref(db, "users/" + uid + "/balance");
  const handler = (snap) => {
    const val = snap.exists() ? Number(snap.val()) || 0 : 0;
    callback(val);
  };
  onValue(balRef, handler);
  return () => off(balRef, "value", handler);
};

// ===== GAME MAINTENANCE =====
window.firebaseGetGameMaintenance = async function () {
  try {
    const snap = await get(ref(db, "settings/game_maintenance"));
    const value = snap.exists() ? snap.val() || {} : {};
    return {
      enabled: !snap.exists() || value.enabled !== false,
      message:
        typeof value.message === "string" && value.message.trim()
          ? value.message.trim()
          : "এই গেমটি আপডেট চলছে দয়া করে কিছুক্ষণ পরে আবার চেষ্টা করেন"
    };
  } catch (error) {
    console.error("[Game maintenance settings read]", error);
    return {
      enabled: true,
      message: "এই গেমটি আপডেট চলছে দয়া করে কিছুক্ষণ পরে আবার চেষ্টা করেন"
    };
  }
};

// ===== ATOMIC BALANCE ADJUST =====
window.firebaseAdjustBalance = async function (uid, delta) {
  const d = Number(delta);
  if (!uid || !Number.isFinite(d)) return { success: false, message: "invalid" };
  const balRef = ref(db, "users/" + uid + "/balance");

  let known = 0;
  try {
    const snap0 = await get(balRef);
    known = snap0.exists() ? Number(snap0.val()) || 0 : 0;
  } catch (e) {
    return { success: false, message: "read_failed" };
  }

  if (d < 0 && known + d < 0) {
    return { success: false, message: "insufficient", balance: known };
  }

  let rejected = false;
  let res;
  try {
    res = await runTransaction(balRef, function (cur) {
      const now = cur === null || cur === undefined ? known : Number(cur) || 0;
      const next = now + d;
      if (next < 0) {
        rejected = true;
        return;
      }
      return Number(next.toFixed(2));
    });
  } catch (e) {
    return { success: false, message: "write_denied", balance: known };
  }

  if (rejected) {
    const snap = await get(balRef);
    return {
      success: false,
      message: "insufficient",
      balance: snap.exists() ? Number(snap.val()) || 0 : 0
    };
  }
  if (!res || !res.committed) {
    return { success: false, message: "not_committed", balance: known };
  }
  const finalBalance = Number(res.snapshot.val()) || 0;
  return { success: true, balance: finalBalance, last_known_balance: finalBalance };
};

// ===== CHANGE PASSWORD =====
window.firebaseChangePassword = async function (uid, oldPass, newPass) {
  const snap = await get(ref(db, "users/" + uid));
  if (!snap.exists()) return { success: false, message: "একাউন্ট পাওয়া যায়নি!" };
  const user = snap.val();
  const oldHashed = await hashPass(oldPass);
  if (user.pass !== oldHashed) return { success: false, message: "পুরনো পাসওয়ার্ড ভুল!" };
  const newHashed = await hashPass(newPass);
  await update(ref(db, "users/" + uid), { pass: newHashed });
  return { success: true };
};

// ===== ADMIN DEPOSIT SYNC =====
window.syncDepositToAdminPath = async function (uid, depId, depPayload) {
  try {
    if (!uid || !depId) return;
    await update(ref(db, `deposits/${uid}/${depId}`), {
      ...depPayload,
      id: depId,
      uid
    });
  } catch (e) {
    console.warn("Admin deposit mirror failed:", e);
  }
};

console.log("[Firebase] Realtime Database সংযুক্ত হয়েছে ✓");
