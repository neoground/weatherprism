import {t as tr} from './locale.ts'

// Keep its decoded image across seeks.
export function WeatherScene(host, input) {
  if (!input || input.mode === 'off' || input.packageId !== 'robins-retreat' || input.timestamp == null) {
    host.hidden = true
    host.replaceChildren()
    return
  }
  let image = host.querySelector('img')
  if (!image) {
    image = new Image()
    image.onerror = () => {
      if (image.parentNode === host) WeatherScene(host, null)
    }
    host.replaceChildren(image, document.createElement('span'))
    image.src = document.querySelector('#concept')?.content || './concept.webp'
  }
  host.classList.toggle('ambient',input.mode==='animated'&&input.motion)
  image.dataset.observedAt = String(input.timestamp)
  image.dataset.illumination = input.conditions.illumination ?? 'unknown'
  image.alt = tr('Robin in a cottage garden after a shower')
  host.lastElementChild.textContent = tr('Robin’s Retreat · Concept art')
  host.hidden = false
}
