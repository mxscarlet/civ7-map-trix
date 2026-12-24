import { template, insert, className, addEventListener } from '../../../../core/vendor/solid-js/web/dist/web.js';
import { createSignal, createEffect, createComponent, createMemo, Show, createRenderEffect, For, onMount, onCleanup } from '../../../../core/vendor/solid-js/dist/solid.js';
import { ContextManager } from '../../../../core/ui/context-manager/context-manager.js';
import { InputEngineEventName, NavigateInputEventName } from '../../../../core/ui/input/input-support.js';
import { InterfaceMode } from '../../../../core/ui/interface-modes/interface-modes.js';  // TRIX
// import LensManager from '../../../../core/ui/lenses/lens-manager.js';
import { SocialPanelOpenEventName } from '../../../../core/ui/shell/mp-staging/mp-friends.js';
import { ComponentID } from '../../../../core/ui/utilities/utilities-component-id.js';
import { Layout } from '../../../../core/ui/utilities/utilities-layout.js';
import { Activatable } from '../../../../core/ui-next/components/activatable.js';
import { AudioContextProvider } from '../../../../core/ui-next/components/audio-context-provider.js';
import { bzCollapsibleContainer } from '/bz-map-trix/ui-next/screens/unit-list/bz-collapsible-container.js';
// import { CollapsibleContainer } from '../../../../core/ui-next/components/collapsible-container.js';
import { FiligreeTitle } from '../../../../core/ui-next/components/filigree-title.js';
import { defineLegacyComponent } from '../../../../core/ui-next/components/fxs-solid-component.js';
import { Hotkeys } from '../../../../core/ui-next/components/hotkeys.js';
import { Icon } from '../../../../core/ui-next/components/icon.js';
import { L10n } from '../../../../core/ui-next/components/l10n.js';
import { NavHelp } from '../../../../core/ui-next/components/nav-help.js';
import { Panel } from '../../../../core/ui-next/components/panel.js';
import { ScrollArea } from '../../../../core/ui-next/components/scroll-area.js';
import { SearchBar } from '../../../../core/ui-next/components/search-bar.js';
import { HSlot, VSlot } from '../../../../core/ui-next/components/slot.js';
import { TooltipKeyword } from '../../../../core/ui-next/components/tooltip-keyword.js';
import { Tooltip, TooltipHorizontalPosition, TooltipVerticalPosition } from '../../../../core/ui-next/components/tooltip.js';
import { ComponentRegistry } from '../../../../core/ui-next/services/component-registry.js';
import { FocusManager } from '../../../../core/ui-next/services/focus-manager.js';
import { IsControllerActive, IsTouchActive } from '../../../../core/ui-next/services/input.js';
import { ComponentUtilities } from '../../../../core/ui-next/utilities/component-utilities.js';
import { useLocalPlayerId } from '../../../../core/ui-next/utilities/game-core-utilities.js';
import { UnitMapDecorationSupport } from '../../../ui/interface-modes/support-unit-map-decoration.js';
import { SubpanelCloseEventName } from '../../../ui/mini-map/minimap-support.js';
import { NarrativePopupManager } from '../../../ui/narrative-event/narrative-popup-manager.js';
import { ProductionPanelCategory } from '../../../ui/production-chooser/production-chooser-helpers.js';
import UnitSelection from '../../../ui/unit-selection/unit-selection.js';
import { useUnitListModel } from './unit-list-model.js';
import { TicketSection } from '../../tooltips/plot-tooltip/components/utility.js';
import { ProductionTooltip } from '../../tooltips/production-tooltip.js';
import styles from './unit-list.scss.js';

var
  _tmpl$ = template(`<div class="relative size-10 -top-1 -left-1 unit-list-command__button-bg-container flex item-center justify-center"><div class="absolute size-10 unit-list-command__button-highlight"></div></div>`),
  _tmpl$2 = template(`<div class="ml-1\\.5 relative text-xs"></div>`),
  _tmpl$3 = template(`<div><div class="healthbar-inner h-1\\.5"></div></div>`),
  _tmpl$4 = template(`<div class="flex flex-row items-center justify-center"></div>`),
  _tmpl$5 = template(`<div class="p-1 flex flex-row gap-2 relative items-center overflow-y-hidden"><div class="flex flex-row gap-2 items-center overflow-x-hidden"><div class="flex flex-col items-start justify-center"><div class="flex flex-row items-center unit-entry-info relative"></div></div></div><div class="grow"></div><div class="relative flex flex-row items-center justify-end"><div class="relative flex flex-row gap-2 items-center justify-end"></div></div></div>`),
  _tmpl$6 = template(`<div class="grow h-px"></div>`),
  _tmpl$7 = template(`<div class="flex flex-row items-center mt-1 gap-1"></div>`),
  _tmpl$8 = template(`<div class="unit-list-container relative max-w-full overflow-y-hidden flex flex-row grow items-center"></div>`),
  _tmpl$9 = template(`<div class="size-6"></div>`),
  _tmpl$10 = template(`<div class="absolute top-0 right-0 -translate-y-1\\/2 pointer-events-none"></div>`),
  _tmpl$11 = template(`<div class="relative flex-1 min-h-0 w-full py-1 fxs-inner-frame-darker"><div class="absolute top-0 inset-x-0 filigree-inner-frame-top"></div><div class="absolute bottom-0 inset-x-0 filigree-inner-frame-bottom"></div></div>`),
  _tmpl$12 = template(`<div class="bz-unit-list-panel h-full flex flex-col justify-end items-center max-h-full pointer-events-none transition-all relative"tabindex="-1"></div>`);
  // _tmpl$12 = template(`<div class="bz-unit-list-panel h-full flex flex-col justify-end items-center max-h-full pt-11 pointer-events-none transition-all relative"tabindex="-1"></div>`);

