// ─── Animations ambiantes SVG ─────────────────────────────────────────────────
//
// Les éléments animés (feuillage, plante suspendue, téléphone) sont sortis du
// grand SVG de la chambre et placés chacun dans un petit <svg> superposé au
// pixel près (même position, même ordre d'affichage, même découpe).
// Ces petits <svg> sont animés par la carte graphique (Web Animations API, mêmes
// images-clés et mêmes durées qu'avant) : le navigateur n'a plus besoin de
// recalculer et de repeindre les ~7 000 tracés de la chambre à chaque image.

const SVG_NS = 'http://www.w3.org/2000/svg'

// Images-clés : [progression de 0 à 1, transformation]
const IMAGES_CLES = {
  svgLeaf0: [[0, 'rotate(0deg)'], [0.3, 'rotate(4deg)'], [0.6, 'rotate(-2.5deg)'], [1, 'rotate(0deg)']],
  svgLeaf1: [[0, 'rotate(0deg)'], [0.2, 'rotate(-3deg)'], [0.55, 'rotate(2deg)'], [0.8, 'rotate(-1.5deg)'], [1, 'rotate(0deg)']],
  svgLeaf2: [[0, 'rotate(0deg)'], [0.4, 'rotate(3.5deg)'], [0.7, 'rotate(0deg)'], [0.85, 'rotate(-2deg)'], [1, 'rotate(0deg)']],
  svgLeaf3: [[0, 'rotate(-2deg)'], [0.35, 'rotate(0deg)'], [0.65, 'rotate(3deg)'], [1, 'rotate(-2deg)']],
  svgPlante: [[0, 'rotate(0deg)'], [0.25, 'rotate(2.5deg)'], [0.75, 'rotate(-2deg)'], [1, 'rotate(0deg)']],
  svgTelephone: [
    [0,    'translate(0px, 0px) rotate(0deg)'],
    [0.7,  'translate(0px, 0px) rotate(0deg)'],
    [0.71, 'translate(-3px, 0px) rotate(-2deg)'],
    [0.72, 'translate(3px, 0px) rotate(2deg)'],
    [0.73, 'translate(-3px, 0px) rotate(-2deg)'],
    [0.74, 'translate(3px, 0px) rotate(2deg)'],
    [0.75, 'translate(-2px, 0px) rotate(-1deg)'],
    [0.76, 'translate(0px, 0px) rotate(0deg)'],
    [0.78, 'translate(0px, -18px) rotate(-3deg)'],
    [0.81, 'translate(2px, -6px) rotate(1deg)'],
    [0.83, 'translate(0px, 0px) rotate(0deg)'],
    [1,    'translate(0px, 0px) rotate(0deg)'],
  ],
}

// Mêmes animations en @keyframes CSS (utilisées si un élément doit rester animé sur place)
const KEYFRAMES = Object.entries(IMAGES_CLES).map(([nom, cles]) =>
  `@keyframes ${nom} {\n${cles.map(([p, t]) => `  ${+(p * 100).toFixed(4)}% { transform: ${t}; }`).join('\n')}\n}`
).join('\n')

// Liste des éléments à animer, avec les mêmes réglages qu'auparavant.
function collectTargets(svgEl) {
  const targets = []

  // ── Feuillage ────────────────────────────────────────────────────────────────
  const feuillage = svgEl.querySelector('#feuillage')
  if (feuillage) {
    const leaves = Array.from(feuillage.children)
    const list = leaves.length > 0 ? leaves : [feuillage]
    list.forEach((leaf, i) => {
      targets.push({
        el: leaf, groupe: 'feuillage', origineY: 1, origine: '50% 100%',
        nom: `svgLeaf${i % 4}`, duree: 2.5 + (i % 3) * 1, delai: -(i * 1.1),
      })
    })
  }

  // ── Plante suspendue ─────────────────────────────────────────────────────────
  const plante = svgEl.querySelector('#plante-suspendue')
  if (plante) {
    targets.push({
      el: plante, groupe: 'plante-suspendue', origineY: 0, origine: '50% 0%',
      nom: 'svgPlante', duree: 8, delai: -3,
    })
  }

  // ── Téléphone ────────────────────────────────────────────────────────────────
  const telephone = svgEl.querySelector('#telephone')
  if (telephone) {
    targets.push({
      el: telephone, groupe: 'telephone', origineY: 0.5, origine: '50% 50%',
      nom: 'svgTelephone', duree: 10, delai: null,
    })
  }

  return targets
}

