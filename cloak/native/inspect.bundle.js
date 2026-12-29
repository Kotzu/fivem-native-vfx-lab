(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // native/geometry-contract.js
  function attachedGraph(root, objects, weapon, api) {
    const nodes = /* @__PURE__ */ new Set([root]);
    if (weapon && api.exists(weapon)) nodes.add(weapon);
    const candidates = objects.filter((e) => e !== root && api.exists(e));
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of candidates) {
        if (nodes.has(e)) continue;
        const parent = api.parent(e);
        if (nodes.has(parent)) {
          nodes.add(e);
          changed = true;
        }
      }
    }
    return [...nodes].map((entity) => ({ entity, parent: entity === root ? 0 : api.parent(entity), model: api.model(entity), appearance: api.appearance(entity) }));
  }
  function validateFrame(graph, frame, now) {
    if (!frame || frame.format !== "optical-cloak-1" || frame.exact !== true) return { ok: false, reason: "Exact geometry provider required" };
    if (!Number.isFinite(frame.time) || now - frame.time > 100 || frame.time > now + 5) return { ok: false, reason: "Geometry frame is stale" };
    if (!Array.isArray(frame.entities)) return { ok: false, reason: "Geometry coverage missing" };
    for (const n of graph) {
      const found = frame.entities.find((e) => e.entity === n.entity);
      if (!found || found.model !== n.model || found.appearance !== n.appearance || found.parent !== n.parent) return { ok: false, reason: "Geometry does not match equipped entity " + n.entity };
    }
    if (frame.entities.length !== graph.length) return { ok: false, reason: "Unexpected entity in geometry frame" };
    return { ok: true };
  }
  var init_geometry_contract = __esm({
    "native/geometry-contract.js"() {
    }
  });

  // native/inspect.js
  var require_inspect = __commonJS({
    "native/inspect.js"(exports) {
      init_geometry_contract();
      function appearance(entity) {
        const parts = [];
        if (IsEntityAPed(entity)) {
          for (let id = 0; id < 12; id++) parts.push([id, GetPedDrawableVariation(entity, id), GetPedTextureVariation(entity, id), GetPedPaletteVariation(entity, id)]);
          for (let id = 0; id < 8; id++) parts.push(["prop", id, GetPedPropIndex(entity, id), GetPedPropTextureIndex(entity, id)]);
          for (let id = 0; id < 20; id++) parts.push(["face", id, GetPedFaceFeature(entity, id)]);
        }
        return JSON.stringify(parts);
      }
      function snapshot() {
        const ped = PlayerPedId();
        return attachedGraph(ped, GetGamePool("CObject"), GetCurrentPedWeaponEntityIndex(ped, 0), {
          exists: DoesEntityExist,
          parent: GetEntityAttachedTo,
          model: GetEntityModel,
          appearance
        });
      }
      exports("describeLocalGeometry", snapshot);
      exports("validateExactGeometry", (frame) => validateFrame(snapshot(), frame, GetGameTimer()));
      RegisterCommand("cloakgeometry", () => console.log("[Optical Cloak] " + JSON.stringify(snapshot())), false);
    }
  });
  require_inspect();
})();
