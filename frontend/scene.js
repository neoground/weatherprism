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
    const light = document.createElement('div')
    light.className = 'scene-light'
    light.setAttribute('aria-hidden','true')
    host.replaceChildren(image, light, document.createElement('span'))
    image.src = document.querySelector('#concept')?.content || './concept.webp'
  }
  host.classList.toggle('ambient',input.mode==='animated'&&input.motion)
  // Blend translucent lighting over the same decoded artwork. The ambient
  // animation runs on a separate layer so its phase survives every update.
  const elevation = input.conditions.solarElevation
  const light = image.nextElementSibling
  const dusk = elevation == null ? 0 : Math.max(0, 1 - Math.abs(elevation - 2) / 12)
  const night = elevation == null ? 0 : Math.min(1, Math.max(0, (5 - elevation) / 16))
  light.style.setProperty('--dusk', String(dusk))
  light.style.setProperty('--night', String(night))
  image.dataset.observedAt = String(input.timestamp)
  image.dataset.illumination = input.conditions.illumination ?? 'unknown'
  image.alt = tr('Robin in a cottage garden after a shower')
  host.lastElementChild.textContent = tr('Robin’s Retreat · Concept art')
  host.hidden = false
}
