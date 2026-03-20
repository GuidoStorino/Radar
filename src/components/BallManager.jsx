import './BallManager.css'

export default function BallManager({
  balls, userPosition, activeBallId,
  onSelectBall, onPlaceBall, onClearBall, onReset, geoError
}) {
  const placedCount = balls.filter(b => b.position).length

  return (
    <div className="manager">
      <div className="admin-header">
        <span className="admin-label">⚙ MODO ADMINISTRADOR</span>
      </div>

      {geoError && <div className="geo-error">⚠ {geoError}</div>}
      {!geoError && !userPosition && (
        <div className="geo-loading"><span className="blink">●</span> Obteniendo GPS...</div>
      )}

      <div className="balls-grid">
        {balls.map(ball => {
          const isActive = activeBallId === ball.id
          const isPlaced = !!ball.position
          const isCollected = ball.collected

          return (
            <div
              key={ball.id}
              className={`ball-card ${isActive ? 'is-active' : ''} ${isCollected ? 'is-collected' : ''} ${isPlaced && !isCollected ? 'is-placed' : ''}`}
              onClick={() => isPlaced && !isCollected && onSelectBall(ball.id)}
            >
              <div className="ball-icon">
                <DragonBallIcon stars={ball.stars} collected={isCollected} />
              </div>
              <div className="ball-info">
                <div className="ball-name">{ball.stars}★ ESFERA</div>
                <div className="ball-status">
                  {isCollected ? '✓ recolectada' : isPlaced ? 'colocada' : 'sin colocar'}
                </div>
              </div>
              <div className="ball-actions">
                {!isCollected && !isPlaced && (
                  <button
                    className="btn btn-place"
                    onClick={e => { e.stopPropagation(); onPlaceBall(ball.id) }}
                    disabled={!userPosition}
                  >
                    COLOCAR
                  </button>
                )}
                {!isCollected && isPlaced && (
                  <button
                    className="btn btn-clear"
                    onClick={e => { e.stopPropagation(); onClearBall(ball.id) }}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <button
        className="btn-reset"
        onClick={onReset}
        disabled={placedCount === 0}
      >
        ↺ NUEVA PARTIDA
      </button>
    </div>
  )
}

function DragonBallIcon({ stars, collected }) {
  const starPositions = {
    1: [[50, 50]],
    2: [[35, 50], [65, 50]],
    3: [[50, 30], [32, 62], [68, 62]],
    4: [[33, 33], [67, 33], [33, 67], [67, 67]],
    5: [[50, 25], [25, 50], [75, 50], [38, 72], [62, 72]],
    6: [[30, 30], [70, 30], [20, 55], [80, 55], [30, 75], [70, 75]],
    7: [[50, 20], [25, 38], [75, 38], [18, 60], [82, 60], [32, 78], [68, 78]],
  }
  const positions = starPositions[stars] || []

  return (
    <svg viewBox="0 0 100 100" width="36" height="36">
      <defs>
        <radialGradient id={`bg${stars}${collected ? 'c' : ''}`} cx="38%" cy="32%">
          <stop offset="0%"  stopColor={collected ? '#888' : '#ffe066'} />
          <stop offset="50%" stopColor={collected ? '#555' : '#ff9900'} />
          <stop offset="100%" stopColor={collected ? '#333' : '#cc5500'} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#bg${stars}${collected ? 'c' : ''})`} />
      <ellipse cx="35" cy="28" rx="14" ry="9" fill="white"
        opacity={collected ? 0.1 : 0.25} transform="rotate(-20 35 28)" />
      {positions.map(([x, y], i) => (
        <polygon key={i} points={star5(x, y, 5, 2)}
          fill={collected ? '#444' : '#cc2200'} opacity={collected ? 0.5 : 0.85} />
      ))}
    </svg>
  )
}

function star5(cx, cy, outerR, innerR) {
  const points = []
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const r = i % 2 === 0 ? outerR : innerR
    points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
  }
  return points.join(' ')
}
