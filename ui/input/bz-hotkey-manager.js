import HotkeyManager from '/core/ui/input/hotkey-manager.js';
import { InputHandlerState } from '/core/ui/input/input-support.js';
import LensManager from '/core/ui/lenses/lens-manager.js';
import { ComponentID } from '/core/ui/utilities/utilities-component-id.js';
import { InterfaceMode } from '/core/ui/interface-modes/interface-modes.js';
import { getTypeHasTag } from '/base-standard/ui/utilities/utilities-tags.js';

// default lenses for interface modes that don't use fxs-default-lens
const BZ_MODE_DEFAULTS = {
    DMT_INTERFACEMODE_MAP_TACK_CHOOSER: "dmt-map-tack-lens",
    DMT_INTERFACEMODE_PLACE_MAP_TACKS: "dmt-map-tack-lens",
    INTERFACEMODE_ACQUIRE_TILE: "fxs-acquire-tile-lens",
    INTERFACEMODE_PLACE_BUILDING: "fxs-building-placement-lens",
    INTERFACEMODE_CINEMATIC: "fxs-cinematic-lens",
    INTERFACEMODE_PEACE_DEAL: "fxs-diplomacy-lens",
    INTERFACEMODE_DIPLOMACY_PROJECT_REACTION: "fxs-diplomacy-lens",
    INTERFACEMODE_DIPLOMACY_DIALOG: "fxs-diplomacy-lens",
    INTERFACEMODE_DIPLOMACY_HUB: "fxs-diplomacy-lens",
    INTERFACEMODE_CALL_TO_ARMS: "fxs-diplomacy-lens",
    INTERFACEMODE_HOTSEAT: "fxs-hotseat-lens",
    INTERFACEMODE_BONUS_PLACEMENT: "fxs-settler-lens",
}
Loading.runWhenLoaded(() => {
    // after all interface modes are initialized, set the default lens
    // for any that don't use fxs-default-lens.
    for (const [mode, lens] of Object.entries(BZ_MODE_DEFAULTS)) {
        const handler = InterfaceMode.getInterfaceModeHandler(mode);
        if (handler) handler.bzDefaultLens ??= lens;
    }
});

const DOMAIN_SORT_ORDER = { DOMAIN_LAND: 0, DOMAIN_AIR: 1, DOMAIN_SEA: 2 };
const bzUnitSort = (a, b) => Locale.compare(a.name || a.info.Name, b.name || b.info.Name);
const bzUnitInClass = (u, c) => getTypeHasTag(u.typeName, "UNIT_CLASS_" + c);
function bzCycleNextType(filter, sort=bzUnitSort) {
    const player = Players.get(GameContext.localPlayerID);
    // get all matching units, sorted
    const units = (player?.Units?.getUnits() ?? [])
        .filter(filter)
        .map(u => ({ ...u, info: GameInfo.Units.lookup(u.type) }));
    units.sort(sort);
    // find the current selected unit
    const id = UI.Player.getHeadSelectedUnit();
    const index = id ? units.findIndex(u => ComponentID.isMatch(u.id, id)) : -1;
    // select the next unit in order
    const next = units[(index + 1) % units.length];  // -1 (not found) becomes 0 (first)
    if (next) {
        UI.Player.selectUnit(next.id);
        Camera.lookAtPlot(next.location);
    }
}
// commanders
const bzCommanderSort = (a, b) =>
    (DOMAIN_SORT_ORDER[a.info.Domain] ?? -1) - (DOMAIN_SORT_ORDER[b.info.Domain] ?? -1) ||
        b.Experience.getLevel - a.Experience.getLevel ||
        bzUnitSort(a, b);
const bzArmyFilter = (unit) => unit.isArmyCommander;
const bzFleetFilter = (unit) => unit.isFleetCommander;
const bzSquadronFilter = (unit) => unit.isAerodromeCommander || unit.isSquadronCommander;
// military and recon (which may include support & civilian units)
const bzCombatSort = (a, b) =>
    (DOMAIN_SORT_ORDER[a.info.Domain] ?? -1) - (DOMAIN_SORT_ORDER[b.info.Domain] ?? -1) ||
        (a.info.Tier ?? 0) - (b.info.Tier ?? 0) ||
        Locale.compare(a.name || a.info.Name, b.name || b.info.Name);
const bzReconFilter = (unit) => bzUnitInClass(unit, "RECON");
// support units (includes Scouts but not Jaguar Slayers)
const bzSupportSort = (a, b) =>  // match unit-list.js order
    +(bzUnitInClass(b, "RECON")) - +(bzUnitInClass(a, "RECON")) ||
    +(bzUnitInClass(a, "NAVAL_TREASURE")) - +(bzUnitInClass(b, "NAVAL_TREASURE")) ||
        bzUnitSort(a, b);
const bzSupportFilter = (unit) =>
    unit.getCoreClass == UnitCoreClassTypes.CORE_CLASS_SUPPORT && !unit.isCommanderUnit;
