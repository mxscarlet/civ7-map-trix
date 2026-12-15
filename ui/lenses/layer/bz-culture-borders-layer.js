import LensManager, { LensLayerEnabledEventName } from '/core/ui/lenses/lens-manager.js';
import { OVERLAY_PRIORITY } from '/base-standard/ui/utilities/utilities-overlay.js';
// load mini-map first to configure allowed layers for default lens
import '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';

var BorderStyleTypes;
(function (BorderStyleTypes) {
    BorderStyleTypes["Closed"] = "CultureBorder_Closed";
    BorderStyleTypes["Open"] = "CultureBorder_Open";
    BorderStyleTypes["CityStateClosed"] = "CultureBorder_CityState_Closed";
    BorderStyleTypes["CityStateOpen"] = "CultureBorder_CityState_Open";
})(BorderStyleTypes || (BorderStyleTypes = {}));

const BZ_GRID_SIZE = GameplayMap.getGridWidth() * GameplayMap.getGridHeight();
const BZ_VILLAGE_PRIMARY = 0xff000000;
const BZ_VILLAGE_SECONDARY = 0xffffffff;
const BZ_VILLAGE_STYLE = {
    style: BorderStyleTypes.CityStateOpen,
    primaryColor: BZ_VILLAGE_PRIMARY,
    secondaryColor: BZ_VILLAGE_SECONDARY,
};
const thicknessZoomMultiplier = 3;
class bzCultureBordersLayer {
    constructor() {
        this.cultureOverlayGroup = WorldUI.createOverlayGroup("bzCultureBorderOverlayGroup", OVERLAY_PRIORITY.CULTURE_BORDER);
        this.borderOverlay = this.cultureOverlayGroup.addBorderOverlay(BZ_VILLAGE_STYLE);
        this.borderStyle = new Map();
        this.lastZoomLevel = -1;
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
                const style = this.getPlayerStyle(data.owner);
                this.borderOverlay.setPlotGroups(plotIndex, data.owner);
                this.borderOverlay.setGroupStyle(data.owner, style);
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
        if (player.isIndependent) return BZ_VILLAGE_STYLE;
        const style = this.borderStyle.get(player.id) ?? BorderStyleTypes.Closed;
        const primaryColor = UI.Player.getPrimaryColorValueAsHex(player.id);
        const secondaryColor = UI.Player.getSecondaryColorValueAsHex(player.id);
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
        // update styles
        for (const player of Players.getEverAlive()) {
            // determine border style
            if (!player.isMajor) {
                this.borderStyle.set(player.id, BorderStyleTypes.CityStateClosed);
            } else if (player.Diplomacy.hasAllied(localID)) {
                this.borderStyle.set(player.id, BorderStyleTypes.Open);
            }
            // set color and style
            this.borderOverlay.setGroupStyle(player.id, this.getPlayerStyle(player));
        }
    }
    updateBorders() {
        this.borderOverlay.clear();
        // update border colors and styles
        this.updateBorderStyles();
        // update independent powers
        for (let plotIndex=0; plotIndex < BZ_GRID_SIZE; ++plotIndex) {
            const loc = GameplayMap.getLocationFromIndex(plotIndex);
            const ownerID = GameplayMap.getOwner(loc.x, loc.y);
            const owner = Players.get(ownerID);
            if (!owner || !owner.isAlive || !owner.isIndependent) continue;
            this.borderOverlay.setPlotGroups(plotIndex, ownerID);
        }
        // update city overlays
        for (const player of Players.getAlive()) {
            for (const city of player.Cities?.getCities() ?? []) {
                const cityPlots = city.getPurchasedPlots();
                this.borderOverlay.setPlotGroups(cityPlots, player.id);
            }
        }
    }
    initLayer() {
        this.updateBorders();
        engine.on("CameraChanged", this.onCameraChanged);
        engine.on("DiplomacyEventStarted", this.onDiplomacyEvent);
        engine.on("DiplomacyEventEnded", this.onDiplomacyEvent);
        engine.on("PlotOwnershipChanged", this.onPlotOwnershipChanged);
        window.addEventListener(LensLayerEnabledEventName, this.onLensLayerEnabledListener);
        this.cultureOverlayGroup.setVisible(false);
    }
    applyLayer() {
        this.updateBorders();
        this.cultureOverlayGroup.setVisible(true);
    }
    removeLayer() {
        this.cultureOverlayGroup.setVisible(false);
    }
    showInMinimap = {
        labelKey: "LOC_UI_MINI_MAP_BZ_BORDERS",
        sortOrder: 41
    };
    getOptionName() {
        return "bzShowMapCultureBorders";
    }
    onLensLayerEnabled(event) {
        if (event.detail.layer == "fxs-culture-borders-layer") {
            // replace the vanilla empire borders
            console.warn("bz-culture-borders-layer: fxs borders replaced");
            LensManager.enableLayer("bz-culture-borders-layer");
            // delay switch to avoid crashing Border Toggles
            setTimeout(() => LensManager.disableLayer("fxs-culture-borders-layer"));
        }
    }
}
LensManager.registerLensLayer("bz-culture-borders-layer", new bzCultureBordersLayer());
