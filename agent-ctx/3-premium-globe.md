# Task 3: Premium Cinematic 3D Earth Globe Component

## Agent: Main
## Task: Build a premium, cinematic 3D Earth globe component for a fintech hero section

## Work Log:
- Read existing `CinematicGlobe.tsx` (raw Three.js, imperative) and `GlobalPresence.tsx` (consumer) for context
- Verified project dependencies: `three@0.185.1`, `@react-three/fiber@9.6.1`, `@react-three/drei@10.7.7`, `@types/three@0.185.0` all present
- Verified local textures exist in `/public/textures/`: `earth-night.jpg`, `earth-topology.png`, `earth-clouds.png`, `earth-blue-marble.jpg`, `earth-water.png`
- Created `/src/components/ui/premium-globe.tsx` using React Three Fiber (declarative) approach
- Implemented all required sub-components:
  - **EarthMesh**: Night texture (`earth-night.jpg`) as map + emissiveMap with warm golden emissive (#FFD28A), topology bump map, MeshStandardMaterial with low roughness/metalness
  - **AtmosphereMesh**: Custom GLSL Fresnel rim glow shader on BackSide sphere (radius 2.15), cyan (#6EE7FF) blended to white at edges, light-direction-biased intensity
  - **NetworkArc**: TubeGeometry arcs (core 0.006 radius + glow 0.018 radius) between city pairs, CatmullRomCurve3 for smooth paths, shimmer opacity animation via useFrame
  - **NodePoint**: Tiny pulsing spheres (0.025 white core + 0.03 cyan halo) at each city, scale/opacity pulse animation
  - **NetworkLayer**: Aggregates all 26 arcs and unique node points from pre-computed city positions
  - **CameraRig**: Subtle pointer-follow camera sway via useFrame
  - **Scene**: Master scene with directional light (upper-left, #F7FBFF, intensity 1.5), dim ambient (0.08), slow auto-rotation with pointer parallax
- Defined 20 global cities with lat/lng coordinates and 26 meaningful financial/regional connections with varying arc heights (0.3-0.75)
- Used `@react-three/drei` Stars component (2000 count, radius 50, sparse, white)
- Canvas configured: `dpr={[1, 2]}`, `gl={{ antialias: true, alpha: true }}`, transparent background, camera at [2, 1, 5] with fov 40
- Exported both named `PremiumGlobe` and default export for flexible importing
- Props interface: `{ className?: string; autoRotateSpeed?: number }` (default 0.15)
- Fixed lint errors: removed texture mutation in useMemo/useEffect (relied on R3F's built-in texture handling), removed unused callback
- Final lint: 0 errors in premium-globe.tsx (2 pre-existing errors in LightPillar.tsx only)
- Dev server compiles successfully, no errors

## Key Design Decisions:
1. **React Three Fiber over raw Three.js**: Declarative JSX approach is cleaner, more maintainable, and integrates with React lifecycle
2. **No texture post-configuration**: Avoided `react-hooks/immutability` lint errors by relying on R3F's default texture settings (which are already LinearMipmapLinear/Linear filters)
3. **TubeGeometry for arcs**: Provides proper 3D tubes with consistent radius vs flat Line geometry
4. **Pointer-based parallax**: Uses R3F's built-in `pointer` state (normalized -1 to 1) via useFrame instead of manual window event listeners
5. **Group rotation**: Earth + atmosphere + network layer rotate together as a group; stars remain static

## Stage Summary:
- Created `/src/components/ui/premium-globe.tsx` — 424 lines, fully typed, zero lint errors
- Component ready for dynamic import with `{ ssr: false }` in consumer components
- All textures loaded from local `/textures/` directory
- Performance-conscious: low-poly geometries where possible, depthWrite disabled on transparent materials, useFrame for all animations