import '/bz-map-trix/ui/lenses/layer/bz-fortification-layer.js';  // force layer order
import LensManager from '/core/ui/lenses/lens-manager.js';
// load mini-map first to configure allowed layers for default lens
import '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';

const SPRITE_OFFSET = { x: 0, y: -18, z: 5 };
const SPRITE_ALT = "buildicon_open";

class bzReligionLensLayer {
    visible = false;
    bzModelGroup = WorldUI.createModelGroup("bzReligionLayer_ModelGroup");
    bzSpriteGrid = WorldUI.createSpriteGrid(
        "bzReligionLayer_SpriteGroup",
        SpriteMode.Billboard
    );
    onLayerHotkeyListener = this.onLayerHotkey.bind(this);
    initLayer() {
        this.updateMap();
        this.bzSpriteGrid.setVisible(false);
        engine.on("PlotVisibilityChanged", this.onPlotChange, this);
        engine.on("CityReligionChanged", this.onMapChange, this);
        engine.on("RuralReligionChanged", this.onMapChange, this);
        engine.on("UrbanReligionChanged", this.onMapChange, this);
        engine.on("ConstructibleAddedToMap", this.onPlotChange, this);
        engine.on("ConstructibleRemovedFromMap", this.onMapReset, this);
        window.addEventListener("layer-hotkey", this.onLayerHotkeyListener);
    }
    applyLayer() {
        this.visible = true;
        this.bzSpriteGrid.setVisible(true);
        this.updateMap();  // needed to update VFX
    }
    removeLayer() {
        this.visible = false;
        this.bzSpriteGrid.setVisible(false);
        this.bzModelGroup.clear();
    }
    showInMinimap = {
        labelKey: "LOC_UI_MINI_MAP_RELIGION",
        sortOrder: 45
    };
    getOptionName() {
        return "bzShowMapReligion";
    }
    updateMap() {
        const width = GameplayMap.getGridWidth();
        const height = GameplayMap.getGridHeight();
        for (let x = 0; x < width; x++) {
            for (let y = 0; y < height; y++) {
                this.updatePlot({ x, y });
            }
        }
    }
    updatePlot(loc) {
        this.bzSpriteGrid.clearPlot(loc);
        const observer = GameContext.localObserverID;
        const revealed = GameplayMap.getRevealedState(observer, loc.x, loc.y);
        if (revealed == RevealedStates.HIDDEN) return;
        const districtID = MapCities.getDistrict(loc.x, loc.y);
        if (!districtID) return;  // wilderness
        const district = Districts.get(districtID);
        if (!district.cityId) return;  // village
        const city = Cities.get(district.cityId);
        if (!city.Religion) return;
        let religionID;
        switch (district.type) {
            case DistrictTypes.CITY_CENTER:
            case DistrictTypes.URBAN:
                religionID = city.Religion.urbanReligion;
                break;
            case DistrictTypes.RURAL:
                religionID = city.Religion.ruralReligion;
                break;
            default:
                return;
        }
        const info = GameInfo.Religions.lookup(religionID);
        const asset = this.getReligionIcon(info?.ReligionType);
        this.bzSpriteGrid.addSprite(loc, asset || SPRITE_ALT, SPRITE_OFFSET);
        if (!asset) {
            // show the IconString over the alternate icon
            const text = info.IconString.toUpperCase();
            const fontSize = 24 / (text.length + 1);
            const font = { fonts: ["TitleFont"], fontSize, faceCamera: true, };
            this.bzSpriteGrid.addText(loc, text, SPRITE_OFFSET, font);
        }
        if (this.visible) this.updatePlotVFX(loc);
    }
    updatePlotVFX(loc) {
        const origin = { x: 0, y: 0, z: 0 };
        const altarType = Game.getHash("BUILDING_ALTAR");
        const templeType = Game.getHash("BUILDING_TEMPLE");
        const cids = MapConstructibles.getConstructibles(loc.x, loc.y);
        for (const id of cids) {
            const item = Constructibles.getByComponentID(id);
            if (item.type != altarType && item.type != templeType) continue;
            this.bzModelGroup.addVFXAtPlot("VFX_3dUI_Tut_SelectThis_01", loc, origin);
            this.bzModelGroup.addVFXAtPlot("VFX_3dUI_Unit_Selected_01", loc, origin);
            return;
        }
    }
    getReligionIcon(icon) {
        if (!icon) return "fi_nar_rew_religion_64";
        const blp = UI.getIconBLP(icon);
        const url = UI.getIconURL(icon);
        // sprites only support built-in BLPs, for now
        if (url != `blp:${blp}` && url != `fs://game/${blp}`) return null;
        return blp;
    }
    onMapChange() {
        this.updateMap();
    }
    onMapReset() {
        // update map, but first clear buildings that might be removed
        this.bzModelGroup.clear();
        this.updateMap();
    }
    onPlotChange(data) {
        this.updatePlot(data.location);
    }
    onLayerHotkey(hotkey) {
        if (hotkey.detail.name == "toggle-bz-religion-layer") {
            LensManager.toggleLayer("bz-religion-layer");
        }
    }
}
LensManager.registerLensLayer("bz-religion-layer", new bzReligionLensLayer());
