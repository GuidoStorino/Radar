import { useMemo } from 'react'
import './DragonRadar.css'

const MAX_RANGE_M = 8000 // 8 km = borde del radar

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function bearing(lat1, lng1, lat2, lng2) {
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const y = Math.sin(dLng) * Math.cos((lat2 * Math.PI) / 180)
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.cos(dLng)
  return (Math.atan2(y, x) * 180) / Math.PI
}

function formatDistance(d) {
  if (d < 1000) return `${Math.round(d)} m`
  return `${(d / 1000).toFixed(1)} km`
}

export default function DragonRadar({ userPosition, balls, activeBall }) {
  const R = 120  // radio del radar en px (SVG units)
  const CX = 150
  const CY = 150

  const ballDots = useMemo(() => {
    if (!userPosition) return []
    const visibleBalls = balls.filter(b => b.position && !b.collected)
    if (visibleBalls.length === 0) return []

    return visibleBalls.map((ball) => {
      const dist = haversineDistance(
        userPosition.lat, userPosition.lng,
        ball.position.lat, ball.position.lng
      )
      const bear = bearing(
        userPosition.lat, userPosition.lng,
        ball.position.lat, ball.position.lng
      )

      // Ratio lineal: 0 = centro, 1 = borde (8km)
      // Si está más lejos de 8km se clava en el borde (ratio = 1)
      const ratio = Math.min(dist / MAX_RANGE_M, 1)

      // bearing: 0=Norte=arriba, 90=Este=derecha
      // En SVG: x crece hacia la derecha, y crece hacia abajo
      const dx = ratio * R * Math.sin((bear * Math.PI) / 180)
      const dy = -ratio * R * Math.cos((bear * Math.PI) / 180)

      return {
        id: ball.id,
        stars: ball.stars,
        x: CX + dx,
        y: CY + dy,
        dist,
        isActive: activeBall?.id === ball.id,
        outOfRange: dist > MAX_RANGE_M,
      }
    })
  }, [userPosition, balls, activeBall])

  const activeDot = ballDots.find(d => d.isActive)

  // Cuadrícula: cada celda = 1km en la escala del radar
  // R = 120px = 8km → 1km = 15px
  const KM_PX = R / 8  // 15px por km
  const verticals = []
  for (let x = 0; x <= 300; x += KM_PX) verticals.push(x)
  const horizontals = []
  for (let y = 0; y <= 300; y += KM_PX) horizontals.push(y)

  return (
    <div className="radar-container">
      <div className="radar-outer-ring">
        <div className="radar-antenna" />
        <div className="radar-inner-frame">
          <svg viewBox="0 0 300 300" width="280" height="280" className="radar-svg">
            <defs>
              <clipPath id="radarClip">
                <circle cx={CX} cy={CY} r={R} />
              </clipPath>
              <radialGradient id="screenGrad" cx="35%" cy="38%">
                <stop offset="0%"  stopColor="#55eeaa" />
                <stop offset="40%" stopColor="#22cc77" />
                <stop offset="100%" stopColor="#009944" />
              </radialGradient>
              <radialGradient id="glareGrad" cx="30%" cy="25%">
                <stop offset="0%"  stopColor="white" stopOpacity="0.45" />
                <stop offset="60%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <filter id="dotGlow">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <filter id="activeDotGlow">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <filter id="userDotGlow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            {/* Fondo verde */}
            <circle cx={CX} cy={CY} r={R} fill="url(#screenGrad)" />

            {/* Cuadrícula recta: cada celda = 1km */}
            <g clipPath="url(#radarClip)" opacity="0.6">
              {verticals.map((x, i) => (
                <line key={`v${i}`} x1={x} y1={0} x2={x} y2={300} stroke="#000" strokeWidth="1.2" />
              ))}
              {horizontals.map((y, i) => (
                <line key={`h${i}`} x1={0} y1={y} x2={300} y2={y} stroke="#000" strokeWidth="1.2" />
              ))}
            </g>

            {/* Borde */}
            <circle cx={CX} cy={CY} r={R} fill="none" stroke="#006633" strokeWidth="1.5" />

            {/* Glare */}
            <circle cx={CX} cy={CY} r={R} fill="url(#glareGrad)" clipPath="url(#radarClip)" />

            {/* Esferas inactivas */}
            {ballDots.filter(d => !d.isActive).map(dot => (
              <g key={dot.id} filter="url(#dotGlow)">
                <circle cx={dot.x} cy={dot.y} r={6} fill="#ffee44" opacity="0.3">
                  <animate attributeName="r" values="5;7;5" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.3;0.1;0.3" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle cx={dot.x} cy={dot.y} r={3.5} fill="#ffe800" />
                <circle cx={dot.x} cy={dot.y} r={1.2} fill="#ffffff" opacity="0.9" />
              </g>
            ))}

            {/* Esfera activa */}
            {activeDot && (
              <g filter="url(#activeDotGlow)">
                <circle cx={activeDot.x} cy={activeDot.y} r={9} fill="#ffee00" opacity="0.25">
                  <animate attributeName="r" values="7;11;7" dur="1.1s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.3;0.08;0.3" dur="1.1s" repeatCount="indefinite" />
                </circle>
                <circle cx={activeDot.x} cy={activeDot.y} r={4.5} fill="#ffee00">
                  <animate attributeName="r" values="4;5.5;4" dur="1.1s" repeatCount="indefinite" />
                </circle>
                <circle cx={activeDot.x} cy={activeDot.y} r={1.8} fill="#ffffff" opacity="0.95" />
              </g>
            )}

            {/* Triángulo rojo = usuario, siempre en el centro */}
            <g filter="url(#userDotGlow)">
              <circle cx={CX} cy={CY} r={8} fill="#ff2200" opacity="0.2">
                <animate attributeName="r" values="6;10;6" dur="1.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.2;0.05;0.2" dur="1.5s" repeatCount="indefinite" />
              </circle>
              <polygon
                points={`${CX},${CY - 7} ${CX - 6},${CY + 5} ${CX + 6},${CY + 5}`}
                fill="#ff3300"
              />
              <polygon
                points={`${CX},${CY - 4} ${CX - 2.5},${CY + 1} ${CX + 2.5},${CY + 1}`}
                fill="#ff9977" opacity="0.6"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Info strip */}
      <div className="radar-info">
        {activeDot ? (
          <>
            <span className="info-label">ESFERA</span>
            <span className="info-value orange">{activeDot.stars}★</span>
            <span className="info-sep">|</span>
            <span className="info-label">DIST</span>
            <span className="info-value">{formatDistance(activeDot.dist)}</span>
            {activeDot.outOfRange && (
              <>
                <span className="info-sep">|</span>
                <span className="info-label" style={{color:'#ff4444'}}>FUERA DE RANGO</span>
              </>
            )}
          </>
        ) : (
          <span className="info-label">
            {balls.every(b => !b.position) ? 'SIN ESFERAS' : 'SELECCIONÁ UNA ESFERA'}
          </span>
        )}
      </div>
    </div>
  )
}
