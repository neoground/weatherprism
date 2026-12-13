const find = selector => document.querySelector(selector)
const labels = {
  outHumidity: 'Relative humidity', barometer: 'Sea-level pressure',
  windSpeed: 'Wind speed', windDir: 'Wind from', rain: 'Interval rain'
}

function reading(data, key) {
  const value = data.values[key]
  const number = document.createElement('span')
  if (!Number.isFinite(value)) {
    number.textContent = 'Unavailable'
    number.className = 'missing'
    return number
  }
  const digits = ['outHumidity', 'windDir'].includes(key) ? 0 : 1
  number.textContent = value !== 0 && Math.abs(value) < 0.05 && key === 'rain'
    ? '<0.1' : value.toFixed(digits)
  const unit = document.createElement('small')
  unit.textContent = data.units[key]
  number.append(unit)
  return number
}

async function showScene(data) {
  const host = find('#scene')
  const button = find('#toggle')
  try {
    const { WeatherScene } = await import('./scene.js')
    await WeatherScene(host, {
      packageId: 'robins-retreat', timestamp: data.observedAt, mode: 'static',
      conditions: { windSpeed: data.values.windSpeed ?? null }, motion: false
    })
    button.hidden = host.hidden
    button.onclick = () => {
      host.hidden = !host.hidden
      button.setAttribute('aria-pressed', String(!host.hidden))
    }
  } catch {
    host.hidden = true
  }
}

async function load() {
  const response = await fetch('./data/current.json', { cache: 'no-store' })
  if (!response.ok) throw Error('Report unavailable')
  const data = await response.json()
  if (data.schemaVersion !== 1) throw Error('Unknown report format')
  const status = find('#status')
  if (data.observedAt === null) {
    status.textContent = 'No archive observations available.'
    return
  }
  const date = new Date(data.observedAt * 1000)
  const time = find('time')
  time.dateTime = date.toISOString()
  time.textContent = date.toLocaleString('en-GB', {
    timeZone: data.timeZone, dateStyle: 'full', timeStyle: 'short'
  }) + ' · ' + data.timeZone
  find('h1').textContent = data.station
  if ('outTemp' in data.values) find('#temperature').append(reading(data, 'outTemp'))
  else find('#temperature').hidden = true
  find('#interval').textContent = data.intervalSeconds / 60 + ' minute archive interval'
  for (const [key, label] of Object.entries(labels)) {
    if (!(key in data.values)) continue
    const group = document.createElement('div')
    const term = document.createElement('dt')
    term.textContent = label
    const detail = document.createElement('dd')
    detail.append(reading(data, key))
    group.append(term, detail)
    find('dl').append(group)
  }
  find('article').hidden = false
  if (data.demo) {
    status.textContent = 'Synthetic station · Sample observation'
    showScene(data)
  } else {
    const update = () => {
      const late = Date.now() / 1000 - data.observedAt > 2 * data.intervalSeconds
      status.textContent = late ? 'Stale observation · Check station report' : 'Latest archive observation'
    }
    update()
    setInterval(update, 30000)
  }
}

load().catch(() => {
  find('#status').textContent = 'Unable to read this report. Check the station data and reload.'
})
