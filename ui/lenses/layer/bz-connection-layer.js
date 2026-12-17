import { ComponentID } from '/core/ui/utilities/utilities-component-id.js';
import { FxsActivatable } from '/core/ui/components/fxs-activatable.js';
import LensManager from '/core/ui/lenses/lens-manager.js';
import { MustGetElement } from '/core/ui/utilities/utilities-dom.js';
import { RaiseDiplomacyEvent } from '/base-standard/ui/diplomacy/diplomacy-events.js';
// load mini-map first to configure allowed layers for default lens
import '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';

const styles = "fs://game/bz-map-trix/ui/lenses/layer/bz-connection-layer.css";
const content = "<div class=\"bz-connection-banner__container absolute w-13 h-11 flex flex-col items-center justify-center\"><div class=\"bz-connection-banner__icon absolute size-24\"></div><div class=\"bz-connection-banner__text relative text-xs text-white text-center\">13</div></div>";

let bzFlags = false;

class bzConnectionBannerComponent extends FxsActivatable {
    _worldAnchorHandle = null;
    offset = { x: 0, y: 0, z: bzFlags ? 42 : 62 };
    onActivateEventListener = this.onActivate.bind(this);
    onAttach() {
        super.onAttach();
        engine.on("BeforeUnload", this.onUnload, this);
        this.Root.addEventListener("action-activate", this.onActivateEventListener);
        const cid = this.Root.getAttribute("city-id");
        this.componentID = ComponentID.fromString(cid);
        if (ComponentID.isInvalid(this.componentID)) {
          console.error(`bz-connection-banner: invalid component ID ${cid}`);
          return;
        }
        this.city = Cities.get(this.componentID);
        if (!this.city || !this.city.isValid) {
          console.error("bz-connection-banner: invalid settlement");
          return;
        }
        this.location = this.city.location;
        this.makeWorldAnchor(this.location);
        this.buildBanner();
    }
    onDetach() {
        this.cleanup();
        super.onDetach();
    }
    onUnload() {
        this.cleanup();
    }
    cleanup() {
        engine.off("BeforeUnload", this.onUnload, this);
        this.Root.addEventListener("action-activate", this.onActivateEventListener);
        this.destroyWorldAnchor();
    }
    onActivate() {
      if (this.city.owner == GameContext.localPlayerID) {
        UI.Player.selectCity(this.city.id);
      } else {
        const otherPlayer = Players.get(this.city.owner);
        if (!otherPlayer) {
          console.error("city-banners: Invalid player library for owner of clicked city.");
          return;
        }
        if (otherPlayer.isMajor || otherPlayer.isMinor || otherPlayer.isIndependent) {
          if (!Game.Diplomacy.hasMet(GameContext.localPlayerID, this.city.owner)) {
            return;
          }
          window.dispatchEvent(new RaiseDiplomacyEvent(this.city.owner));
        }
      }
    }
    makeWorldAnchor(location) {
      this._worldAnchorHandle = WorldAnchors.RegisterFixedWorldAnchor(
        location,
        this.offset,
        PlacementMode.TERRAIN
      );
      if (this._worldAnchorHandle !== null && this._worldAnchorHandle >= 0) {
        this.Root.setAttribute(
          "data-bind-style-transform2d",
          `{{FixedWorldAnchors.offsetTransforms[${this._worldAnchorHandle}].value}}`
        );
        this.Root.setAttribute(
          "data-bind-style-opacity",
          `{{FixedWorldAnchors.visibleValues[${this._worldAnchorHandle}]}}`
        );
      } else {
        console.error(`Failed to create world anchor for location`, location);
      }
    }
    destroyWorldAnchor() {
      if (!this._worldAnchorHandle) {
        return;
      }
      this.Root.removeAttribute("data-bind-style-transform2d");
      this.Root.removeAttribute("data-bind-style-opacity");
      WorldAnchors.UnregisterFixedWorldAnchor(this._worldAnchorHandle);
      this._worldAnchorHandle = null;
    }
    buildBanner() {
        this.Root.classList.toggle("bz-flags", bzFlags);
        this.iconElement = MustGetElement(".bz-connection-banner__icon", this.Root);
        this.textElement = MustGetElement(".bz-connection-banner__text", this.Root);
        const connections = this.city.getConnectedCities()?.map(id => Cities.get(id))
            .filter(c => c != null);
        const text = connections.length.toString();
        this.textElement.textContent = text;
        const tooltip = Locale.compose(
            "LOC_UI_CITY_DETAILS_NUMBER_OF_CONNECTIONS",
            this.city.name, connections.length
        );
        this.Root.setAttribute("data-tooltip-content", tooltip);
    }
}
Controls.define("bz-connection-banner", {
  createInstance: bzConnectionBannerComponent,
  description: "Connection Banner",
  classNames: ["bz-connection-banner", "allowCameraMovement"],
  styles: [styles],
  innerHTML: [content]
});

class bzConnectionLensLayer {
    banners = new Map();
    initLayer() {
        // TODO
        engine.on("PlotVisibilityChanged", this.onPlotChange, this);
        engine.on("ConstructibleAddedToMap", this.onPlotChange, this);
        engine.on("ConstructibleRemovedFromMap", this.onPlotChange, this);
        engine.on("DistrictControlChanged", this.onPlotChange, this);
        this.Root = document.createElement("<div>");
        this.Root.id = "bz-connection-layer";
        this.Root.classList.value = "bz-connection-layer fullscreen hidden";
        // insert connection banners just after unit flags
        const banners = document.getElementById("worldanchor");
        banners?.before(this.Root);
    }
    applyLayer() {
        this.updateMap();
        this.Root.classList.remove("hidden");
    }
    removeLayer() {
        this.Root.classList.add("hidden");
    }
    updateMap() {
        bzFlags = document.querySelector(".city-banner.bz-flags") != null;
        this.Root.innerHTML = "";
        // update major player styles
        const observer = GameContext.localObserverID;
        for (const player of Players.getEverAlive()) {
            if (!player.isMajor) continue;
            // update city styles
            for (const city of player.Cities?.getCities() ?? []) {
                const loc = city.location;
                const revealed = GameplayMap.getRevealedState(observer, loc.x, loc.y);
                if (revealed == RevealedStates.HIDDEN) continue;
                const banner = document.createElement("bz-connection-banner");
                const cid = ComponentID.toString(city.id);
                banner.setAttribute("city-id", cid);
                this.Root.appendChild(banner);
            }
        }
    }
    updatePlot(_loc) {
        // TODO
    }
    onPlotChange(data) {
        this.updatePlot(data.location);
    }
}
LensManager.registerLensLayer("bz-connection-layer", new bzConnectionLensLayer());
