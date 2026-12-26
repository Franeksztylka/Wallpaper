const $ = selector => document.querySelector(selector)
const SVG_NS = 'http://www.w3.org/2000/svg'
let typingRun = 0

// skraca długie teksty, żeby nie wychodziły poza swoje miejsce
function short(text, max) {
	return text.length > max ? text.slice(0, max - 1) + '…' : text
}

function wait(ms) {
	return new Promise(resolve => setTimeout(resolve, ms))
}

function greeting() {
	const hour = new Date().getHours()
	return (hour >= 5 && hour < 18 ? 'Dzień dobry ' : 'Dobry wieczór ') + CONFIG.imie
}

function showScreen(id) {
	document.querySelectorAll('.screen').forEach(screen => screen.classList.toggle('active', screen.id === id))
	if (id === 'work') updateEvents()
	if (id === 'edit') renderEditor()
}

async function showMenu() {
	const run = ++typingRun
	const text = greeting()
	$('#typed').textContent = ''
	$('#choice').classList.remove('show')
	showScreen('menu')

	await wait(600)
	for (const letter of text) {
		if (run !== typingRun) return
		$('#typed').textContent += letter
		await wait(60 + Math.random() * 100)
	}
	await wait(300)
	if (run === typingRun) $('#choice').classList.add('show')
}

function fillList(id, x, y, lines, max) {
	$(id).replaceChildren(
		...lines.map((line, index) => {
			const element = document.createElementNS(SVG_NS, 'text')
			element.setAttribute('x', x)
			element.setAttribute('y', y + index * 20)
			element.textContent = short(line, max)
			return element
		}),
	)
}

function updateEvents() {
	const now = new Date()
	const upcoming = CONFIG.spotkania
		.map(event => ({ ...event, start: new Date(event.data + 'T' + event.godzina) }))
		.filter(event => event.start >= now)
		.sort((a, b) => a.start - b.start)
		.slice(0, 5)

	const lines = upcoming.map(event => {
		const today = event.start.toDateString() === now.toDateString()
		const day = today ? '' : event.start.toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' }) + ' '
		return day + event.godzina + '  ' + event.tytul
	})

	fillList('#events', 448, 84, lines.length ? lines : [CONFIG.brakSpotkan || 'brak spotkań'], 30)
}

function updateClock() {
	const now = new Date()
	const time = now.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
	$('#work-clock').textContent = time
}

// ---------- Mój wieczór: cele do odhaczania ----------
function createSvg(tag, attributes) {
	const element = document.createElementNS(SVG_NS, tag)
	for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
	return element
}

// punkt na pierścieniu; kąt 0 to góra
function ringPoint(angle) {
	const radians = ((angle - 90) * Math.PI) / 180
	return (220 + 100 * Math.cos(radians)).toFixed(1) + ' ' + (170 + 100 * Math.sin(radians)).toFixed(1)
}

// odhaczone cele pamiętamy tylko na dany dzień, więc po północy zerują się same
function loadDone() {
	try {
		const saved = JSON.parse(localStorage.getItem('wieczor'))
		if (saved && saved.date === new Date().toDateString()) return saved.done
	} catch (error) {
		console.log(error)
	}
	return []
}

function toggleGoal(goal) {
	const done = loadDone()
	const next = done.includes(goal) ? done.filter(item => item !== goal) : [...done, goal]
	localStorage.setItem('wieczor', JSON.stringify({ date: new Date().toDateString(), done: next }))
	renderGoals()
}

const MAX_GOALS = 4
const allGoals = [...new Set([...CONFIG.cele, ...CONFIG.biblioteka])].slice(0, 12)

// wybór z edytora zostaje zapamiętany; bez niego obowiązują cele z config.js
function loadGoals() {
	try {
		const saved = JSON.parse(localStorage.getItem('cele'))
		if (Array.isArray(saved)) {
			const valid = saved.filter(goal => allGoals.includes(goal)).slice(0, MAX_GOALS)
			if (valid.length) return valid
		}
	} catch (error) {
		console.log(error)
	}
	return CONFIG.cele.slice(0, MAX_GOALS)
}

let goals = loadGoals()

function chooseGoal(goal) {
	const chosen = goals.includes(goal)
	// zostaje co najmniej jeden cel i najwyżej cztery
	if (chosen ? goals.length === 1 : goals.length === MAX_GOALS) return
	goals = chosen ? goals.filter(item => item !== goal) : [...goals, goal]
	localStorage.setItem('cele', JSON.stringify(goals))
	createGoals()
	renderGoals()
	renderEditor()
}

function renderEditor() {
	$('#edit-info').textContent = 'wybrane ' + goals.length + ' z ' + MAX_GOALS
	$('#options').replaceChildren(
		...allGoals.map((goal, index) => {
			const x = index % 2 ? 360 : 90
			const y = 92 + Math.floor(index / 2) * 33
			const chosen = goals.includes(goal)
			const button = createSvg('g', {
				class: chosen ? 'button option chosen' : 'button option',
				tabindex: 0,
				role: 'button',
				'aria-pressed': chosen,
			})
			const label = createSvg('text', { x: x + 8, y: y + 20, class: 'left' })
			label.textContent = (chosen ? '●  ' : '○  ') + short(goal, 26)
			button.append(createSvg('rect', { class: 'hit', x, y, width: 240, height: 30 }), label)
			button.addEventListener('click', () => chooseGoal(goal))
			button.addEventListener('keydown', event => {
				if (event.key === 'Enter' || event.key === ' ') chooseGoal(goal)
			})
			return button
		}),
	)
}

