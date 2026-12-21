# Concode certification

A free, server-checked exam that gives a Verified certificate. Runs on Cloudflare Workers.

- `worker/` is the API and the live exam rooms (one Durable Object per attempt).
- `web/` is the exam page. The Worker serves it, so there is one address and no cross-site setup.
- `SETUP.md` lists every manual step.
- Pages: `/` exam, `/verify` public certificate check, `/admin` owner review, `/setup-keys` one-time key maker.

## Identity and certificates
- After a pass, the learner's browser seals their details and photos with your public key. The server stores only sealed text and cannot read it. Only your private key file can open it (in the admin page).
- You review, then approve. The server signs the certificate with an Ed25519 key. Anyone can check a certificate on `/verify`, and their browser re-checks the signature itself.
- The public page shows only name, course, date, id and status. Never the score, photos or documents.
- Sealed files are deleted a set number of days after review. Certificates stay.

## How an exam stays honest
- Questions and answer keys live in D1 and in the exam room. The browser only ever receives the current question.
- Questions and answer choices are shuffled per attempt on the server.
- Every question has a timer that the server runs. The browser clock is never trusted.
- Leaving the tab, or dropping the connection for too long, fails the attempt on the server.
- The score is added up on the server. Passing means strictly above 80%.

## Local development
```bash
cd cert/worker
npm install
npm run verify       # checks the question bank and runs every output question in Python
npm run seed:local   # local database with the sample bank
npm run dev          # http://localhost:8787
```

`worker/bank/sample-bank.json` holds dummy questions for testing only. The real questions are in `bank.json` in the private repo `Concode-bank`; the deploy loads them using the `BANK_TOKEN` secret. After changing them, run the "Deploy certification" workflow by hand.
