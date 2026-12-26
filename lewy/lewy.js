const POGODA_URL =
	'https://api.open-meteo.com/v1/forecast?latitude=51.79&longitude=21.59&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,sunrise,sunset&timezone=Europe%2FWarsaw&forecast_days=3'

const KODY = {
	0: 'bezchmurnie',
	1: 'prawie bezchmurnie',
	2: 'częściowe zachmurzenie',
	3: 'pochmurno',
	45: 'mgła',
	48: 'mgła z szadzią',
	51: 'lekka mżawka',
	53: 'mżawka',
	55: 'gęsta mżawka',
	56: 'marznąca mżawka',
	57: 'marznąca mżawka',
	61: 'lekki deszcz',
	63: 'deszcz',
	65: 'ulewa',
	66: 'marznący deszcz',
	67: 'marznący deszcz',
	71: 'lekki śnieg',
	73: 'śnieg',
	75: 'duży śnieg',
	77: 'krupa śnieżna',
	80: 'przelotny deszcz',
	81: 'przelotny deszcz',
	82: 'gwałtowna ulewa',
	85: 'przelotny śnieg',
	86: 'przelotny śnieg',
	95: 'burza',
	96: 'burza z gradem',
	99: 'burza z gradem',
}

function updateClock() {
	const date = new Date()

	document.querySelector('.godzina').textContent = String(date.getHours()).padStart(2, '0')
	document.querySelector('.minuta').textContent = String(date.getMinutes()).padStart(2, '0')
	document.querySelector('.sekunda').textContent = String(date.getSeconds()).padStart(2, '0')

	document.querySelector('.data').textContent = date.toLocaleDateString('pl-PL', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	})
}

async function updateWeather() {
	try {
		const response = await fetch(POGODA_URL)
		const dane = await response.json()

		document.querySelector('#stopnie').textContent = Math.round(dane.current.temperature_2m) + '°C'
		document.querySelector('#opis').textContent = KODY[dane.current.weather_code]
		document.querySelector('#jutro').textContent =
			'jutro ' + Math.round(dane.daily.temperature_2m_max[1]) + '° · ' + KODY[dane.daily.weather_code[1]]
		document.querySelector('#wschod').textContent = 'wschód ' + dane.daily.sunrise[0].slice(-5)
		document.querySelector('#zachod').textContent = 'zachód ' + dane.daily.sunset[0].slice(-5)
	} catch (error) {
		console.log(error)
		document.querySelector('#opis').textContent = 'brak połączenia'
	}
}

function updateDayOfYear() {
	const date = new Date()
	const year = date.getFullYear()

	const today = Date.UTC(year, date.getMonth(), date.getDate())
	const day = (today - Date.UTC(year, 0, 0)) / 86400000
	const allDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000

	document.querySelector('#dzien-roku').textContent = 'dzień roku ' + day + '/' + allDays
}

if (window.wallpaperRegisterMediaPropertiesListener) {
	window.wallpaperRegisterMediaPropertiesListener(event => {
		document.querySelector('#utwor').textContent = event.title || 'Nic nie gra'
		document.querySelector('#wykonawca').textContent = event.artist || ''
	})

	window.wallpaperRegisterMediaThumbnailListener(event => {
		const okladka = document.querySelector('#okladka')
		okladka.src = event.thumbnail
		okladka.hidden = false
	})

	window.wallpaperRegisterMediaTimelineListener(event => {
		const procent = event.duration ? (event.position / event.duration) * 100 : 0
		document.querySelector('#postep').style.width = procent + '%'
	})
}

updateClock()
updateWeather()
updateDayOfYear()

setInterval(updateClock, 1000)
setInterval(updateWeather, 15 * 60 * 1000)
setInterval(updateDayOfYear, 60 * 1000)
