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
2. Wait for it to turn green. It checks the questions, makes the database, loads the sample bank, and deploys.
3. If it turns red, open the failed step and send me the error text. Do not send tokens.

### 7. Try the exam
1. Open `https://concode-cert.<your name>.workers.dev`.
2. The test exam uses 10 questions from the 43 sample ones. Leaving the tab for more than a few seconds should fail it.

### 8. Clean up old tokens
1. The GitHub token you pasted into the earlier chat should be deleted: GitHub, **Settings**, **Developer settings**, **Personal access tokens**, delete it.
2. If you want me to push for you again, make a new one limited to the Concode repo, and delete it when we are done.

## Later parts (steps will be added here as each part is built)
- Accounts: a Google or GitHub sign-in app, and a Cloudflare Turnstile widget.
- Camera checks: nothing to set up.
- Certificates: you generate a signing key on your own computer with a script I will write, and you add the private half as a Worker secret.
- Vault: a new private GitHub repo and a fine-grained token limited to it, plus an encryption key pair made on your own computer.
- Real question bank: the 4,000 questions are uploaded privately and never put in this repo.
