// The concept is visible only in local previews. No station weather is inferred.
export async function WeatherScene(host, { packageId, timestamp, conditions, motion, mode }) {
  if (mode === 'off' || packageId !== 'robins-retreat' || timestamp == null) return
  const image = new Image()
  image.alt = 'Robin in a cottage garden after a shower'
  image.src = document.querySelector('#concept')?.content || './concept.png'
  await image.decode()
  const caption = document.createElement('span')
  caption.textContent = 'Robin’s Retreat · Concept art'
  host.replaceChildren(image, caption)
  host.hidden = false
}