// Animation CSS directement sur l'élément SVG (comportement d'origine, en secours).
function animateInPlace(t) {
  const s = t.el.style
  s.transformBox = 'fill-box'
  s.transformOrigin = t.origine
  s.animation = `${t.nom} ${t.duree}s ease-in-out infinite`
  if (t.delai !== null) s.animationDelay = `${t.delai}s`
}

function intersect(a, b) {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y)
  return { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) }
}

// Zone de découpe héritée par l'élément (cadre du SVG ∩ clip-path rectangulaires
// des groupes parents). Renvoie null si on ne peut pas la reproduire à l'identique
// (transformation, opacité, découpe non rectangulaire…) : l'élément est alors
// animé sur place comme avant.
function inheritedClip(svgEl, el) {
  const vb = svgEl.viewBox.baseVal
  if (!vb || !vb.width || !vb.height) return null
  let clip = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }
  for (let a = el.parentElement; a && a !== svgEl; a = a.parentElement) {
    for (const attr of Array.from(a.attributes)) {
      if (attr.name !== 'id' && attr.name !== 'clip-path') return null
    }
    const ref = a.getAttribute('clip-path')
    if (!ref) continue
    const id = (ref.match(/url\(\s*["']?#([^"')]+)["']?\s*\)/) || [])[1]
    const clipPath = id && svgEl.getElementById(id)
    const rect = clipPath && clipPath.children.length === 1 && clipPath.firstElementChild
    if (!rect || rect.tagName.toLowerCase() !== 'rect') return null
    if ((clipPath.getAttribute('clipPathUnits') || 'userSpaceOnUse') !== 'userSpaceOnUse') return null
    const m = rect.transform.baseVal.numberOfItems ? rect.transform.baseVal.consolidate().matrix : null
    if (m && (m.a !== 1 || m.b !== 0 || m.c !== 0 || m.d !== 1)) return null
    clip = intersect(clip, {
      x: rect.x.baseVal.value + (m ? m.e : 0),
      y: rect.y.baseVal.value + (m ? m.f : 0),
      w: rect.width.baseVal.value,
      h: rect.height.baseVal.value,
    })
  }
  return clip
}