// treasure units
const bzTreasureFilter = (unit) => bzUnitInClass(unit, "NAVAL_TREASURE");
// civilian units
const bzCivilianSort = (a, b) =>  // match unit-list.js order
    +(bzUnitInClass(b, "RELIGIOUS")) - +(bzUnitInClass(a, "RELIGIOUS")) ||
    +(bzUnitInClass(b, "GREATPERSON")) - +(bzUnitInClass(a, "GREATPERSON")) ||
    +(bzUnitInClass(a, "MAKE_TRADE_ROUTE")) - +(bzUnitInClass(b, "MAKE_TRADE_ROUTE")) ||
    +(bzUnitInClass(a, "EXPLORER")) - +(bzUnitInClass(b, "EXPLORER")) ||
    bzUnitSort(a, b);
const bzCivilianFilter = (unit) =>
    unit.getCoreClass == UnitCoreClassTypes.CORE_CLASS_CIVILIAN &&
        !bzUnitInClass(unit, "TRADE_ROUTE");  // skip caravans & trade ships
const bzReligiousFilter = (unit) => bzUnitInClass(unit, "RELIGIOUS");

const HM_handleInput = HotkeyManager.handleInput;
HotkeyManager.handleInput = function(...args) {
    const [inputEvent] = args;
    const status = inputEvent.detail.status;
    if (status == InputActionStatuses.FINISH) {
        const name = inputEvent.detail.name;
        switch (name) {
            case "bz-capital-city": {
                const player = Players.get(GameContext.localObserverID);
                const capital = player?.Cities?.getCapital();
                if (!capital) return InputHandlerState.Handled;
                const selected = UI.Player.getHeadSelectedCity();
                if (ComponentID.isValid(selected)) {
                    // city view: switch to capital
                    if (ComponentID.isMatch(selected, capital.id)) {
                        // capital already selected: close panel
                        UI.Player.deselectAllCities();
                        return InputHandlerState.Handled;
                    }
                    UI.Player.selectCity(capital.id);
                } else {
                    // world view: center map on capital
                    const center = Camera.pickPlot(0.5, 0.5);
                    const loc = capital.location;
                    if (center && center.x == loc.x && center.y == loc.y) {
                        // capital already centered: select it
                        UI.Player.selectCity(capital.id);
                        return InputHandlerState.Handled;
                    }
                    Camera.lookAtPlot(loc);
                }
                return InputHandlerState.Handled;
            }
            case "bz-cycle-next-army":
                bzCycleNextType(bzArmyFilter, bzCommanderSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-fleet":
                bzCycleNextType(bzFleetFilter, bzCommanderSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-squadron":
                bzCycleNextType(bzSquadronFilter, bzCommanderSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-recon":
                bzCycleNextType(bzReconFilter, bzCombatSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-support":
                bzCycleNextType(bzSupportFilter, bzSupportSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-treasure":
                bzCycleNextType(bzTreasureFilter, bzSupportSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-civilian":
                bzCycleNextType(bzCivilianFilter, bzCivilianSort);
                return InputHandlerState.Handled;
            case "bz-cycle-next-religious":
                bzCycleNextType(bzReligiousFilter);
                return InputHandlerState.Handled;
            case "open-bz-lens-panel":
            case "open-bz-map-search":
            case "open-bz-city-panel":
            case "open-bz-units-panel":
            case "open-bz-wonder-panel":
                this.sendHotkeyEvent(name);
                return InputHandlerState.Handled;
            case "toggle-fxs-settler-lens":
            case "toggle-fxs-continent-lens":
            case "toggle-fxs-trade-lens":
            case "toggle-fxs-general-appeal-lens":
            case "toggle-fxs-discovery-lens":
            case "toggle-bz-commander-lens":
            case "toggle-bz-religion-lens": {
                // activate the lens, if it isn't already active
                const lens = name.substr("toggle-".length);
                if (LensManager.getActiveLens() != lens) {
                    LensManager.setActiveLens(lens);
                    return InputHandlerState.Handled;
                }
                // else: fall through to toggle the lens off
            }
            case "toggle-fxs-default-lens": {
                // set the default lens for the current interface mode
                const mode = InterfaceMode.getCurrent();
                const handler = InterfaceMode.getInterfaceModeHandler(mode);
                const lens = handler?.bzDefaultLens ?? "fxs-default-lens";
                LensManager.setActiveLens(lens);
                return InputHandlerState.Handled;
            }
            case "toggle-fxs-conquest-layer":
            case "toggle-bz-discovery-layer":
            case "toggle-bz-culture-borders-layer":
            case "toggle-bz-city-borders-layer":
            case "toggle-bz-fortification-layer":
            case "toggle-bz-religion-layer":
            case "toggle-bz-route-layer":
            case "toggle-bz-terrain-layer":
            case "toggle-bz-wonder-layer":
                this.sendLayerHotkeyEvent(name);
                return InputHandlerState.Handled;
        }
    }
    // default handler
    return HM_handleInput.apply(this, args);
}
