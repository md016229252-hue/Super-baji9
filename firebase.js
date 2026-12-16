// ========================================================
        // FIREBASE CONFIG — এখানে আপনার Firebase প্রজেক্টের তথ্য দিন
        // ========================================================
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
        import { getDatabase, ref, set, get, update, child, onValue, off, goOnline, onDisconnect, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

        const firebaseConfig = {
    apiKey: "AIzaSyAMapTijD3Gr1KcIORixvp-_9Inui3q0ZE",
    authDomain: "nxnxnx-84408.firebaseapp.com",
    databaseURL: "https://nxnxnx-84408-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "nxnxnx-84408",
    storageBucket: "nxnxnx-84408.firebasestorage.app",
    messagingSenderId: "296067369453",
    appId: "1:296067369453:web:69d2d5aa48d8f59c067fe4",
    measurementId: "G-1EXSWRQ5J4"
  };;

        const app = initializeApp(firebaseConfig);
        const db = getDatabase(app);

        // ========================================================
        // Firebase Auth Helper Functions — window এ এক্সপোজ করা
        // ========================================================

        // UID তৈরি করার ফাংশন
        function generateUID() {
            // Style: SB + 7 random digits, e.g. SB7586766
            var n = Math.floor(1000000 + Math.random() * 9000000);
            return 'SB' + n;
        }

        // পাসওয়ার্ড হ্যাশ (সিম্পল, production এ bcrypt ব্যবহার করুন)
        async function hashPass(pass) {
            const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pass + 'ck111_salt'));
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
        }

        // ফোন থেকে safe key তৈরি (Firebase key এ . থাকতে পারে না)
        function phoneToKey(phone) {
            return 'ph_' + phone.replace(/\D/g, '');
        }

        // ===== ACCOUNT BLOCK / BAN STATUS =====
        function accountIsBlocked(user) {
            if (!user) return false;
            const state = String(user.accountStatus || '').toLowerCase();
            return user.banned === true || user.isBlocked === true || user.isBanned === true ||
                   state === 'blocked' || state === 'banned';
        }
        function accountBlockMessage(user) {
            return String((user && (user.banMessage || user.homeMessage)) || '').trim() ||
                   'আপনার অ্যাকাউন্ট ব্যান করা হয়েছে। আপনি এই অ্যাকাউন্টে খেলতে পারবেন না।';
        }

        // ===== REGISTER =====
        window.firebaseRegister = async function(phone, pass) {
            const phoneKey = phoneToKey(phone);
            const usersRef = ref(db, 'users_phone/' + phoneKey);
            const snap = await get(usersRef);
            if (snap.exists()) {
                return { success: false, message: 'এই মোবাইল নম্বর দিয়ে আগেই একাউন্ট আছে!' };
            }
            const uid = generateUID();
            const hashed = await hashPass(pass);
            const userData = {
                uid: uid,
                phone: phone,
                pass: hashed,
                balance: 0,
                created_at: new Date().toISOString(),
                last_login: new Date().toISOString()
            };
            await set(ref(db, 'users/' + uid), userData);
            await set(ref(db, 'users_phone/' + phoneKey), { uid: uid });
            return { success: true, uid: uid };
        };

        // ===== LOGIN =====
        window.firebaseLogin = async function(phone, pass) {
            const phoneKey = phoneToKey(phone);
            const phoneRef = ref(db, 'users_phone/' + phoneKey);
            const phoneSnap = await get(phoneRef);
            if (!phoneSnap.exists()) {
                return { success: false, message: 'মোবাইল নম্বর বা পাসওয়ার্ড ভুল!' };
            }
            const uid = phoneSnap.val().uid;
            const userSnap = await get(ref(db, 'users/' + uid));
            if (!userSnap.exists()) {
                return { success: false, message: 'একাউন্ট পাওয়া যায়নি!' };
            }
            const user = userSnap.val();
            if (accountIsBlocked(user)) {
                return { success: false, message: accountBlockMessage(user) };
            }
            const hashed = await hashPass(pass);
            if (user.pass !== hashed) {
                return { success: false, message: 'মোবাইল নম্বর বা পাসওয়ার্ড ভুল!' };
            }
            await update(ref(db, 'users/' + uid), { last_login: new Date().toISOString() });
            return { success: true, uid: uid };
        };

        // ===== GOOGLE AUTH =====
        window.firebaseGoogleAuth = async function(email, name) {
            const emailKey = 'gm_' + email.replace(/[@.]/g, '_');
            const emailRef = ref(db, 'users_email/' + emailKey);
            const emailSnap = await get(emailRef);
            let uid, isNew = false;
            if (emailSnap.exists()) {
                uid = emailSnap.val().uid;
                const bSnap = await get(ref(db, 'users/' + uid));
                if (bSnap.exists() && accountIsBlocked(bSnap.val())) {
                    return { success: false, message: accountBlockMessage(bSnap.val()) };
                }
                await update(ref(db, 'users/' + uid), { last_login: new Date().toISOString() });
            } else {
                uid = generateUID();
                isNew = true;
                const userData = {
                    uid: uid,
                    email: email,
                    name: name,
                    balance: 0,
                    created_at: new Date().toISOString(),
                    last_login: new Date().toISOString()
                };
                await set(ref(db, 'users/' + uid), userData);
                await set(ref(db, 'users_email/' + emailKey), { uid: uid });
            }
            return { success: true, uid: uid, new: isNew };
        };

        // ===== INIT (balance, settings) =====
        window.firebaseInit = async function(uid) {
            const snap = await get(ref(db, 'users/' + uid));
            if (!snap.exists()) return { balance: 0 };
            const user = snap.val();
            const bal = Number(user.balance) || 0;
            const blocked = accountIsBlocked(user);
            return {
                balance: bal, last_known_balance: bal, balance_valid: true,
                banned: blocked, blocked: blocked,
                banMessage: blocked ? accountBlockMessage(user) : '',
                homeMessage: user.homeMessageEnabled === false ? '' : String(user.homeMessage || ''),
                status: user.status || 'ACTIVE'
            };
        };

        // ===== BALANCE =====
        window.firebaseGetBalance = async function(uid) {
            const snap = await get(ref(db, 'users/' + uid + '/balance'));
            const val = snap.exists() ? (Number(snap.val()) || 0) : 0;
            return { balance: val, last_known_balance: val, balance_valid: true };
        };

        // Game maintenance settings use this same initialized Firebase app/database.
        // If the setting is missing or unreadable, fail safely by keeping games in maintenance.
        window.firebaseGetGameMaintenance = async function() {
            try {
                const snap = await get(ref(db, 'settings/game_maintenance'));
                const value = snap.exists() ? (snap.val() || {}) : {};
                return {
                    enabled: !snap.exists() || value.enabled !== false,
                    message: (typeof value.message === 'string' && value.message.trim())
                        ? value.message.trim()
                        : 'এই গেমটি আপডেট চলছে দয়া করে কিছুক্ষণ পরে আবার চেষ্টা করেন'
                };
            } catch (error) {
                console.error('[Game maintenance settings read]', error);
                return {
                    enabled: true,
                    message: 'এই গেমটি আপডেট চলছে দয়া করে কিছুক্ষণ পরে আবার চেষ্টা করেন'
                };
            }
        };

        // ===== ATOMIC BALANCE ADJUST (গেম ব্রিজের জন্য) =====
        // delta ধনাত্মক = যোগ (win), ঋণাত্মক = বিয়োগ (bet)
        window.firebaseAdjustBalance = async function(uid, delta) {
            const d = Number(delta);
            if (!uid || !Number.isFinite(d)) return { success: false, message: 'invalid' };
            const balRef = ref(db, 'users/' + uid + '/balance');

            // ধাপ ১: আগে সার্ভার থেকে বর্তমান ব্যালেন্স পড়ি।
            // এতে লোকাল ক্যাশ গরম হয়, ফলে নিচের transaction-এর প্রথম রানে
            // cur === null আসে না (এটাই বেট আটকে যাওয়ার আসল কারণ ছিল)।
            let known = 0;
            try {
                const snap0 = await get(balRef);
                known = snap0.exists() ? (Number(snap0.val()) || 0) : 0;
            } catch (e) {
                return { success: false, message: 'read_failed' };
            }

            if (d < 0 && known + d < 0) {
                return { success: false, message: 'insufficient', balance: known };
            }

            // ধাপ ২: atomic আপডেট
            let rejected = false;
            let res;
            try {
                res = await runTransaction(balRef, function(cur) {
                    // cur === null হতে পারে যদি ক্যাশ এখনো না আসে — তখন known ব্যবহার করি
                    const now = (cur === null || cur === undefined) ? known : (Number(cur) || 0);
                    const next = now + d;
                    if (next < 0) { rejected = true; return; } // abort — টাকা কম
                    return Number(next.toFixed(2));
                });
            } catch (e) {
                // সাধারণত Firebase Rules-এ write permission না থাকলে এখানে আসে
                return { success: false, message: 'write_denied', balance: known };
            }

            if (rejected) {
                const snap = await get(balRef);
                return { success: false, message: 'insufficient', balance: snap.exists() ? (Number(snap.val()) || 0) : 0 };
            }
            if (!res || !res.committed) {
                return { success: false, message: 'not_committed', balance: known };
            }
            return { success: true, balance: Number(res.snapshot.val()) || 0 };
        };

        // ===== CHANGE PASSWORD =====
        window.firebaseChangePassword = async function(uid, oldPass, newPass) {
            const snap = await get(ref(db, 'users/' + uid));
            if (!snap.exists()) return { success: false, message: 'একাউন্ট পাওয়া যায়নি!' };
            const user = snap.val();
            const oldHashed = await hashPass(oldPass);
            if (user.pass !== oldHashed) return { success: false, message: 'পুরনো পাসওয়ার্ড ভুল!' };
            const newHashed = await hashPass(newPass);
            await update(ref(db, 'users/' + uid), { pass: newHashed });
            return { success: true };
        };

        console.log('[Firebase] Realtime Database সংযুক্ত হয়েছে ✓');
    
        // ===== ADMIN PANEL SYNC HELPERS =====
        window.syncDepositToAdminPath = async function(uid, depId, depPayload) {
            try {
                const { getDatabase, ref, update } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js");
                const dbSync = getDatabase();
                if (!uid || !depId) return;
                await update(ref(dbSync, `deposits/${uid}/${depId}`), {
                    ...depPayload,
                    id: depId,
                    uid: uid
                });
            } catch (e) {
                console.warn('Admin deposit mirror failed:', e);
            }
        };
