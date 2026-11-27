import { useEffect, useRef, useState } from 'react'
import styles from '../styles/Home.module.css'

// ─── Popup affichée à l'arrivée sur le site ──────────────────────────────────
// Les textes se modifient ici.
const TITRE   = 'Version non à jour'
const MESSAGE = "La version actuelle de mon portfolio n'est pas à jour : certaines informations peuvent ne plus correspondre à ma situation actuelle."
const SUITE   = 'Bonne visite !'
const BOUTON  = 'Continuer la visite'

// Affichée une fois par session : elle ne réapparaît pas quand on recharge la
// page (bouton « porte » de la barre de navigation), seulement lors d'une nouvelle visite.
const CLE_SESSION = 'portfolio-avis-version-vu'

export default function AvisVersion() {
  const [ouvert, setOuvert] = useState(false)
  const dialogueRef = useRef(null)

  const fermer = () => {
    try { sessionStorage.setItem(CLE_SESSION, '1') } catch (e) {}
    setOuvert(false)
  }

  useEffect(() => {
    let dejaVu = false
    try { dejaVu = sessionStorage.getItem(CLE_SESSION) === '1' } catch (e) {}
    if (!dejaVu) setOuvert(true)
  }, [])

  useEffect(() => {
    if (!ouvert) return
    dialogueRef.current?.focus({ preventScroll: true })
    const onKey = (e) => { if (e.key === 'Escape') fermer() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ouvert])

  if (!ouvert) return null

  return (
    <div className={styles.avisVersion} onClick={fermer}>
      <div
        ref={dialogueRef}
        tabIndex={-1}
        className={styles.avisVersionInner}
        role="dialog"
        aria-modal="true"
        aria-labelledby="avis-version-titre"
        aria-describedby="avis-version-texte"
        onClick={e => e.stopPropagation()}
      >
        <button className={styles.helpModalClose} onClick={fermer} aria-label="Fermer">×</button>
        <h2 id="avis-version-titre" className={styles.avisVersionTitre}>{TITRE}</h2>
        <p id="avis-version-texte" className={styles.avisVersionTexte}>{MESSAGE}</p>
        <p className={styles.avisVersionTexte}>{SUITE}</p>
        <button className={styles.avisVersionBouton} onClick={fermer}>{BOUTON}</button>
      </div>
    </div>
  )
}
