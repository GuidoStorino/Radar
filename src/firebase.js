import { initializeApp } from 'firebase/app'
import {
  getFirestore, doc, setDoc, deleteDoc,
  collection, onSnapshot
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyDn7v6PEmtpbMkswrdSt9g8PmHN5PQl1Pw",
  authDomain: "dragon-radar-351f5.firebaseapp.com",
  projectId: "dragon-radar-351f5",
  storageBucket: "dragon-radar-351f5.firebasestorage.app",
  messagingSenderId: "128466395287",
  appId: "1:128466395287:web:cf2cf3d0511fff7be5c9d2"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)

// Guarda o actualiza una esfera
export async function saveBall(stars, position) {
  await setDoc(doc(db, 'balls', String(stars)), {
    stars,
    lat: position.lat,
    lng: position.lng,
    collected: false,
  })
}

// Marca una esfera como recolectada
export async function collectBall(stars) {
  await setDoc(doc(db, 'balls', String(stars)), { collected: true }, { merge: true })
}

// Elimina una esfera
export async function clearBall(stars) {
  await deleteDoc(doc(db, 'balls', String(stars)))
}

// Borra todas las esferas (nueva partida)
export async function resetAllBalls() {
  await Promise.all(
    [1,2,3,4,5,6,7].map(s => deleteDoc(doc(db, 'balls', String(s))))
  )
}

// Suscripción en tiempo real a la colección "balls"
// callback(balls) donde balls = array de { stars, lat, lng, collected }
export function subscribeToBalls(callback) {
  return onSnapshot(collection(db, 'balls'), (snapshot) => {
    const balls = snapshot.docs.map(d => d.data())
    callback(balls)
  })
}
