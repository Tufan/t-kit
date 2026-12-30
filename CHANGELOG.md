# Changelog

What has changed in the kit, and what it means for an app already built from
it.

**Your app does not update itself, and there is no update command.** Once you
create an app it is yours - it has no connection back here, and nothing in
this file is applied to it automatically. See
[docs/updating.md](docs/updating.md).

The version your app started from is the `version` in its `package.json`.
Entries below that number are things you already have.

---

## How to read an entry

Each one is written for an AI assistant deciding whether a change is worth
applying to an app that has since moved on. Every entry says:

- **What changed**, and why it might matter to an existing app.
- **Files** it touches.
- **Applying it** - whether it can be copied across as-is, or needs adapting
  to whatever the app has become.

Where an entry touches something the person may well have deleted - the
examples, the docs - it says so. Deleting those is a normal thing to do and
they should never be restored uninvited.

---

## 0.3.1 - 2026-12-30

### Security: Better Auth 1.7.32

**What changed.** Better Auth goes from 1.7.2 to 1.7.32, which closes two
holes that matter to apps built from this kit:

- With emailed links and Google sign-in both on, someone who knew a person's
  email address could sign in as them
  ([advisory](https://github.com/advisories/GHSA-965c-763c-88jm)).
- With Google sign-in on, someone who had not been added could still get an
  account, even though sign-up is closed.

**Files.** `package.json`, `package-lock.json`, `src/lib/schema/auth.ts`
(`issuer` is no longer `.notNull()`).

**Applying it.** Do this for every app, soonest for any with Google sign-in on.
The order matters, because the new version stops filling in the `issuer`
column:

1. In `src/lib/schema/auth.ts`, change `issuer: text('issuer').notNull()` to
   `issuer: text('issuer')`. If the app has no `issuer` line, skip steps 1 and 2.
2. Run `npm run db:push` against the live database. The old version carries on
   working after this.
3. Run `npm install better-auth@1.7.32 --save-exact`, then `npm run build`, then
   deploy.

Deploying before step 2 stops people signing in with Google for the first time.

### Security: Next.js 16.5.3

**What changed.** Next.js goes from 16.4.6 to 16.5.3, which includes security
fixes.

**Files.** `package.json`, `package-lock.json`.

**Applying it.** Worth doing for every app. Run
`npm install next@16.5.3 --save-exact`, then `npm run build`, then deploy. If
the app is already on something newer, skip it.

---

## 0.3.0 - 2026-12-03

### Only people you have added can sign in

**What changed.** Sign-up is closed by default. Before, anyone who could
receive a link, or who had a Google account, got their own account just by
signing in. That did not matter while links were only printed in the terminal,
but it did as soon as email or Google sign-in was connected. Now
`npm run add-person their@email.com` lets someone in, setup adds the owner,
and the login page says why it refused someone.

It also fixes Google sign-in for the account setup makes. Its email was marked
unverified, so Google refused to connect to it until they had used a link once.

**Files.** `src/lib/auth.ts` (`disableSignUp`, twice),
`scripts/add-person.mjs` (new), `package.json` (the `add-person` line),
`src/app/login/` (all three files), `scripts/signin-link.mjs` (last line),
`scripts/setup.mjs` (step 6), `docs/add-ons/letting-people-in.md` (new).

**Applying it.** Worth it for any app that is not meant for the public. Ask
first: if strangers are supposed to sign up, skip it. Everyone who already has
an account keeps it, so look through the `user` table for anyone who should
not be there. Copy `add-person.mjs` across as it is and add its `package.json`
line. In `auth.ts`, add `disableSignUp: true` by hand to every sign-in method
the app has, including `emailOTP` if it was added. Run `add-person` for the
owner before deploying, so they cannot be locked out. The `setup.mjs` change
does not matter to an app that is already set up.

### Next.js 16.4.6

**What changed.** Next.js goes from 16.3.4 to 16.4.6, which includes security
fixes.

**Files.** `package.json`, `package-lock.json`.

**Applying it.** Worth doing for every app. Run
`npm install next@16.4.6 --save-exact`, then `npm run build`, then deploy. If
the app is already on something newer, skip it.

---

## 0.2.2 - 2026-11-20

### Google sign-in always asks which account

**What changed.** "Continue with Google" now shows Google's account chooser
every time. Before, Google quietly reused whichever account had been picked
last. So someone who picked the wrong account once (a partner's, a work
account) was stuck with it: every later click went straight back in as that
account, or straight back to an error if that account had no access, with no
way to choose another. Found in a real app on 20 Nov 2026.

The cost is one extra click for people with a single Google account, who now
see the chooser with just their account in it.

**Files.** `src/lib/auth.ts` (the `socialProviders` line at the bottom).

**Applying it.** Only relevant if the app has Google sign-in switched on
(`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` set). Make the same change by
hand rather than copying the file, since apps often change this file: add
`prompt: 'select_account'` to the Google settings, keeping anything else the
app has there (for example `disableSignUp`), e.g.
`google: { ...googleCredentials, prompt: 'select_account' }`. Redeploy for it
to take effect. Nothing to change in Google's own settings.

---

## 0.2.1 - 2026-10-01

### `signin-link` no longer calls every fresh link expired

**What changed.** On a computer set to UK time during British Summer Time
(late March to late October), `npm run signin-link` said "That link has
expired" even straight after asking for one, so there was no way in until
the clocks went back. Codespaces and Vercel run on UTC, which is why it only
showed up on a laptop.

The expiry is stored as a UTC time with no time zone attached, and the
database driver reads such times back as the computer's local time, which
puts them an hour early in summer. The script now asks the database how many
minutes are left, so the computer's clock setting no longer matters. Signing
in through the app itself was never affected; only this helper script was.

**Files.** `scripts/signin-link.mjs` (the `select` near the bottom, and the
expiry check and minutes-left lines after it).

**Applying it.** Copy the file across as-is unless the app has changed it.
If it has, make the same change by hand: select
`extract(epoch from (expires_at - (now() at time zone 'utc'))) / 60 as mins_left`
instead of `expires_at`, and use that number for both the "expired" check
and the "valid for about N minutes" line. Nothing to redeploy: the script
only runs on your own machine.

---

## 0.2.0 - 2026-09-09

### Sign-in works in a Codespace

**What changed.** Signing in from a Codespace failed with `Invalid origin` in
the dev server's output, and nothing happening in the browser. The app worked
out its own address in `next.config.ts` using Next's `env` option, which only
inlines values into the browser bundle - so the server, which is what checks
the origin, never saw it and fell back to `localhost:3000` or the deployed
address instead.

Working out the address now lives in `src/lib/base-url.ts` and is read at
runtime. It also puts a Codespace ahead of the Vercel variables, which
matters because `vercel env pull` writes those into your `.env.local` - so a
Codespace has both, and the Codespace one is the address you are looking at.

That alone was not enough. GitHub's port forwarding rewrites the browser's
`Origin` header to `http://localhost:3000` on its way to the app, so even
with the address right, every sign-in was refused. `auth.ts` now trusts that
address too, but only while `CODESPACE_NAME` is set - it never is on Vercel,
so nothing is loosened once deployed.

And one more: setup itself wrote `BETTER_AUTH_URL=<your live address>` into
`.env.local` after the first deploy, so `signin-link` knew where the app
was. `BETTER_AUTH_URL` overrides everything, so in a Codespace that pinned
the app to Vercel's address while the browser was on `app.github.dev`. Setup
no longer writes it in a Codespace; both the app and `signin-link` work the
address out for themselves there.

**Files.** `src/lib/base-url.ts` (new), `src/lib/auth.ts`, `next.config.ts`,
`scripts/setup.mjs`, `docs/when-it-goes-wrong.md`.

**Applying it.** Worth taking if you ever work in a Codespace; harmless
otherwise, since it resolves to the same address it did before on a laptop or
once deployed.

Copies across as-is unless you have changed how `baseURL` is worked out in
`auth.ts`, in which case take the ordering - `BETTER_AUTH_URL`, then
Codespace, then Vercel, then localhost - rather than the file.

**If your app was set up from 0.1.0 in a Codespace**, the line is already in
your `.env.local` and the fixes above will not help until it is gone. Delete
the `BETTER_AUTH_URL` line and restart `npm run dev`.

### The lockfile matches `package.json` again

**What changed.** `package-lock.json` had been generated before `eslint` was
dropped and `vercel` added, so the first `npm install` after creating a
project rewrote it - an eleven-thousand-line diff on a new person's very
first `git status`. Every pinned version is the same before and after;
nothing actually moved. Regenerated so the diff does not happen.

**Files.** `package-lock.json`.

**Applying it.** Nothing to do - your own first `npm install` already did
this for you.

### One way in, and setup checks everything before it builds anything

**What changed.** There were two ways to start - the template, or `npx degit`
- and only one of them left you with a repository. The `degit` route made
setup invent a project name and offer to create a repository, which is where
people ended up with a live app whose code was saved nowhere.

Now the template is the only documented route, so a repository always exists.
Setup's first step checks everything it needs - Node, Git, a repository of
your own, GitHub signed in, Vercel signed in, and whether your `.vercel.app`
address is free - and stops on any of them rather than warning and carrying
on. Nothing is created until they all pass, so a failure costs you nothing.

Your project also takes its name from your repository now, instead of asking
for one separately. Your code, your project and your address stay in step
without your having to keep them that way.

**Files.** `scripts/setup.mjs`, `README.md`, `docs/when-it-goes-wrong.md`,
`docs/before-your-session*.md`.

**Applying it.** Nothing to do if your app is already set up - it only
changes how a *new* app is created, and your project, repository and address
already exist. Setup stays safe to re-run.

Worth taking if you re-run setup on a second machine, since the version you
have will ask for a project name that this one derives. Otherwise ignore it.

If you have deleted `docs/`, ignore the documentation half. Do not put it
back.

**One thing to know either way:** setup now stops if it cannot reach your
repository on GitHub, where before it warned and carried on. It tests that by
asking git, so however your machine already authenticates is fine. If you
re-run setup somewhere that has never been signed in to GitHub, `gh auth
login` is the usual fix.

### Google sign-in turns itself on when its credentials are set

**What changed.** Setting up Google sign-in used to take two steps: put the
credentials in `.env.local`, *and* uncomment a `socialProviders` block in
`src/lib/auth.ts`. Doing one without the other left it half-working with no
obvious sign of why. Now `socialProviders` reads the two environment
variables directly, and the login page grows a **Continue with Google**
button when it finds them. An app with no Google credentials is unaffected
and still shows the emailed-link form alone.

**Files.** `src/lib/auth.ts`, `src/app/login/page.tsx`,
`src/app/login/google-button.tsx` (new), `docs/add-ons/google-login.md`.

**Applying it.** Worth having if you use Google sign-in, or might later.
About twenty lines in total.

`src/lib/auth.ts` is infrastructure most apps never touch, so the change
usually copies across unchanged - but check first, because an app that has
added its own auth plugins or providers will have a different `betterAuth`
call. Keep what is there and add the Google branch to it rather than
replacing the file.

The login page is more likely to have been restyled. Take the *behaviour* -
render the button only when both `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set - and fit it to the page as it now looks,
rather than overwriting it.

If the app has deleted `docs/`, ignore the documentation part of this entry.
Do not put the file back.

---

## 0.1.0

The starting point: Next.js 16, Drizzle and Neon Postgres, Better Auth with
emailed sign-in links, Tailwind 4, the three example apps, and `npm run
setup` to deploy it all to Vercel.
