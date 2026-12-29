import { ComponentID } from '/core/ui/utilities/utilities-component-id.js';
import UpdateGate from '/core/ui/utilities/utilities-update-gate.js';
import { CONTINENT_COLORS } from '/base-standard/ui/lenses/layer/continent-layer.js';

const _bzTownFocusColors = {
    PROJECT_GROWTH: "#5db60c",  /* sampled from PROJECT_GROWTH */
    PROJECT_TOWN_GRANARY: "#80b34d",  /* var(--bz-color-food) */
    PROJECT_TOWN_FISHING: "#80b34d",  /* var(--bz-color-food) */
    PROJECT_TOWN_PRODUCTION: "#a33d29",  /* var(--bz-color-production) */
    PROJECT_TOWN_TRADE: "#e1b93c",  /* var(--bz-color-gold) L80 */
    PROJECT_TOWN_FORT: "#af1b1c",  /* var(--bz-color-militaristic) */
    PROJECT_TOWN_URBAN_CENTER: "#255be4",  /* var(--bz-color-diplomatic) */
    PROJECT_TOWN_RESORT: "#f5993d",  /* var(--bz-color-happiness) */
    PROJECT_TOWN_TEMPLE: "#5c5cd6",  /* var(--bz-color-culture) */
    PROJECT_TOWN_INN: "#afb7cf",  /*var(--bz-color-diplomacy) */
    PROJECT_TOWN_FACTORY: "#e1ba17",  /* var(--bz-color-economic) L80 */
};

function srgbToHex(rgba) {
  const { r, g, b, a } = rgba;
  const hex = "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
  return a != null && a != 255 ? hex + a.toString(16).padStart(2, "0") : hex;
}

