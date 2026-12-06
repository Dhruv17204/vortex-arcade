# Vortex Arcade 2.0 — Third-Party Asset Sources & Licenses

All third-party 3D models and PBR textures bundled locally under `public/assets/cc0/` are released under **CC0 1.0 Universal (Public Domain Dedication)**, allowing commercial and non-commercial use without attribution requirement (documented here for provenance transparency).

## 1. 3D Vehicle, City, Racing & Nature Models (.glb) & Colormap Atlases
- **Author / Source:** Kenney (`kenney.nl` / GitHub mirror `shorepine/kenney`)
- **License:** CC0 1.0 Universal (Public Domain)
- **Files Used:**
  - `public/assets/cc0/cars/`: `race-future.glb`, `race.glb`, `sedan-sports.glb`, `hatchback-sports.glb`, `suv-luxury.glb`, `taxi.glb`, `truck.glb`
  - `public/assets/cc0/cars/Textures/colormap.png` (`3d/car/Textures/colormap.png` CC0 atlas referenced by all 7 vehicle `.glb` files)
  - `public/assets/cc0/city/`: `skyscraper-a.glb`, `skyscraper-b.glb`, `skyscraper-c.glb`, `skyscraper-d.glb`, `building-a.glb`, `bridge-pillar-wide.glb`, `light-curved.glb`
  - `public/assets/cc0/city/Textures/colormap.png` (`3d/city-commercial/Textures/colormap.png` CC0 atlas referenced by all 7 city `.glb` files)
  - `public/assets/cc0/racing/`: `overhead.glb`, `grandStandCovered.glb`, `billboard.glb`, `lightPostModern.glb`, `bannerTowerGreen.glb`, `flagCheckers.glb`
  - `public/assets/cc0/nature/`: `tree_detailed.glb`, `tree_detailed_dark.glb`, `tree_detailed_fall.glb`, `tree_palm.glb`

## 2. PBR Road Surface Textures (1K JPG)
- **Author / Source:** Poly Haven (`polyhaven.com/a/asphalt_pit_lane`)
- **License:** CC0 1.0 Universal (Public Domain)
- **Files Used:**
  - `public/assets/cc0/textures/asphalt_diff_1k.jpg` (Albedo / Diffuse)
  - `public/assets/cc0/textures/asphalt_nor_1k.jpg` (OpenGL Normal Map)
  - `public/assets/cc0/textures/asphalt_rough_1k.jpg` (Roughness Map)

## 3. Procedural Geometry, Shaders, UI Artwork & Audio
- All spline road/bridge/tunnel geometry, GLSL wave water materials, particle systems, HDR sky/PMREM maps, HUD gauges, and procedural WebAudio synthesizers are original code authored in `src/shared/v2/` and `src/audio.js`.
