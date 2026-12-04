# 3D models for the museum hall

The hall (`src/components/three/museum-hall.tsx`) draws built-in fallback geometry for every
object. To use a downloaded model instead:

1. Convert it to binary glTF (`.glb`), for example with Blender (File → Export → glTF 2.0).
2. Put it in this folder.
3. Point the matching key of `manifest.json` at it, e.g. `"case": "/models/glass-case.glb"`.

Keys: `statue` (centre of the entrance hall), `case` (one display case per exhibit),
`barrier` (rope barrier in front of each case). Models are scaled automatically.

## Credits and licences

Record every model here before committing it: title, author, source URL, licence.
Candidates found on CGTrader (all "Royalty Free License (no AI)" — check the terms allow a
public hackathon website before use):

| Key | Model | Source |
|---|---|---|
| case | Glass Cage (has .glb) | https://www.cgtrader.com/free-3d-models/furniture/furniture-set/glass-cage |
| statue | Diane statue | https://www.cgtrader.com/free-3d-models/various/various-models/diane-statue |
| barrier | Voxel Golden Rope Barrier (.obj/.blend, 1 172 polygons) | https://www.cgtrader.com/free-3d-models/interior/other/voxel-golden-rope-barrier-magicavoxel |
