import { IsControllerActive } from '/core/ui-next/services/input.js';
import { Focus } from '/core/ui/input/focus-support.js';
import { AnchorType } from '/core/ui/panel-support.js';
import Databind from '/core/ui/utilities/utilities-core-databinding.js';
import LensManager from '/core/ui/lenses/lens-manager.js';
import { ShowHideButton } from '/core/ui-next/components/show-hide-button.js';
import { MinimapSubpanel, SubpanelCloseEventName } from '/base-standard/ui/mini-map/minimap-support.js';
import { NarrativePopupManager } from '/base-standard/ui/narrative-event/narrative-popup-manager.js';
// production tooltip support
import { ProductionTooltip } from '/base-standard/ui-next/tooltips/production-tooltip.js';
import { render } from '/core/vendor/solid-js/web/dist/web.js';
import { TooltipVerticalPosition, TooltipHorizontalPosition } from '/core/ui-next/components/tooltip.js';
// mod imports
import { bzPanelMiniMap } from '/bz-map-trix/ui/mini-map/bz-panel-mini-map.js';
import { bzWonderList } from '/bz-map-trix/ui/bz-wonder-panel/model-wonder-list.js';

const _force_load = [ShowHideButton];

const styles = "fs://game/bz-map-trix/ui/bz-wonder-panel/panel-wonder-list.css";

