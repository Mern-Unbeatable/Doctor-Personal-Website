# Missing

যা এখনো বাকি। করা API এখানে নেই। Socket.IO বাকি না। রাউট নেই, পেছনে চলে।

এখন বাকি:

- Income। আলাদা API নেই। `/dashboard/income` লোকাল। Finance-এর Add income বন্ধ।
- Collections-এর পেন্সিল। `PATCH /api/collections/{{collectionId}}` Postman-এ আছে। সাইটে লাগানো নেই।
- Compounders-এর Chamber। API নেই।
- Notifications। API নেই। ডাক্তার ও রোগী, দুই তালিকাই লোকাল।

## Messages — কল কার্ড

কল শুরু `POST /api/messages/call`। ডাক্তার পাঠায় `conversationId` আর `kind` (`video` বা `audio`)। রোগী শুরুতে শুধু `kind`। উত্তর: `conversationId`, `room`, `kind`, `url`, `token`। টোকেন সেভ হয় না। ইনকামিং `GET /api/messages/incoming-call` এর `incoming`: `conversationId`, `room`, `kind`, `callerName`।

রোগীর `GET /api/messages` এবং ডাক্তারের `GET /api/messages/{{conversationId}}` — লাইনে `call.mode` আর `call.durationSec` থাকলে চ্যাটে কার্ড দেখায়। `durationSec` ব্যাকএন্ডের নাম।

আগে থেকেই আছে: `id`, `body`, `mine`, `senderName`, `createdAt`, `createdAtText`। এগুলো দিয়ে `You` বা নাম, আর নিচের তারিখ হয়।

```json
{
  "id": "...",
  "body": "Audio call",
  "mine": true,
  "senderName": "talhaaa",
  "createdAt": "2026-12-10T05:54:00.000Z",
  "createdAtText": "Dec 10, 2026, 11.54 AM",
  "call": { "mode": "audio", "durationSec": 53 }
}
```

ভিডিও হলে `call.mode` হবে `"video"`।

- `mode` শুধু `"audio"` অথবা `"video"`।
- `durationSec` সেই কলের আসল সেকেন্ড। `53` মানে স্ক্রিনে `0:53`। ফিক্সড না। `"0:53"` লেখা পাঠাবে না।
- `createdAt` কল শেষ হওয়ার সময়।
- দুই পাশে `mode` আর `durationSec` একই। শুধু `mine` উল্টবে।

## ডাক্তার ড্যাশবোর্ড

Postman-এর HTTP রাউট সাইটে লাগানো: Auth, FAQ, Chamber, Reviews, Fees, Settings, Services, Expertise, About, Blog, Health videos, Case studies, Appointments, Patients, Documents, Messages (HTTP), Finance, Collections-এর লিস্ট, নতুন ও ডিলিট, রোগীর Dashboard। Collections-এর পেন্সিল (`PATCH`) এখনো লাগানো নেই। Income-এর আলাদা API এই JSON-এ নেই। `/dashboard/income` লোকাল JSON। Finance-এর All income / Add income বাটন বন্ধ।

Finance শেষ। `GET /api/finance` কার্ড ও চার্ট। লাইভ এই মাসে Collected `3000`, Charge `600`, Net `2400` (তিনটা কালেকশন)। `GET /api/collections` সারি: তারিখ, চেম্বার, রোগী, Collected, Hospital charge, Net। Recorded by কলাম সরানো — আইটেমে `compounderName` বা recorded-by নেই। Note ফাইন্যান্সের টেবিলে। `dateText` সাইট ব্যবহার করে না; তারিখ `date` থেকে বানায়। `currency` `BDT` সাইটে `৳`। `createdAt` শুধু নতুন আগে সাজাতে।

Collections:

- তালিকা `GET /api/collections`। লাইভ `total: 3`, Talha123 Mitchell, amount `1000`, hospitalAmount `200`, netAmount `800`।
- তালিকার সার্চ ঘর লোড করা সারির ভিতরে খোঁজে। `GET /api/collections/lookup?phone=` শুধু নতুন কালেকশন ফর্মের ফোন ঘর ছেড়ে দিলে।
- **+ New collection** `POST /api/collections`। বডি: `date` (`MM/DD/YYYY`), `chamberId`, `patientName`, `patientPhone`, `amount`, `note`। সাইট বডি না পড়ে তালিকা আবার লোড করে।
- লাল ডিলিট `DELETE /api/collections/{{collectionId}}`। রেসপন্স বডি নেই। সফল স্ট্যাটাসে সারি যায়।
- পেন্সিল `PATCH /api/collections/{{collectionId}}`। বডি: `date`, `chamberId`, `patientName`, `patientPhone`, `amount`, `note`। লেটেস্ট Postman-এ আছে। সাইটের পেন্সিল এখনো লাগানো নেই।

চেম্বার চার্জ (সাইন-ইন করা `GET` / `PATCH /api/chambers/{{id}}`): `hospitalCharge` `"NONE"`, `"FIXED"` (টাকা), অথবা `"PERCENT"` (`hospitalChargeAmount` 0 থেকে 100)। সাইনের বাইরের লিস্টে চার্জ ফিল্ড আসে না।

Compounders: Chamber ছাড়া সব ফিল্ড ব্যাকএন্ডে যায়। Name, Phone, Email তৈরি ও এডিটে যায়। Active `active` বা `inactive`। ১৪টা সুইচ Save-এ `area` আর `allowed`। **Chamber**-এর API নেই। ফর্মে আছে, সেভ হয় না।

## কম্পাউন্ডার ড্যাশবোর্ড

JSON-এ আলাদা API নেই। কম্পাউন্ডার ডাক্তারের ড্যাশবোর্ড ব্যবহার করে। Finance শেষ। Collections-এর সেভ, সার্চ ও ডিলিট API-তে লাগানো।

## রোগী ড্যাশবোর্ড

Login, Profile, Messages, Documents এবং Overview (`GET /api/dashboard`) করা আছে। এগুলো আর বাকি না।

`nextAppointment` সাইটে লাগানো আছে। `GET /api/dashboard` অ্যাপয়েন্টমেন্ট দিলে দিন (`appointmentDateText`), সময় (`appointmentTimeText`) ও চেম্বারের নাম দেখায়। ঠিকানা চেম্বারের তালিকা থেকে `chamberId` দিয়ে আসে। এটা আর বাকি না।

বাকি:

- Notifications-এর কোনো API এই JSON-এ নেই। ডাক্তার ও রোগী, দুই তালিকাই লোকাল। Overview-এর `unreadNotificationCount` শুধু মেনুতে সংখ্যা দেয়।
