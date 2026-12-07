# Setting up sign-in (free, about 15 minutes)

Sign-in is optional for students. These steps turn it on for your copy of TerpLaunch.
Each part is independent: you can do just one.

| Part | What it turns on | Cost |
|---|---|---|
| A. Google | The "Continue with Google" button | Free |
| B. Gmail app password | Emailing the 6-digit sign-in codes, reminders and seat alerts | Free |
| C. The `.env` file | Tells TerpLaunch your keys | — |

Until you finish part B, email sign-in still works on your own computer: the code is printed in the
PowerShell window where TerpLaunch is running instead of being emailed.

> **Keep the keys private.** Never paste them into a chat, a document, or GitHub. They go only in the
> `.env` file on your computer, which is already excluded from GitHub.

## A. Google sign-in

1. Go to **console.cloud.google.com** and sign in with your Google account.
2. At the top, open the project picker and choose **New project**. Name it `TerpLaunch`, then **Create**.
   Make sure the new project is selected.
3. In the search bar, type **Google Auth Platform** (older screens call it **OAuth consent screen**) and open it.
   Click **Get started** and fill in:
   - App name: `TerpLaunch`
   - User support email: your email
   - Audience: **External**
   - Contact email: your email
   
   Agree to the policy and click **Create**.
4. Open **Audience**. Under **Test users**, add your own Gmail address (and any teammates who will test).
   While the app is in "Testing", only these people can sign in with Google. When you're ready for anyone
   to sign in, click **Publish app**. TerpLaunch only asks for name and email, so Google doesn't require a review.
5. Open **Clients** and click **Create client**:
   - Application type: **Web application**
   - Name: `TerpLaunch local`
   - Under **Authorized redirect URIs**, click **Add URI** and enter exactly:
     `http://localhost:3000/api/auth/google/callback`
   
   Click **Create**.
6. Copy the **Client ID** and **Client secret** shown before you close the window. You'll paste them in part C.
   Google shows the secret only once. If you lose it, open the client and add a new secret (the site needs only
   the current one). If Google asks whether to use this client for AI-powered agents, say no: the site doesn't use that.
   Under **Authorized JavaScript origins** leave it empty: the address in step 5 goes only under **Authorized redirect URIs**
   (putting it in the origins box gives "can't contain a path").

## B. Gmail app password (for emailing codes)

Use a personal Gmail account. School accounts (like terpmail) usually block app passwords.

1. Go to **myaccount.google.com**, open **Security**, and turn on **2-Step Verification** if it isn't on.
   Google requires it for app passwords.
2. Go to **myaccount.google.com/apppasswords**.
3. Type the name `TerpLaunch` and click **Create**.
4. Copy the 16-letter password Google shows. You'll paste it in part C.
   (Spaces don't matter.) You can delete this password anytime from the same page.

The codes will come from this Gmail address. Gmail allows about 500 emails a day, which is plenty for testing.

## C. Put the keys in `.env`

1. Open PowerShell in your `terplaunch` folder (the same place you run `npm.cmd start`).
2. Run this. If Notepad asks to create a new file, click **Yes**.

   ```bash
   notepad .env
   ```

3. Paste these lines at the bottom, replacing each `paste-...` with your value. Leave out a pair you didn't set up.
   (If the file already has these names with nothing after the `=`, because you copied `.env.example`, you can
   type your values there instead. Either way works.)

   ```text
   GOOGLE_CLIENT_ID=paste-client-id-here
   GOOGLE_CLIENT_SECRET=paste-client-secret-here
   SMTP_USER=yourname@gmail.com
   SMTP_PASS=paste-app-password-here
   ```

4. Save and close Notepad.
5. Restart TerpLaunch: click in its PowerShell window, press **Ctrl+C**, then run `npm.cmd start` again.

When it starts, look for a line like:

```text
Sign-in: Google on · email codes sent by email
```

Open **http://localhost:3000** (use `localhost`, not `127.0.0.1`, or Google sign-in won't match) and click **Sign in**.

### Check that email works

1. Open **http://localhost:3000/me/reminders**. The note saying this copy "isn't connected to an email account
   yet" should be gone.
2. Click **Email me** on any date, type your email address and continue. A 6-digit code should arrive within a
   minute. The first time, look in **Spam** too and mark it "Not spam", so later reminders land in your inbox.
3. Type the code. Your reminder now shows under **Emails scheduled**, and it will arrive at 8 a.m. College Park
   time on the day you picked.

## If something goes wrong

| What you see | What to do |
|---|---|
| Google says **redirect_uri_mismatch** | In part A step 5, the redirect URI must be exactly `http://localhost:3000/api/auth/google/callback`. |
| Google says **access blocked** or the app isn't verified | Add your email as a test user (part A step 4), or publish the app. |
| "We couldn't send the email" | Check `SMTP_USER` and `SMTP_PASS` in `.env`, and that 2-Step Verification is on. The PowerShell window shows the exact error. "Username and Password not accepted" means the app password is wrong or was deleted: make a new one (part B). |
| The code never arrives | Look in Spam. Check `SMTP_USER` is the same Gmail account you made the app password in. |
| The startup line still says **off** | The `.env` file must be in the `terplaunch` folder and named exactly `.env` (not `.env.txt`). |

## Later: putting TerpLaunch online

When the site has a real web address, add that address's redirect URI in part A step 5
(for example `https://yoursite.example/api/auth/google/callback`) and set `PUBLIC_URL` in `.env` to the address.
