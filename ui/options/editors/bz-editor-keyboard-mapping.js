const BZ_KEYS_TO_ADD = [
    "bz-capital-city",
    "bz-cycle-next-army",
    "bz-cycle-next-fleet",
    "bz-cycle-next-squadron",
    "bz-cycle-next-recon",
    "bz-cycle-next-support",
    "bz-cycle-next-treasure",
    "bz-cycle-next-civilian",
    "bz-cycle-next-religious",
    "open-bz-lens-panel",
    "open-bz-map-search",
    "open-bz-city-panel",
    "open-bz-units-panel",
    "open-bz-wonder-panel",
    "toggle-fxs-default-lens",
    "toggle-fxs-settler-lens",
    "toggle-fxs-continent-lens",
    "toggle-fxs-trade-lens",
    "toggle-fxs-general-appeal-lens",
    "toggle-fxs-discovery-lens",
    "toggle-bz-commander-lens",
    "toggle-bz-religion-lens",
    "toggle-fxs-conquest-layer",
    "toggle-bz-discovery-layer",
    "toggle-bz-culture-borders-layer",
    "toggle-bz-city-borders-layer",
    "toggle-bz-fortification-layer",
    "toggle-bz-religion-layer",
    "toggle-bz-route-layer",
    "toggle-bz-terrain-layer",
    "toggle-bz-wonder-layer",
];
class bzEditorKeyboardMapping {
    static c = null;
    constructor(component) {
        this.component = component;
        this.component.bzMapTrix = this;
        this.patchPrototype(Object.getPrototypeOf(component));
    }
    patchPrototype(proto) {
        if (bzEditorKeyboardMapping.c) return;  // one-time initialization
        // patch EditorKeyboardMapping methods & properties
        const c = bzEditorKeyboardMapping.c = { proto };
        // afterAddActionsForContext
        c.addActionsForContext = c.proto.addActionsForContext;
        c.proto.addActionsForContext = function(...args) {
            const crv = c.addActionsForContext.apply(this, args);
            const arv = this.bzMapTrix.afterAddActionsForContext(...args);
            return arv ?? crv;
        }
    }
    beforeAttach() { }
    afterAttach() { }
    beforeDetach() { }
    afterDetach() { }
    afterAddActionsForContext(inputContext) {
        for (const actionIdString of BZ_KEYS_TO_ADD) {
            const actionId = Input.getActionIdByName(actionIdString);
            if (!actionId) {
                console.error(`bz-editor-keyboard-mapping: getActionIdByName failed for ${actionIdString}`);
                continue;
            }
            if (this.component.mappingDataMap.has(actionId)) {
                // This action has already been added. Skip it!
                continue;
            }
            this.component.actionContainer.appendChild(this.component.createActionEntry(actionId, inputContext));
        }
    }
}

Controls.decorate('editor-keyboard-mapping', (component) => new bzEditorKeyboardMapping(component));
