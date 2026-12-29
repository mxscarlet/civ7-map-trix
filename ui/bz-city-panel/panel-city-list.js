import { IsControllerActive } from '/core/ui-next/services/input.js';
import { Focus } from '/core/ui/input/focus-support.js';
import { AnchorType } from '/core/ui/panel-support.js';
import TooltipManager from '/core/ui/tooltips/tooltip-manager.js';
import Databind from '/core/ui/utilities/utilities-core-databinding.js';
import LensManager from '/core/ui/lenses/lens-manager.js';
import { MinimapSubpanel, SubpanelCloseEventName } from '/base-standard/ui/mini-map/minimap-support.js';
import { NarrativePopupManager } from '/base-standard/ui/narrative-event/narrative-popup-manager.js';
import { bzPanelMiniMap } from '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';
import { bzCityList } from '/bz-map-trix/ui/bz-city-panel/model-city-list.js';

const BZ_CITY_TOOLTIP_STYLE = "bz-city-tooltip";

const styles = "fs://game/bz-map-trix/ui/bz-city-panel/panel-city-list.css";

// safely toggle a layer that might not be present
function toggleLayer(layerType, options) {
    if (!LensManager.layers.get(layerType)) return;
    return LensManager.toggleLayer(layerType, options);
}

class bzCityListPanel extends MinimapSubpanel {
    static savedScrollPosition = 0;
    panel = document.createElement("fxs-vslot");
    inputContext = () => {
      console.log("Input context requested");
      return IsControllerActive() ? InputContext.Shell : InputContext.World;
    };
    activateCityListener = this.activateCity.bind(this);
    modelUpdateListener = this.onModelUpdate.bind(this);
    subpanelCloseListener = this.onSubpanelClose.bind(this);
    listContainer = document.createElement("fxs-scrollable");
    constructor(root) {
        super(root);
        this.animateInType = this.animateOutType = AnchorType.Fade;
        this.animateOutType = this.animateOutType = AnchorType.Fade;
    }
    onInitialize() {
        super.onInitialize();
        this.Root.style.height = bzPanelMiniMap.instance.panelHeightPx;
        this.panel.setAttribute("data-navrule-up", "stop");
        this.panel.setAttribute("data-navrule-down", "stop");
        this.panel.setAttribute("data-navrule-right", "stop");
        this.panel.setAttribute("data-navrule-left", "stop");
        this.panel.className = "mini-map__lens-panel bz-city-list-panel grow pointer-events-auto px-2 py-3 flex flex-col justify-start items-center";
        NarrativePopupManager.addIgnoredPanelClass("bz-city-panel");
        const closeNavHelp = document.createElement("fxs-nav-help");
        closeNavHelp.setAttribute("action-key", "inline-cancel");
        closeNavHelp.classList.add("absolute", "-right-4", "-top-3", "z-1");
        Databind.classToggle(closeNavHelp, "hidden", "!{{g_NavTray.isTrayRequired}}");
        this.panel.appendChild(closeNavHelp);
        // header
        const header = document.createElement("fxs-header");
        header.setAttribute("title", "LOC_UI_RESOURCE_ALLOCATION_SETTLEMENTS");
        header.setAttribute("filigree-style", "h4");
        this.panel.appendChild(header);
        // city list
        const frame = document.createElement("div");
        frame.classList.value = "bz-city-list-frame p-1";
        this.panel.appendChild(frame);
        this.listContainer.classList.value = "bz-city-list-scrollable";
        frame.appendChild(this.listContainer);
        this.renderList(
            "LOC_UI_SETTLEMENT_TAB_BAR_CITIES",
            "g_bzCityListModel.cityList",
            "mt-px",
        );
        this.renderList(
            "LOC_UI_SETTLEMENT_TAB_BAR_TOWNS",
            "g_bzCityListModel.townList",
            "mt-2",
        );
    }
    renderList(headline, list, ...style) {
        const hasCityTooltip = TooltipManager.types[BZ_CITY_TOOLTIP_STYLE] != null;
        const header = document.createElement("fxs-header");
        if (style.length) header.classList.add(...style);
        header.setAttribute("text-class", "font-title-sm bz-header");
        header.setAttribute("filigree-style", "none");
        header.setAttribute("title", headline);
        Databind.classToggle(header, "hidden", `{{${list}.length}}==0`);
        this.listContainer.appendChild(header);
        // table rows
        const row = document.createElement("div");
        row.classList.value = "flex flex-col text-sm";
        this.listContainer.appendChild(row);
        Databind.for(row, list, "entry");
        {
            const subhead = document.createElement("fxs-header");
            Databind.attribute(subhead, "title", "entry.subhead");
            subhead.setAttribute("text-class", "font-title-xs bz-subhead");
            subhead.setAttribute("filigree-style", "none");
            Databind.classToggle(subhead, "hidden", "!{{entry.subhead}}");
            row.appendChild(subhead);
            const entry = document.createElement("fxs-activatable");
            entry.addEventListener("action-activate", this.activateCityListener);
            entry.classList.value =
                "bz-city-list-entry flex justify-between items-center p-px";
            entry.setAttribute("tabindex", "-1");
            if (hasCityTooltip) {
                entry.setAttribute("data-tooltip-style", BZ_CITY_TOOLTIP_STYLE);
            }
            Databind.attribute(entry, "data-city-owner", "entry.owner");
            Databind.attribute(entry, "data-city-local-id", "entry.localId");
            Databind.classToggle(entry, "bz-town-has-focus", "!!{{entry.focus}}");
            Databind.classToggle(entry, "bz-town-is-growing", "!!{{entry.isGrowing}}");
            Databind.classToggle(entry, "bz-city-island", "!!{{entry.isIsland}}");
            Databind.classToggle(entry, "bz-city-pantheon", "!!{{entry.hasPantheon}}");
            Databind.classToggle(entry, "bz-city-religion", "!!{{entry.hasReligion}}");
            Databind.classToggle(entry, "bz-city-schism", "!!{{entry.hasSchism}}");
            Databind.classToggle(entry, "bz-city-heresy", "!!{{entry.hasHeresy}}");
            Databind.classToggle(entry, "bz-city-has-damage", "!!{{entry.hasDamage}}");
            Databind.classToggle(entry, "bz-city-has-unrest", "!!{{entry.hasUnrest}}");
            Databind.classToggle(entry, "bz-city-is-razing", "!!{{entry.isRazing}}");
            row.appendChild(entry);
            // title section (left side)
            const title = document.createElement("div");
            title.classList.value =
                "bz-city-list-title flex shrink justify-start items-center";
            entry.appendChild(title);
            // icon
            const icon = document.createElement("div");
            icon.classList.value = "bz-city-list-icon bz-icon relative size-6";
            const typeIcon = document.createElement("div");
            typeIcon.classList.value = "bz-icon absolute size-full";
            Databind.classToggle(typeIcon, "hidden", "!!{{entry.religionIcon}}");
            Databind.bgImg(typeIcon, "entry.icon");
            icon.appendChild(typeIcon);
            const religionIcon = document.createElement("div");
            religionIcon.classList.value = "bz-religion bz-icon absolute size-full";
            Databind.bgImg(religionIcon, "entry.religionIcon");
            Databind.tooltip(religionIcon, "entry.religionTooltip");
            icon.appendChild(religionIcon);
            title.appendChild(icon);
            // name
            const name = document.createElement("div");
            name.classList.value =
                "bz-city-list-name shrink font-fit-shrink truncate mx-1";
            Databind.loc(name, "{{entry.name}}");
            title.appendChild(name);
            // stats section (right side)
            const stats = document.createElement("div");
            stats.classList.value =
                "bz-city-list-stats flex flex-none justify-end items-center";
            entry.appendChild(stats);
            function turnCounter(style, turns, progress) {
                const column = document.createElement("div");
                column.classList.value = `${style} flex items-center justify-center`;
                // numeric count
                const count = document.createElement("div");
                count.classList.value = "text-right ml-1\\.5 mr-0\\.5";
                count.style.width = "1.2em";  // two digits
                Databind.value(count, turns);
                column.appendChild(count);
                // progress meter
                const meter = document.createElement("fxs-ring-meter");
                meter.classList.value = "bz-meter bz-icon flex-none relative size-8 -m-1";
                if (progress == null) {
                    meter.setAttribute("value", "0");
                } else {
                    Databind.attribute(meter, "value", progress);
                }
                column.appendChild(meter);
                return column;
            }
            // population
            const growth = document.createElement("div");
            growth.classList.value = "bz-city-growth flex items-center";
            const population = document.createElement("div");
            population.classList.value = "bz-city-list-population text-center mx-1";
            population.style.width = "1.2em";  // two digits
            Databind.value(population, "{{entry.population}}");
            growth.appendChild(population);
            const growthTurns = turnCounter(
                "bz-city-growth-turns mx-1",
                "entry.growthTurns",
                "entry.growthProgress",
            );
            growth.appendChild(growthTurns);
            stats.appendChild(growth);
            // city queue
            const queue = document.createElement("div");
            Databind.classToggle(queue, "hidden", "{{entry.isTown}}");
            queue.classList.value = "bz-city-queue flex items-center";
            Databind.attribute(queue, "bz-qkind", "entry.queueKind");
            Databind.attribute(queue, "bz-qclass", "entry.queueClass");
            const qslot = document.createElement("div");
            qslot.classList.value = "bz-city-list-queue relative size-6 mx-1";
            const queueBG = document.createElement("div");
            queueBG.classList.value = "bz-city-list-bg absolute size-full";
            qslot.appendChild(queueBG);
            const queueIcon = document.createElement("div");
            queueIcon.classList.value = "bz-city-list-queue-icon bz-icon size-full";
            Databind.bgImg(queueIcon, "entry.queueIcon");
            if (!hasCityTooltip) Databind.tooltip(queueIcon, "entry.queueTooltip");
            queueBG.appendChild(queueIcon);
            queue.appendChild(qslot);
            const queueTurns = turnCounter(
                "bz-city-queue-turns mx-1",
                "entry.queueTurns",
                "entry.queueProgress",
            );
            Databind.classToggle(queueBG, "invisible", "!{{entry.queueIcon}}");
            Databind.classToggle(queueTurns, "hidden", "{{entry.queueTurns}}==-1");
            queue.appendChild(queueTurns);
            stats.appendChild(queue);
            // town focus
            const focus = document.createElement("div");
            Databind.classToggle(focus, "hidden", "!{{entry.isTown}}");
            Databind.attribute(focus, "bz-town-focus", "entry.focusType");
            focus.classList.value = "bz-town-focus flex items-center";
            const fslot = document.createElement("div");
            fslot.classList.value = "relative size-6 mx-1";
            const focusBG = document.createElement("div");
            focusBG.classList.value = "bz-city-list-bg absolute size-full";
            Databind.classToggle(focusBG, "hidden", "!{{entry.focusIcon}}");
            fslot.appendChild(focusBG);
            const focusIcon = document.createElement("div");
            focusIcon.classList.value = "bz-town-focus-icon bz-icon size-full";
            Databind.bgImg(focusIcon, "entry.focusIcon");
            Databind.tooltip(focusIcon, "entry.focusTooltip");
            focusBG.appendChild(focusIcon);
            focus.appendChild(fslot);
            stats.appendChild(focus);
            // connections
            const conn = document.createElement("div");
            Databind.classToggle(conn, "hidden", "{{entry.queueTurns}}!=-1");
            conn.classList.value = "bz-city-list-connections flex";
            function connectionCounter(style, n, tooltip, color, tint, geo) {
                const column = document.createElement("div");
                column.classList.value = `${style} flex justify-center items-center`;
                // left arrow
                const countLeft = document.createElement("div");
                countLeft.classList.value = "bz-connection-count-arrow bz-mirror";
                Databind.style(countLeft, "filter", geo);
                column.appendChild(countLeft);
                // edge
                const countEdge = document.createElement("div");
                countEdge.classList.value = "bz-connection-count-edge relative z-1";
                Databind.style(countEdge, "filter", tint);
                column.appendChild(countEdge);
                // right arrow
                const countRight = document.createElement("div");
                countRight.classList.value = "bz-connection-count-arrow";
                Databind.style(countRight, "filter", geo);
                column.appendChild(countRight);
                // background
                const countBG = document.createElement("div");
                countBG.classList.value = "bz-connection-count-bg absolute z-1";
                column.appendChild(countBG);
                // numeric count
                const count = document.createElement("div");
                count.classList.value =
                    "bz-connection-count text-center absolute font-body-xs z-1";
                Databind.style(count, "background-color", color);
                Databind.value(count, n);
                Databind.tooltip(count, tooltip);
                column.appendChild(count);
                return column;
            }
            const connections = connectionCounter(
                "bz-city-connection-count relative mx-1",
                "entry.connections.length",
                "entry.connectionsTooltip",
                "entry.continent.rgba",
                "entry.continent.tint",
                "entry.geoTint",
            );
            Databind.classToggle(connections, "bz-count-island", "entry.isIsland");
            conn.appendChild(connections);
            stats.appendChild(conn);
            // unrest and razing
            const unrest = document.createElement("div");
            unrest.classList.value = "bz-city-list-unrest hidden flex items-center";
            const uslot = document.createElement("div");
            uslot.classList.value = "relative size-6 mx-1";
            const unrestBG = document.createElement("div");
            unrestBG.classList.value = "bz-city-list-bg absolute size-full";
            uslot.appendChild(unrestBG);
            const unrestIcon = document.createElement("div");
            unrestIcon.classList.value = "bz-city-list-unrest-icon bz-icon size-full";
            Databind.tooltip(unrest, "entry.unrestTooltip");
            // Databind.bgImg(unrestIcon, "entry.unrestIcon");
            unrestBG.appendChild(unrestIcon);
            unrest.appendChild(uslot);
            const unrestTurns = turnCounter(
                "bz-city-unrest-turns mx-1",
                "entry.unrestTurns",
            );
            unrest.appendChild(unrestTurns);
            stats.appendChild(unrest);
        }
        // finish
        this.Root.appendChild(this.panel);
    }
    onAttach() {
        super.onAttach();
        window.addEventListener(SubpanelCloseEventName, this.subpanelCloseListener);
        window.addEventListener("bz-model-city-list-update", this.modelUpdateListener);
        bzPanelMiniMap.toggleCooldownTimer = 250;
        // show the Connections layer while the panel is open
        toggleLayer("bz-city-list-layer", { force: true });
    }
    onDetach() {
        window.removeEventListener(SubpanelCloseEventName, this.subpanelCloseListener);
        window.removeEventListener("bz-model-city-list-update", this.modelUpdateListener);
        bzPanelMiniMap.toggleCooldownTimer = 500;
        super.onDetach();
    }
    onReceiveFocus() {
        super.onReceiveFocus();
        Focus.setContextAwareFocus(this.panel, this.Root);
    }
    onSubpanelClose(event) {
        if (event.detail.tag == "bz-city-panel") this.close();
    }
    close() {
        super.close();
        // hide the Connections layer before the panel closes
        toggleLayer("bz-city-list-layer", { force: false });
    }
    activateCity(event) {
        if (event.target instanceof HTMLElement) {
            const data = event.target.getAttribute("data-city-local-id");
            if (!data) return;
            const localId = JSON.parse(data);
            const city = bzCityList.cities.get(localId);
            Camera.lookAtPlot(city.location);
        }
    }
    onModelUpdate() { }
}
Controls.define("bz-city-panel", {
    createInstance: bzCityListPanel,
    description: "City Panel",
    classNames: ["bz-city-panel", "relative"],
    styles: [styles],
    images: [
        "blp:cPromo_level_circle_rad",
        "blp:focus_farm_flaticon",
        "blp:focus_fort_flaticon",
        "blp:focus_growth_flaticon",
        "blp:focus_hub_flaticon",
        "blp:focus_mining_flaticon",
        "blp:focus_religious_flaticon",
        "blp:focus_resort_flaticon",
        "blp:focus_trade_flaticon",
        "blp:focus_urban_flaticon",
        "blp:fonticon_damaged",
        "blp:hud_turn-timer",
        "blp:icon_razed",
        "blp:icon_unrest",
        "blp:reinforcementArrow",
    ],
    tabIndex: -1
});