class bzWonderListPanel extends MinimapSubpanel {
    static savedScrollPosition = 0;
    panel = document.createElement("fxs-vslot");
    inputContext = () => {
      console.log("Input context requested");
      return IsControllerActive() ? InputContext.Shell : InputContext.World;
    };
    activateWonderListener = this.activateWonder.bind(this);
    modelUpdateListener = this.onModelUpdate.bind(this);
    subpanelCloseListener = this.onSubpanelClose.bind(this);
    listContainer = document.createElement("fxs-scrollable");
    scrollArea = document.createElement("div");
    viewHiddenCheckbox = document.createElement("fxs-show-hide-button");
    get viewHidden() {
      return bzWonderList.viewHidden;
    }
    set viewHidden(value) {
      this.viewHiddenCheckbox.setAttribute("is-checked", value.toString());
      bzWonderList.viewHidden = value;
    }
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
        this.panel.className = "mini-map__lens-panel bz-wonder-list-panel grow pointer-events-auto px-2 py-3 flex flex-col justify-start items-center";
        NarrativePopupManager.addIgnoredPanelClass("bz-wonder-panel");
        const closeNavHelp = document.createElement("fxs-nav-help");
        closeNavHelp.setAttribute("action-key", "inline-cancel");
        closeNavHelp.classList.add("absolute", "-right-4", "-top-3", "z-1");
        Databind.classToggle(closeNavHelp, "hidden", "!{{g_NavTray.isTrayRequired}}");
        this.panel.appendChild(closeNavHelp);
        // panel head
        const head = document.createElement("div");
        head.className = "relative w-full";
        this.panel.appendChild(head);
        // WONDERS header
        const header = document.createElement("fxs-header");
        header.setAttribute("title", "LOC_UI_PRODUCTION_WONDERS");
        header.setAttribute("filigree-style", "h4");
        head.appendChild(header);
        // view-hidden buton
        this.viewHiddenCheckbox.classList.value = "absolute top-0 -left-1";
        this.viewHiddenCheckbox.setAttribute("is-checked", this.viewHidden);
        this.viewHiddenCheckbox.setAttribute(
            "data-tooltip-content",
            "LOC_UI_PRODUCTION_VIEW_HIDDEN"
        );
        head.appendChild(this.viewHiddenCheckbox);
        // wonder list
        const frame = document.createElement("div");
        frame.classList.value = "bz-wonder-list-frame p-1";
        this.panel.appendChild(frame);
        this.listContainer.classList.value = "bz-wonder-list-scrollable";
        frame.appendChild(this.listContainer);
        this.scrollArea.classList.value = "bz-wonder-list-scroll-area flex-col w-full";
        this.listContainer.appendChild(this.scrollArea);
    }
    update() {
        this.viewHiddenCheckbox.setAttribute(
            "data-tooltip-content",
            this.viewHidden ?
            "LOC_UI_PRODUCTION_HIDE_HIDDEN" : "LOC_UI_PRODUCTION_VIEW_HIDDEN"
        );
        this.scrollArea.innerHTML = "";
        this.renderList(
            "LOC_PLOT_TOOLTIP_IN_PROGRESS",
            bzWonderList.wonderList.inProgress,
        );
        this.renderList(
            "LOC_POLICIES_AVAILABLE_POLICIES",
            bzWonderList.wonderList.available,
        );
        this.renderList(
            "LOC_LEGACIES_COMPLETE",
            bzWonderList.wonderList.complete,
        );
        this.renderList(
            "LOC_TRIUMPH_NOT_AVAILABLE",
            bzWonderList.wonderList.skipped,
        );
        this.scrollArea.firstChild?.classList.replace("mt-2", "mt-px");
    }
    renderList(headline, list) {
        if (!list.length) return;
        const header = document.createElement("fxs-header");
        header.classList.add("mt-2");
        header.setAttribute("text-class", "font-title-sm bz-header");
        header.setAttribute("filigree-style", "none");
        header.setAttribute("title", headline);
        header.classList.toggle("hidden", list.length == 0);
        this.scrollArea.appendChild(header);
        // table rows
        for (const item of list) {
            const row = document.createElement("div");
            row.classList.value = "flex flex-col text-sm";
            this.scrollArea.appendChild(row);
            const subhead = document.createElement("fxs-header");
            subhead.setAttribute("title", item.subhead);
            subhead.setAttribute("text-class", "font-title-xs bz-subhead");
            subhead.setAttribute("filigree-style", "none");
            subhead.classList.toggle("hidden", !item.subhead);
            row.appendChild(subhead);
            const entry = document.createElement("fxs-activatable");
            entry.addEventListener("action-activate", this.activateWonderListener);
            entry.classList.value =
                "bz-wonder-list-entry flex justify-between items-center";
            entry.setAttribute("tabindex", "-1");
            if (item.location) {
                entry.setAttribute("data-wonder-location", JSON.stringify(item.location));
            }
            entry.classList.toggle("text-accent-4", item.isRevealed === false);
            // tooltip
            row.appendChild(entry);
            // wonder description section (left side)
            const wonder = document.createElement("div");
            wonder.classList.value =
                "bz-wonder-list-title flex flex-auto justify-start items-center py-px";
            // entry.appendChild(wonder);
            this.addProductionTooltip(entry, wonder, item);
            // icon
            const icon = document.createElement("div");
            icon.classList.value = "bz-wonder-list-icon bz-icon relative size-6 mx-1";
            icon.classList.toggle("invisible", item.isRacing === true);
            const typeIcon = document.createElement("img");
            typeIcon.classList.value = "absolute size-full";
            typeIcon.src = item.icon;
            icon.appendChild(typeIcon);
            wonder.appendChild(icon);
            // name
            const name = document.createElement("div");
            name.classList.value =
                "bz-wonder-list-name flex-auto font-fit-shrink truncate mx-1";
            name.classList.toggle("invisible", item.isRacing === true);
            name.setAttribute("data-l10n-id", item.name);
            wonder.appendChild(name);
            if (item.buildTurns != null || item.progress != null) {
                // build progress
                const timer = document.createElement("div");
                timer.classList.value =
                    "bz-wonder-progress flex items-center justify-center mx-0\\.5";
                wonder.appendChild(timer);
                // turns left
                if (item.buildTurns != null) {
                    const turns = document.createElement("div");
                    turns.classList.value = "bz-turns text-right ml-1\\.5 mr-0\\.5";
                    turns.style.minWidth = "calc(1.2em)";  // two digits
                    turns.textContent = item.buildTurns;
                    timer.appendChild(turns);
                }
                // progress meter
                const meter = document.createElement("fxs-ring-meter");
                meter.classList.value = "bz-meter bz-icon flex-none relative size-8 -m-1";
                meter.setAttribute("value", item.progress);
                // meter.style.filter = `fxs-color-tint(#d24f36)`;
                // meter.style.filter = `fxs-color-tint(${item.fgColor})`;
                timer.appendChild(meter);
            }
            // owner
            if (item.owner != null) {
                const owner = document.createElement("div");
                owner.classList.value = "bz-wonder-owner relative flex-col justify-center items-center size-6 mx-1 rounded-full";
                owner.style.backgroundColor = item.bgColor;
                owner.setAttribute("data-tooltip-content", item.ownerTooltip);
                entry.appendChild(owner);
                const icon = document.createElement("div");
                icon.classList.value = "bz-icon flex-auto size-6";
                icon.style.backgroundImage = `url(${item.civIcon})`;
                icon.style.filter = `fxs-color-tint(${item.fgColor})`;
                owner.appendChild(icon);
            }
        }
        // finish
        this.Root.appendChild(this.panel);
    }
    onAttach() {
        super.onAttach();
        window.addEventListener(SubpanelCloseEventName, this.subpanelCloseListener);
        window.addEventListener("bz-model-wonder-list-update", this.modelUpdateListener);
        this.viewHiddenCheckbox
            .addEventListener(ComponentValueChangeEventName, this.onViewHiddenChanged);
        bzPanelMiniMap.toggleCooldownTimer = 250;
        this.disposeTooltips.forEach((dispose) => dispose());
        this.disposeTooltips = [];
        this.update();
        // show the Wonders layer while the panel is open
        LensManager.toggleLayer("bz-wonder-list-layer", { force: true });
    }
    onDetach() {
        super.onDetach();
        window.removeEventListener(SubpanelCloseEventName, this.subpanelCloseListener);
        window.removeEventListener("bz-model-wonder-list-update", this.modelUpdateListener);
        this.viewHiddenCheckbox
            .removeEventListener(ComponentValueChangeEventName, this.onViewHiddenChanged);
        bzPanelMiniMap.toggleCooldownTimer = 500;
        this.disposeTooltips.forEach((dispose) => dispose());
        this.disposeTooltips = [];
    }
    onReceiveFocus() {
        super.onReceiveFocus();
        Focus.setContextAwareFocus(this.panel, this.Root);
    }
    onSubpanelClose(event) {
        if (event.detail.tag == "bz-wonder-panel") this.close();
    }
    close() {
        super.close();
        // hide the Wonders layer before the panel closes
        LensManager.toggleLayer("bz-wonder-list-layer", { force: false });
    }
    activateWonder(event) {
        if (event.target instanceof HTMLElement) {
            const data = event.target.getAttribute("data-wonder-location");
            if (!data) return;
            const location = JSON.parse(data);
            Camera.lookAtPlot(location);
        }
    }
    disposeTooltips = [];
    addProductionTooltip(parent, child, data) {
      const dispose = render(
        () => ProductionTooltip({
          children: child,
          name: data.name,
          type: data.type,
          initialHPosition: TooltipHorizontalPosition.RIGHT,
          initialVPosition: TooltipVerticalPosition.AUTO
        }),
        parent
      );
      this.disposeTooltips.push(dispose);
      return dispose;
    }
    onViewHiddenChanged = (e) => {
        this.viewHidden = e.detail.value;
    };
    onModelUpdate() {
        this.update();
    }
}
Controls.define("bz-wonder-panel", {
    createInstance: bzWonderListPanel,
    description: "Wonder Panel",
    classNames: ["bz-wonder-panel", "relative"],
    styles: [styles],
    tabIndex: -1
});
