import LensManager from '/core/ui/lenses/lens-manager.js';
class bzCommanderLens {
    activeLayers = new Set([
        "fxs-operation-target-layer",
        "bz-discovery-layer",
        "bz-culture-borders-layer",
        "bz-city-borders-layer",
        "bz-fortification-layer",
        "bz-route-layer",
        "bz-terrain-layer",
    ]);
    allowedLayers = new Set([
        "fxs-hexgrid-layer",
        "fxs-resource-layer",
    ]);
    blendEnabledLayersOnTransition = false;
    useUserConfig = true;
    showInMinimap = {
        labelKey: "LOC_UI_MINI_MAP_COMMANDER",
        sortOrder: 60
    };
}
LensManager.registerLens("bz-commander-lens", new bzCommanderLens());