// À appeler une fois le SVG inséré dans `container` (les dimensions des éléments
// doivent pouvoir être mesurées).
export function injectSvgAnimations(svgEl, container) {
  if (!svgEl) return

  // ── Injection des keyframes en premier ──────────────────────────────────────
  const style = document.createElementNS(SVG_NS, 'style')
  style.textContent = KEYFRAMES
  svgEl.insertBefore(style, svgEl.firstChild)

  const targets = collectTargets(svgEl)
  const animable = container && typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
  if (!animable) { targets.forEach(animateInPlace); return }

  // 1) Mesures avant tout déplacement
  const vb = svgEl.viewBox.baseVal
  const items = targets.map(t => {
    const clip = inheritedClip(svgEl, t.el)
    let box = null
    try { box = t.el.getBBox() } catch (e) { box = null }
    return { ...t, clip, box }
  })

  // 2) Ordre d'affichage d'origine (ordre du document)
  items.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1)

  // Attributs de présentation du SVG racine hérités par les tracés (ex. fill="none")
  const NON_HERITES = new Set(['id', 'class', 'style', 'width', 'height', 'viewBox', 'x', 'y', 'preserveAspectRatio', 'version', 'xmlns', 'xmlns:xlink'])
  const rootAttrs = Array.from(svgEl.attributes).filter(a => !NON_HERITES.has(a.name))

  // 3) Un calque de découpe par zone, puis un <svg> animé par élément
  const calques = new Map()
  items.forEach(t => {
    if (!t.clip || !t.box || !vb) { animateInPlace(t); return }
    const key = `${t.clip.x},${t.clip.y},${t.clip.w},${t.clip.h}`
    let calque = calques.get(key)
    if (!calque) {
      calque = document.createElement('div')
      // visibility:hidden → la boîte du calque ne capte pas la souris ;
      // seuls les tracés (visibility:visible) restent cliquables, comme avant.
      calque.style.cssText =
        `position:absolute;left:${t.clip.x - vb.x}px;top:${t.clip.y - vb.y}px;` +
        `width:${t.clip.w}px;height:${t.clip.h}px;overflow:hidden;visibility:hidden;`
      calques.set(key, calque)
    }

    const b = t.box
    const x0 = Math.floor(b.x), y0 = Math.floor(b.y)
    const w = Math.max(1, Math.ceil(b.x + b.width) - x0)
    const h = Math.max(1, Math.ceil(b.y + b.height) - y0)

    const s = document.createElementNS(SVG_NS, 'svg')
    rootAttrs.forEach(a => s.setAttribute(a.name, a.value))
    s.setAttribute('viewBox', `${x0} ${y0} ${w} ${h}`)
    s.setAttribute('width', w)
    s.setAttribute('height', h)
    s.dataset.svgAnim = t.groupe
    s.style.position = 'absolute'
    s.style.left = `${x0 - t.clip.x}px`
    s.style.top = `${y0 - t.clip.y}px`
    s.style.overflow = 'visible'
    s.style.visibility = 'hidden'
    // même point de rotation que transform-box: fill-box + transform-origin d'origine
    s.style.transformOrigin = `${b.x + b.width / 2 - x0}px ${b.y + b.height * t.origineY - y0}px`

    const g = document.createElementNS(SVG_NS, 'g')
    g.style.visibility = 'visible'
    s.appendChild(g)
    calque.appendChild(s)
    g.appendChild(t.el)

    // Même animation qu'en CSS (ease-in-out entre chaque image-clé, boucle infinie,
    // même décalage), mais sans événement « animationiteration » à chaque tour :
    // la page n'est pas réveillée inutilement.
    s.animate(
      IMAGES_CLES[t.nom].map(([offset, transform]) => ({ offset, transform, easing: 'ease-in-out' })),
      { duration: t.duree * 1000, delay: (t.delai || 0) * 1000, iterations: Infinity }
    )
  })

  calques.forEach(calque => container.appendChild(calque))
}

// ─── Pause / reprise ─────────────────────────────────────────────────────────

let fige = false

function appliquer(calque) {
  const enPause = fige || calque.dataset.svgPause === '1'
  calque.getAnimations().forEach(a => {
    if (enPause && a.playState !== 'paused') a.pause()
    else if (!enPause && a.playState === 'paused') a.play()
  })
}

function setPause(root, targets, enPause) {
  if (!root) return
  targets.forEach(id => {
    // calques animés créés ci-dessus
    root.querySelectorAll(`[data-svg-anim="${id}"]`).forEach(calque => {
      calque.dataset.svgPause = enPause ? '1' : '0'
      appliquer(calque)
    })
    // élément d'origine et ses enfants (animation CSS sur place)
    const el = root.querySelector(`#${id}`)
    if (!el) return
    const elements = el.children.length > 0 ? Array.from(el.children) : [el]
    elements.forEach(e => { e.style.animationPlayState = enPause ? 'paused' : 'running' })
    el.style.animationPlayState = enPause ? 'paused' : 'running'
  })
}

export function pauseSvgAnimations(root, targets = ['plante', 'feuillage', 'telephone']) {
  setPause(root, targets, true)
}

export function resumeSvgAnimations(root, targets = ['plante', 'feuillage', 'telephone']) {
  setPause(root, targets, false)
}

// Met toutes les animations de la chambre en pause (ex. pendant le jeu de ping-pong),
// puis les remet dans l'état demandé par pause/resumeSvgAnimations.
export function figerSvgAnimations(gel) {
  fige = gel
  if (typeof document === 'undefined') return
  document.querySelectorAll('[data-svg-anim]').forEach(appliquer)
}
