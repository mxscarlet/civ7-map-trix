import LensManager from '/core/ui/lenses/lens-manager.js';
// load mini-map first to configure allowed layers for default lens
import '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';

class bzConnectionLensLayer {
    offset = { x: 0, y: -36, z: 0 };
    iconOptions = { scale: 3.2, alpha: 0.66 };
    backOptions = { scale: 1.33, alpha: 0.66 };
    textOptions = { fonts: ["TitleFont"], fontSize: 8, faceCamera: true };
    bzSpriteGrid = WorldUI.createSpriteGrid(
        "bzConnectionLayer_SpriteGroup",
        SpriteMode.Default
    );
    initLayer() {
        this.bzSpriteGrid.setVisible(false);
        // TODO
        engine.on("PlotVisibilityChanged", this.onPlotChange, this);
        engine.on("ConstructibleAddedToMap", this.onPlotChange, this);
        engine.on("ConstructibleRemovedFromMap", this.onPlotChange, this);
        engine.on("DistrictControlChanged", this.onPlotChange, this);
    }
    applyLayer() {
        this.updateMap();
        this.bzSpriteGrid.setVisible(true);
    }
    removeLayer() {
        this.bzSpriteGrid.setVisible(false);
    }
    updateMap() {
        this.bzSpriteGrid.clear();
        // update major player styles
        const observer = GameContext.localObserverID;
        for (const player of Players.getEverAlive()) {
            if (!player.isMajor) continue;
            // update city styles
            for (const city of player.Cities?.getCities() ?? []) {
                const connections = city.getConnectedCities()?.map(id => Cities.get(id))
                    .filter(c => c != null);
                const loc = city.location;
                const revealed = GameplayMap.getRevealedState(observer, loc.x, loc.y);
                if (revealed == RevealedStates.HIDDEN) continue;
                const icon = "focus_hub";
                const back = "unit_support-shadow";
                const text = connections.length.toString();
                const textOptions = {
                    ...this.textOptions,
                    // fill: 0xff000000,
                    // stroke: 0xffffffff,
                    // fill: 0xffcfb7af,  // influence
                    // fill: 0xff55cef6,  // gold
                    // fill: 0xff55cef6,  // gold
                    // fill: 0xff293da3,  // production
                    // fill: 0xff461edc,  // bright red
                };
                this.bzSpriteGrid.addSprite(loc, icon, this.offset, this.iconOptions);
                this.bzSpriteGrid.addSprite(loc, back, this.offset, this.backOptions);
                this.bzSpriteGrid.addText(loc, text, this.offset, textOptions);
            }
        }
    }
    updatePlot(loc) {
        // TODO
        console.warn(`TRIX UPDATE ${JSON.stringify(loc)}`);
    }
    onPlotChange(data) {
        this.updatePlot(data.location);
    }
}
LensManager.registerLensLayer("bz-connection-layer", new bzConnectionLensLayer());
