# Missing

যা এখনো বাকি। করা API এখানে নেই।

## Socket.IO — প্রথম অগ্রাধিকার

ডাক্তার ও রোগী, দুই ড্যাশবোর্ডেই Socket.IO ক্লায়েন্ট আছে। লাইভ API `GET /socket.io/?EIO=4&transport=polling` এখনো **404** দেয়, তাই কানেকশন টিকে না। চ্যাট ও ইনকামিং কল ততক্ষণ সাধারণ HTTP রিডে চলে।

ব্যাকএন্ডে যা লাগবে:

- ঠিকানা: `https://doctor-api.maktechgroup.tech`, পাথ `/socket.io/`, Engine.IO 4। আগে polling, পরে websocket।
- হ্যান্ডশেক `auth`: `{ "token": "<HTTP-এর সেই Bearer JWT>" }`।
- ওয়েবসাইটের ডোমেইন CORS ও websocket-এ অ্যালাউ।
- ওয়েবসাইট যা পাঠায়: `conversation:join` ও `conversation:leave` (`conversationId` স্ট্রিং এবং `{ conversationId }`), কল শুরু `call:ring` `{ conversationId, kind }` (`audio` বা `video`), কল কাটা `call:ended` `{ conversationId }`।
- অন্য পাশে পুশ: নতুন মেসেজে যেকোনো ইভেন্ট হলে ওয়েবসাইট থ্রেড আবার পড়ে। ইনকামিং কল `GET /api/messages/incoming-call` এর মতো `{ conversationId, room, kind, callerName }`, অথবা `{ "incoming": { ... } }`। রিং বন্ধ `{ "incoming": null }`। ইভেন্টের নাম `call:ring`, `call:incoming`, `call:started`, অথবা `incoming-call`। কল শেষ `call:ended`, `call:cancelled`, `call:hangup`, অথবা `call:declined`।
- `callerName` খালি থাকলে ওয়েবসাইট রিং বাজায় না।
- `POST /api/messages/call` ও `GET /api/messages/incoming-call` আগের মতো থাকবে। সকেট শুধু তাৎক্ষণিক পুশ।

## Messages — কল কার্ড

নতুন API না। রোগীর `GET /api/messages` এবং ডাক্তারের `GET /api/messages/{{conversationId}}` — দুই জায়গার `messages` আইটেমের ভিতরে `call` যোগ হবে। ব্যাকএন্ড দিলে ডাক্তার ও রোগীর চ্যাটে এই কার্ড লাগাতে হবে।

এখন কল কার্ড শুধু এই ব্রাউজারের লোকাল তালিকায়। `ChatLine`-এ `call` নেই, তাই API-র লাইন থেকে কার্ড আসে না। স্ক্রিনে `message.call` থাকলে কার্ড দেখানোর জায়গা আছে।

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

Finance শেষ। Postman-এর `GET /api/finance` আর `GET /api/collections` সাইটে লাগানো। কার্ড, চার্ট, চেম্বার টেবিল, কালেকশনের মোট, আর সারি (তারিখ, রোগী, ফোন, চেম্বার, Note, Collected, Charge, Net) API থেকে আসে। `GET /api/collections/lookup` আগে থেকেই আছে। ইনকাম এন্ট্রির কোনো API এই JSON-এ নেই।

Collections পেজের লাল ডিলিট আইকন `DELETE /api/collections/{{collectionId}}` কল করে। সারির `id` সেই `collectionId`। Postman-এ রেসপন্স খালি, তাই সাইট বডি পড়ে না। সফল স্ট্যাটাস হলে সারি চলে যায়।

**+ New collection** এর Add collection `POST /api/collections` কল করে। বডি: `date` (`MM/DD/YYYY`), `chamberId`, `patientName`, `patientPhone`, `amount`, `note`। Postman-এ রেসপন্স খালি, তাই সাইট বডি পড়ে না। সফল হলে তালিকায় ফিরে আসে।

`POST` বডি:

```json
{
  "date": "12/08/2026",
  "chamberId": "...",
  "patientName": "Talha123 Mitchell",
  "patientPhone": "01712345670",
  "amount": 1000,
  "note": "Visit fee"
}
```

## কম্পাউন্ডার ড্যাশবোর্ড

JSON-এ আলাদা API নেই। কম্পাউন্ডার ডাক্তারের ড্যাশবোর্ড ব্যবহার করে। Finance শেষ। Collections-এর সেভ ও ডিলিট আইকন API-তে লাগানো।

## রোগী ড্যাশবোর্ড

Login, Profile, Messages, Documents এবং Overview (`GET /api/dashboard`) করা আছে। এগুলো আর বাকি না।

`nextAppointment` সাইটে লাগানো আছে। `GET /api/dashboard` অ্যাপয়েন্টমেন্ট দিলে দিন (`appointmentDateText`), সময় (`appointmentTimeText`) ও চেম্বারের নাম দেখায়। ঠিকানা চেম্বারের তালিকা থেকে `chamberId` দিয়ে আসে। এটা আর বাকি না।

বাকি:

- Notifications-এর কোনো API এই JSON-এ নেই। তালিকা এখনো লোকাল। Overview-এর `unreadNotificationCount` শুধু মেনুতে সংখ্যা দেয়।
