# Switch on the real WhatsApp bot

The bot is built, but it cannot send a real message until someone on the team does these steps. They take a Facebook account and a phone with WhatsApp. Meta's own guide: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started

**Never put a token or a phone number in this repository or in a chat.** They go only into Vercel's settings.

## Part 1: test it with your own phones

1. Open https://developers.facebook.com/apps and choose **Create App**. Pick **Connect with customers through WhatsApp**.
2. Choose **Start using the API**. Meta gives you a free test number. Add your own phones under **To**. Third-party guides say a test number reaches at most 5 phones.
3. In Vercel, open the Simmmer project, then **Settings**, then **Environment Variables**, and add:

| Name | What to put there |
|---|---|
| `WHATSAPP_TOKEN` | The access token from Meta's API Setup page. The first one stops working after about a day |
| `WHATSAPP_PHONE_ID` | The **Phone number ID** on the same page (not the phone number) |
| `WHATSAPP_APP_SECRET` | Meta app, **App settings**, **Basic**, **App secret** |
| `WHATSAPP_VERIFY_TOKEN` | Any long word you make up |
| `CRON_SECRET` | Another long word you make up, at least 16 letters and numbers |
| `SIMMMER_MANAGER` | Manager's phone with country code, then a language: `919800000001 en` |
| `SIMMMER_WORKERS` | Workers' phones, separated by commas: `919800000002 hi, 919800000003 gu` |
| `SIMMMER_PLACE` | Leave out for the example kitchen, or a place such as `23.03,72.58` |

   Languages: `en` English, `hi` हिन्दी, `gu` ગુજરાતી, `mr` मराठी, `bn` বাংলা, `ta` தமிழ், `te` తెలుగు, `kn` ಕನ್ನಡ.

4. In Vercel, open **Deployments** and choose **Redeploy**, so the settings take effect.
5. In the Meta app, open the WhatsApp **Configuration** page. Callback URL: `https://simmmer-nu.vercel.app/api/whatsapp`. Verify token: the word from `WHATSAPP_VERIFY_TOKEN`. Save, then subscribe to **messages**.
6. Send "hi" to the test number from your phone. The bot should ask for your language.

The manager's message goes out once a day, between about 5:30 and 6:30 PM India time. WhatsApp only delivers it if that phone wrote to the bot in the last 24 hours. Part 2 removes that limit.

## Part 2: for a real workplace

1. Ask each person first, and add only those who agree. To remove someone, delete their number in Vercel and redeploy.
2. Get a lasting token (Meta **Business Settings**, **System users**) and add a real phone number that is not already used in the WhatsApp app.
3. Add a payment method in Meta. Since 1 October 2026 Meta [charges for replies too](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages.md). Check the current India rate before you promise a cost.
4. In WhatsApp Manager, create the two templates below in each language you use, category **Utility**, and wait for approval. Then add `SIMMMER_TEMPLATES` = `on` in Vercel and redeploy.
5. Have a native speaker check each language first.

The bot has no sensor data for a real workplace yet, so it gives outdoor heat only and says so.

## What it keeps

No database. Phone numbers of the manager and workers sit in Vercel's settings. For anyone else, the language and role stay in the server's short-term memory and disappear when it restarts. Numbers and messages are never written to the logs.

## Template texts

Paste each text as it is. Examples for the variables: place, date, heat, heavy work hours, rest.

### English (`en`)

Name `simmmer_manager`, with two quick reply buttons: `Yes, I will` and `No, I can't`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 Drink water often

Can you do this?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 Drink water often
🤝 If you feel dizzy, stop and tell someone
```

### हिन्दी (`hi`)

Name `simmmer_manager`, with two quick reply buttons: `हाँ, करूँगा/गी` and `नहीं हो पाएगा`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 बार-बार पानी पिएँ

क्या आप यह कर सकते हैं?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 बार-बार पानी पिएँ
🤝 चक्कर आए तो काम रोकें और किसी को बताएँ
```

### ગુજરાતી (`gu`)

Name `simmmer_manager`, with two quick reply buttons: `હા, કરીશ` and `ના, નહીં થાય`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 વારંવાર પાણી પીઓ

શું તમે આ કરી શકશો?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 વારંવાર પાણી પીઓ
🤝 ચક્કર આવે તો કામ રોકો અને કોઈને કહો
```

### मराठी (`mr`)

Name `simmmer_manager`, with two quick reply buttons: `हो, करेन` and `नाही जमणार`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 वारंवार पाणी प्या

तुम्ही हे करू शकता का?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 वारंवार पाणी प्या
🤝 चक्कर आली तर काम थांबवा आणि कोणाला तरी सांगा
```

### বাংলা (`bn`)

Name `simmmer_manager`, with two quick reply buttons: `হ্যাঁ, করব` and `না, পারব না`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 বারবার জল খান

আপনি কি এটা করতে পারবেন?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 বারবার জল খান
🤝 মাথা ঘুরলে কাজ থামান এবং কাউকে বলুন
```

### தமிழ் (`ta`)

Name `simmmer_manager`, with two quick reply buttons: `ஆம், செய்கிறேன்` and `இல்லை, முடியாது`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 அடிக்கடி தண்ணீர் குடியுங்கள்

உங்களால் இதைச் செய்ய முடியுமா?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 அடிக்கடி தண்ணீர் குடியுங்கள்
🤝 தலைசுற்றினால் வேலையை நிறுத்தி யாரிடமாவது சொல்லுங்கள்
```

### తెలుగు (`te`)

Name `simmmer_manager`, with two quick reply buttons: `అవును, చేస్తాను` and `లేదు, కుదరదు`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 తరచుగా నీళ్లు తాగండి

మీరు ఇది చేయగలరా?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 తరచుగా నీళ్లు తాగండి
🤝 కళ్లు తిరిగితే పని ఆపి ఎవరికైనా చెప్పండి
```

### ಕನ್ನಡ (`kn`)

Name `simmmer_manager`, with two quick reply buttons: `ಹೌದು, ಮಾಡುತ್ತೇನೆ` and `ಇಲ್ಲ, ಆಗುವುದಿಲ್ಲ`

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
💪 {{4}}
🪑 {{5}}
💧 ಆಗಾಗ ನೀರು ಕುಡಿಯಿರಿ

ನೀವು ಇದನ್ನು ಮಾಡಬಹುದೇ?
```

Name `simmmer_worker`, no buttons

```
Simmmer: {{1}}
{{2}}

🌡️ {{3}}
🪑 {{4}}
💧 ಆಗಾಗ ನೀರು ಕುಡಿಯಿರಿ
🤝 ತಲೆ ಸುತ್ತಿದರೆ ಕೆಲಸ ನಿಲ್ಲಿಸಿ, ಯಾರಿಗಾದರೂ ಹೇಳಿ
```
