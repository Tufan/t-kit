import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { magicLink } from 'better-auth/plugins'
import { db } from './db'
import * as schema from './schema/auth'
import { resolveBaseURL } from './base-url'

// Where the app is reachable - localhost, a Codespace, or your live site.
// Sign-in is rejected if this does not match the address in the browser.
const baseURL = resolveBaseURL()

const googleCredentials =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      }
    : null

export const auth = betterAuth({
  baseURL,
  database: drizzleAdapter(db, { provider: 'pg', schema }),

  // GitHub's port forwarding rewrites the browser's Origin header to
  // localhost:3000 on its way to the app, even though the browser is on the
  // app.github.dev address. So in a Codespace that address has to be trusted
  // too, or every sign-in is refused as "Invalid origin". Vercel never sets
  // CODESPACE_NAME, so this is empty once deployed.
  trustedOrigins: process.env.CODESPACE_NAME ? ['http://localhost:3000'] : [],

  // Sign-up is closed: only people already in the `user` table can sign in.
  // Add someone with `npm run add-person their@email.com`. That is what each
  // `disableSignUp` below does, so any new sign-in method needs it too.
  // See docs/add-ons/letting-people-in.md.
  plugins: [
    magicLink({
      disableSignUp: true,
      sendMagicLink: async ({ email, url }) => {
        // Until you connect an email service, the sign-in link is printed
        // here in the terminal (and in your Vercel logs). Copy and paste it
        // into your browser to sign in.
        //
        // To send real emails, see docs/add-ons/sending-email.md
        console.log(`\n  Sign-in link for ${email}:\n  ${url}\n`)
      },
    }),
  ],

  // Google sign-in turns itself on once GOOGLE_CLIENT_ID and
  // GOOGLE_CLIENT_SECRET are set, and the login page grows a Google button to
  // match. Until then this is empty and the emailed link is the only way in.
  // See docs/add-ons/google-login.md.
  //
  // prompt: 'select_account' makes Google ask which account every time.
  // Without it, Google quietly reuses whichever account was picked last, so
  // someone who picks the wrong one (a partner's, a work account) can never
  // get back to the chooser to pick the right one.
  socialProviders: googleCredentials
    ? { google: { ...googleCredentials, disableSignUp: true, prompt: 'select_account' } }
    : {},
})
