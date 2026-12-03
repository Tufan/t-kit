# Letting people in

Your app is closed. Only email addresses you have added can sign in, however
they try: link, code or Google. Setup added yours.

## Add someone

```bash
npm run add-person someone@example.com
```

They can sign in straight away, on your live site too. There is nothing to
deploy. They need a way to get their link first: either
[real emails](sending-email.md) or [Google](google-login.md).

Each person sees only their own data. If you want people to share the same
list or calendar, ask your AI assistant for that separately.

## Let anyone sign up

Only do this if your app really is for strangers. Anyone who finds the address
will be able to make an account and use whatever you pay for, such as AI or
emails.

Ask your AI assistant:

> "Open sign-up to anyone: remove `disableSignUp` everywhere it appears in
> src/lib/auth.ts. Before you do, check that every page and action only shows
> people their own data."
