import { useState, useEffect, useRef } from 'react'
import DragonRadar from './components/DragonRadar'
import BallManager from './components/BallManager'
import VictoryScreen from './components/VictoryScreen'
import { subscribeToBalls, saveBall, collectBall, clearBall, resetAllBalls } from './firebase'
import './App.css'

export const COLLECT_RADIUS = 25 // metros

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

// Estado base de las 7 esferas (sin posición)
const BASE_BALLS = [1,2,3,4,5,6,7].map(s => ({
  id: s, stars: s, position: null, collected: false
}))

function mergeBalls(base, fromFirestore) {
  return base.map(b => {
    const remote = fromFirestore.find(r => r.stars === b.stars)
    if (!remote) return b
    return {
      ...b,
      position: { lat: remote.lat, lng: remote.lng },
      collected: remote.collected ?? false,
    }
  })
}

export default function App() {
  const [balls, setBalls] = useState(BASE_BALLS)
  const [userPosition, setUserPosition] = useState(null)
  const [geoError, setGeoError] = useState(null)
  const [activeBallId, setActiveBallId] = useState(null)
  const [nearbyBallIds, setNearbyBallIds] = useState([])
  const [showVictory, setShowVictory] = useState(false)
  const [adminMode, setAdminMode] = useState(false) // panel oculto
  const watchId = useRef(null)
  const holdTimer = useRef(null)

  // Suscripción Firestore en tiempo real
  useEffect(() => {
    const unsub = subscribeToBalls((remoteBalls) => {
      setBalls(prev => {
        const merged = mergeBalls(BASE_BALLS, remoteBalls)
        return merged
      })
    })
    return () => unsub()
  }, [])

  // GPS
  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError('Tu dispositivo no soporta geolocalización.')
      return
    }
    watchId.current = navigator.geolocation.watchPosition(
      pos => {
        setUserPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGeoError(null)
      },
      err => setGeoError('No se pudo obtener ubicación: ' + err.message),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    )
    return () => { if (watchId.current) navigator.geolocation.clearWatch(watchId.current) }
  }, [])

  // Detectar esferas cercanas
  useEffect(() => {
    if (!userPosition) return
    const nearby = balls
      .filter(b => b.position && !b.collected)
      .filter(b => haversineDistance(
        userPosition.lat, userPosition.lng,
        b.position.lat, b.position.lng
      ) <= COLLECT_RADIUS)
      .map(b => b.id)
    setNearbyBallIds(nearby)
  }, [userPosition, balls])

  // Auto-seleccionar esfera activa
  useEffect(() => {
    const available = balls.filter(b => b.position && !b.collected)
    if (!activeBallId || balls.find(b => b.id === activeBallId)?.collected) {
      setActiveBallId(available[0]?.id ?? null)
    }
  }, [balls])

  // Victoria
  useEffect(() => {
    const placed = balls.filter(b => b.position)
    if (placed.length === 7 && placed.every(b => b.collected)) {
      setTimeout(() => setShowVictory(true), 800)
    }
  }, [balls])

  // Gesto secreto: mantener presionado el título 3 segundos
  const handleTitlePressStart = () => {
    holdTimer.current = setTimeout(() => setAdminMode(prev => !prev), 3000)
  }
  const handleTitlePressEnd = () => {
    clearTimeout(holdTimer.current)
  }

  const handlePlaceBall = async (ballId) => {
    if (!userPosition) return
    await saveBall(ballId, userPosition)
    setActiveBallId(ballId)
  }

  const handleClearBall = async (ballId) => {
    await clearBall(ballId)
    if (activeBallId === ballId) setActiveBallId(null)
  }

  const handleCollect = async (ballId) => {
    await collectBall(ballId)
  }

  const handleReset = async () => {
    await resetAllBalls()
    setActiveBallId(null)
    setShowVictory(false)
  }

  const activeBall = balls.find(b => b.id === activeBallId) ?? null

  return (
    <div className="app">
      <div className="scanlines" />

      {/* Título — mantener 3s para entrar al modo admin */}
      <h1
        className="title"
        onMouseDown={handleTitlePressStart}
        onMouseUp={handleTitlePressEnd}
        onMouseLeave={handleTitlePressEnd}
        onTouchStart={handleTitlePressStart}
        onTouchEnd={handleTitlePressEnd}
        style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
      >
        <span className="title-dragon">DRAGON</span>
        <span className="title-radar">RADAR</span>
      </h1>

      {/* Contador de esferas — siempre visible */}
      <div className="ball-counter">
        {balls.map(b => (
          <button
            key={b.id}
            className={`star-pip ${b.collected ? 'collected' : b.position ? 'placed' : 'empty'} ${activeBallId === b.id ? 'active' : ''}`}
            onClick={() => !b.collected && b.position && setActiveBallId(b.id)}
            title={`Esfera de ${b.stars} ★`}
          >
            {b.stars}★
          </button>
        ))}
      </div>

      <DragonRadar
        userPosition={userPosition}
        balls={balls}
        activeBall={activeBall}
        nearbyBallIds={nearbyBallIds}
      />

      {/* Panel de recolección — siempre visible para el buscador */}
      <CollectPanel
        balls={balls}
        nearbyBallIds={nearbyBallIds}
        activeBallId={activeBallId}
        onSelectBall={setActiveBallId}
        onCollect={handleCollect}
        geoError={geoError}
        userPosition={userPosition}
      />

      {/* Panel admin — solo visible con el gesto secreto */}
      {adminMode && (
        <BallManager
          balls={balls}
          userPosition={userPosition}
          activeBallId={activeBallId}
          nearbyBallIds={nearbyBallIds}
          onSelectBall={setActiveBallId}
          onPlaceBall={handlePlaceBall}
          onClearBall={handleClearBall}
          onCollect={handleCollect}
          onReset={handleReset}
          geoError={geoError}
        />
      )}

      {showVictory && <VictoryScreen onReset={adminMode ? handleReset : null} />}
    </div>
  )
}

// Panel minimalista para el buscador: solo muestra botón TOMAR cuando está cerca
function CollectPanel({ balls, nearbyBallIds, activeBallId, onSelectBall, onCollect, geoError, userPosition }) {
  const nearbyBalls = balls.filter(b => nearbyBallIds.includes(b.id))

  return (
    <div className="collect-panel">
      {geoError && <div className="geo-error">⚠ {geoError}</div>}
      {!geoError && !userPosition && (
        <div className="geo-loading"><span className="blink">●</span> Obteniendo GPS...</div>
      )}
      {nearbyBalls.map(ball => (
        <button
          key={ball.id}
          className="btn-collect-big"
          onClick={() => onCollect(ball.id)}
        >
          ★ TOMAR ESFERA DE {ball.stars} ESTRELLA{ball.stars > 1 ? 'S' : ''}
        </button>
      ))}
    </div>
  )
}
