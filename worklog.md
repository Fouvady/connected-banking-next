---
Task ID: 1
Agent: Main
Task: Fix Runtime Error - PremiumGlobe texture loading crash

Work Log:
- Diagnosed crash: `useLoader(THREE.TextureLoader, '/textures/...')` throws when textures fail to load through the proxy, crashing the entire React tree
- Created `useSafeTexture` hook that uses `THREE.TextureLoader.load()` with error callback instead of throwing `useLoader`
- Falls back to 1x1 DataTexture (never throws)
- Replaced all 4 `useLoader` calls in EarthMesh, CloudMesh, CityLightsMesh
- Added `GlobeErrorBoundary` class component in GlobalPresence.tsx to isolate Globe crashes from the rest of the page
- Fixed SponsorLogos.tsx lint error (ref accessed during render → changed to useMemo)
- Verified: lint passes clean, server compiles with HTTP 200, no console errors

Stage Summary:
- File: src/components/ui/premium-globe.tsx - Replaced useLoader with useSafeTexture (never throws)
- File: src/components/home/GlobalPresence.tsx - Added GlobeErrorBoundary wrapper
- File: src/components/home/SponsorLogos.tsx - Fixed lint error, improved logo fallback chain
- Dev server compiles successfully, page renders without crashes