// TRIX: active mods
function bzGetActiveMods() {
  const installed = Modding.getInstalledMods();
  const handles = new Map(installed.map(mod => [mod.handle, mod.id]));
  return new Set(Modding.getActiveMods().map(handle => handles.get(handle)));
}
const bzActiveMods = bzGetActiveMods();
// TRIX: alternate art
const bzArmyTrix = bzActiveMods.has("bz-army-trix");
const bzChevrons = bzArmyTrix ?
  (tier) => `url(fs://game/bz-army-trix/icons/bz-chevrons-${tier}.png)` :
  (tier) => `url(fs://game/unit_chevron-0${tier}.png)`;
// TRIX: automated trade units
const bzTagTypes = (tag) => GameInfo.TypeTags
    .filter(e => e.Tag == tag).map(e => Game.getHash(e.Type));
const bzTraderTypes = new Set(bzTagTypes("UNIT_CLASS_TRADE_ROUTE"));

const BZ_VISIBLE_ROWS = 23;  // rows visible with standard scaling

const DOMAIN_SORT_ORDER = {
  DOMAIN_LAND: 0,
  DOMAIN_SEA: 1,
  DOMAIN_AIR: 2
};
const CORE_CLASS_SORT_ORDER = {
  LOC_UNIT_CLASS_MILITARY: 0,
  LOC_UNIT_CLASS_SUPPORT: 1,
  LOC_UNIT_CLASS_CIVILIAN: 2
};
const _CORE_CLASS_LENGTH = Object.keys(CORE_CLASS_SORT_ORDER).length;
const _BZ_COMMAND_SECTIONS = {  // TODO
  DOMAIN_LAND: "LOC_UNIT_LIST_COMMANDER_TITLE",
  DOMAIN_AIR: "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
  DOMAIN_SEA: "LOC_PEDIA_PAGEGROUP_NAVAL_COMBAT_UNITS_NAME",
};
const BZ_MILITARY_SECTIONS = {  // TODO
  UNIT_CLASS_AERODROME_COMMANDER: "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
  UNIT_CLASS_SQUADRON_COMMANDER: "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
  UNIT_CLASS_ARMY_COMMANDER: "LOC_UNIT_LIST_COMMANDER_TITLE",
  UNIT_CLASS_CARRIER_COMMANDER: "LOC_TUTORIAL_AIRCRAFT_CARRIER_INTRO_TITLE",
  UNIT_CLASS_FLEET_COMMANDER: "LOC_PEDIA_PAGEGROUP_NAVAL_COMBAT_UNITS_NAME",
  UNIT_CLASS_AIRCRAFT: "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
  UNIT_CLASS_HEAVY: "LOC_TAG_UNIT_CLASS_HEAVY",
  UNIT_CLASS_LIGHT: "LOC_TAG_UNIT_CLASS_LIGHT",
  UNIT_CLASS_NAVAL: "LOC_TAG_UNIT_CLASS_NAVAL",
  UNIT_CLASS_CAVALRY: "LOC_TAG_UNIT_CLASS_CAVALRY",
  UNIT_CLASS_INFANTRY: "LOC_TAG_UNIT_CLASS_INFANTRY",
  UNIT_CLASS_SIEGE: "LOC_TAG_UNIT_CLASS_SIEGE",
  UNIT_CLASS_RANGED: "LOC_TAG_UNIT_CLASS_RANGED",
  UNIT_CLASS_RECON: "LOC_TAG_UNIT_CLASS_RECON",
  UNIT_CLASS_MILITARY: "LOC_UNIT_CLASS_MILITARY",
};
const sortUnits = (a, b) =>
  (DOMAIN_SORT_ORDER[a.domain] ?? -1) - (DOMAIN_SORT_ORDER[b.domain] ?? -1) ||
  +b.isCommander - +a.isCommander ||
    a.tier - b.tier ||
    Locale.compare(a.name, b.name);
