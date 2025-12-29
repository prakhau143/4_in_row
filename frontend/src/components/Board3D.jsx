import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import Disc3D from './Disc3D.jsx'

const ROWS = 6
const COLS = 7

function cellToWorld(row, col) {
  const spacing = 1.05
  const originX = -((COLS - 1) * spacing) / 2
  const originY = -((ROWS - 1) * spacing) / 2
  return {
    x: originX + col * spacing,
    y: originY + (ROWS - 1 - row) * spacing,
    z: 0.35,
  }
}

export default function Board3D({ board, hoverCol, cursor, pendingDisc, onColumnSelect }) {
  const mountRef = useRef(null)
  const [scene, setScene] = useState(null)
  const [renderer, setRenderer] = useState(null)
  const [camera, setCamera] = useState(null)

  const lightsRef = useRef({})
  const boardGroupRef = useRef(null)
  const holeMeshesRef = useRef([])

  const discs = useMemo(() => {
    const out = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board?.[r]?.[c]) out.push({ r, c, p: board[r][c] })
      }
    }
    return out
  }, [board])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    r.setSize(mount.clientWidth, mount.clientHeight)
    mount.appendChild(r.domElement)

    const s = new THREE.Scene()

    const c = new THREE.PerspectiveCamera(55, mount.clientWidth / mount.clientHeight, 0.1, 100)
    c.position.set(0, 0, 12)

    const boardGroup = new THREE.Group()
    boardGroupRef.current = boardGroup
    s.add(boardGroup)

    const plateGeom = new THREE.BoxGeometry(8.2, 7.1, 0.65)
    const plateMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#07111a'),
      metalness: 0.4,
      roughness: 0.25,
      emissive: new THREE.Color('#061a22'),
      emissiveIntensity: 0.65,
    })
    const plate = new THREE.Mesh(plateGeom, plateMat)
    plate.position.z = 0
    boardGroup.add(plate)

    // Holes (visual only)
    const holeGeom = new THREE.TorusGeometry(0.52, 0.09, 10, 24)
    holeMeshesRef.current = []
    for (let rr = 0; rr < ROWS; rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#0a1f2b'),
          metalness: 0.25,
          roughness: 0.5,
          emissive: new THREE.Color('#001219'),
          emissiveIntensity: 0.75,
        })
        const m = new THREE.Mesh(holeGeom, mat)
        const wpos = cellToWorld(rr, cc)
        m.position.set(wpos.x, wpos.y, 0.35)
        m.rotation.x = Math.PI / 2
        boardGroup.add(m)
        holeMeshesRef.current.push({ row: rr, col: cc, mesh: m })
      }
    }

    const ambient = new THREE.AmbientLight(0xffffff, 0.55)
    s.add(ambient)

    const key = new THREE.DirectionalLight(0x7af0ff, 1.0)
    key.position.set(-3, 4, 8)
    s.add(key)

    const mag = new THREE.PointLight(0xff4fd8, 1.2, 40)
    mag.position.set(3, -2, 6)
    s.add(mag)

    const follow = new THREE.PointLight(0x7af0ff, 1.2, 35)
    follow.position.set(0, 0, 8)
    s.add(follow)

    lightsRef.current = { follow }

    setScene(s)
    setRenderer(r)
    setCamera(c)

    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)

      const nx = cursor?.nx ?? 0
      const ny = cursor?.ny ?? 0

      if (boardGroupRef.current) {
        boardGroupRef.current.rotation.y = nx * 0.22
        boardGroupRef.current.rotation.x = -ny * 0.14
      }

      if (lightsRef.current.follow) {
        lightsRef.current.follow.position.x = nx * 6
        lightsRef.current.follow.position.y = -ny * 4
      }

      r.render(s, c)
    }

    const onResize = () => {
      r.setSize(mount.clientWidth, mount.clientHeight)
      c.aspect = mount.clientWidth / mount.clientHeight
      c.updateProjectionMatrix()
    }

    window.addEventListener('resize', onResize)
    tick()

    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
      holeGeom.dispose()
      plateGeom.dispose()
      plateMat.dispose()
      r.dispose()
      if (r.domElement && r.domElement.parentNode) r.domElement.parentNode.removeChild(r.domElement)
    }
  }, [cursor])

  // Hover highlight
  useEffect(() => {
    const holes = holeMeshesRef.current
    for (const h of holes) {
      const active = hoverCol != null && h.col === hoverCol
      h.mesh.material.emissiveIntensity = active ? 1.2 : 0.75
      h.mesh.material.emissive.set(active ? new THREE.Color('#7AF0FF') : new THREE.Color('#001219'))
    }
  }, [hoverCol])

  // Pointer -> column detection via DOM overlay (simple and mobile safe)
  const onPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const col = Math.floor((x / rect.width) * COLS)
    if (col >= 0 && col < COLS) {
      onColumnSelect?.(col, false)
    }
  }

  const onPointerLeave = () => onColumnSelect?.(null, false)

  const onClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const col = Math.floor((x / rect.width) * COLS)
    if (col >= 0 && col < COLS) {
      onColumnSelect?.(col, true)
    }
  }

  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="absolute inset-0" />

      <div
        className="absolute inset-0"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
      />

      {scene &&
        discs.map((d) => {
          const pos = cellToWorld(d.r, d.c)
          const isP1 = d.p === 1
          return (
            <Disc3D
              key={`${d.r}-${d.c}-${d.p}`}
              scene={scene}
              position={pos}
              color={isP1 ? '#7AF0FF' : '#FF4FD8'}
              emissive={isP1 ? '#103a44' : '#3a1030'}
              dropFromY={pos.y}
            />
          )
        })}

      {scene && pendingDisc && (
        <Disc3D
          scene={scene}
          position={cellToWorld(pendingDisc.row, pendingDisc.col)}
          color={pendingDisc.player === 1 ? '#7AF0FF' : '#FF4FD8'}
          emissive={pendingDisc.player === 1 ? '#103a44' : '#3a1030'}
          dropFromY={pendingDisc.dropFromY}
          onDone={pendingDisc.onDone}
        />
      )}
    </div>
  )
}
