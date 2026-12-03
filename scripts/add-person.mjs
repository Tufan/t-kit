#!/usr/bin/env node
/**
 * Lets someone sign in to your app.
 *
 * Sign-up is closed, so only people added here can get in. They then sign in
 * with that email address, by link or with Google. Safe to run twice.
 *
 * Usage:  npm run add-person someone@example.com
 */

import { neon } from '@neondatabase/serverless'
import { randomUUID } from 'node:crypto'

// `npm run setup` passes the address as PERSON_EMAIL instead.
const email = (process.argv[2] || process.env.PERSON_EMAIL || '').trim().toLowerCase()

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('\n  Give one email address, like this:')
  console.error('  npm run add-person someone@example.com\n')
  process.exit(1)
}

if (!process.env.DATABASE_URL) {
  console.error('\n  DATABASE_URL is missing. Run: npx vercel env pull .env.local\n')
  process.exit(1)
}

const sql = neon(process.env.DATABASE_URL)

try {
  // email_verified: you are vouching for the address. Without it, Google
  // sign-in refuses to connect to an account it did not create.
  const [row] = await sql`
    insert into "user" (id, name, email, email_verified, created_at, updated_at)
    values (${randomUUID()}, '', ${email}, true, now(), now())
    on conflict (email) do update set email_verified = true, updated_at = now()
    returning (xmax = 0) as added
  `
  console.log(row.added ? `\n  ${email} can now sign in.\n` : `\n  ${email} could already sign in.\n`)
} catch (err) {
  console.error(`\n  Could not add ${email}: ${err.message}`)
  console.error('  If it says a table does not exist, run `npm run db:push` first.\n')
  process.exit(1)
}
