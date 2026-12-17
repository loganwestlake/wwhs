// Sends a push notification to every device that turned notifications on.
// Runs as a Vercel serverless function at /api/notify.
//
// Who can send: only moderators and the admin. The caller sends their Firebase login token;
// this function checks it with Google, then reads the device list from the database *with that
// same token*. The database rules only let moderators read that list, so a student's token is refused.
//
// Setup (once, in Vercel → Project → Settings → Environment Variables):
//   VAPID_PRIVATE_KEY = the private key that matches VAPID_PUBLIC_KEY below (never put it in this repo)
import webpush from 'web-push'
import { createRemoteJWKSet, jwtVerify, decodeJwt } from 'jose'

const PROJECT_ID = 'wwhs-pro'
const DB_URL = process.env.WWHS_DB_URL || 'https://wwhs-pro-default-rtdb.firebaseio.com'
const VAPID_PUBLIC_KEY = 'BM8g4bzC6gd-cVjA6xmPhnlIz7kyEbDAib-NYgNH0C-hyAAvxr2ySWHHX__F0rkQbOrCvEgQIePFZUkfj2QT9-c'
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
// Local testing with the Firebase emulators only: their tokens are unsigned.
const EMULATOR = !!process.env.FIREBASE_AUTH_EMULATOR_HOST
const NS = process.env.WWHS_DB_NS   // emulator database name, local testing only

export const config = { maxDuration: 60 }

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  let raw = ''
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error('too big') }
  return JSON.parse(raw || '{}')
}
function reply(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n)

async function checkToken(token) {
  if (EMULATOR) return decodeJwt(token)
  const { payload } = await jwtVerify(token, JWKS, { issuer: 'https://securetoken.google.com/' + PROJECT_ID, audience: PROJECT_ID })
  return payload
}

export default async function handler(req, res) {
  // Never crash without saying why: the app shows this message to the moderator.
  try { return await send(req, res) } catch (err) {
    console.error(err)
    return reply(res, 500, { error: 'Notification server error: ' + (err && err.message ? err.message : String(err)).slice(0, 200) })
  }
}

async function send(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' })
  const priv = String(process.env.VAPID_PRIVATE_KEY || '').trim().replace(/^["']|["']$/g, '').trim()
  if (!priv) return reply(res, 503, { error: 'Notifications aren’t set up yet: VAPID_PRIVATE_KEY is missing in Vercel.' })

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return reply(res, 401, { error: 'Sign in first.' })
  try { await checkToken(token) } catch { return reply(res, 401, { error: 'Your login expired. Sign in again.' }) }

  let body
  try { body = await readBody(req) } catch { return reply(res, 400, { error: 'Bad request.' }) }
  const title = clip(body.title, 80), text = clip(body.body, 300)
  const url = typeof body.url === 'string' && /^#\/[\w\-/?=&.%]{0,190}$/.test(body.url) ? body.url : '#/activity'
  if (title.length < 2) return reply(res, 400, { error: 'Add a title.' })

  // The rules only let moderators read the device list, so this read is also the permission check.
  const auth = (NS ? 'ns=' + encodeURIComponent(NS) + '&' : '') + 'auth=' + encodeURIComponent(token)
  const listRes = await fetch(`${DB_URL}/push.json?${auth}`)
  if (listRes.status === 401 || listRes.status === 403) return reply(res, 403, { error: 'Only moderators can send notifications.' })
  if (!listRes.ok) return reply(res, 502, { error: 'Couldn’t reach the database.' })
  const all = (await listRes.json()) || {}

  const devices = []
  for (const [uid, subs] of Object.entries(all)) for (const [key, s] of Object.entries(subs || {})) {
    if (s && s.endpoint && s.keys) devices.push({ uid, key, sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } } })
  }

  try { webpush.setVapidDetails('https://wwhs.pro', VAPID_PUBLIC_KEY, priv) }
  catch (err) { return reply(res, 500, { error: 'VAPID_PRIVATE_KEY in Vercel isn’t right (' + err.message + '). Paste it again with nothing before or after it, then redeploy.' }) }
  const payload = JSON.stringify({ title, body: text, url, tag: clip(body.tag, 60) || undefined, at: Date.now() })
  let sent = 0, failed = 0, removed = 0
  const gone = []
  // Send in batches so a big school doesn't open thousands of connections at once.
  for (let i = 0; i < devices.length; i += 100) {
    await Promise.all(devices.slice(i, i + 100).map(async (d) => {
      try {
        await webpush.sendNotification(d.sub, payload, { TTL: 60 * 60 * 24 * 3, urgency: 'high', timeout: 10000 })
        sent++
      } catch (err) {
        // 404 / 410: that browser unsubscribed or the app was removed. Forget the device.
        if (err && (err.statusCode === 404 || err.statusCode === 410)) gone.push(d)
        else failed++
      }
    }))
  }
  await Promise.all(gone.map(async (d) => {
    const r = await fetch(`${DB_URL}/push/${encodeURIComponent(d.uid)}/${encodeURIComponent(d.key)}.json?${auth}`, { method: 'DELETE' }).catch(() => null)
    if (r && r.ok) removed++
  }))
  return reply(res, 200, { devices: devices.length - gone.length, sent, failed, removed })
}
