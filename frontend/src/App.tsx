import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'
import HealthStatus from './HealthStatus'
import { api, ApiError, hasToken, roleLabels, setForbiddenHandler, setToken, setUnauthorizedHandler, type Role, type TokenResponse, type User } from './api'
import { Consulta } from './consulta'
import { Corpus } from './corpus'
import { Dashboard } from './dashboard'
import { Generacion } from './generacion'
import { Historial } from './historial'
import { intendedPath } from './helpers'
import { Examen, Feedback } from './screens'

const STUDY: Role[] = ['student', 'teacher']

// Matriz rol → pantalla según docs/api-contract.md; el backend aplica los permisos reales (403).
// El orden importa: `/` lleva a la primera pantalla permitida (el Panel para el administrador).
const screens: { path: string; label: string; roles: Role[]; element: ReactNode; icon: ReactNode }[] = [
  { path: 'dashboard', label: 'Panel', roles: ['admin'], element: <Dashboard />, icon: <path d="M4 4h7v7H4zm9 0h7v4h-7zm0 6h7v10h-7zM4 13h7v7H4z" /> },
  { path: 'consulta', label: 'Consulta', roles: STUDY, element: <Consulta />, icon: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></> },
  { path: 'generacion', label: 'Generación', roles: STUDY, element: <Generacion />, icon: <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6M8 13h8m-8 4h5" /> },
  { path: 'corpus', label: 'Corpus', roles: ['teacher', 'admin'], element: <Corpus />, icon: <path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20M8 7h8" /> },
  { path: 'historial', label: 'Historial', roles: STUDY, element: <Historial />, icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  { path: 'examen', label: 'Examen', roles: STUDY, element: <Examen />, icon: <path d="M10 6h10M10 12h10M10 18h10M3 6l1.5 1.5L7 5m-4 7 1.5 1.5L7 11m-4 7 1.5 1.5L7 17" /> },
  { path: 'feedback', label: 'Feedback', roles: ['student', 'teacher', 'admin'], element: <Feedback />, icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
]

/** Icono de trazo decorativo; el texto contiguo da el nombre accesible. */
function Icon({ children }: { children: ReactNode }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{children}</svg>
}

// Columnas de un ateneo clásico: marca de la aplicación.
const logo = <Icon><path d="M3 9.5 12 4l9 5.5M5 10v8m4.67-8v8m4.66-8v8M19 10v8M3 20.5h18" /></Icon>

export default function App() {
  // undefined: comprobando el token guardado con /auth/me; null: sin sesión.
  const [user, setUser] = useState<User | null | undefined>(() => (hasToken() ? undefined : null))
  const [expired, setExpired] = useState(false)
  const [checkFailed, setCheckFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setExpired(true)
      setUser(null)
    })
    // Ante un 403 el rol pudo cambiar: revalida /auth/me (que no dispara este manejador) y ajusta el menú.
    let checking = false
    setForbiddenHandler(() => {
      if (checking) return
      checking = true
      api<User>('/auth/me')
        .then((me) => setUser((prev) => (prev && prev.role !== me.role ? me : prev)))
        .catch(() => {})
        .finally(() => { checking = false })
    })
  }, [])

  useEffect(() => {
    if (!hasToken()) return
    let active = true
    api<User>('/auth/me')
      .then((me) => active && setUser(me))
      // 401 ya pasa por el manejador; otros fallos (red, 5xx) no cierran la sesión: se ofrece reintentar.
      .catch((err: unknown) => {
        if (active && !(err instanceof ApiError && err.status === 401)) setCheckFailed(true)
      })
    return () => {
      active = false
    }
  }, [attempt])

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // El token se descarta igualmente en el cliente.
    } finally {
      setToken(null)
      setExpired(false)
      setUser(null)
    }
  }

  if (user === undefined && checkFailed) {
    return (
      <main className="boot">
        <p role="alert" className="status error">No se pudo comprobar la sesión. Inténtalo de nuevo.</p>
        <button type="button" onClick={() => { setCheckFailed(false); setAttempt((n) => n + 1) }}>Reintentar</button>
      </main>
    )
  }

  if (user === undefined) {
    return (
      <main className="boot">
        <p role="status" className="loading">Comprobando la sesión…</p>
      </main>
    )
  }

  const allowed = user ? screens.filter((screen) => screen.roles.includes(user.role)) : []

  return (
    <>
      <Routes>
        <Route path="/legal" element={<LegalDocument page="notice" />} />
        <Route path="/terminos" element={<LegalDocument page="terms" />} />
        <Route path="/privacidad" element={<LegalDocument page="privacy" />} />
        <Route path="/cookies" element={<LegalDocument page="cookies" />} />
        <Route
          path="/login"
          element={user ? <ReturnToIntended allowed={allowed} /> : <Login expired={expired} onLogin={(next) => { setExpired(false); setUser(next) }} />}
        />
        {user ? (
          <Route element={<Layout user={user} allowed={allowed} onLogout={logout} />}>
            <Route index element={<Navigate to={`/${allowed[0]?.path ?? 'feedback'}`} replace />} />
            {screens.map((screen) => (
              <Route
                key={screen.path}
                path={screen.path}
                element={allowed.includes(screen) ? screen.element : <Message title="Acceso no permitido" text="Tu rol no tiene acceso a esta pantalla." />}
              />
            ))}
            <Route path="*" element={<Message title="Página no encontrada" text="La dirección no existe." />} />
          </Route>
        ) : (
          <>
            <Route path="/" element={<Landing />} />
            <Route path="*" element={<RedirectToLogin />} />
          </>
        )}
      </Routes>
      <CookieNotice />
    </>
  )
}

