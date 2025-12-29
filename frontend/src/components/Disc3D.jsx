import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

export default function Disc3D({ scene, position, color, emissive, dropFromY, onDone }) {
  const meshRef = useRef(null)

  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      emissive: new THREE.Color(emissive),
      emissiveIntensity: 0.85,
      metalness: 0.35,
      roughness: 0.2,
    })
  }, [color, emissive])

  useEffect(() => {
    if (!scene) return

    const geom = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 32)
    const mesh = new THREE.Mesh(geom, material)
    mesh.rotation.x = Math.PI / 2

    mesh.position.set(position.x, position.y, position.z)
    if (typeof dropFromY === 'number') {
      mesh.position.y = dropFromY
    }

    scene.add(mesh)
    meshRef.current = mesh

    let raf = 0
    const start = performance.now()
    const duration = 520
    const targetY = position.y

    const easeOutBounce = (t) => {
      const n1 = 7.5625
      const d1 = 2.75
      if (t < 1 / d1) return n1 * t * t
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375
      return n1 * (t -= 2.625 / d1) * t + 0.984375
    }

    const tick = (now) => {
      const raw = Math.min(1, (now - start) / duration)
      const e = easeOutBounce(raw)
      mesh.position.y = dropFromY + (targetY - dropFromY) * e
      mesh.position.z = position.z + Math.sin(raw * Math.PI) * 0.06
      if (raw < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        onDone?.()
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      if (scene && mesh) scene.remove(mesh)
      geom.dispose()
      material.dispose()
    }
  }, [scene, position.x, position.y, position.z, color, emissive, dropFromY, material, onDone])

  return null
}
