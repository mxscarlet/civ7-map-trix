import LensManager, { LensLayerDisabledEventName, LensLayerEnabledEventName } from '/core/ui/lenses/lens-manager.js';
import { OVERLAY_PRIORITY } from '/base-standard/ui/utilities/utilities-overlay.js';
// load mini-map first to configure allowed layers for default lens
import '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';
// load bz-culture-borders-layer first to ensure its handlers are active
import '/bz-map-trix/ui/lenses/layer/bz-culture-borders-layer.js';

// safely test whether a layer is enabled
function isLayerEnabled(layerType) {
    if (!LensManager.layers.get(layerType)) return false;
    return LensManager.isLayerEnabled(layerType);
}

var BorderStyleTypes;
(function (BorderStyleTypes) {
    BorderStyleTypes["Closed"] = "CultureBorder_Closed";
    BorderStyleTypes["Open"] = "CultureBorder_Open";
    BorderStyleTypes["CityStateClosed"] = "CultureBorder_CityState_Closed";
    BorderStyleTypes["CityStateOpen"] = "CultureBorder_CityState_Open";
})(BorderStyleTypes || (BorderStyleTypes = {}));

const BZ_VILLAGE_PRIMARY = 0xff000000;
const BZ_VILLAGE_SECONDARY = 0xffffffff;
const BZ_VILLAGE_STYLE = {
    style: BorderStyleTypes.CityStateOpen,
    primaryColor: BZ_VILLAGE_PRIMARY,
    secondaryColor: BZ_VILLAGE_SECONDARY
};
const thicknessZoomMultiplier = 3;
function borderGroup(id) {
    const city = Cities.get(id);
    return city ? GameplayMap.getIndexFromLocation(city.location) : -1;
}
class bzCityBordersLayer {
    constructor() {
        this.cityOverlayGroup = WorldUI.createOverlayGroup("bzCityBorderOverlayGroup", OVERLAY_PRIORITY.PLOT_HIGHLIGHT);
        this.borderOverlay = this.cityOverlayGroup.addBorderOverlay(BZ_VILLAGE_STYLE);
        this.borderStyle = new Map();
        this.lastZoomLevel = -1;
        this.onLensLayerDisabledListener = this.onLensLayerDisabled.bind(this);
        this.onLensLayerEnabledListener = this.onLensLayerEnabled.bind(this);
        const borderEvents = [
            Database.makeHash("DIPLOMACY_ACTION_DECLARE_WAR"),
            Database.makeHash("DIPLOMACY_ACTION_FORM_ALLIANCE"),
            Database.makeHash("DIPLOMACY_ACTION_OPEN_BORDERS"),
        ];
        this.onDiplomacyEvent = (event) => {
            if (borderEvents.includes(event.actionType)) this.updateBorderStyles();
        };
        this.onPlotOwnershipChanged = (data) => {
            const plotIndex = GameplayMap.getIndexFromLocation(data.location);
            if (data.priorOwner != PlayerIds.NO_PLAYER) {
                this.borderOverlay.clearPlotGroups(plotIndex);
            }
            if (data.owner != PlayerIds.NO_PLAYER && Players.isAlive(data.owner)) {
                const loc = data.location;
                const id = GameplayMap.getOwningCityFromXY(loc.x, loc.y);
                const group = borderGroup(id);
                const style = this.getPlayerStyle(data.owner);
                this.borderOverlay.setPlotGroups(plotIndex, group);
                this.borderOverlay.setGroupStyle(group, style);
            }
        };
        this.onCameraChanged = (camera) => {
            if (this.lastZoomLevel != camera.zoomLevel) {
                this.lastZoomLevel = camera.zoomLevel;
                // Set thickness to 0 when zoomed all the way in.
                const scale = camera.zoomLevel * thicknessZoomMultiplier;
                this.borderOverlay.setThicknessScale(scale);
            }
        };
    }
    getPlayerStyle(player) {
        if (typeof player === "number") player = Players.get(player);
        const style = this.borderStyle.get(player.id) ?? BorderStyleTypes.Closed;
        // city borders emphasize the player's primary color
        const tint = (cx, a) => a << 24 | cx & ((1 << 24) - 1);
        const primaryColor = tint(UI.Player.getSecondaryColorValueAsHex(player.id), 0xcc);
        const secondaryColor = tint(UI.Player.getPrimaryColorValueAsHex(player.id), 0x55);
        return { style, primaryColor, secondaryColor };
    }
    updateBorderStyles() {
        // update set of players with open borders
        this.borderStyle.clear();
        const localID = GameContext.localObserverID;
        const diploOpen = Database.makeHash("DIPLOMACY_ACTION_OPEN_BORDERS");
        // record open borders agreements
        Game.Diplomacy.getPlayerEvents(localID)
            .filter(e => e.actionType == diploOpen && e.initialPlayer == localID)
            .forEach(e => this.borderStyle.set(e.targetPlayer, BorderStyleTypes.Open));
        // update major player styles
        for (const player of Players.getEverAlive()) {
            // determine border style
            if (!player.isMajor) {
                this.borderStyle.set(player.id, BorderStyleTypes.CityStateClosed);
            } else if (player.Diplomacy.hasAllied(localID)) {
                this.borderStyle.set(player.id, BorderStyleTypes.Open);
            }
            // update city styles
            const style = this.getPlayerStyle(player);
            for (const city of player.Cities?.getCities() ?? []) {
                const group = borderGroup(city.id);
                this.borderOverlay.setGroupStyle(group, style);
            }
        }
    }
    updateBorders() {
        this.borderOverlay.clear();
        // update border colors and styles
        this.updateBorderStyles();
        // update city overlays
        for (const player of Players.getAlive()) {
            for (const city of player.Cities?.getCities() ?? []) {
                const cityPlots = city.getPurchasedPlots();
                const group = borderGroup(city.id);
                this.borderOverlay.setPlotGroups(cityPlots, group);
            }
        }
    }
    initLayer() {
        this.updateBorders();
        engine.on("CameraChanged", this.onCameraChanged);
        engine.on("DiplomacyEventStarted", this.onDiplomacyEvent);
        engine.on("DiplomacyEventEnded", this.onDiplomacyEvent);
        engine.on("PlotOwnershipChanged", this.onPlotOwnershipChanged);
        window.addEventListener(LensLayerDisabledEventName, this.onLensLayerDisabledListener);
        window.addEventListener(LensLayerEnabledEventName, this.onLensLayerEnabledListener);
        this.cityOverlayGroup.setVisible(false);
    }
    applyLayer() {
        if (!isLayerEnabled("bz-culture-borders-layer")) return;
        this.updateBorders();
        this.cityOverlayGroup.setVisible(true);
    }
    removeLayer() {
        this.cityOverlayGroup.setVisible(false);
    }
    showInMinimap = {
        labelKey: "LOC_UI_MINI_MAP_BZ_CITY_BORDERS",
        sortOrder: 42
    };
    getOptionName() {
        return "bzShowMapCityBorders";
    }
    onLensLayerDisabled(event) {
        if (event.detail.layer == "bz-culture-borders-layer") {
            // when Borders turn off, hide City Limits
            this.removeLayer();
        }
    }
    onLensLayerEnabled(event) {
        if (event.detail.layer == "bz-culture-borders-layer") {
            // when Borders turn on, restore City Limits
            if (isLayerEnabled("bz-city-borders-layer")) {
                this.applyLayer();
            }
        } else if (event.detail.layer == "fxs-city-borders-layer") {
            // replace the vanilla city borders
            console.warn("bz-city-borders-layer: fxs borders replaced");
            LensManager.enableLayer("bz-city-borders-layer");
            // delay switch to avoid crashing Border Toggles
            setTimeout(() => LensManager.disableLayer("fxs-city-borders-layer"));
        }
    }
}
LensManager.registerLensLayer("bz-city-borders-layer", new bzCityBordersLayer());