function RedirectToLogin() {
  const location = useLocation()
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
}

// Tras entrar, vuelve a la ruta que pidió el usuario antes de ser redirigido al login.
function ReturnToIntended({ allowed }: { allowed: typeof screens }) {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return <Navigate to={intendedPath(from, allowed.map((screen) => screen.path))} replace />
}

// Mismo corte que `.landing-anatomy-pin` en style.css (sticky solo por encima de 900px).
const PINNED_ANATOMY = '(min-width: 901px)'

function Landing() {
  const [activeLayer, setActiveLayer] = useState(0)
  const anatomyRef = useRef<HTMLElement>(null)
  const anatomyLayers = [
    { title: 'Pregunta y contexto', heading: 'Entiende el caso', body: 'La consulta se interpreta dentro de la asignatura, el año y el tema que estás estudiando.', note: 'Para ti: búsqueda enfocada en tu curso.' },
    { title: 'Bibliografía oficial', heading: 'Busca en el material del curso', body: 'Ateneo recupera fragmentos de los documentos disponibles, no de fuentes ajenas al corpus.', note: 'Para ti: respuestas ligadas al material docente.' },
    { title: 'Fragmentos relevantes', heading: 'Localiza el contenido que aplica', body: 'Los pasajes cercanos a la pregunta se seleccionan con su documento y página de origen.', note: 'Para ti: puedes ir directo al texto.' },
    { title: 'Respuesta con citas', heading: 'Explica y referencia', body: 'La respuesta conecta sus afirmaciones con fragmentos que puedes abrir y revisar.', note: 'Para ti: cada fuente queda a un toque.' },
    { title: 'Comprobación', heading: 'Verifica antes de estudiar', body: 'Las citas se contrastan con el texto original. Si no hay sustento suficiente, Ateneo lo señala.', note: 'Para ti: menos espacio para respuestas inventadas.' },
  ]
  const currentLayer = anatomyLayers[activeLayer]

  // En escritorio la etapa la marca el scroll: el clic desplaza hasta ella en vez de fijarla.
  function selectLayer(index: number) {
    const section = anatomyRef.current
    const distance = section ? section.offsetHeight - window.innerHeight : 0
    if (!section || !matchMedia(PINNED_ANATOMY).matches || distance <= 0) return setActiveLayer(index)
    const top = window.scrollY + section.getBoundingClientRect().top
    window.scrollTo({ top: top + distance * (index + 0.5) / anatomyLayers.length })
  }

  useEffect(() => {
    const section = anatomyRef.current
    if (!section) return

    let frame = 0
    const updateFromScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!matchMedia(PINNED_ANATOMY).matches) return // en móvil no hay fijado: manda el clic
        const distance = section.offsetHeight - window.innerHeight
        const progress = distance > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / distance)) : 0
        const nextLayer = Math.min(anatomyLayers.length - 1, Math.floor(progress * anatomyLayers.length))
        setActiveLayer((current) => current === nextLayer ? current : nextLayer)
      })
    }

    updateFromScroll()
    window.addEventListener('scroll', updateFromScroll, { passive: true })
    window.addEventListener('resize', updateFromScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateFromScroll)
      window.removeEventListener('resize', updateFromScroll)
    }
  }, [anatomyLayers.length])

  return (
    <div className="landing">
      <a className="landing-skip" href="#landing-content">Saltar al contenido</a>
      <header className="landing-nav">
        <a className="landing-brand" href="/" aria-label="Ateneo, inicio">
          <span className="landing-brand-mark">{logo}</span>
          <span>Ateneo</span>
        </a>
        <nav aria-label="Navegación principal">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#herramientas">Herramientas</a>
        </nav>
        <NavLink className="landing-nav-cta" to="/login">Entrar <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon></NavLink>
      </header>

      <main id="landing-content">
        <section className="landing-hero">
          <div className="landing-hero-grid">
            <div className="landing-copy">
              <p className="landing-kicker"><span aria-hidden="true" /> Asistente académico · Derecho UPR</p>
              <h1>Estudia Derecho <span>con la fuente delante.</span></h1>
              <p className="landing-lead">Consulta la bibliografía oficial, aclara conceptos y practica. Ateneo responde con citas que puedes comprobar en el documento y la página de origen.</p>
              <div className="landing-actions">
                <NavLink className="landing-button" to="/login">Acceder a Ateneo <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon></NavLink>
                <a className="landing-text-link" href="#como-funciona">Conocer la plataforma <Icon><path d="M12 5v14m-6-6 6 6 6-6" /></Icon></a>
              </div>
              <p className="landing-access-note">El acceso se gestiona con una cuenta del equipo académico.</p>
            </div>

            <aside className="landing-demo" aria-label="Vista ilustrativa de una consulta en Ateneo">
              <div className="landing-demo-top">
                <span className="landing-demo-brand"><span className="landing-demo-mark">A</span> Ateneo</span>
                <span className="landing-demo-label">VISTA ILUSTRATIVA</span>
              </div>
              <div className="landing-demo-content">
                <span className="landing-demo-eyebrow">CONSULTA · DERECHO</span>
                <p className="landing-demo-question">¿Qué elementos ayudan a interpretar una norma?</p>
                <div className="landing-demo-answer">
                  <span className="landing-demo-eyebrow">RESPUESTA CON FUENTES</span>
                  <p>La respuesta se organiza a partir del material de estudio y enlaza cada afirmación con su fragmento de origen.<b>[F1]</b></p>
                </div>
                <div className="landing-demo-source">
                  <span className="landing-source-index">F1</span>
                  <span><small>FUENTE LOCALIZABLE</small><strong>Bibliografía oficial · página 24</strong></span>
                  <Icon><path d="m9 18 6-6-6-6" /></Icon>
                </div>
              </div>
              <div className="landing-demo-foot"><span className="landing-demo-dot" /> Cita y página a la vista</div>
            </aside>
          </div>
          <div className="landing-proof" aria-label="Áreas de la plataforma">
            <span>CONSULTAS CON FUENTES</span><i />
            <span>MATERIALES DE ESTUDIO</span><i />
            <span>EXÁMENES DE PRÁCTICA</span>
          </div>
        </section>

        <section className="landing-anatomy" id="como-funciona" ref={anatomyRef}>
          <div className="landing-anatomy-pin">
            <div className="landing-anatomy-heading">
              <p className="landing-overline">/ Anatomía de una respuesta</p>
              <h2>Lo que ocurre entre tu pregunta y la fuente.</h2>
              <p>Cinco etapas conectan el contexto académico con una respuesta que puedes comprobar.</p>
            </div>
            <div className="landing-anatomy-grid">
              <div className="anatomy-visual" aria-label={`Etapa ${activeLayer + 1} de 5: ${currentLayer.title}`}>
                <div className="anatomy-visual-top"><span>ATENEO / FLUJO DE ESTUDIO</span><span>0{activeLayer + 1} — 05</span></div>
                <div className="anatomy-scene">
                  <div className="anatomy-stack">
                    {anatomyLayers.map((layer, index) => (
                      <button
                        key={layer.title}
                        className={`anatomy-sheet${activeLayer === index ? ' is-active' : ''}${index < activeLayer ? ' is-past' : ''}`}
                        style={{ '--layer-index': index } as React.CSSProperties}
                        type="button"
                        aria-label={`Etapa ${index + 1}: ${layer.title}`}
                        aria-pressed={activeLayer === index}
                        onClick={() => selectLayer(index)}
                      >
                        <span className="anatomy-sheet-head"><b>0{index + 1}</b><span>{layer.title}</span><i /></span>
                        <span className="anatomy-sheet-lines"><i /><i /><i /><i /></span>
                        <span className="anatomy-sheet-mark">{index === 4 ? '✓' : index === 3 ? '[F1]' : '•••'}</span>
                      </button>
                    ))}
                  </div>
                  <span className="anatomy-axis anatomy-axis-one" aria-hidden="true">CONTEXTO</span>
                  <span className="anatomy-axis anatomy-axis-two" aria-hidden="true">FUENTES</span>
                </div>
                <div className="anatomy-visual-foot"><span>TRAZABILIDAD ACADÉMICA</span><span className="anatomy-live-dot" /><span className="anatomy-hint-scroll">DESLIZA PARA EXPLORAR</span><span className="anatomy-hint-tap">TOCA UNA ETAPA</span></div>
              </div>

              <div className="anatomy-explainer">
                <ol className="anatomy-steps">
                  {anatomyLayers.map((layer, index) => (
                    <li key={layer.title} data-anatomy-step className={activeLayer === index ? 'is-active' : ''}>
                      <button type="button" aria-pressed={activeLayer === index} onClick={() => selectLayer(index)}>
                        <span className="anatomy-step-index">0{index + 1}</span>
                        <span className="anatomy-step-copy"><strong>{layer.heading}</strong><small>{layer.body}</small></span>
                        <Icon><path d="m9 18 6-6-6-6" /></Icon>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="anatomy-takeaway" aria-live="polite" key={activeLayer}>
                  <span className="anatomy-takeaway-rule" />
                  <p>{currentLayer.note}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-tools" id="herramientas">
          <div className="landing-tools-inner">
            <div className="landing-section-heading">
              <p className="landing-overline">/ Herramientas para aprender</p>
              <h2>Todo el ciclo de estudio, en un mismo espacio.</h2>
            </div>
            <div className="landing-tool-list">
              <article><span className="landing-tool-number">01</span><div><h3>Consulta académica</h3><p>Pregunta sobre los materiales disponibles y sigue las fuentes hasta la página original. Si el corpus no lo respalda, Ateneo lo indica.</p></div><Icon><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon></article>
              <article><span className="landing-tool-number">02</span><div><h3>Materiales de estudio</h3><p>Genera resúmenes, esquemas, cuadros comparativos y diagramas en texto con referencias a la bibliografía.</p></div><Icon><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6M8 13h8m-8 4h5" /></Icon></article>
              <article><span className="landing-tool-number">03</span><div><h3>Exámenes de práctica</h3><p>Prepara ejercicios por asignatura, tema y dificultad; consulta también las fuentes de las respuestas.</p></div><Icon><path d="M10 6h10M10 12h10M10 18h10M3 6l1.5 1.5L7 5m-4 7 1.5 1.5L7 11m-4 7 1.5 1.5L7 17" /></Icon></article>
              <article><span className="landing-tool-number">04</span><div><h3>Bibliografía del curso</h3><p>El equipo docente organiza y mantiene los documentos que sirven de base para las consultas.</p></div><Icon><path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20M8 7h8" /></Icon></article>
            </div>
          </div>
        </section>

        <section className="landing-cta">
          <div className="landing-cta-inner">
            <div><p className="landing-overline">/ Ateneo · Universidad de Pinar del Río</p><h2>Aprende con rigor. Verifica cada fuente.</h2></div>
            <NavLink className="landing-button landing-button-light" to="/login">Entrar a mi cuenta <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon></NavLink>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <a className="landing-brand" href="/" aria-label="Ateneo, inicio"><span className="landing-brand-mark">{logo}</span><span>Ateneo</span></a>
        <p>Asistente académico para la Licenciatura en Derecho.</p>
        <span>Universidad de Pinar del Río</span>
        <nav className="landing-legal-links" aria-label="Información legal">
          <NavLink to="/legal">Aviso legal</NavLink>
          <NavLink to="/terminos">Términos</NavLink>
          <NavLink to="/privacidad">Privacidad</NavLink>
          <NavLink to="/cookies">Cookies</NavLink>
        </nav>
      </footer>
    </div>
  )
}

const legalPages = {
  notice: {
    title: 'Aviso legal',
    intro: 'Ateneo es un asistente académico para apoyar el estudio de la Licenciatura en Derecho en la Universidad de Pinar del Río.',
    sections: [
      ['Uso académico', 'Las respuestas y materiales generados tienen fines educativos. No sustituyen la bibliografía original, las indicaciones del profesorado ni el asesoramiento profesional.'],
      ['Fuentes y resultados', 'Ateneo utiliza los documentos disponibles en el corpus del curso. La cobertura puede ser parcial o cambiar; comprueba siempre las citas y el contexto en la fuente original.'],
      ['Acceso', 'El acceso está destinado a personas con una cuenta habilitada por el equipo responsable. Para solicitar ayuda o comunicar un problema, contacta con quien administra tu cuenta.'],
    ],
  },
  terms: {
    title: 'Términos y condiciones',
    intro: 'Al acceder a Ateneo aceptas estas condiciones básicas de uso académico.',
    sections: [
      ['Cuenta', 'Las cuentas son habilitadas por el equipo responsable. Mantén tus credenciales en privado y avisa si sospechas que otra persona las está usando.'],
      ['Uso permitido', 'Utiliza la plataforma para estudiar y preparar actividades académicas. No intentes acceder a cuentas, documentos o funciones que no te correspondan ni interrumpir el servicio.'],
      ['Contenido académico', 'Verifica las respuestas en las fuentes citadas antes de utilizarlas. No se garantiza que cada resultado sea completo, esté actualizado o cubra todos los materiales de una asignatura.'],
      ['Materiales', 'Los documentos y contenidos pueden estar sujetos a derechos de autor o a condiciones de uso de sus titulares. Respeta las reglas académicas e institucionales aplicables.'],
      ['Disponibilidad', 'Las funciones pueden cambiar, interrumpirse o limitarse por mantenimiento, decisiones académicas o condiciones técnicas.'],
    ],
  },
  privacy: {
    title: 'Privacidad',
    intro: 'Esta página resume, de forma general, qué información puede tratar Ateneo al prestar sus funciones académicas.',
    sections: [
      ['Información de cuenta', 'La plataforma utiliza datos de cuenta como nombre, correo y rol para identificarte y habilitar las funciones correspondientes.'],
      ['Actividad académica', 'Las consultas, generaciones, exámenes, citas asociadas e historial pueden guardarse para ofrecer las funciones de Ateneo. El equipo responsable del despliegue administra el corpus y los datos almacenados.'],
      ['Uso de la información', 'La información se utiliza para operar la plataforma, mostrar tu historial y mantener el servicio. Evita incluir en tus preguntas datos personales sensibles que no sean necesarios.'],
      ['Servicios de IA', 'Según la configuración del servidor, el procesamiento de una consulta puede utilizar un proveedor de IA externo. Consulta al equipo administrador para conocer la configuración activa y sus condiciones.'],
      ['Consultas sobre tus datos', 'La conservación y gestión de los datos dependen de la institución y del despliegue utilizado. Para solicitar información, corrección o eliminación, contacta con el equipo administrador de Ateneo.'],
    ],
  },
  cookies: {
    title: 'Cookies y almacenamiento',
    intro: 'Ateneo no incorpora cookies de analítica ni publicidad en su interfaz. El aviso inicial permite informar sobre el almacenamiento funcional de sesión.',
    sections: [
      ['Sesión', 'Para conservar la sesión al recargar la pestaña, Ateneo guarda el token de acceso en sessionStorage. Este almacenamiento del navegador no es una cookie y se elimina al cerrar la pestaña o al salir de la cuenta.'],
      ['Preferencia del aviso', 'Al aceptar el aviso, guardamos esa elección en localStorage para no volver a mostrarlo. Este dato permanece en tu navegador y no se envía al servidor.'],
      ['Cookies técnicas', 'La aplicación frontend no crea cookies propias. El servidor o la infraestructura que aloja una instalación podrían añadir cookies técnicas; su uso depende de la configuración de ese despliegue.'],
      ['Control del navegador', 'Puedes administrar el almacenamiento del sitio desde la configuración de tu navegador. Si lo bloqueas, algunas funciones, como mantener la sesión tras una recarga, pueden dejar de funcionar.'],
    ],
  },
} as const

function LegalDocument({ page }: { page: keyof typeof legalPages }) {
  const content = legalPages[page]

  return (
    <main className="legal-document">
      <header className="legal-document-header">
        <NavLink className="legal-document-brand" to="/" aria-label="Ateneo, inicio"><span className="landing-brand-mark">{logo}</span><span>Ateneo</span></NavLink>
        <NavLink className="legal-back" to="/">Volver al inicio</NavLink>
      </header>
      <div className="legal-document-layout">
        <aside className="legal-document-nav" aria-label="Páginas legales">
          <p>INFORMACIÓN</p>
          <NavLink to="/legal" aria-current={page === 'notice' ? 'page' : undefined}>Aviso legal</NavLink>
          <NavLink to="/terminos" aria-current={page === 'terms' ? 'page' : undefined}>Términos y condiciones</NavLink>
          <NavLink to="/privacidad" aria-current={page === 'privacy' ? 'page' : undefined}>Privacidad</NavLink>
          <NavLink to="/cookies" aria-current={page === 'cookies' ? 'page' : undefined}>Cookies</NavLink>
        </aside>
        <article className="legal-document-content">
          <p className="landing-overline">/ Ateneo · Universidad de Pinar del Río</p>
          <h1>{content.title}</h1>
          <p className="legal-document-intro">{content.intro}</p>
          {content.sections.map(([heading, body]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
          <p className="legal-document-note">Texto informativo general. Las condiciones específicas pueden depender de las normas institucionales y de la configuración del servidor donde se ofrece Ateneo.</p>
        </article>
      </div>
      <footer className="legal-document-footer"><span>Proyecto Ateneo · Universidad de Pinar del Río</span><NavLink to="/login">Acceso a la plataforma</NavLink></footer>
    </main>
  )
}

function CookieNotice() {
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem('ateneo.cookie-notice') === 'accepted'
    } catch {
      return false
    }
  })

  function accept() {
    try {
      localStorage.setItem('ateneo.cookie-notice', 'accepted')
    } catch {
      // The notice can still be dismissed for this visit when storage is disabled.
    }
    setAccepted(true)
  }

  if (accepted) return null

  return (
    <aside className="cookie-notice" aria-label="Aviso de cookies y almacenamiento">
      <div className="cookie-notice-copy">
        <strong>Cookies y almacenamiento</strong>
        <p>Usamos almacenamiento funcional para mantener tu sesión. No usamos cookies de analítica ni publicidad.</p>
        <NavLink to="/cookies">Más información</NavLink>
      </div>
      <button className="cookie-notice-accept" type="button" onClick={accept}>Aceptar</button>
    </aside>
  )
}

function Login({ expired, onLogin }: { expired: boolean; onLogin: (user: User) => void }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError(null)
    try {
      const result = await api<TokenResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      })
      setToken(result.access_token)
      onLogin(result.user)
    } catch (err) {
      setPending(false)
      // Mensaje genérico: no distingue correo inexistente de contraseña errónea.
      setError(err instanceof ApiError && (err.status === 401 || err.status === 422)
        ? 'Correo o contraseña incorrectos.'
        : err instanceof ApiError && err.status === 429
          ? err.message
          : 'No se pudo iniciar sesión. Inténtalo de nuevo más tarde.')
    }
  }

  const describedBy = error ? 'login-error' : undefined

  return (
    <main className="login">
      <div className="login-brand">
        {logo}
        <p className="eyebrow">DERECHO · UNIVERSIDAD DE PINAR DEL RÍO</p>
        <h1 className="brand">Ateneo</h1>
        <p className="intro">Un espacio para consultar, comprender y practicar.</p>
      </div>
      <div className="login-card">
        <h2>Iniciar sesión</h2>
        {expired && <p className="status error" role="alert">Tu sesión ha caducado. Vuelve a entrar para continuar.</p>}
        <form onSubmit={submit}>
          <label>
            Correo electrónico
            <input name="email" type="email" autoComplete="username" required maxLength={320} aria-invalid={!!error} aria-describedby={describedBy} />
          </label>
          <label>
            Contraseña
            <input name="password" type="password" autoComplete="current-password" required maxLength={200} aria-invalid={!!error} aria-describedby={describedBy} />
          </label>
          {error && <p id="login-error" className="status error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
          <button type="submit" disabled={pending}>{pending ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <footer>
          <HealthStatus />
        </footer>
      </div>
    </main>
  )
}

function Layout({ user, allowed, onLogout }: { user: User; allowed: typeof screens; onLogout: () => void }) {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  // Lleva el foco al contenido al cambiar de pantalla para lectores de pantalla y teclado.
  useEffect(() => mainRef.current?.focus(), [pathname])

  return (
    <div className="shell">
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <header className="topbar">
        <p className="logo">{logo}Ateneo</p>
        <p className="session">
          <span className="avatar" aria-hidden="true">{user.full_name.trim().charAt(0).toUpperCase()}</span>
          <span className="session-name">{user.full_name}</span>
          <span className="badge role">{roleLabels[user.role]}</span>
          <button type="button" className="secondary small" onClick={onLogout}>
            <Icon><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4m-5-3 5-5-5-5m5 5H3" /></Icon>
            <span className="label">Cerrar sesión</span>
          </button>
        </p>
      </header>
      <nav className="sidebar" aria-label="Principal">
        <ul>
          {allowed.map((screen) => (
            <li key={screen.path}><NavLink to={`/${screen.path}`}><Icon>{screen.icon}</Icon>{screen.label}</NavLink></li>
          ))}
        </ul>
      </nav>
      <main id="contenido" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer>
        <HealthStatus />
        <p>Proyecto Ateneo</p>
        <nav className="app-legal-links" aria-label="Información legal">
          <NavLink to="/legal">Aviso legal</NavLink>
          <NavLink to="/terminos">Términos</NavLink>
          <NavLink to="/privacidad">Privacidad</NavLink>
          <NavLink to="/cookies">Cookies</NavLink>
        </nav>
      </footer>
    </div>
  )
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p>{text}</p>
    </>
  )
}
