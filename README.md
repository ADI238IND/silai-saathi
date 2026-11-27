# Silai Saathi · सिलाई साथी
Team VisFuh | Build for Bharat | Livelihoods and small business

A Hindi/Hinglish counter book for neighbourhood trouser-alteration shops. Record the customer's instructions against the existing paper token, hear the measurement back, correct it and confirm before cutting.

## Start
Run `docker compose up --build` and open http://localhost:3000. No account, keys, environment variables, packages or build step. Without Docker, run `python3 -m http.server 3000` from this folder.

## Try the counter
1. Select **Bolo**, allow the browser microphone and say “Token sattais, navy pant, ek inch chhoti, aaj shaam chhe baje.”
2. After read-back say “Dedh inch, ek inch nahi.” The measurement becomes 1.5 inches. The token and pickup stay the same.
3. Say “Haan, save karo.” Reload and check the single saved token.
4. Say “Aaj shaam ke orders batao.” The book lists today's orders from 16:00 in pickup order.
5. Try another order without a time. The draft asks for the missing detail. Say “Radd karo” to discard it.

Use **Wispr Flow or keyboard** to dictate into the instruction field with the device's dictation shortcut, then select Review instruction. This uses the same parser and review path. Browser recognition requires a supported browser, microphone permission and usually network access. Use HTTPS or localhost. Hindi speech synthesis depends on installed voices. The app itself stores confirmed orders in this browser's localStorage. A speech provider can process microphone input. No customer contact data, analytics or application backend.

## Scope
Small vocabulary of Hindi, Hinglish and English for trouser/jeans length alterations. One garment per token. Today, tomorrow and upcoming weekdays in India time; same weekday means today. Say a time including morning/evening or AM/PM. The prototype needs review by the tailor before saving. One counter device per shop. Browser data clearing loses the book. Real accent and workshop-noise trials are pending.

## Verify
Run `node --test test.mjs` for parser, date and ledger tests. No packages required. To test voice manually, use the above script, repeat with microphone permission denied, and compare the evening list with morning and evening pickups. AI-assisted implementation from the team's Round 1 specification.