const filter = (unit, filter2, textSearch) => {
  if (textSearch.trim().length <= 0) return true;
  return filter2.has(unit.id.id.toString());
};
const selectUnit = (unit, model, lookAtOnly) => {
  let targetUnit = unit;
  do {
    const parentID = targetUnit.parentUnitId;
    if (!parentID) break;
    const parentUnit = model.findUnit(parentID.id, model.data.units);
    if (!parentUnit) break;
    targetUnit = parentUnit;
  } while (true);  // eslint-disable-line no-constant-condition
  if (!lookAtOnly) UI.Player.selectUnit(unit.id);
  if (targetUnit && targetUnit.isOnMap) {
    Camera.lookAtPlot(targetUnit.location);
  }
};
const UnitListCommand = (props) => {
  const [root, setRoot] = createSignal();
  const model = useUnitListModel();
  const focusManager = FocusManager.get();
  createEffect(() => {
    if (model.isFocusActions()) {
      if (model.focusedUnitIndex() == props.unit.id.id) {
        if (model.actionIndex() == props.index) {
          const target = root();
          if (target) focusManager.setFocus(target);
        }
      }
    }
  });
  return createComponent(Tooltip.Text, {
    get text() {
      return `[STYLE:unit-action__tooltip-title]${Locale.compose(props.action.name)}[/STYLE][n]${props.action.description}`;
    },
    bodyClass: "text-xs max-w-96",
    get children() {
      return createComponent(AudioContextProvider, {
        get vars() {
          return {
            UnitAbility: props.action.type
          };
        },
        segment: "UnitList",
        get children() {
          return createComponent(Activatable, {
            ref: setRoot,
            "class": "size-8 flex item-center justify-center relative unit-list__action-button -top-px",
            autoFocus: false,
            onActivate: () => {
              if (props.action.type == "UNITCOMMAND_PROMOTE") {
                ContextManager.pop("panel-unit-list");
              }
              props.action.callback();
              model.setIsFocusActions(false);
              model.setActionIndex(0);
            },
            get children() {
              var _el$ = _tmpl$(), _el$2 = _el$.firstChild;
              insert(_el$, createComponent(Icon, {
                "class": "size-6 relative top-2",
                get name() {
                  return `url(${props.action.icon ?? ""})`;
                },
                isUrl: true
              }), null);
              return _el$;
            }
          });
        }
      });
    }
  });
};
const UnitListEntry = (props) => {
  const MEDIUM_HEALTH_THRESHOLD = 0.75;
  const LOW_HEALTH_THRESHOLD = 0.5;
  const model = useUnitListModel();
  const max_w = Configuration.getUser().uiFontScale < 3 ? 150 : 120;
  const isFocused = createMemo(() => model.focusedUnitIndex() == props.unit.id.id);
  const [root, setRoot] = createSignal();
  const focusManager = FocusManager.get();
  const unitData = createMemo(() => props.unit);
  const unitHealth = createMemo(() => (unitData().maxDamage - unitData().damage) / unitData().maxDamage * 100);
  const unitHealthStatus = createMemo(() => {
    const health = (unitData().maxDamage - unitData().damage) / unitData().maxDamage;
    if (health <= LOW_HEALTH_THRESHOLD) {
      return "healthbar-low-health";
    } else if (health <= MEDIUM_HEALTH_THRESHOLD) {
      return "healthbar-med-health";
    } else {
      return "";
    }
  });
  const hasCommands = createMemo(() => {
    return unitData().actions.length > 0;
  });
  const packedUnits = createMemo(() => {
    const packedUnitIDs = props.unit.packedUnits?.map((unitID) => unitID.id);
    if (!packedUnitIDs) return [];
    const packedUnits2 = [];
    for (const id of packedUnitIDs) {
      const unitEntry = model.findUnit(id, model.data.units);
      if (unitEntry) packedUnits2.push(unitEntry);
    }
    return packedUnits2.filter((unit) => {
      return filter(unit, props.filteredUnits, props.textSearch);
    }).sort(sortUnits);
  });
  const onActivate = () => {
    if (unitData().isSelectValid) {
      const selectedUnit = UI.Player.getHeadSelectedUnit();
      if (selectedUnit && selectedUnit.id == unitData().id.id) {
        UI.Player.deselectAllUnits();
        InterfaceMode.switchToDefault();  // TRIX
        UnitMapDecorationSupport.manager.deactivate();
        return;
      }
      if (IsControllerActive()) {
        props.setUnitToSelect(unitData().id);
      } else {
        selectUnit(unitData(), model);
      }
    }
  };
  const onFocus = () => {
    model.setFocusedUnitIndex(props.unit.id.id);
    model.setActionIndex(0);
    model.setIsFocusActions(false);
    selectUnit(unitData(), model, true);
  };
  const onBlur = () => {
    if (!model.isFocusActions()) {
      model.setFocusedUnitIndex(-1);
    }
  };
  const onInputAction = (e) => {
    const name = e.detail.name;
    const status = e.detail.status;
    if (IsTouchActive() && status == InputActionStatuses.FINISH) {
      if (name === "touch-press") {
        onFocus();
      } else if (name === "touch-tap") {
        onActivate();
      }
    }
  };
  createEffect(() => {
    if (!model.isFocusActions()) {
      if (model.focusedUnitIndex() == props.unit.id.id) {
        const target = root();
        const currentFocus = focusManager.currentFocus();
        if (target && currentFocus && currentFocus.classList.contains("unit-list__action-button")) {
          focusManager.setFocus(target);
        }
      }
    }
  });
  return [(() => {
    var _el$3 = _tmpl$8();
    // TRIX: move this to CollapsibleContainer, one per section
    // insert(_el$3, createComponent(AudioContextProvider, {
    //   segment: "UnitList",
    //   get children() {
    //     return createComponent(Tooltip, {
        insert(_el$3, createComponent(Tooltip, {
          showFiligrees: false,
          get initialVPosition() {
            return TooltipVerticalPosition.CENTER;
          },
          get initialHPosition() {
            return TooltipHorizontalPosition.RIGHT;
          },
          offset: 10,
          get children() {
            return [createComponent(Tooltip.Trigger, {
              get children() {
                return createComponent(Activatable, {
                  get autoFocus() {
                    return props.autoFocus;
                  },
                  ref: setRoot,
                  "class": "relative unit-entry max-w-full grow text-accent-2",
                  get classList() {
                    return {
                      "unit-entry-exhausted": !unitData().isSelectValid || !unitData().canMove,
                      // TRIX
                      "bz-unit-entry-selected" : unitData().bzSelected
                    };
                  },
                  get style() {
                    return {
                      "margin-left": Layout.pixels(props.indentLevel * 24)
                    };
                  },
                  "on:engine-input": onInputAction,
                  onActivate: () => {
                    if (IsTouchActive()) onFocus();
                    onActivate();
                  },
                  onFocus,
                  onBlur,
                  get disableTrigger() {
                    return !unitData().isSelectValid;
                  },
                  get children() {
                    return [(() => {
                      var _el$4 = _tmpl$5(), _el$5 = _el$4.firstChild, _el$6 = _el$5.firstChild, _el$7 = _el$6.firstChild, _el$11 = _el$5.nextSibling, _el$12 = _el$11.nextSibling, _el$13 = _el$12.firstChild;
                      insert(_el$5, createComponent(Icon, {
                        "class": "bz-icon size-6 unit-entry-info",
                        get name() {
                          return unitData().typeName;
                        }
                      }), _el$6);
                      insert(_el$7, createComponent(L10n.Stylize, {
                        get text() {
                          return unitData().name;
                        },
                        "class": "text-xs truncate",
                        get style() {
                          return {
                            "max-width": Layout.pixels(max_w - props.indentLevel * 24)
                          };
                        }
                      }), null);
                      insert(_el$7, createComponent(Show, {
                        get when() {
                          return unitData().tier > 0;
                        },
                        get children() {
                          const tier = unitData().tier;
                          const chevrons = bzChevrons(unitData().tier);
                          return createComponent(Icon, {
                            "class": "bz-chevrons bz-icon size-4 ml-1 relative",
                            get classList() {
                              return {
                                "bz-upgrade-available": !!unitData().bzUpgradeAvailable,
                                "bz-upgrade-ready": !!unitData().bzUpgradeReady,
                                "-top-0\\.5": tier == 1 && !bzArmyTrix
                                // offset tier 1 chevron so it looks centered
                              };
                            },
                            get name() {
                              return chevrons;
                            },
                            isUrl: true
                          });
                        }
                      }), null);
                      insert(_el$7, createComponent(Show, {
                        get when() {
                          return unitData().promotions > 0;
                        },
                        get children() {
                          var _el$8 = _tmpl$2();
                          insert(_el$8, () => unitData().promotions);
                          createRenderEffect((_p$) => {
                            var _v$ = !!unitData().bzPromotionAvailable;
                            _v$ !== _p$.e && _el$8.classList.toggle("bz-promotion-available", _p$.e = _v$);
                            return _p$;
                          }, {
                            e: void 0
                          });
                          return _el$8;
                        }
                      }), null);
                      insert(_el$6, createComponent(Show, {
                        get when() {
                          return unitData().damage > 0;
                        },
                        get children() {
                          var _el$9 = _tmpl$3(), _el$10 = _el$9.firstChild;
                          createRenderEffect((_p$) => {
                            var _v$ = "bg-black h-1\\.5 w-10 mt-1 " + unitHealthStatus(), _v$2 = `${unitHealth()}%`;
                            _v$ !== _p$.e && className(_el$9, _p$.e = _v$);
                            _v$2 !== _p$.t && ((_p$.t = _v$2) != null ? _el$10.style.setProperty("width", _v$2) : _el$10.style.removeProperty("width"));
                            return _p$;
                          }, {
                            e: void 0,
                            t: void 0
                          });
                          return _el$9;
                        }
                      }), null);
                      insert(_el$13, createComponent(Show, {
                        get when() {
                          return unitData().isSelectValid;
                        },
                        get children() {
                          return createComponent(L10n.Stylize, {
                            text: "[icon:Action_Move] {1}/{2}",
                            get args() {
                              return [unitData().movesRemaining, unitData().maxMoves];
                            },
                            "class": "bz-fonticon text-xs"
                          });
                        }
                      }), null);
                      // TRIX: move status icon out of transition area
                      _el$12.classList.add("gap-2");
                      insert(_el$12, createComponent(Show, {
                        get when() {
                          return unitData().statusName;
                        },
                        get fallback() {
                          return _tmpl$9();
                        },
                        get children() {
                          var _el$14 = _tmpl$4();
                          insert(_el$14, createComponent(Show, {
                            get when() {
                              return unitData().reinforcementTime > 0 || unitData().timeoutReturn > -1;
                            },
                            get children() {
                              return [createComponent(L10n.Stylize, {
                                get text() {
                                  return (unitData().reinforcementTime || unitData().timeoutReturn).toString();
                                },
                                "class": "text-xs unit-entry-info mr-1"
                              }), createComponent(Icon, {
                                "class": "bz-icon size-4 mr-2 unit-entry-info",
                                name: `url("blp:turn_icon")`,
                                isUrl: true
                              })];
                            }
                          }), null);
                          insert(_el$14, createComponent(Icon, {
                            "class": "bz-icon size-6",
                            get name() {
                              return unitData().statusIcon;
                            },
                            isUrl: true
                          }), null);
                          return _el$14;
                        }
                      }), null);
                      createRenderEffect((_p$) => {
                        var _v$3 = !!hasCommands();  // , _v$4 = !!hasCommands(), _v$5 = !!hasCommands();
                        _v$3 !== _p$.e && _el$13.classList.toggle("unit-list-status-info", _p$.e = _v$3);
                        // _v$4 !== _p$.t && _el$13.classList.toggle("transition-all", _p$.t = _v$4);
                        // _v$5 !== _p$.a && _el$13.classList.toggle("transition-duration-100", _p$.a = _v$5);
                        return _p$;
                      }, {
                        e: void 0,
                        // t: void 0,
                        // a: void 0
                      });
                      return _el$4;
                    //})(), (() => {
                    //  var _el$15 = _tmpl$6();
                    //  _el$15.style.setProperty("background", "rgba(77, 83, 102, 0.30)");
                    //  return _el$15;
                    //  TRIX: remove horizontal lines
                    })()];
                  }
                });
              }
            }), createComponent(Tooltip.Content, {
              get children() {
                return createComponent(Tooltip.Frame, {
                  "class": "w-auto min-w-62 max-w-84 self-start text-sm",
                  get children() {
                    return createComponent(TicketSection, {
                      "class": "text-xs flex flex-col p-2",
                      get children() {
                        return [createComponent(ProductionTooltip, {
                          get category() {
                            return ProductionPanelCategory.UNITS;
                          },
                          get type() {
                            return unitData().typeName;
                          },
                          get name() {
                            return unitData().name;
                          },
                          get initialVPosition() {
                            return TooltipVerticalPosition.BOTTOM;
                          },
                          get initialHPosition() {
                            return TooltipHorizontalPosition.RIGHT;
                          },
                          allowFlip: true,
                          get children() {
                            return createComponent(TooltipKeyword, {
                              get children() {
                                return createComponent(L10n.Stylize, {
                                  "class": "font-title text-sm",
                                  get text() {
                                    return unitData().unitTypeName;
                                  }
                                });
                              }
                            });
                          }
                        }), createComponent(Show, {
                          get when() {
                            return unitData().damage > 0;
                          },
                          get children() {
                            return createComponent(L10n.Stylize, {
                              text: "LOC_UNIT_LIST_HP",
                              get args() {
                                return [unitData().maxDamage - unitData().damage, unitData().maxDamage];
                              }
                            });
                          }
                        }), createComponent(Show, {
                          get when() {
                            return unitData().statusName;
                          },
                          get children() {
                            return [(() => {
                              var _el$16 = _tmpl$7();
                              insert(_el$16, createComponent(L10n.Stylize, {
                                get text() {
                                  return unitData().statusName;
                                }
                              }), null);
                              insert(_el$16, createComponent(Icon, {
                                "class": "size-6",
                                get name() {
                                  return unitData().statusIcon;
                                },
                                isUrl: true
                              }), null);
                              return _el$16;
                            })(), createComponent(Show, {
                              get when() {
                                return unitData().statusDescription;
                              },
                              get children() {
                                return createComponent(L10n.Stylize, {
                                  get text() {
                                    return unitData().statusDescription;
                                  }
                                });
                              }
                            })];
                          }
                        })];
                      }
                    });
                  }
                });
              }
            })];
          }
        // });
      // }
    }), null);
    insert(_el$3, createComponent(Show, {
      get when() {
        return hasCommands();
      },
      get children() {
        return createComponent(HSlot, {
          "class": "unit-list-commands top-0 right-6 flex flex-row items-center justify-end absolute transition-all duration-100 pr-0\\.5",
          // TRIX: fix duration, realign icons
          // "class": "unit-list-commands -right-1 flex flex-row items-center justify-end absolute transition-all transition-duration-100 gap-0\\.5",
          disableFocus: true,
          get children() {
            return createComponent(For, {
              get each() {
                return unitData().actions;
              },
              children: (action, index) => createComponent(UnitListCommand, {
                get index() {
                  return index();
                },
                get unit() {
                  return unitData();
                },
                action
              })
            });
          }
        });
      }
    }), null);
    insert(_el$3, createComponent(Show, {
      get when() {
        return createMemo(() => !!hasCommands())() && isFocused();
      },
      get children() {
        return createComponent(Hotkeys, {
          get hotkeys() {
            return [{
              hotkeyAction: "shell-action-1",
              navTrayText: model.isFocusActions() ? "LOC_UI_UNIT_LIST_FOCUS_LIST" : "LOC_UI_UNIT_LIST_FOCUS_ACTIONS",
              onActivate: () => {
                model.setIsFocusActions(!model.isFocusActions());
              }
            }];
          }
        });
      }
    }), null);
    createRenderEffect(() => _el$3.classList.toggle("focused", !!(hasCommands() && isFocused())));
    return _el$3;
  })(), createComponent(For, {
    get each() {
      return packedUnits();
    },
    children: (unit) => createComponent(UnitListEntry, {
      unit,
      get indentLevel() {
        return props.indentLevel + 1;
      },
      get filteredUnits() {
        return props.filteredUnits;
      },
      get textSearch() {
        return props.textSearch;
      },
      autoFocus: false,
      get setUnitToSelect() {
        return props.setUnitToSelect;
      }
    })
  })];
};
const UnitListSection = (props) => {
  // unit tracking
  const units = new Set();
  props.sectionUnits.forEach(e => {
    units.add(e.id.id);
    e.packedUnits.forEach(u => units.add(u.id));
  });
  // returns null when no valid unit is selected
  const isUnitInSection = (localID) => localID == null ? null : units.has(localID);
  const packedTotal = units.size;
  // selection tracking
  const [selectedUnit, setSelectedUnit] = createSignal(UI.Player.getHeadSelectedUnit());
  const [isSectionSelected, setIsSectionSelected] =
    createSignal(isUnitInSection(selectedUnit()?.id));
  // collapsible state
  const isCommander = !!(props.sectionUnits[0]?.isCommander);
  const isMilitary = !!(props.sectionUnits[0]?.coreClass == "LOC_UNIT_CLASS_MILITARY");
  const isTradeRoute = props.section.includes("TRADE_ROUTE");
  const isLargeSection = !isCommander && BZ_VISIBLE_ROWS < packedTotal;
  // const initiallyCollapsed = isLargeSection || isTradeRoute;
  const initiallyCollapsed = isLargeSection || isMilitary || isTradeRoute;
  const initiallyOpen = isSectionSelected() ?? !initiallyCollapsed;
  // progressive rendering to reduce lag
  const [visibleLimit, setVisibleLimit] = createSignal(0);
  const UNIT_WAIT = bzArmyTrix ? 1000 : 500;  // TODO: time constants
  let limit = null;
  createEffect(() => {
    const startTime = performance.now();
    const waitTime = Math.max(startTime, props.animationTime);
    const PRIME = initiallyOpen ? BZ_VISIBLE_ROWS : 0;
    const primeTime = startTime + (startTime < props.animationTime ? 0 : 150);
    const hiddenWait = initiallyOpen ? 0 : 250;  // TODO: time constants
    const unitWait = startTime < props.animationTime ?  0 : UNIT_WAIT;
    const fillTime = waitTime + hiddenWait + unitWait;
    console.warn(`TRIX START ${Locale.compose(props.section)} PRIME ${PRIME} ${(primeTime - startTime).toFixed()} HIDDEN ${hiddenWait} UNIT ${unitWait} FILL ${(fillTime - startTime).toFixed()}`);
    let request;
    const fetchUnits = () => {
      if (performance.now() < primeTime) {
        // wait for unit animations to start
      } else if (limit == null) {
        // prime the list with a creenful of each section
        limit = Math.min(PRIME, packedTotal);
        setVisibleLimit(limit);
      } else if (performance.now() < fillTime) {
        // wait for unit animations to finish
      } else {
        limit = packedTotal;
        setVisibleLimit(limit);
        console.warn(`TRIX FINISH ${Locale.compose(props.section)} PRIME ${PRIME} ${(primeTime - startTime).toFixed()} HIDDEN ${hiddenWait} UNIT ${unitWait} FILL ${(fillTime - startTime).toFixed()}`);
      }
      if (limit < packedTotal) request = delayByFrame(fetchUnits);
    };
    request = delayByFrame(fetchUnits);
    onCleanup(() => {
      if (request != null) {
        window.cancelAnimationFrame(request);
      }
    });
  });
  const onUnitSelect = (id) => {
    if (!id || !ComponentID.isValid(id)) id == null;
    const inSection = isUnitInSection(id?.id);
    if (inSection != null) {
      if (inSection) {
        // dispatch selection to the collapsible container
        window.dispatchEvent(new CustomEvent("bz-collapsible-container-select", {
          detail: { list: "bz-unit-list", section: props.section }
        }));
      }
    }
    setIsSectionSelected(inSection);
    setSelectedUnit(id);
  }
  onMount(() => {
    UnitSelection.onRaise.on(onUnitSelect);
    onCleanup(() => {
      UnitSelection.onRaise.off(onUnitSelect);
    });
  });
  return createComponent(VSlot, {
    get name() {
      return props.titleText;
    },
    get children() {
      return createComponent(bzCollapsibleContainer, {
        list: "bz-unit-list",
        get section() {
          return props.section;
        },
        get titleText() {
          return props.titleText;
        },
        "class": "w-full h-auto mb-1",
        headerClass: "text-xs",
        disableFocus: false,
        centerTitle: true,
        get initiallyCollapsed() {  // TRIX
          const isSelected = isSectionSelected();
          if (isSelected != null) return !isSelected;
          return initiallyCollapsed;
        },
        // TRIX: move audio context here
        children: () => createComponent(AudioContextProvider, {
          segment: "UnitList",
          get children() {
            return [(() => {
              var _el$23 = _tmpl$6();
              _el$23.style.setProperty("background", "rgba(77, 83, 102, 0.30)");
              return _el$23;
            })(), createComponent(For, {
              get each() {
                return props.sectionUnits;
              },
              children: (unit, index) => createComponent(Show, {
                get when() {
                  if (!visibleLimit()) return false;
                  const visible = props.sectionUnits.slice(0, index())
                    .reduce((a, u) => a + 1 + u.packedUnits.length, 0);
                  return visible < visibleLimit() || unit.id.id == selectedUnit()?.id;
                },
                get children() {
                  return createComponent(UnitListEntry, {
                    unit,
                    indentLevel: 0,
                    get filteredUnits() {
                      return props.filteredUnits;
                    },
                    get textSearch() {
                      return props.textSearch;
                    },
                    get setUnitToSelect() {
                      return props.setUnitToSelect;
                    }
                  });
                }
              })
            })];
          }
        })
      });
    }
  });
};
const UnitListComponent = () => {
  const model = useUnitListModel();
  const [textFilter, setTextFilter] = createSignal("");
  const [getAnimation, setAnimation] = createSignal("unit-list_animate-in-fade");
  const searchResults = createMemo(() => textFilter() ? model.fullTextSearch(textFilter()) : /* @__PURE__ */ new Set());
  const [unitToSelect, setUnitToSelect] = createSignal(ComponentID.getInvalidID());
  const unitIsValid = (unit) => {
    return unit.isOnMap || unit.timeoutReturn >= 0;
  };
  const localPlayerID = useLocalPlayerId();  // TRIX
  const bzShowingDebug = createMemo(() => UI.isDebugPlotInfoVisible());
  const unitSections = createMemo(() => {
    const sections = {
      LOC_UNIT_LIST_COMMANDER_TITLE: [],
      LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME: [],  // Air Combat
      LOC_TUTORIAL_AIRCRAFT_CARRIER_INTRO_TITLE: [],  // Naval Carriers
      LOC_PEDIA_PAGEGROUP_NAVAL_COMBAT_UNITS_NAME: [],  // Naval Combat
      LOC_UNIT_CLASS_MILITARY: [],  // Military
      LOC_TAG_UNIT_CLASS_CAVALRY: [],  // Cavalry
      LOC_TAG_UNIT_CLASS_INFANTRY: [],  // Infantry
      LOC_TAG_UNIT_CLASS_SIEGE: [],  // Siege
      LOC_TAG_UNIT_CLASS_RANGED: [],  // Ranged
      LOC_TAG_UNIT_CLASS_RECON: [],  // Recon
      LOC_TAG_UNIT_CLASS_NAVAL: [],  // Naval Units
      LOC_TAG_UNIT_CLASS_LIGHT: [],  // Light Naval
      LOC_TAG_UNIT_CLASS_HEAVY: [],  // Heavy Naval
      // commanders: [],
      // military: [],
      LOC_UNIT_CLASS_SUPPORT: [],
      // support: [],
      LOC_UNIT_CLASS_CIVILIAN: [],
      // civilian: [],
      LOC_COMMERCE_TRADE_ROUTES_TITLE: [],  // TRIX
      _packed: [],  // TRIX
      _invalid: [],  // TRIX
    };
    for (const unit of model.data.units) {
      // if (!unitIsValid(unit) || !filter(unit, searchResults(), textFilter())) {
      //   continue;
      // }
      if (!filter(unit, searchResults(), textFilter())) continue;
      if (!unitIsValid(unit)) {
        if (unit.armyId?.owner == localPlayerID()) {
          sections._packed.push(unit);
        } else {
          sections._invalid.push(unit);
        }
      } else if (unit.isCommander || unit.coreClass == "LOC_UNIT_CLASS_MILITARY") {
        const tag = unit.bzUnitClassTag;
        const section = BZ_MILITARY_SECTIONS[tag] ?? "LOC_UNIT_CLASS_MILITARY";
        sections[section].push(unit);
      } else if (unit.coreClass == "LOC_UNIT_CLASS_SUPPORT") {
        sections.LOC_UNIT_CLASS_SUPPORT.push(unit);
      } else if (bzTraderTypes.has(unit.type)) {
        sections.LOC_COMMERCE_TRADE_ROUTES_TITLE.push(unit);
      } else {
        sections.LOC_UNIT_CLASS_CIVILIAN.push(unit);
      }
    }
    // sort sections before merging small clusters
    for (const section of Object.values(sections)) {
      section.sort(sortUnits);
      section.size = section.reduce((a, u) => a + 1 + u.packedUnits.length, 0);
    }
    // merge small sections
    const merges = [  // source: destination [rename]
      [
        "LOC_UNIT_CLASS_MILITARY",
        "LOC_TAG_UNIT_CLASS_RECON",
        "LOC_TAG_UNIT_CLASS_CAVALRY",
        "LOC_TAG_UNIT_CLASS_INFANTRY",
        "LOC_TAG_UNIT_CLASS_SIEGE",
        "LOC_TAG_UNIT_CLASS_RANGED",
        "LOC_TAG_UNIT_CLASS_NAVAL",
        "LOC_TAG_UNIT_CLASS_HEAVY",
        "LOC_TAG_UNIT_CLASS_LIGHT",
      ], [
        "LOC_UNIT_CLASS_MILITARY",
        "LOC_TAG_UNIT_CLASS_RECON",
        "LOC_TAG_UNIT_CLASS_CAVALRY",
        "LOC_TAG_UNIT_CLASS_INFANTRY",
        "LOC_TAG_UNIT_CLASS_SIEGE",
        "LOC_TAG_UNIT_CLASS_RANGED",
      ], [
        "LOC_TAG_UNIT_CLASS_NAVAL",
        "LOC_TAG_UNIT_CLASS_HEAVY",
        "LOC_TAG_UNIT_CLASS_LIGHT",
      ], [
        "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
        "LOC_TUTORIAL_AIRCRAFT_CARRIER_INTRO_TITLE",
      ], [
        "LOC_UNIT_LIST_COMMANDER_TITLE",
        "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
        "LOC_TUTORIAL_AIRCRAFT_CARRIER_INTRO_TITLE",
      ], [
        "LOC_UNIT_LIST_COMMANDER_TITLE",
        "LOC_PEDIA_PAGEGROUP_AIR_COMBAT_UNITS_NAME",
        "LOC_TUTORIAL_AIRCRAFT_CARRIER_INTRO_TITLE",
        "LOC_PEDIA_PAGEGROUP_NAVAL_COMBAT_UNITS_NAME",
      ],
    ];
    for (const [target, ...sources] of merges) {
      // merge small sections
      const t = sections[target];
      if (sources.reduce((a, src) => a + sections[src].size, t.size) <= BZ_VISIBLE_ROWS) {
        for (const source of sources) {
          const s = sections[source];
          t.push(...s);
          t.size += s.size;
          sections[source] = [];
          sections[source].size = 0;
        }
      }
    }
    return sections;
  });
  const handleEngineInput = (inputEvent) => {
    if (inputEvent.detail.name == "mousewheel-up" || inputEvent.detail.name == "mousewheel-down") {
      inputEvent.preventDefault();
      inputEvent.stopPropagation();
      return;
    }
    return;
  };
  const captureEngineInput = (inputEvent) => {
    if (inputEvent.detail.name == "mousebutton-right" && UI.Player.getHeadSelectedUnit()) {
      inputEvent.stopPropagation();
      return;
    }
    return;
  };
  const onUnitSelect = () => {
    if (IsControllerActive()) {
      onClose();
    }
  };
  let hasPoppedContext = false;
  const onClose = () => {
    setAnimation("unit-list_animate-out-fade");
    setTimeout(() => {
      if (!hasPoppedContext) {
        hasPoppedContext = true;
        ContextManager.pop("panel-unit-list");
      }
    }, 375);
  };
  const onSubpanelClose = (event) => {
    if (event.detail.tag == "panel-unit-list") {
      onClose();
    }
  };
  const onNavigate = (navigationEvent) => {
    if (navigationEvent.detail.status != InputActionStatuses.FINISH) {
      return;
    }
    if (!model.isFocusActions()) return;
    const direction = navigationEvent.getDirection();
    if (direction == InputNavigationAction.LEFT) {
      model.setActionIndex(Math.max(0, model.actionIndex() - 1));
      navigationEvent.preventDefault();
      navigationEvent.stopPropagation();
    } else if (direction == InputNavigationAction.RIGHT) {
      const unit = model.findUnit(model.focusedUnitIndex(), model.data.units);
      if (unit) {
        const max = unit.actions.length - 1;
        model.setActionIndex(Math.min(max, model.actionIndex() + 1));
      }
      navigationEvent.preventDefault();
      navigationEvent.stopPropagation();
    }
  };
  createEffect(() => {
    IsTouchActive();
    model.setFocusedUnitIndex(0);
    model.setActionIndex(0);
    model.setIsFocusActions(false);
    if (IsControllerActive()) {
      if (UI.Player.getHeadSelectedUnit()) {
        onClose();
        return;
      }
      setTextFilter("");
      Input.setActiveContext(InputContext.Shell);
    } else {
      Input.setActiveContext(InputContext.World);
    }
  });
  createEffect(() => {
    if (ComponentID.isValid(unitToSelect())) {
      if (IsControllerActive()) {
        onClose();
      }
    }
  });
  let animationTime = null;
  onMount(() => {
    animationTime = performance.now() + 500;  // TODO: time constants
    window.addEventListener(InputEngineEventName, captureEngineInput, true);
    window.addEventListener(NavigateInputEventName, onNavigate, true);
    window.addEventListener(SocialPanelOpenEventName, onClose);
    window.addEventListener(SubpanelCloseEventName, onSubpanelClose);
    engine.on("PlayerTurnDeactivated", onClose);
    UnitSelection.onRaise.on(onUnitSelect);
    model.setIsUnitListOpen(true);
    // TRIX
    // if (LensManager.getActiveLens() != "fxs-default-lens") {
    //   LensManager.setActiveLens("fxs-default-lens");
    //   UI.Player.deselectAllUnits();
    // }
    onCleanup(() => {
      animationTime = null;
      window.removeEventListener(InputEngineEventName, captureEngineInput, true);
      window.removeEventListener(NavigateInputEventName, onNavigate, true);
      window.removeEventListener(SocialPanelOpenEventName, onClose);
      window.removeEventListener(SubpanelCloseEventName, onSubpanelClose);
      engine.off("PlayerTurnDeactivated", onClose);
      UnitSelection.onRaise.off(onUnitSelect);
      model.setIsUnitListOpen(false);
      if (ContextManager.hasInstanceOf("panel-unit-list")) ContextManager.pop("panel-unit-list");
      if (IsControllerActive() && ComponentID.isValid(unitToSelect())) UI.Player.selectUnit(unitToSelect());
    });
  });
  return (() => {
    var _el$18 = _tmpl$12();
    addEventListener(_el$18, "engine-input", handleEngineInput);
    insert(_el$18, createComponent(Panel, {
      name: "Unit List",
      id: "unit-list",
      get ["class"]() {
        return `mini-map__lens-panel unit-list_panel grow pointer-events-auto pt-3 pb-7 px-2 flex flex-col justify-start items-center relative gap-2 ${getAnimation()} w-full`;  // TRIX
        // return `mini-map__lens-panel unit-list_panel grow pointer-events-auto pt-3 pb-7 px-2 flex flex-col justify-start items-center relative gap-2 ${getAnimation()}`;
      },
      get autoFocus() {
        return IsControllerActive();
      },
      onCancelInput: onClose,
      get children() {
        return [createComponent(Hotkeys, {
          hotkeys: [{
            // Prevent Zooming while mouse is on panel
            // @ts-expect-error apparently this isn't registered as an option
            hotkeyAction: "mousewheel-up",
            onActivate: () => {
              return;
            }
          }, {
            // Prevent Zooming while mouse is on panel
            // @ts-expect-error apparently this isn't registered as an option
            hotkeyAction: "mousewheel-down",
            onActivate: () => {
              return;
            }
          }]
        }), createComponent(FiligreeTitle.H4, {
          text: "LOC_UI_PRODUCTION_UNITS",
          "filigree-style": "h4"
        }), createComponent(Show, {
          get when() {
            return !IsControllerActive();
          },
          get children() {
            return createComponent(VSlot, {
              get children() {
                return createComponent(SearchBar, {
                  value: textFilter,
                  setValue: setTextFilter,
                  "class": "mr-4 unit-list-search"
                });
              }
            });
          }
        }), (() => {
          var _el$19 = _tmpl$10();
          insert(_el$19, createComponent(NavHelp, {
            actionName: "cancel",
            "class": "relative translate-x-1\\/2"
          }));
          return _el$19;
        })(), (() => {
          var _el$20 = _tmpl$11(), _el$21 = _el$20.firstChild, _el$22 = _el$21.nextSibling;
          insert(_el$20, createComponent(ScrollArea, {
            "class": "flex-auto w-full",
            reserveSpace: true,
            useProxy: true,
            get children() {
              const bzSectionTitle = (key, count) => {
                const title = Locale.stylize(key);
                if (!bzShowingDebug()) return title;
                return Locale.compose("LOC_BZ_PARENTHESIS", title, count);
              };
              return createComponent(VSlot, {
                "class": "flex-auto flex-col",
                get children() {
                  // get visible sections
                  const sections = new Map(
                    Object.entries(unitSections())
                    // only include nonempty sections with proper titles
                    .filter(([key, section]) => section.length && key[0] != "_")
                  );
                  // create all sections
                  return createComponent(For, {
                    get each() {
                      return [...sections.keys()];
                    },
                    children: (key) => {
                      return [createComponent(UnitListSection, {
                        get animationTime() {
                          return animationTime;
                        },
                        get sections() {
                          return sections;
                        },
                        get section() {
                          return key;
                        },
                        get titleText() {
                          if (bzShowingDebug) {
                            return bzSectionTitle(key, sections.get(key).size);
                          }
                          return bzSectionTitle(key);
                        },
                        get sectionUnits() {
                          return sections.get(key);
                        },
                        get filteredUnits() {
                          return searchResults();
                        },
                        get textSearch() {
                          return textFilter();
                        },
                        setUnitToSelect
                      })];
                    },
                  });
                }
              });
            }
          }), null);
          return _el$20;
        })()];
      }
    }));
    // TRIX: use flexible dimensions instead
    // createRenderEffect((_p$) => {
    //   var _v$6 = Layout.pixels(380), _v$7 = Layout.pixels(239 + 4);
    //   _v$6 !== _p$.e && ((_p$.e = _v$6) != null ? _el$18.style.setProperty("width", _v$6) : _el$18.style.removeProperty("width"));
    //   _v$7 !== _p$.t && ((_p$.t = _v$7) != null ? _el$18.style.setProperty("padding-bottom", _v$7) : _el$18.style.removeProperty("padding-bottom"));
    //   return _p$;
    // }, {
    //   e: void 0,
    //   t: void 0
    // });
    return _el$18;
  })();
};
const UnitListPanel = ComponentRegistry.register({
  name: "UnitList",
  createInstance: UnitListComponent,
  images: [
    // unit-list
    "blp:Action_Delete",
    "blp:Action_Heal",
    "blp:Action_Move",
    "blp:Action_Skip",
    "blp:Action_Sleep",
    "blp:Action_Wake",
    "blp:hud_turn-timer",
    "blp:turn_icon",
    // bz-collapsible-container
    "blp:base_component-arrow",
    "blp:base_minitab-endcap",
  ],
});
defineLegacyComponent("panel-unit-list", {
  classNames: ["relative", "unit-list-panel"],
  inputContext: () => {
    return IsControllerActive() ? InputContext.Shell : InputContext.World;
  }
}, (_attrs, _element) => {
  return createComponent(UnitListPanel, {});
});
NarrativePopupManager.addIgnoredPanelClass("unit-list-panel");
ComponentUtilities.loadStyles(styles);

export { UnitListPanel };
//# sourceMappingURL=unit-list.js.map
// vim: sw=2 et
