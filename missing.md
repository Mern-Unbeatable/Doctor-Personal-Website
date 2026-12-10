# Missing

যা এখনো বাকি। করা API এখানে নেই।

## Messages — কল কার্ড

নতুন API না। রোগীর `GET /api/messages` এবং ডাক্তারের `GET /api/messages/{{conversationId}}` — দুই জায়গার `messages` আইটেমের ভিতরে `call` যোগ হবে। ব্যাকএন্ড দিলে ডাক্তার ও রোগীর চ্যাটে এই কার্ড লাগাতে হবে।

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

JSON-এ আছে, সাইটে এখনো লাগানো হয়নি।

- `GET /api/finance` — `?period=today`, `?period=week`, `?chamberId=`
- `POST /api/collections`
- `GET /api/collections`
- `DELETE /api/collections/{{collectionId}}`

`GET /api/collections/lookup` করা আছে।

`POST /api/collections` বডি:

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

JSON-এ আলাদা API নেই। কম্পাউন্ডার ডাক্তারের ড্যাশবোর্ড ব্যবহার করে, তাই ওপরের Finance আর Collections-ই বাকি।

## রোগী ড্যাশবোর্ড

Login, Profile, Messages, Documents এবং Overview (`GET /api/dashboard`) করা আছে। এগুলো আর বাকি না।

বাকি:

- `nextAppointment` এখন `null`। অ্যাপয়েন্টমেন্ট থাকলে দিন, সময়, চেম্বারের নাম ও ঠিকানা এই রেসপন্সে নেই।
- Notifications-এর কোনো API এই JSON-এ নেই।