class bzCityListModel {
    onCityUpdateListener = this.onCityUpdate.bind(this);
    onUpdate;
    updateGate = new UpdateGate(() => this.update());
    _continents = new Map();
    _cities = new Map();
    _settlementList = [];
    _cityList = [];
    _townList = [];
    constructor() {
        this.updateGate.call("constructor");
        // from city-banner-manager
        engine.on("AffinityLevelChanged", this.onCityUpdateListener);
        engine.on("CityAddedToMap", this.onCityUpdateListener);
        engine.on("CityInitialized", this.onCityUpdateListener);
        engine.on("CityNameChanged", this.onCityUpdateListener);
        engine.on("CapitalCityChanged", this.onCityUpdateListener);
        engine.on("CityPopulationChanged", this.onCityUpdateListener);
        engine.on("CityProductionChanged", this.onCityUpdateListener);
        engine.on("CityYieldChanged", this.onCityUpdateListener);
        engine.on("CityProductionUpdated", this.onCityUpdateListener);
        engine.on("CityProductionQueueChanged", this.onCityUpdateListener);
        engine.on("CityReligionChanged", this.onCityUpdateListener);
        engine.on("DiplomacyEventStarted", this.onCityUpdateListener);
        engine.on("DiplomacyEventEnded", this.onCityUpdateListener);
        engine.on("DiplomacyRelationshipChanged", this.onCityUpdateListener);
        engine.on("UrbanReligionChanged", this.onCityUpdateListener);
        engine.on("RuralReligionChanged", this.onCityUpdateListener);
        engine.on("CityRemovedFromMap", this.onCityUpdateListener);
        engine.on("CitySelectionChanged", this.onCityUpdateListener);
        engine.on("CityStateBonusChosen", this.onCityUpdateListener);
        engine.on("CityGovernmentLevelChanged", this.onCityUpdateListener);
        engine.on("FoodQueueChanged", this.onCityUpdateListener);
        engine.on("CityGrowthModeChanged", this.onCityUpdateListener);
        engine.on("CityYieldGranted", this.onCityUpdateListener);
        engine.on("PlotVisibilityChanged", this.onCityUpdateListener);
        engine.on("ConqueredSettlementIntegrated", this.onCityUpdateListener);
        engine.on("DistrictAddedToMap", this.onCityUpdateListener);
        engine.on("DistrictRemovedFromMap", this.onCityUpdateListener);
        engine.on("NotificationAdded", this.onCityUpdateListener);
        // from bz-flag-corps
        engine.on('CityRazingStarted', this.onCityUpdateListener);
        engine.on('DiplomacyEventEnded', this.onCityUpdateListener);
        engine.on('DistrictDamageChanged', this.onCityUpdateListener);
        engine.on('PlayerResourceChanged', this.onCityUpdateListener);
        engine.on('PlayerTurnActivated', this.onCityUpdateListener);
    }
    set updateCallback(callback) {
        this.onUpdate = callback;
    }
    get continents() {
        return this._continents;
    }
    get cities() {
        return this._cities;
    }
    get settlementList() {
        return this._settlementList;
    }
    get cityList() {
        return this._cityList;
    }
    get townList() {
        return this._townList;
    }
    update() {
        this.updateContinents();
        this._cities = new Map();
        const player = Players.get(GameContext.localObserverID);
        if (player?.Cities == null) return;
        for (const id of player.Cities.getCityIds()) {
            this.updateCity(id);
        }
        this.updateDisplay();
    }
    updateContinents() {
        this._continents = new Map();
        const types = new Set();
        const width = GameplayMap.getGridWidth();
        const height = GameplayMap.getGridHeight();
        for (let x = 0; x < width; x++) {
            for (let y = 0; y < height; y++) {
                const loc = { x, y };
                const type = GameplayMap.getContinentType(loc.x, loc.y);
                if (type == -1) continue;
                types.add(type);
            }
        }
        for (const [index, type] of [...types].entries()) {
            const info = GameInfo.Continents.lookup(type);
            const name = Locale.compose(info.Description || "LOC_TERM_NONE");
            const color = CONTINENT_COLORS[index] ?? 0x66ff00ff;
            const srgb = Color.convertToSRGB(color);
            // adjust color intensity
            srgb.a = [0x44, 0x99, 0x66, 0x77, 0x55, 0x99][index];
            const rgba = srgbToHex(srgb);
            const rgb = srgbToHex({ ...srgb, a: null });
            const tint =
                `fxs-color-tint(${rgb}) sepia(0.5) brightness(${2.5 * srgb.a / 255})`;
            const continent = { index, type, name, color, srgb, rgba, rgb, tint };
            this._continents.set(type, continent);
        }
    }
    updateDisplay() {
        this._settlementList = [...this._cities.values()];
        const citySort = (a, b) => {
            // sort capital first
            if (a.isCapital && !b.isCapital) return -1;
            if (b.isCapital && !a.isCapital) return +1;
            // sort cities before towns
            if (a.isTown && !b.isTown) return +1;
            if (b.isTown && !a.isTown) return -1;
            // sort homelands before distant lands
            if (a.isDistantLands && !b.isDistantLands) return +1;
            if (b.isDistantLands && !a.isDistantLands) return -1;
            // sort unrest and razing last
            if (a.isRazing && !b.isRazing) return +1;
            if (b.isRazing && !a.isRazing) return -1;
            if (a.hasUnrest && !b.hasUnrest) return +1;
            if (b.hasUnrest && !a.hasUnrest) return -1;
            // group by continent and localized name
            const aName = Locale.compose(a.name).toUpperCase();
            const bName = Locale.compose(b.name).toUpperCase();
            return a.continent.index - b.continent.index || Locale.compare(aName, bName);
        };
        this._settlementList.sort(citySort);
        // separate settlements into cities and towns
        this._cityList = this._settlementList.filter(c => !c.isTown);
        this._townList = this._settlementList.filter(c => c.isTown);
        // mark subhead dividers for Distant Lands cities and towns
        const cityDL = this._cityList.find(s => s.isDistantLands && !s.isCapital);
        if (cityDL && cityDL !== this._cityList[1] && cityDL !== this._cityList.at(-1)) {
            cityDL.subhead = "LOC_PLOT_TOOLTIP_HEMISPHERE_WEST";
        }
        const townDL = this._townList.find(s => s.isDistantLands);
        if (townDL && townDL !== this._townList[0] && townDL !== this._townList.at(-1)) {
            townDL.subhead = "LOC_PLOT_TOOLTIP_HEMISPHERE_WEST";
        }
        // send update callback and event
        if (this.onUpdate) this.onUpdate(this);
        window.dispatchEvent(new CustomEvent("bz-model-city-list-update"));
    }
    updateCity(id) {
        const city = Cities.get(id);
        if (!city) return;
        // city details
        const owner = city.owner;
        const player = Players.get(owner);
        const localId = city.localId;
        const name = city.name;
        const isCapital = city.isCapital;
        const isTown = city.isTown;
        const location = city.location;
        const isIsland = GameplayMap.isIsland(location.x, location.y);
        const islandTooltip = isIsland ? Locale.compose("LOC_PLOT_TOOLTIP_ISLAND") : null;
        const isDistantLands = city.isDistantLands;
        const distantLandsTooltip = Locale.compose(
            `LOC_PLOT_TOOLTIP_HEMISPHERE_${isDistantLands ? "WEST" : "EAST"}`
        );
        const continentType = GameplayMap.getContinentType(location.x, location.y);
        const continent = this.continents.get(continentType);
        const islandColor = "#369";
        const islandTint = `fxs-color-tint(${islandColor}) brightness(1.333)`;
        const geoColor = isIsland ? islandColor : continent.rgba;
        const geoTint = isIsland ? islandTint : continent.tint;
        const geoTooltip = [continent.name, islandTooltip, distantLandsTooltip]
            .filter(s => s).join(Locale.compose(" {LOC_PLOT_DIVIDER_DOT} "));
        const connections = (city.getConnectedCities() ?? [])
            .map(id => Cities.get(id)).filter(c => c != null);
        const connectionsTooltip = [
            geoTooltip,
            Locale.compose(
                "LOC_UI_CITY_DETAILS_NUMBER_OF_CONNECTIONS",
                city.name, connections.length
            ),
        ].filter(s => s).join("[n]");
        const population = city.population;
        const hasDamage = Boolean(city.Constructibles.getIds().find(id => {
            const item = Constructibles.getByComponentID(id);
            if (!item?.damaged) return false;  // not damaged
            const info = GameInfo.Constructibles.lookup(item.type);
            return (!info.ExistingDistrictOnly);  // not a wall
        }));
        const isRazing = city.isBeingRazed;
        const hasUnrest = Boolean(city.Happiness?.hasUnrest);
        const unrestTurns = isRazing ? city.getTurnsUntilRazed :
            Math.max(0, city.Happiness?.turnsOfUnrest ?? 0);
        const unrestTooltip = Locale.compose(
            isRazing ?
            "LOC_UI_CITY_CAPTURE_RAZED_DESC" : "LOC_CITY_BANNER_UNREST_TOOLTIP",
            unrestTurns,
        );
        const growth = city.Growth;
        const isGrowing = growth?.growthType == GrowthTypes.EXPAND;
        const growthTurns = isGrowing ? growth.turnsUntilGrowth : -1;
        const growthProgress = isGrowing ?
            100 * growth.currentFood / growth.getNextGrowthFoodThreshold()?.value : 0;
        const pantheons = (player.Religion.getPantheons() ?? [])
            .map(p => GameInfo.Beliefs.lookup(p));
        const hasPantheon = pantheons.length != 0 &&
            city.Constructibles?.hasConstructible("BUILDING_ALTAR", false);
        const [majorityReligion, urbanReligion, ruralReligion] =
            ["majorityReligion", "urbanReligion", "ruralReligion"]
            .map(d => GameInfo.Religions.lookup(city.Religion?.[d] ?? -1));
        const hasReligion = majorityReligion || urbanReligion || ruralReligion != null;
        // icon
        const icon =
            isCapital ? "res_capital" :
            isTown ? "Yield_Towns" :
            "Yield_Cities";
        // compile entry
        const entry = {
            city, id, owner, localId, icon, name, isCapital, isTown,
            location, continent, isIsland, isDistantLands,
            geoColor, geoTint, geoTooltip, connections, connectionsTooltip,
            population, isGrowing, growthTurns, growthProgress, hasDamage,
            hasPantheon, pantheons, majorityReligion, urbanReligion, ruralReligion,
            isRazing, hasUnrest, unrestTurns, unrestTooltip,
        };
        if (hasPantheon) {
            entry.religionIcon = UI.getIcon(pantheons[0].BeliefType, "RELIGION");
            entry.religionTooltip = pantheons.map(p =>
                Locale.compose("[b]{1_Name}[/b][n]{2_Description}", p.Name, p.Description)
            ).join("[n] [n]");
        } else if (majorityReligion) {
            const type = majorityReligion.ReligionType;
            const player = Players.get(Game.Religion.getPlayerFromReligion(type));
            if (player?.Religion) {
                entry.religionTooltip = player.Religion.getReligionName();
                entry.religionIcon = UI.getIcon(type, "RELIGION");
                entry.hasReligion = true;
                if (Game.hasCapability("CAPABILITY_RELIGION_UI")) {
                    // highlight other religions (if you can change it)
                    entry.hasHeresy = player.id != GameContext.localPlayerID;
                }
            }
        } else if (hasReligion) {
            const urbanPlayer = Players
                .get(Game.Religion.getPlayerFromReligion(urbanReligion.ReligionType));
            const ruralPlayer = Players
                .get(Game.Religion.getPlayerFromReligion(ruralReligion.ReligionType));
            if (urbanPlayer?.Religion && ruralPlayer?.Religion) {
                const urban = Locale.compose(
                    "LOC_BZ_PARENTHESIS",
                    urbanPlayer.Religion.getReligionName(),
                    "{LOC_DISTRICT_URBAN_NAME}",
                );
                const rural = Locale.compose(
                    "LOC_BZ_PARENTHESIS",
                    ruralPlayer.Religion.getReligionName(),
                    "{LOC_DISTRICT_RURAL_NAME}",
                );
                entry.religionTooltip = [urban, rural].join("[n]");
                entry.religionIcon = icon;
                if (Game.hasCapability("CAPABILITY_RELIGION_UI")) {
                    // highlight other religions (if you can change it)
                    entry.hasReligion = true;
                    entry.hasSchism = true;
                }
            }
        }
        entry.religionTooltip ??= "LOC_DIPLOMACY_INFO_NO_RELIGION";
        if (isTown) {
            // town focus
            entry.queueTurns = -1;  // no queue
            const focusId = isTown && city.Growth ? city.Growth.projectType : -1;
            if (focusId == -1) {
                // check for locked focus
                const projects = Game.CityCommands.canStart(
                    city.id,
                    CityCommandTypes.CHANGE_GROWTH_MODE,
                    { Type: GrowthTypes.PROJECT },
                    false
                )?.Projects;
                if (projects?.length == 1) entry.focus = GameInfo.Projects[projects[0]];
            } else {
                entry.focus = GameInfo.Projects.lookup(focusId);
            }
            const focus = entry.focus;
            if (isGrowing) {
                entry.focusType = "PROJECT_GROWTH";
                const name = "LOC_UI_FOOD_CHOOSER_FOCUS_GROWTH";
                const desc = "LOC_PROJECT_TOWN_FOOD_INCREASE_DESCRIPTION";
                entry.focusTooltip =
                    `[b]${Locale.compose(name)}[/b][n]${Locale.compose(desc)}`;
            }
            if (focus) {
                entry.focusType = focus.ProjectType;
                const name = isGrowing ?
                    Locale.compose(
                        "LOC_BZ_PARENTHESIS",
                        focus.Name,
                        "LOC_VOLCANO_NOT_ACTIVE",
                    ) : Locale.compose(focus.Name);
                const desc = Locale.compose(focus.Description);
                const tooltip = `[b]${name}[/b][n]${desc}`;
                entry.focusTooltip =
                    isGrowing ? `${entry.focusTooltip}[n] [n]${tooltip}` : tooltip;
            }
            entry.focusIcon = UI.getIcon(entry.focusType, "FLAT");
            entry.queueTurns = -1;
            entry.queueProgress = 0;
        } else {
            // city build queue
            const kind = city.BuildQueue.currentProductionKind;
            const hash = city.BuildQueue.currentProductionTypeHash;
            if (kind == ProductionKind.CONSTRUCTIBLE) {
                const info = GameInfo.Constructibles.lookup(hash);
                entry.queueKind = "CONSTRUCTIBLE";
                entry.queueClass = info.ConstructibleClass;
                entry.queueIcon = UI.getIcon(info.ConstructibleType);
                entry.queueTooltip = info.Name;
            } else if (kind == ProductionKind.UNIT) {
                const info = GameInfo.Units.lookup(hash);
                entry.queueKind = "UNIT";
                entry.queueIcon = UI.getIcon(info.UnitType);
                entry.queueTooltip = info.Name;
            } else if (kind == ProductionKind.PROJECT) {
                const info = GameInfo.Projects.lookup(hash);
                entry.queueKind = "PROJECT";
                entry.queueIcon = UI.getIcon(info.ProjectType);
                entry.queueTooltip = info.Name;
            } else if (hasDamage) {
                entry.queueKind = "DAMAGE";
                entry.queueIcon = "blp:fonticon_damaged";
                entry.queueTooltip = "LOC_PLOT_TOOLTIP_DAMAGED";
            }
            entry.queueTurns = city.BuildQueue.getTurnsLeft(hash);
            entry.queueProgress = city.BuildQueue.getPercentComplete(hash);
        }
        this._cities.set(localId, entry);
    }
    onCityUpdate(event) {
        const id = event?.cityID;
        if (id) {
            // ignore events for cities we don't own
            if (ComponentID.isInvalid(id)) return;
            if (id.owner != GameContext.localObserverID) return;
        }
        this.updateGate.call("onCityUpdate");
    }
}

const bzCityList = new bzCityListModel();
engine.whenReady.then(() => {
  const updateModel = () => {
    engine.updateWholeModel(bzCityList);
  };
  engine.createJSModel("g_bzCityListModel", bzCityList);
  bzCityList.updateCallback = updateModel;
});

export { bzCityList };
