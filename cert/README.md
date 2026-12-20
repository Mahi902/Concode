# Concode certification

A free, server-checked exam that gives a Verified certificate. Runs on Cloudflare Workers.

- `worker/` is the API and the live exam rooms (one Durable Object per attempt).
- `web/` is the exam page. The Worker serves it, so there is one address and no cross-site setup.
- `SETUP.md` lists every manual step.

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

The sample bank (`worker/bank/sample-bank.json`) is only for testing. The real 4,000 questions are never committed here.
