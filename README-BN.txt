SUPER BAJI 9 — GitHub Pages package

ফাইলগুলো:
- index.html — মূল ওয়েবসাইটের HTML ও আগের ডিজাইন/CSS
- app.js — মূল ওয়েবসাইটের JavaScript
- firebase.js — Firebase configuration, account ও balance helper
- airplane-game.html — আলাদা বিমান/Aviator গেম (নিজস্ব HTML, CSS ও game scripts)
- early.js, shortcuts.js, splash.js, popup-effects.js, pwa.js — বাকি ওয়েবসাইটের JavaScript
- manifest.json, sw.js — PWA support

GitHub Pages-এ আপলোড:
1. GitHub-এ একটি repository তৈরি করুন।
2. এই ZIP-এর ভেতরের সব ফাইল repository-র root-এ upload করুন; আলাদা folder-এর ভেতরে রাখবেন না।
3. Settings → Pages খুলুন।
4. Deploy from a branch নির্বাচন করে `main` এবং `/ (root)` সিলেক্ট করুন, তারপর Save করুন।
5. GitHub Pages যে URL দেবে সেটি খুলুন।

গুরুত্বপূর্ণ:
- শুধু index.html আপলোড করলে হবে না; সব JS ফাইল এবং airplane-game.html একই root-এ থাকতে হবে।
- আপলোড করা ফাইলের Firebase project configuration অপরিবর্তিত রাখা হয়েছে।
- বিমান গেমটি এখন airplane-game.html থেকে লোড হয়; parent website-এর balance postMessage bridge রাখা হয়েছে।
- মূল HTML-এ apple-touch-icon.png, icon-192x192.png এবং icon-512x512.png নামের icon ফাইলের reference আছে, কিন্তু সেগুলো upload করা হয়নি। আপনার কাছে থাকলে সেগুলোও root-এ upload করুন।
- GitHub Pages শুধু static hosting দেয়। Firebase Realtime Database-এর Rules নিরাপদভাবে configure করুন; database public write access দেবেন না।


পেমেন্ট গেটওয়ে:
- dkash_gateway.html — bKash পেমেন্ট পেজ
- nagad_gateway.html — Nagad পেমেন্ট পেজ
- ডিপোজিট পেজে bKash/Nagad নির্বাচন করে এমাউন্ট সিলেক্ট করে “পরবর্তী” চাপলে
  নির্বাচিত পেমেন্ট পেজ খুলবে। এমাউন্ট ও লগইন UID URL-এর মাধ্যমে পাঠানো হয়।
- দুই গেটওয়ে HTML ফাইলের নিজস্ব Firebase সেটিংস অপরিবর্তিত রাখা হয়েছে।
  গেটওয়ে পেজে নম্বর দেখাতে তাদের Firebase Realtime Database-এ settings/bkash
  এবং settings/nagad অনুযায়ী নম্বর কনফিগার থাকতে হবে।