function createGoals() {
	$('#segments').replaceChildren()
	$('#goals').replaceChildren()
	const step = 360 / goals.length
	goals.forEach((goal, index) => {
		const large = step > 180 ? 1 : 0
		const arc = 'M' + ringPoint(index * step + 3) + 'A100 100 0 ' + large + ' 1 ' + ringPoint((index + 1) * step - 3)
		$('#segments').append(createSvg('path', { class: 'segment', d: arc }))

		const y = 62 + index * 40
		const button = createSvg('g', { class: 'button goal', tabindex: 0, role: 'button' })
		const label = createSvg('text', { x: 376, y: y + 22 })
		button.append(createSvg('rect', { class: 'hit', x: 370, y, width: 280, height: 34 }), label)
		button.addEventListener('click', () => toggleGoal(goal))
		button.addEventListener('keydown', event => {
			if (event.key === 'Enter' || event.key === ' ') toggleGoal(goal)
		})
		$('#goals').append(button)
	})
}

function renderGoals() {
	const done = loadDone()
	const segments = document.querySelectorAll('.segment')
	let count = 0

	document.querySelectorAll('.goal').forEach((button, index) => {
		const isDone = done.includes(goals[index])
		if (isDone) count++
		segments[index].classList.toggle('done', isDone)
		button.setAttribute('aria-pressed', isDone)
		button.querySelector('text').textContent = (isDone ? '●  ' : '○  ') + short(goals[index], 30)
	})

	$('#done-count').textContent = count + '/' + goals.length
	$('#done-message').textContent =
		count === 0 ? 'na dobry start' : count === goals.length ? 'komplet, brawo' : 'dobry początek'
}

function fillStaticData() {
	const { united, ksiazka } = CONFIG

	fillList('#tasks', 24, 84, CONFIG.zadania.slice(0, 5).map(task => '○ ' + task), 32)
	fillList('#slack', 24, 258, CONFIG.slack.slice(0, 3), 32)

	$('#match').textContent = short(united.mecz + ' · ' + united.kiedy, 28)
	$('#book').textContent = short(ksiazka.tytul, 22) + ' · s. ' + ksiazka.strona + ' / ' + ksiazka.stron
	const read = ksiazka.stron ? Math.min(ksiazka.strona / ksiazka.stron, 1) : 0
	$('#progress').setAttribute('width', 248 * read)
}

document.querySelectorAll('.button[data-go]').forEach(button => {
	const open = () => {
		typingRun++
		if (button.dataset.go === 'menu') showMenu()
		else showScreen(button.dataset.go)
	}
	button.addEventListener('click', open)
	button.addEventListener('keydown', event => {
		if (event.key === 'Enter' || event.key === ' ') open()
	})
})

// Wallpaper Engine: po dłuższej przerwie (np. zablokowany komputer) wraca do powitania
let pausedAt = 0
window.wallpaperPropertyListener = {
	setPaused(isPaused) {
		if (isPaused) pausedAt = Date.now()
		else if (pausedAt && Date.now() - pausedAt > 60 * 1000) showMenu()
	},
}

// ---------- dane z pomocnika (Linear, Slack, kalendarz) ----------
// Źródło niepodłączone zostawia wpisy z config.js.
async function loadHelperData() {
	if (typeof HELPER_TOKEN === 'undefined') return
	try {
		const response = await fetch('http://127.0.0.1:8770/dane?token=' + HELPER_TOKEN)
		const data = await response.json()

		if (data.zadania.status === 'ok') CONFIG.zadania = data.zadania.items
		if (data.zadania.status === 'error') CONFIG.zadania = ['błąd pobierania']
		if (data.slack.status === 'ok') CONFIG.slack = data.slack.items
		if (data.slack.status === 'error') CONFIG.slack = ['błąd pobierania']
		if (data.spotkania.status === 'ok') {
			CONFIG.spotkania = data.spotkania.items
			CONFIG.brakSpotkan = 'brak spotkań'
		}
		if (data.spotkania.status === 'error') {
			CONFIG.spotkania = []
			CONFIG.brakSpotkan = 'błąd pobierania'
		}
	} catch (error) {
		console.log(error)
		CONFIG.zadania = CONFIG.slack = ['pomocnik nie działa']
		CONFIG.spotkania = []
		CONFIG.brakSpotkan = 'pomocnik nie działa'
	}
	fillStaticData()
	updateEvents()
}

fillStaticData()
loadHelperData()
setInterval(loadHelperData, 3 * 60 * 1000)
createGoals()
renderGoals()
setInterval(renderGoals, 60 * 1000)
updateClock()
setInterval(updateClock, 1000)
setInterval(updateEvents, 60 * 1000)
showMenu()
