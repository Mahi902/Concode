# Certification setup: every step you have to do

Everything is free. You never paste a Cloudflare or GitHub token into a chat. Tokens only go into GitHub's secrets page.

## Part 1: the exam engine (this part)

### 1. Make a Cloudflare account
1. Go to https://dash.cloudflare.com/sign-up and sign up with your email.
2. Open the email Cloudflare sends and verify your address.
3. You do not need to add a card. Workers, D1 and Durable Objects (the SQLite kind) are on the free plan.

### 2. Pick your workers.dev name
1. In the dashboard, open **Workers & Pages** in the left menu.
2. If it asks you to choose a subdomain, choose one (for example `mahi902`). Your exam site will live at `https://concode-cert.<that name>.workers.dev`.
3. If it never asks, that is fine. The first deploy may ask later; if the workflow fails with a message about a subdomain, come back here.

### 3. Copy your Account ID
1. In **Workers & Pages**, look at the right-hand side of the page for **Account ID**.
2. Copy it. It is a long string of letters and numbers.

### 4. Make an API token
1. Click your profile icon (top right), then **My Profile**, then **API Tokens**.
2. Click **Create Token**, then use the **Edit Cloudflare Workers** template.
3. Under Permissions, click **Add more** and add: **Account**, **D1**, **Edit**.
4. Under Account Resources, choose your account only.
5. Click **Continue to summary**, then **Create Token**.
6. Copy the token now. Cloudflare shows it only once.

### 5. Put both values into GitHub
1. Open https://github.com/Mahi902/Concode and go to **Settings**, then **Secrets and variables**, then **Actions**.
2. Click **New repository secret**. Name: `CLOUDFLARE_ACCOUNT_ID`. Value: the Account ID from step 3. Save.
3. Click **New repository secret** again. Name: `CLOUDFLARE_API_TOKEN`. Value: the token from step 4. Save.

### 6. Deploy
1. Open the **Actions** tab, choose **Deploy certification**, click **Run workflow**.
2. Wait for it to turn green. It checks the questions, makes the database, loads the private question bank (if `BANK_TOKEN` is set), and deploys.
3. If it turns red, open the failed step and send me the error text. Do not send tokens.

### 7. Try the exam
1. Open `https://concode-cert.<your name>.workers.dev`.
2. The test exam uses 10 questions from the 43 sample ones. Leaving the tab for more than a few seconds should fail it.

### 8. Clean up old tokens
1. The GitHub token you pasted into the earlier chat should be deleted: GitHub, **Settings**, **Developer settings**, **Personal access tokens**, delete it.
2. If you want me to push for you again, make a new one limited to the Concode repo, and delete it when we are done.

## Part 2: switch on identity checks and certificates

Do this after Part 1 works. All three pages below are on your exam site, at `https://concode-cert.<your name>.workers.dev`.

### 9. Add your signature picture (optional, you can do it later)
1. Sign your name with a dark pen on plain white paper.
2. Take a clear photo or scan. Crop it close to the signature.
3. Save it as `signature.png`. The name must be exactly that. A transparent background looks best.
4. On GitHub open your Concode repo, then the `cert` folder, then the `web` folder.
5. Click **Add file**, then **Upload files**, drop `signature.png` in, and click **Commit changes**.
6. Until you do this, certificates show your printed name in italic where the signature goes.

### 10. Make your keys
1. On your own computer, open `https://concode-cert.<your name>.workers.dev/setup-keys`.
2. Click **Make my keys**. Wait a few seconds.
3. Click **Download vault-private.jwk.json**. This file opens every learner's ID photo. Keep copies somewhere private and safe (a password manager and a USB stick). If you lose it, stored documents can never be opened again. Never put it on GitHub or in a chat.
4. In GitHub: your Concode repo, **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. Make three secrets. For each one, copy the name and the value from the page exactly:
   - `ADMIN_TOKEN`
   - `SIGNING_KEY`
   - `VAULT_PUBLIC_KEY`
5. Close the key page.

### 11. Switch it on
1. Open the **Actions** tab, choose **Deploy certification**, click **Run workflow**.
2. Wait for the green tick. If a red message says a secret is wrong, it tells you which one. Fix it and run again.
3. Open your exam site. The first page should now say you receive a signed certificate after the exam.

### 12. Try everything once
1. Take the test exam. The answers file lets you pass (you need 9 of 10).
2. On the result screen, fill in the form. For testing, use your own name, any adult birth date, and any two clear photos (one pretending to be an ID, one of a face).
3. Open `https://concode-cert.<your name>.workers.dev/admin`. Type your `ADMIN_TOKEN` and choose your `vault-private.jwk.json` file. Click **Unlock**.
4. Click the waiting submission. You should see the details and both photos. Click **Approve and issue certificate**.
5. Go back to the exam page link you were given (or the private link on the waiting screen) and click **View and download your certificate**.
6. Press **Print or save as PDF** and choose Save as PDF.
7. Open the certificate link on your phone, or scan the QR code on the certificate. It should say valid.
8. In the admin page, open **Certificates**, revoke it with a reason, and reload the certificate page. It should show a red REVOKED stamp. Click **Restore** to undo.

### What you must decide before real learners use it
- Minimum age. It is set to 18 (`MIN_AGE` in `cert/worker/wrangler.toml`).
- How many days encrypted photos are kept after review. It is set to 30 (`RETENTION_DAYS`).
- The title printed under your signature. It says "Creator of Concode" (in `cert/web/verify.html`, the `SIGNER` line).
- The privacy page and consent wording. The form has a short consent line, but get proper wording checked for the countries your learners live in.

## Later parts (steps will be added here as each part is built)
- Camera checks: nothing to set up.
- Accounts: a Google or GitHub sign-in app, and a Cloudflare Turnstile widget.
- Real question bank: the 4,000 questions are uploaded privately and never put in this repo. Then set `PAPER_SIZE` to 200.
