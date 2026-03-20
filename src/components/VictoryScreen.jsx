import './VictoryScreen.css'

export default function VictoryScreen({ onReset }) {
  return (
    <div className="victory-overlay">
      <div className="victory-box">
        <div className="dragon-balls-row">
          {[1,2,3,4,5,6,7].map(n => (
            <span key={n} className="victory-ball">●</span>
          ))}
        </div>
        <h2 className="victory-title">¡LAS 7 ESFERAS!</h2>
        <p className="victory-sub">REUNIDAS</p>
        <p className="victory-text">
          Ahora podés invocar al Dragón Eterno.<br />
          ¡Pedí tus 3 deseos!
        </p>
        <div className="shenron">龍</div>
        <button className="victory-btn" onClick={onReset}>
          NUEVA PARTIDA
        </button>
      </div>
    </div>
  )
}
