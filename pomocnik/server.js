// Pomocnik tapety: pobiera dane z Lineara, Slacka i Kalendarza Google
// i udostępnia je tylko na tym komputerze (127.0.0.1). Start: node pomocnik/server.js
const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const PORT = 8770
const ENV_FILE = path.join(__dirname, '.env')
const SECRET_FILE = path.join(__dirname, '..', 'prawy', 'secret.js')

function loadEnv() {
	const env = {}
	if (!fs.existsSync(ENV_FILE)) return env
	for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
		const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)
		if (match && match[2]) env[match[1]] = match[2]
	}
	return env
}

// Hasło między tapetą a pomocnikiem: tworzy się samo przy pierwszym starcie.
// Bez niego dowolna strona w przeglądarce mogłaby czytać Twoje dane.
function loadSecret() {
	if (fs.existsSync(SECRET_FILE)) {
		const match = fs.readFileSync(SECRET_FILE, 'utf8').match(/'([a-f0-9]{48})'/)
		if (match) return match[1]
	}
	const secret = crypto.randomBytes(24).toString('hex')
	fs.writeFileSync(SECRET_FILE, `const HELPER_TOKEN = '${secret}'\n`)
	return secret
}

async function getJson(url, options) {
	const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) })
	if (!response.ok) throw new Error('HTTP ' + response.status)
	return response.json()
}

async function linear(env) {
	const query = `{ viewer { assignedIssues(first: 20, filter: { state: { type: { in: ["started", "unstarted"] } } }) {
		nodes { identifier title state { type } } } } }`
	const data = await getJson('https://api.linear.app/graphql', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: env.LINEAR_API_KEY },
		body: JSON.stringify({ query }),
	})
	if (data.errors) throw new Error(data.errors[0].message)
	return data.data.viewer.assignedIssues.nodes
		.sort((a, b) => (b.state.type === 'started') - (a.state.type === 'started'))
		.slice(0, 5)
		.map(issue => issue.identifier + ' ' + issue.title)
}

async function slackCall(env, method, params = {}) {
	const data = await getJson('https://slack.com/api/' + method + '?' + new URLSearchParams(params), {
		headers: { Authorization: 'Bearer ' + env.SLACK_USER_TOKEN },
	})
	if (!data.ok) throw new Error(data.error)
	return data
}

// Tylko liczby: treść wiadomości nie trafia na tapetę.
async function slack(env) {
	const me = await slackCall(env, 'auth.test')
	const count = async query => (await slackCall(env, 'search.messages', { query, count: 1 })).messages.total
	const mentions = await count(`<@${me.user_id}> after:yesterday`)
	const direct = await count('to:me after:yesterday')
	return ['wzmianki dziś: ' + mentions, 'prywatne dziś: ' + direct]
}

async function calendar(env) {
	const data = await getJson(env.CALENDAR_URL + '?' + new URLSearchParams({ token: env.CALENDAR_TOKEN || '' }))
	if (data.error) throw new Error(data.error)
	return data.events
}

const SOURCES = {
	zadania: { load: linear, needs: 'LINEAR_API_KEY' },
	slack: { load: slack, needs: 'SLACK_USER_TOKEN' },
	spotkania: { load: calendar, needs: 'CALENDAR_URL' },
}

// wynik trzymamy 2 minuty, żeby nie odpytywać serwisów zbyt często
let cache = { time: 0, data: null }

async function collect() {
	if (cache.data && Date.now() - cache.time < 2 * 60 * 1000) return cache.data
	const env = loadEnv()
	const result = {}
	await Promise.all(
		Object.entries(SOURCES).map(async ([name, source]) => {
			if (!env[source.needs]) return (result[name] = { status: 'off' })
			try {
				result[name] = { status: 'ok', items: await source.load(env) }
			} catch (error) {
				console.log(name + ': ' + error.message)
				result[name] = { status: 'error' }
			}
		}),
	)
	cache = { time: Date.now(), data: result }
	return result
}

const secret = loadSecret()

http
	.createServer(async (request, response) => {
		const url = new URL(request.url, 'http://127.0.0.1')
		const allowed =
			request.headers.host === '127.0.0.1:' + PORT &&
			url.pathname === '/dane' &&
			url.searchParams.get('token') === secret
		if (!allowed) {
			response.writeHead(403)
			return response.end()
		}
		response.writeHead(200, {
			'Content-Type': 'application/json; charset=utf-8',
			'Access-Control-Allow-Origin': '*',
		})
		response.end(JSON.stringify(await collect()))
	})
	.listen(PORT, '127.0.0.1', () => console.log('Pomocnik działa: http://127.0.0.1:' + PORT))
