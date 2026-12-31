/* ===== Goethe B2 — لائحة المواضيع + التمرين =====

   بحال telc: القسم (Lesen/Hören/Schreiben/Sprechen) → Teil → المواضيع → التمرين.
   المواضيع كيزيدهم الأدمين من الموقع (assets/goethe-editor.js، كيتحمل غير ليه).

   الطالب: ?goethelist=1 (غير المنشور) و { goetheId }.
   الأدمين: { goetheAdmin: { op } } — كيشوف حتى المسودات.
   كلشي كيترسم بـ textContent: المحتوى عمرو ما كيولي HTML. */
(function () {
    "use strict";

    const ENDPOINT = "https://deutsch-einfach-correction.soufianemouyr.workers.dev";
    const grid = document.getElementById("goethe-grid");
    const detail = document.getElementById("goethe-detail");
    if (!grid || !detail) return;

    const $ = function (id) { return document.getElementById(id); };
    const ABC = "abcdefgh";

    /* ================= الأجزاء ديال الامتحان =================
       type: bank = الجواب حرف من لائحة · mc = a/b/c · mix = Richtig/Falsch ثم a/b/c
       from/n = أرقام الأسئلة · texts = عدد النصوص · once = كل جواب مرة وحدة */
    const PARTS = {
        l1: { skill: "lesen", name: "Teil 1", de: "Personen zuordnen", min: 18, type: "bank", texts: 4, label: "abc", head: "اسم الشخص", from: 1, n: 9,
            intro: "Sie lesen in einem Forum die Meinungen von vier Personen. Auf welche der Personen treffen die einzelnen Aussagen zu? Die Personen können mehrmals gewählt werden." },
        l2: { skill: "lesen", name: "Teil 2", de: "Sätze ergänzen", min: 12, type: "bank", texts: 1, head: "عنوان المقال", bank: 8, bankName: "Sätze", gaps: true, once: true, from: 10, n: 6,
            intro: "Welche Sätze passen in die Lücken? Zwei Sätze passen nicht." },
        l3: { skill: "lesen", name: "Teil 3", de: "Einen Artikel verstehen", min: 12, type: "mc", texts: 1, head: "عنوان المقال", from: 16, n: 6,
            intro: "Lesen Sie den Artikel und wählen Sie bei jeder Aufgabe die richtige Lösung a, b oder c." },
        l4: { skill: "lesen", name: "Teil 4", de: "Äußerungen zuordnen", min: 12, type: "bank", texts: 8, label: "abc", head: "اسم الشخص", example: true, once: true, from: 22, n: 6,
            intro: "Welche der Überschriften passt zu welcher Äußerung? Eine Äußerung ist das Beispiel, eine Äußerung passt nicht." },
        l5: { skill: "lesen", name: "Teil 5", de: "Vorschriften verstehen", min: 6, type: "bank", texts: 4, label: ["Beispiel", "28", "29", "30"], head: "§ …", bank: 8, bankName: "Überschriften", example: true, once: true, from: 28, n: 3, noText: true,
            intro: "Welche der Überschriften a bis h passen zu den Paragrafen? Vier Überschriften werden nicht gebraucht." },
        h1: { skill: "hoeren", name: "Teil 1", de: "Fünf kurze Texte", type: "mix", texts: 5, label: "Text", from: 1, n: 10, plays: 1,
            intro: "Sie hören fünf kurze Texte, jeden Text einmal. Zu jedem Text lösen Sie zwei Aufgaben." },
        h2: { skill: "hoeren", name: "Teil 2", de: "Interview", type: "mc", texts: 1, from: 11, n: 6, plays: 2,
            intro: "Sie hören ein Interview zweimal. Wählen Sie bei jeder Aufgabe die richtige Lösung a, b oder c." },
        h3: { skill: "hoeren", name: "Teil 3", de: "Wer sagt was?", type: "bank", texts: 1, bank: 3, bankName: "Personen", from: 17, n: 6, plays: 1,
            intro: "Sie hören ein Gespräch einmal. Wer sagt was? Wählen Sie bei jeder Aussage die richtige Person." },
        h4: { skill: "hoeren", name: "Teil 4", de: "Vortrag", type: "mc", texts: 1, from: 23, n: 8, plays: 2,
            intro: "Sie hören einen Vortrag zweimal. Wählen Sie bei jeder Aufgabe die richtige Lösung a, b oder c." },
        s1: { skill: "schreiben", name: "Teil 1", de: "Forumsbeitrag", min: 50, words: 150, type: "write",
            intro: "Schreiben Sie einen Forumsbeitrag. Schreiben Sie etwas zu allen vier Punkten (mindestens 150 Wörter)." },
        s2: { skill: "schreiben", name: "Teil 2", de: "Nachricht", min: 25, words: 100, type: "write",
            intro: "Schreiben Sie eine Nachricht. Schreiben Sie etwas zu allen vier Punkten (mindestens 100 Wörter)." },
        p1: { skill: "sprechen", name: "Teil 1", de: "Vortrag halten", type: "speak", topics: 2,
            intro: "Wählen Sie ein Thema und halten Sie einen kurzen Vortrag (circa 4 Minuten)." },
        p2: { skill: "sprechen", name: "Teil 2", de: "Diskussion führen", type: "speak", topics: 1,
            intro: "Diskutieren Sie mit Ihrer Partnerin oder Ihrem Partner (circa 5 Minuten)." }
    };
    const SKILLS = [["lesen", "Lesen"], ["hoeren", "Hören"], ["schreiben", "Schreiben"], ["sprechen", "Sprechen"]];

    const store = {
        read: function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
        write: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } },
        drop: function (k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
    };

    const params = new URLSearchParams(location.search);
    const state = {
        part: PARTS[params.get("teil")] ? params.get("teil") : "l1",
        id: params.get("thema") || "",
        items: null,        /* المنشور (الطالب) */
        admin: null,        /* { v, items } — الأدمين */
        asStudent: false,
        failed: false,
        seq: 0
    };

    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function button(cls, text, fn) {
        const b = el("button", cls, text);
        b.type = "button";
        b.addEventListener("click", fn);
        return b;
    }
    const isAdmin = function () { return window.__deIsAdmin === true && !state.asStudent; };
    const premium = function () { return window.__deutschEinfachIsPremium === true; };
    const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    /* ================= الشبكة ================= */

    async function post(body, anonymous) {
        const auth = window.__deutschEinfachAuth;
        const user = auth && auth.currentUser;
        if (user) body.idToken = await user.getIdToken();
        else if (!anonymous) throw new Error("not_signed_in");
        const res = await fetch(ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=UTF-8" },
            body: JSON.stringify(body)
        });
        const out = await res.json().catch(function () { return {}; });
        if (!res.ok) {
            const err = new Error(out.error || ("HTTP " + res.status));
            err.status = res.status;
            throw err;
        }
        return out;
    }

    /* العمليات ديال الأدمين. 409 stale = KV مازال ما وصلاتوش آخر نسخة
       (حتى لدقيقة) — كنعاودو بلا ما يضيع والو. */
    async function admin(op, data, onWait) {
        for (let i = 0; ; i++) {
            try {
                const out = await post({ goetheAdmin: Object.assign({ op: op, v: state.admin ? state.admin.v : 0 }, data) });
                if (Array.isArray(out.items)) state.admin = { v: out.v, items: out.items };
                return out;
            } catch (err) {
                if (err.message !== "stale" || i >= 9) throw err;
                if (onWait) onWait();
                await wait(8000);
            }
        }
    }

    const ERRORS = {
        not_signed_in: "خاصك تدخل بالحساب ديالك.",
        not_admin: "هاد الحساب ماشي أدمين.",
        not_found: "هاد الموضوع ماكاينش (ولا تحيد).",
        stale: "Cloudflare مازال كيتزامن. عاود من بعد دقيقة.",
        bad_topic: "شي خانة ناقصة.",
        bad_audio: "رابط الصوت خاصو يبدا بـ https://",
        too_big: "الموضوع كبير بزاف.",
        "Method not allowed": "الـWorker مازال قديم — خاصو يتحدث ف Cloudflare."
    };
    const explain = function (err) { return ERRORS[err.message] || ("مشكل ف الاتصال: " + err.message); };

    function loadPublic() {
        return fetch(ENDPOINT + "?goethelist=1", { credentials: "omit" })
            .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
            .then(function (d) { state.items = Array.isArray(d) ? d : []; state.failed = false; })
            .catch(function () { if (!state.items) state.failed = true; });
    }

    function published() {
        /* الأدمين ف «شوف بحال الطالب»: من اللائحة ديالو، بلا ما نتسناو الكاش */
        if (state.admin) {
            return state.admin.items.filter(function (x) { return x.live; }).map(function (x) {
                return { id: x.id, part: x.part, title: x.live.title, ar: x.live.ar, locked: x.live.locked };
            });
        }
        return state.items || [];
    }
    const items = function () { return isAdmin() ? (state.admin ? state.admin.items : []) : published(); };
    const find = function (id) { return items().find(function (x) { return x.id === id; }); };

    /* ================= اللائحة ================= */

    function url(id) { return "goethe-b2.html?teil=" + state.part + (id ? "&thema=" + encodeURIComponent(id) : ""); }

    function setPart(part, push) {
        state.part = part;
        state.id = "";
        if (push) history.pushState({}, "", url());
        showList();
    }

    function renderTabs() {
        const spec = PARTS[state.part];
        const all = items();
        const skills = $("goethe-skills");
        const teile = $("goethe-teile");
        skills.textContent = "";
        teile.textContent = "";
        SKILLS.forEach(function (s) {
            const b = button("lesen-tab" + (s[0] === spec.skill ? " active" : ""), s[1], function () {
                const first = Object.keys(PARTS).find(function (k) { return PARTS[k].skill === s[0]; });
                if (s[0] !== spec.skill) setPart(first, true);
            });
            b.setAttribute("aria-pressed", String(s[0] === spec.skill));
            skills.appendChild(b);
        });
        Object.keys(PARTS).filter(function (k) { return PARTS[k].skill === spec.skill; }).forEach(function (k) {
            const n = all.filter(function (x) { return x.part === k; }).length;
            const b = button("g-teil" + (k === state.part ? " is-on" : ""), null, function () { if (k !== state.part) setPart(k, true); });
            b.setAttribute("aria-pressed", String(k === state.part));
            b.append(el("b", "", PARTS[k].name), el("span", "", PARTS[k].de), el("i", "", String(n)));
            teile.appendChild(b);
        });
        /* التيليفون: الجزء المختار كيبان كامل ف الشريط */
        const on = teile.querySelector(".is-on");
        teile.scrollLeft += on.getBoundingClientRect().left - teile.getBoundingClientRect().left - 16;
        $("goethe-badge").textContent = "Goethe B2 · " + SKILLS.find(function (s) { return s[0] === spec.skill; })[1];
        $("goethe-h1").textContent = spec.name;
        $("goethe-lead").textContent = spec.de;
    }

    function chip(cls, text) { return el("span", "lesen-chip " + cls, text); }

    function statusOf(x) {
        if (!x.live) return x.ready ? { cls: "is-draft", text: "🔒 مسودة · واجدة" } : { cls: "is-short", text: "🔒 مسودة · ناقصة" };
        if (x.live.rev !== x.rev) return { cls: "is-edit", text: x.ready ? "✏️ منشور + تعديل مخبي" : "✏️ منشور + تعديل ناقص" };
        return { cls: "is-live", text: "🌍 منشور" };
    }
    const waiting = function (x) { return x.ready && (!x.live || x.live.rev !== x.rev); };

    function card(x) {
        const shut = !isAdmin() && x.locked && !premium();
        const node = el("a", "lesen-card" + (shut ? " locked" : ""));
        node.href = url(x.id);
        const title = el("div", "lesen-card-title");
        title.appendChild(document.createTextNode(x.title));
        if (x.ar) title.appendChild(el("span", "lesen-card-ar", "(" + x.ar + ")"));
        node.append(title, el("div", "lesen-card-rule"));
        const foot = el("div", "lesen-card-foot");
        foot.appendChild(chip("lesen-chip-level", "B2"));
        if (isAdmin()) {
            const st = statusOf(x);
            foot.appendChild(chip("g-status " + st.cls, st.text));
        }
        if (!x.locked) foot.appendChild(chip("lesen-chip-free", "مجاني"));
        const best = store.read("goethe-score-" + x.id);
        if (best) foot.appendChild(chip("lesen-chip-parts", "✓ " + best));
        const go = el("span", "lesen-card-go", shut ? "🔒" : "›");
        go.setAttribute("aria-hidden", "true");
        foot.appendChild(go);
        node.appendChild(foot);
        node.addEventListener("click", function (event) {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            open(x.id, true);
        });
        return node;
    }

    function renderList() {
        renderTabs();
        renderAdminBar();
        const term = $("goethe-search").value.trim().toLowerCase();
        const here = items().filter(function (x) { return x.part === state.part; });
        const list = here.filter(function (x) {
            return !term || x.title.toLowerCase().includes(term) || (x.ar || "").includes(term);
        });
        grid.textContent = "";
        $("goethe-count").textContent = list.length ? list.length + " موضوع" : "";
        const loading = isAdmin() ? !state.admin : (!state.items && !state.admin && !state.failed);
        list.forEach(function (x) { grid.appendChild(card(x)); });
        if (!list.length) {
            const text = loading ? "كنجيبو المواضيع…"
                : state.failed && !isAdmin() ? "ما قدرناش نجيبو المواضيع. شوف الأنترنت وعاود."
                : here.length ? "ماكاين حتى موضوع بهاد الاسم."
                : isAdmin() ? "مازال ماكاين حتى موضوع هنا. زيد الأول 👇"
                : "ما زال ماكاينش مواضيع ف هاد الجزء. قريبا 🙏";
            grid.appendChild(el("div", "lesen-empty", text));
        }
        if (isAdmin() && state.admin) {
            const add = button("lesen-card g-add", null, function () { edit(null); });
            add.append(el("span", "g-plus", "+"), el("span", "", "زيد موضوع جديد"));
            grid.appendChild(add);
        }
    }

    function showList() {
        state.seq++;
        detail.hidden = true;
        detail.textContent = "";
        $("goethe-hub").hidden = false;
        renderList();
    }

    /* ================= الأدمين ================= */

    let editorJob = null;
    function editor() {
        if (!editorJob) {
            editorJob = new Promise(function (done, fail) {
                const s = document.createElement("script");
                s.src = document.getElementById("goethe-editor-src").dataset.src;
                s.onload = function () { done(window.__goetheEditor); };
                s.onerror = function () { editorJob = null; fail(new Error("editor")); };
                document.head.appendChild(s);
            });
        }
        return editorJob;
    }

    let toastTimer = 0;
    function toast(text, bad) {
        const box = $("goethe-toast");
        box.textContent = text;
        box.className = "g-toast is-on" + (bad ? " is-bad" : "");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { box.className = "g-toast"; }, bad ? 7000 : 4000);
    }

    async function edit(x) {
        try {
            const tool = await editor();
            const data = x ? await admin("get", { id: x.id }) : null;
            tool.open({
                part: x ? x.part : state.part, spec: PARTS[x ? x.part : state.part], item: x, data: data,
                save: async function (body, publish, onWait) {
                    const out = await admin("save", body, onWait);
                    if (publish) await admin("publish", { ids: [out.id] }, onWait);
                    return out.id;
                },
                explain: explain,
                saved: function (id, publish) {
                    toast(publish ? "تنشر ✓ الطلبة غادي يشوفوه ف أقل من دقيقتين." : "تحفظ كمسودة ✓ غير نتا كتشوفو.");
                    if (state.id === id) open(id, false); else renderList();
                }
            });
        } catch (err) { toast(explain(err), true); }
    }

    async function act(op, data, done) {
        toast("كنخدمو…");
        try {
            const out = await admin(op, data, function () { toast("كنتسناو Cloudflare يتزامن… (حتى لدقيقة)"); });
            toast(typeof done === "function" ? done(out) : done);
            return true;
        } catch (err) { toast(explain(err), true); return false; }
    }

    async function publish(list) {
        const names = list.map(function (x) { return "• " + PARTS[x.part].skill.replace(/^./, function (c) { return c.toUpperCase(); }) + " " + PARTS[x.part].name + ": " + x.title; });
        if (!window.confirm("هاد " + (list.length === 1 ? "الموضوع" : list.length + " ديال المواضيع") + " غادي يبانو لگاع الطلبة:\n\n" + names.join("\n") + "\n\nنشرهم؟")) return;
        for (let i = 0; i < list.length; i += 50) {
            const ids = list.slice(i, i + 50).map(function (x) { return x.id; });
            if (!(await act("publish", { ids: ids }, "تنشر ✓ الطلبة غادي يشوفوهم ف أقل من دقيقتين."))) break;
        }
        if (state.id) open(state.id, false); else renderList();
    }

    function renderAdminBar() {
        const bar = $("goethe-admin");
        bar.textContent = "";
        bar.hidden = window.__deIsAdmin !== true || !state.admin;
        if (bar.hidden) return;
        const all = state.admin.items;
        const ready = all.filter(waiting);
        const live = all.filter(function (x) { return x.live; }).length;
        const text = el("p", "");
        text.append(el("b", "", "أدمين"), document.createTextNode(" · " + live + " منشورين · " + (all.length - live) + " مسودات" +
            (live ? "" : " — الطلبة مازال ما كيشوفو والو من Goethe")));
        bar.appendChild(text);
        const row = el("div", "g-row");
        if (!state.asStudent) {
            const all2 = button("g-btn is-main", "🌍 نشر كلشي الواجد (" + ready.length + ")", function () { publish(ready); });
            all2.disabled = !ready.length;
            row.appendChild(all2);
        }
        row.appendChild(button("g-btn", state.asStudent ? "↩ رجع للأدمين" : "👁 شوف بحال الطالب", function () {
            state.asStudent = !state.asStudent;
            if (state.id) { state.id = ""; history.pushState({}, "", url()); }
            showList();
        }));
        bar.appendChild(row);
    }

    function adminTools(x) {
        const box = el("div", "g-admin");
        const st = statusOf(x);
        box.appendChild(chip("g-status " + st.cls, st.text));
        const row = el("div", "g-row");
        row.appendChild(button("g-btn", "✏️ عدل", function () { edit(x); }));
        if (waiting(x)) row.appendChild(button("g-btn is-main", x.live ? "🌍 نشر التعديل" : "🌍 نشر", function () { publish([x]); }));
        if (x.live) row.appendChild(button("g-btn", "🙈 خبيه على الطلبة", async function () {
            if (!window.confirm("«" + x.title + "» غادي يرجع مسودة، والطلبة ما يبقاوش يشوفوه. نكملو؟")) return;
            if (await act("unpublish", { id: x.id }, "تخبى ✓ (الطلبة: ف أقل من دقيقتين)")) open(x.id, false);
        }));
        row.appendChild(button("g-btn is-danger", "🗑 حيد", async function () {
            if (!window.confirm("غادي يتمسح «" + x.title + "» كامل، وما يمكنش يرجع. نمسحوه؟")) return;
            if (await act("delete", { id: x.id }, "تمسح ✓")) { state.id = ""; history.replaceState({}, "", url()); showList(); }
        }));
        box.appendChild(row);
        return box;
    }

    /* ================= التمرين ================= */

    function lock(x) {
        if (window.__deLocked) window.__deLocked({ title: x.title });
        else location.href = "payment.html";
    }

    async function open(id, push) {
        const x = find(id);
        if (!x) {
            state.id = "";
            history.replaceState({}, "", url());
            showList();
            return;
        }
        const adminView = isAdmin();
        const pending = window.__dePremiumState === "pending";
        if (!adminView && x.locked && !premium() && !pending) {
            if (state.id) { state.id = ""; history.replaceState({}, "", url()); }
            showList();
            lock(x);
            return;
        }
        state.part = x.part;
        state.id = id;
        if (push) history.pushState({}, "", url(id));
        const mine = ++state.seq;
        $("goethe-hub").hidden = true;
        detail.hidden = false;
        detail.textContent = "";
        detail.append(head(x), el("div", "lesen-empty", "كنحملو التمرين…"));
        if (push) window.scrollTo(0, 0);
        /* الحساب مازال كيتأكد: de-premium كيعاود يعيط */
        if (!adminView && x.locked && pending) return;
        try {
            const data = adminView ? await admin("get", { id: id }) : await post({ goetheId: id }, true);
            if (mine !== state.seq) return;
            detail.lastChild.remove();
            if (adminView) detail.appendChild(adminTools(x));
            render(x, data);
        } catch (err) {
            if (mine !== state.seq) return;
            if (err.message === "not_subscribed" || err.message === "not_signed_in") {
                state.id = "";
                history.replaceState({}, "", url());
                showList();
                lock(x);
                return;
            }
            detail.lastChild.textContent = explain(err);
            detail.appendChild(button("g-btn", "🔄 عاود", function () { open(id, false); }));
        }
    }

    function back() {
        state.id = "";
        history.pushState({}, "", url());
        showList();
    }

    function head(x) {
        const spec = PARTS[x.part];
        const box = el("header", "g-head");
        box.appendChild(button("lesen-back", "← المواضيع", back));
        const t = el("div", "g-head-text");
        t.append(el("span", "g-kicker", "Goethe B2 · " + SKILLS.find(function (s) { return s[0] === spec.skill; })[1] + " " + spec.name));
        t.appendChild(el("h2", "", x.title));
        if (x.ar) t.appendChild(el("p", "g-ar", x.ar));
        box.appendChild(t);
        const meta = el("div", "g-row");
        if (spec.min) meta.appendChild(chip("lesen-chip-parts", "⏱ " + spec.min + " Minuten"));
        if (spec.plays) meta.appendChild(chip("lesen-chip-parts", "🎧 " + spec.plays + "× hören"));
        box.appendChild(meta);
        return box;
    }

    /* النص: الفقرات، و[10] كيولي خانة فيها الحرف المختار */
    function prose(text, gaps) {
        const box = el("div", "g-prose");
        String(text || "").split(/\n\s*\n/).forEach(function (para) {
            const p = el("p");
            para.split(/(\[\s*\d+\s*\])/).forEach(function (bit) {
                const m = gaps && /^\[\s*(\d+)\s*\]$/.exec(bit);
                if (!m) { p.appendChild(document.createTextNode(bit)); return; }
                const g = el("span", "g-gap", m[1]);
                g.dataset.no = m[1];
                p.appendChild(g);
            });
            box.appendChild(p);
        });
        return box;
    }

    function fold(label, node, openNow) {
        const d = el("details", "g-fold");
        d.open = !!openNow;
        d.append(el("summary", "", label), node);
        return d;
    }

    function render(x, data) {
        const spec = PARTS[x.part];
        detail.appendChild(el("p", "g-intro", spec.intro));
        if (spec.type === "write") renderWrite(x, spec, data);
        else if (spec.type === "speak") renderSpeak(spec, data);
        else renderQuiz(x, spec, data);
        const list = items().filter(function (y) { return y.part === x.part; });
        const next = list[list.findIndex(function (y) { return y.id === x.id; }) + 1];
        if (next) {
            const foot = el("div", "g-next");
            foot.appendChild(button("g-btn", "الموضوع الجاي: " + next.title + " ←", function () { open(next.id, true); }));
            detail.appendChild(foot);
        }
    }

    function textLabel(spec, i) {
        if (Array.isArray(spec.label)) return spec.label[i];
        if (spec.label === "abc") return ABC[i];
        if (spec.label === "Text") return "Text " + (i + 1);
        return "";
    }

    function renderQuiz(x, spec, data) {
        const hoeren = spec.skill === "hoeren";
        const cols = el("div", "g-cols");
        const left = el("div", "g-col");
        const right = el("div", "g-col");
        cols.append(left, right);
        detail.appendChild(cols);

        /* الصوت */
        if (hoeren && data.audio) {
            const box = el("div", "g-card");
            const a = el("audio");
            a.controls = true;
            a.preload = "none";
            a.src = data.audio;
            box.appendChild(a);
            left.appendChild(box);
        }

        /* النصوص — ف Hören النص مخبي حتى يبرك عليه الطالب */
        const texts = el("div", "g-col");
        (data.texts || []).forEach(function (t, i) {
            if (!t.body && !t.head) return;
            const c = el("article", "g-card");
            const h = el("div", "g-card-head");
            const tag = textLabel(spec, i);
            if (tag) h.appendChild(el("span", "g-no" + (tag.length > 2 ? " is-wide" : ""), tag));
            if (t.head) h.appendChild(el("b", "", t.head));
            if (h.firstChild) c.appendChild(h);
            c.appendChild(prose(t.body, spec.gaps));
            if (t.ar) c.appendChild(fold("ملخص بالعربية", el("p", "g-ar", t.ar)));
            texts.appendChild(c);
        });
        let transcript = null;
        if (hoeren) {
            if (texts.firstChild) {
                transcript = fold("📄 النص اللي كيتقال (Transkript)", texts, false);
                left.appendChild(transcript);
                if (!data.audio) left.prepend(el("p", "g-note", "الصوت مازال ما تزادش. تقدر تخدم بالنص."));
            }
        } else left.appendChild(texts);

        /* لائحة الاختيارات المشتركة (الجمل، العناوين، الأشخاص) */
        const letters = spec.bank || spec.texts;
        if (spec.bank) {
            const c = el("div", "g-card");
            c.appendChild(el("span", "g-label", spec.bankName));
            (data.bank || []).forEach(function (b, i) {
                const row = el("div", "g-bank");
                row.append(el("span", "g-no", ABC[i]), el("span", "", b));
                c.appendChild(row);
            });
            right.appendChild(c);
        }
        if (spec.example && data.example && data.example.answer != null) {
            const c = el("div", "g-card is-example");
            c.appendChild(el("span", "g-label", "Beispiel"));
            const row = el("div", "g-bank");
            row.append(el("span", "g-no", ABC[data.example.answer]), el("span", "", data.example.text || (data.bank || [])[data.example.answer] || ""));
            c.appendChild(row);
            right.appendChild(c);
        }

        const picks = {};
        let done = false;
        const rows = (data.qs || []).map(function (q, i) {
            const no = spec.from + i;
            const c = el("div", "g-card g-q");
            const h = el("div", "g-card-head");
            h.append(el("span", "g-no", String(no)), el("b", "", q.text || (spec.gaps ? "Lücke " + no : "Paragraf " + no)));
            c.appendChild(h);
            const labels = spec.type === "bank" ? ABC.slice(0, letters).split("")
                : spec.type === "mix" && i % 2 === 0 ? ["Richtig", "Falsch"] : q.options || [];
            const box = el("div", spec.type === "bank" ? "g-letters" : "g-options");
            const full = spec.type === "mc" || (spec.type === "mix" && i % 2 === 1);
            const buttons = labels.map(function (text, k) {
                const b = button("g-opt", null, function () {
                    if (done) return;
                    if (picks[i] === k) delete picks[i]; else picks[i] = k;
                    /* كل حرف كيخدم مرة وحدة */
                    if (spec.once) Object.keys(picks).forEach(function (j) { if (+j !== i && picks[j] === k) delete picks[j]; });
                    paint();
                });
                if (full) b.appendChild(el("i", "", ABC[k]));
                b.appendChild(el("span", "", text));
                box.appendChild(b);
                return b;
            });
            c.appendChild(box);
            const why = el("p", "g-why");
            why.hidden = true;
            c.appendChild(why);
            right.appendChild(c);
            return { q: q, buttons: buttons, why: why, card: c, labels: labels, full: full, no: no };
        });

        const foot = el("div", "g-check");
        const score = el("b", "g-score");
        const check = button("g-btn is-main", "صحح ✓", function () {
            done = !done;
            if (done) {
                const good = rows.filter(function (r, i) { return picks[i] === r.q.answer; }).length;
                score.textContent = good + "/" + rows.length;
                store.write("goethe-score-" + x.id, good + "/" + rows.length);
                if (transcript) transcript.open = true;
            } else {
                Object.keys(picks).forEach(function (k) { delete picks[k]; });
                score.textContent = "";
            }
            paint();
        });
        foot.append(check, score);
        right.appendChild(foot);

        function paint() {
            rows.forEach(function (r, i) {
                r.buttons.forEach(function (b, k) {
                    const on = picks[i] === k;
                    b.setAttribute("aria-pressed", String(on));
                    b.disabled = done;
                    b.className = "g-opt" + (on ? " is-on" : "") + (done && k === r.q.answer ? " is-good" : done && on ? " is-bad" : "");
                });
                const ok = picks[i] === r.q.answer;
                r.why.hidden = !done;
                r.why.className = "g-why " + (ok ? "is-good" : "is-bad");
                if (done) r.why.textContent = (ok ? "✓ صحيح" : "✗ الجواب: " + (r.full ? ABC[r.q.answer] : r.labels[r.q.answer])) + (r.q.why ? " — " + r.q.why : "");
                const gap = spec.gaps && left.querySelector('.g-gap[data-no="' + r.no + '"]');
                if (gap) {
                    gap.textContent = r.no + (picks[i] != null ? " " + ABC[picks[i]] : "");
                    gap.className = "g-gap" + (done ? (ok ? " is-good" : " is-bad") : picks[i] != null ? " is-on" : "");
                }
            });
            check.textContent = done ? "🔄 عاود من الأول" : "صحح ✓";
        }
        paint();
    }

    function points(list) {
        const ul = el("ul", "g-points");
        (list || []).forEach(function (p) { if (p) ul.appendChild(el("li", "", p)); });
        return ul;
    }

    function renderWrite(x, spec, data) {
        const cols = el("div", "g-cols");
        const task = el("div", "g-card");
        task.append(el("span", "g-label", "Aufgabe"), prose(data.task), points(data.points));
        const left = el("div", "g-col");
        left.appendChild(task);
        if (data.tips) left.appendChild(fold("💡 جمل كتعاون", prose(data.tips)));

        const right = el("div", "g-card");
        const area = el("textarea", "g-write");
        area.lang = "de";
        area.dir = "ltr";
        area.spellcheck = false;
        area.placeholder = "Schreiben Sie hier …";
        area.setAttribute("aria-label", "النص ديالك");
        const key = "goethe-text-" + x.id;
        area.value = store.read(key) || "";
        const count = el("p", "g-count");
        const paint = function () {
            const n = (area.value.match(/\S+/g) || []).length;
            count.textContent = n + " / " + spec.words + " Wörter";
            count.className = "g-count" + (n >= spec.words ? " is-good" : "");
        };
        area.addEventListener("input", function () { store.write(key, area.value); paint(); });
        paint();
        right.append(area, count);
        if (data.model) right.appendChild(fold("👀 نموذج ديال الجواب", prose(data.model)));
        cols.append(left, right);
        detail.appendChild(cols);
    }

    function renderSpeak(spec, data) {
        const cols = el("div", "g-cols");
        (data.topics || []).forEach(function (t, i) {
            const c = el("div", "g-card");
            c.append(el("span", "g-label", spec.topics > 1 ? "Thema " + (i + 1) : "Thema"), el("h3", "", t.title), points(t.points));
            cols.appendChild(c);
        });
        detail.appendChild(cols);
        if (data.tips) detail.appendChild(fold("💡 جمل كتعاون (Redemittel)", prose(data.tips)));
        if (data.model) detail.appendChild(fold("👀 نموذج ديال الجواب", prose(data.model)));
    }

    /* ================= البداية ================= */

    function refresh() {
        const known = isAdmin() ? state.admin : (state.items || state.admin);
        if (state.id && known) open(state.id, false);
        else if (!state.id) showList();
    }

    async function becomeAdmin() {
        if (window.__deIsAdmin !== true) { state.admin = null; refresh(); return; }
        if (state.admin) return;
        renderList();
        try {
            await admin("list");
            refresh();
        } catch (err) {
            grid.textContent = "";
            grid.append(el("div", "lesen-empty", explain(err)), button("g-btn", "🔄 عاود", becomeAdmin));
        }
    }

    $("goethe-search").addEventListener("input", renderList);
    window.addEventListener("popstate", function () {
        const p = new URLSearchParams(location.search);
        if (PARTS[p.get("teil")]) state.part = p.get("teil");
        state.id = p.get("thema") || "";
        if (state.id) refresh(); else showList();
    });
    document.addEventListener("de-admin", becomeAdmin);
    document.addEventListener("de-premium", function () {
        /* تمرين محلول: ما نعاودوهش (كانت كتضيع الأجوبة) إلا كان كيتسنى الحساب */
        if (state.id && !detail.hidden && detail.querySelector(".g-cols")) return;
        refresh();
    });

    renderList();
    document.dispatchEvent(new CustomEvent("de-content"));
    loadPublic().then(function () { if (!isAdmin() && !(state.id && detail.querySelector(".g-cols"))) refresh(); });
    if (window.__deIsAdmin === true) becomeAdmin();
})();
