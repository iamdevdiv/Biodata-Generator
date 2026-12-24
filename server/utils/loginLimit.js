// Failed login attempts, counted in memory. They reset when the server restarts.
const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_ACCOUNT = 5 // one email from one address
const MAX_PER_ADDRESS = 20 // any email from one address

const failures = new Map()

const current = (key) => {
  const entry = failures.get(key)
  if (entry && Date.now() - entry.since > WINDOW_MS) failures.delete(key)
  return failures.get(key)
}

const keys = (req, email) => [`${req.ip}|${email}`, req.ip]

export function isLoginBlocked(req, email) {
  const [account, address] = keys(req, email)
  return (current(account)?.count || 0) >= MAX_PER_ACCOUNT || (current(address)?.count || 0) >= MAX_PER_ADDRESS
}

export function recordLoginFailure(req, email) {
  for (const key of keys(req, email)) {
    const entry = current(key) || { count: 0, since: Date.now() }
    entry.count += 1
    failures.set(key, entry)
  }
}

export function clearLoginFailures(req, email) {
  failures.delete(keys(req, email)[0])
}
