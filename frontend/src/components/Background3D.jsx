import { useEffect } from 'react'
import * as THREE from 'three'

export default function Background3D({ cursor }) {
  useEffect(() => {
    const canvas = document.getElementById('bg-canvas')
    if (!canvas) return

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(window.innerWidth, window.innerHeight)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200)
    camera.position.set(0, 0, 40)

    const group = new THREE.Group()
    scene.add(group)

    const count = 900
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)

    const c1 = new THREE.Color('#7AF0FF')
    const c2 = new THREE.Color('#FF4FD8')

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const r = 18 * Math.cbrt(Math.random())
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i3 + 0] = r * Math.sin(phi) * Math.cos(theta)
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i3 + 2] = (Math.random() - 0.5) * 22

      const t = Math.random()
      const cc = c1.clone().lerp(c2, t)
      colors[i3 + 0] = cc.r
      colors[i3 + 1] = cc.g
      colors[i3 + 2] = cc.b
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.06,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geo, mat)
    group.add(points)

    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambient)

    let raf = 0
    const clock = new THREE.Clock()

    const render = () => {
      raf = requestAnimationFrame(render)
      const t = clock.getElapsedTime()

      const nx = cursor?.nx ?? 0
      const ny = cursor?.ny ?? 0

      camera.position.x = nx * 2
      camera.position.y = -ny * 2

      points.position.z = Math.sin(t * 0.3) * 0.6

      renderer.render(scene, camera)
    }

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight)
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
    }

    window.addEventListener('resize', onResize)
    render()

    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
      geo.dispose()
      mat.dispose()
      renderer.dispose()
    }
  }, [cursor])

  return null
}
