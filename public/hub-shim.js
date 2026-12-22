// Hub Universe : fournit à l'application de réunion les services qu'elle attend
// (base de données, identité, dictée, synthèse, téléchargement) en les branchant sur le site.
(function () {
  var H = window.HUB;
  var api = "/api/hub/" + H.org + "/docs/";

  function req(method, url, body) {
    return fetch(url, {
      method: method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    }).then(function (r) {
      if (r.status === 401) { location.href = "/connexion?next=" + encodeURIComponent(location.pathname); throw new Error("401"); }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.status === 204 ? null : r.json();
    });
  }

  // ---- Base de données : collections de documents, une par hub et par personne
  function collection(path) {
    var coll = String(path).split("/").filter(Boolean).pop();
    return {
      get: function () {
        return req("GET", api + coll).then(function (rows) {
          return { metadata: { fromCache: false }, docs: rows.map(function (d) { return { id: d.id, data: function () { return d.data; } }; }) };
        });
      },
      doc: function (id) {
        var u = api + coll + "/" + encodeURIComponent(id);
        return {
          get: function () {
            return req("GET", u).then(function (d) {
              return { exists: !!d, metadata: { fromCache: false }, data: function () { return d ? d.data : undefined; } };
            });
          },
          set: function (obj) { return req("PUT", u, { data: obj }); },
          delete: function () { return req("DELETE", u); },
        };
      },
    };
  }

  // ---- Dictée en direct (reconnaissance vocale du navigateur)
  function dictation() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    var fin = [], par = [], st = [], rec = null, want = false;
    function emit(list, v) { list.forEach(function (f) { try { f(v); } catch (e) {} }); }
    function make() {
      var r = new SR();
      r.lang = "fr-FR"; r.continuous = true; r.interimResults = true;
      r.onresult = function (e) {
        var interim = "";
        for (var i = e.resultIndex; i < e.results.length; i++) {
          var t = e.results[i][0].transcript;
          if (e.results[i].isFinal) emit(fin, { text: t }); else interim += t;
        }
        emit(par, { text: interim });
      };
      r.onerror = function (e) {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") { want = false; emit(st, { state: "idle", reason: "permission" }); }
      };
      r.onend = function () {
        // le navigateur coupe après un silence : on relance tant que l'enregistrement est en cours
        if (want) { try { r.start(); return; } catch (e) {} }
        emit(st, { state: "idle", reason: want ? "error" : "stopped" });
      };
      return r;
    }
    return {
      start: function () {
        return new Promise(function (ok, ko) {
          try { want = true; rec = make(); rec.start(); emit(st, { state: "listening" }); ok(); }
          catch (e) { want = false; ko({ code: "start_failed" }); }
        });
      },
      stop: function () { want = false; try { rec && rec.stop(); } catch (e) {} return Promise.resolve(); },
      onFinal: function (f) { fin.push(f); },
      onPartial: function (f) { par.push(f); },
      onState: function (f) { st.push(f); },
    };
  }

  // ---- Synthèse par l'IA (côté serveur)
  function sample() {
    function call(prompt, json) {
      return fetch("/api/synthese", {
        method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ prompt: prompt, json: !!json, org: H.org }),
      }).then(function (r) {
        if (r.status === 503) throw { code: "unavailable" };
        if (r.status === 429) throw { code: "rate_limited" };
        if (!r.ok) throw { code: "http_" + r.status };
        return r.json();
      });
    }
    var s = function (prompt) { return call(prompt, false).then(function (d) { return { text: d.text }; }); };
    s.json = function (prompt) { return call(prompt, true).then(function (d) { return d.json; }); };
    return s;
  }

  function downloads() {
    return {
      save: function (o) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([o.data], { type: "application/json" }));
        a.download = o.filename; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        return Promise.resolve();
      },
    };
  }

  window.claude = {
    use: function (name) {
      if (name === "db") return Promise.resolve({ collection: collection });
      if (name === "user") return Promise.resolve({ id: function () { return Promise.resolve(H.uid); } });
      if (name === "dictation") return Promise.resolve(dictation());
      if (name === "sample") return Promise.resolve(sample());
      if (name === "downloads") return Promise.resolve(downloads());
      return Promise.resolve(null); // agenda Google : prochain lot
    },
  };
})();
