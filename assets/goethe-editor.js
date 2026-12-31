/* ===== Goethe B2: الفورم ديال الأدمين =====

   كيتحمل غير ملي الأدمين يبرك على «+» ولا «عدل» (assets/goethe-b2.js).
   window.__goetheEditor.open({ part, spec, item, data, save(body, publish, onWait), saved, explain })

   · مسودة: كتتحفظ حتى ناقصة، وغير الأدمين كيشوفها.
   · نشر: غير ملي يكون كلشي عامر.
   · الكتابة كتتخبى ف المتصفح مع كل حرف — إلا تسدات الصفحة ما كيضيع والو. */
(function () {
    "use strict";
    if (window.__goetheEditor) return;
    const ABC = "abcdefgh";

    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function input(ph, value, dir) {
        const n = el("input");
        n.placeholder = ph;
        n.setAttribute("aria-label", ph);
        n.dir = dir || "ltr";
        n.value = value || "";
        return n;
    }
    function area(ph, value, h, dir) {
        const n = el("textarea");
        n.placeholder = ph;
        n.setAttribute("aria-label", ph);
        n.dir = dir || "ltr";
        n.value = value || "";
        n.style.minHeight = (h || 120) + "px";
        return n;
    }
    function select(first, labels, value) {
        const n = el("select");
        n.setAttribute("aria-label", first);
        n.appendChild(new Option(first, ""));
        labels.forEach(function (t, i) { n.appendChild(new Option(t, String(i))); });
        if (value != null) n.value = String(value);
        return n;
    }
    const text = function (n) { return n.value.trim(); };
    const pick = function (n) { return n.value === "" ? null : Number(n.value); };

    /* لصقتي بزاف ديال السطور ف خانة وحدة؟ كل سطر كيمشي لخانتو (a, b, c…) */
    function spread(fields) {
        fields.forEach(function (f, i) {
            f.addEventListener("paste", function (event) {
                const raw = (event.clipboardData && event.clipboardData.getData("text")) || "";
                const lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
                if (lines.length < 2) return;
                event.preventDefault();
                lines.slice(0, fields.length - i).forEach(function (l, k) {
                    fields[i + k].value = l.replace(/^(\(?[a-hA-H][).:]|\d{1,2}[).:]|[-•–])\s+/, "");
                });
                f.dispatchEvent(new Event("input", { bubbles: true }));
            });
        });
        return fields;
    }

    function card(label) {
        const c = el("div", "g-card");
        if (label) c.appendChild(el("span", "g-label", label));
        return c;
    }
    function line(no, node) {
        const r = el("div", "ge-line");
        r.append(el("span", "g-no" + (no.length > 2 ? " is-wide" : ""), no), node);
        return r;
    }

    /* ---------- الأجزاء اللي كيتصححو بوحدهم ---------- */
    function quizForm(box, spec, d) {
        const hoeren = spec.skill === "hoeren";
        const cols = el("div", "g-cols");
        const left = el("div", "g-col");
        const right = el("div", "g-col");
        cols.append(left, right);
        box.appendChild(cols);

        let audio = null;
        if (hoeren) {
            const c = card("🎧 الصوت");
            audio = input("https://…  (رابط mp3)", d.audio);
            audio.inputMode = "url";
            c.appendChild(audio);
            left.appendChild(c);
        }

        const texts = [];
        for (let i = 0; i < spec.texts; i++) {
            const t = (d.texts || [])[i] || {};
            const tag = Array.isArray(spec.label) ? spec.label[i] : spec.label === "abc" ? ABC[i] : spec.label ? "Text " + (i + 1) : "";
            const c = card(tag ? "" : hoeren ? "النص اللي كيتقال (Transkript)" : "النص");
            const head = spec.head ? input(spec.head, t.head) : null;
            if (tag) c.appendChild(line(tag, head || el("b", "", "Transkript")));
            else if (head) c.appendChild(head);
            const body = area(spec.gaps ? "Text … [" + spec.from + "] … [" + (spec.from + spec.n - 1) + "] …" : "Text", t.body, spec.texts === 1 ? 420 : 130);
            const ar = input("ملخص بالعربية (اختياري)", t.ar, "rtl");
            c.append(body, ar);
            left.appendChild(c);
            texts.push({ tag: tag, head: head, body: body, ar: ar });
        }

        let bank = null;
        if (spec.bank) {
            const c = card(spec.bankName + " (a–" + ABC[spec.bank - 1] + ")");
            bank = [];
            for (let i = 0; i < spec.bank; i++) {
                const f = input(spec.bankName + " " + ABC[i], (d.bank || [])[i]);
                c.appendChild(line(ABC[i], f));
                bank.push(f);
            }
            spread(bank);
            right.appendChild(c);
        }
        const letters = ABC.slice(0, spec.bank || spec.texts).split("");

        let example = null;
        if (spec.example) {
            const e = d.example || {};
            const c = card("Beispiel");
            example = { text: spec.noText ? null : input("Überschrift (Beispiel)", e.text), answer: select("— الجواب ديال المثال —", letters, e.answer) };
            if (example.text) c.appendChild(example.text);
            c.appendChild(example.answer);
            right.appendChild(c);
        }

        const rows = [];
        for (let i = 0; i < spec.n; i++) {
            const q = (d.qs || [])[i] || {};
            const no = String(spec.from + i);
            const mc = spec.type === "mc" || (spec.type === "mix" && i % 2 === 1);
            const c = card();
            const row = { no: no, options: null, text: null };
            if (!spec.gaps && !spec.noText) {
                row.text = input(mc ? "Frage / Satzanfang" : "Aussage", q.text);
                c.appendChild(line(no, row.text));
            }
            if (mc) {
                row.options = spread([0, 1, 2].map(function (k) {
                    const f = input("Antwort " + ABC[k], (q.options || [])[k]);
                    c.appendChild(line(ABC[k], f));
                    return f;
                }));
            }
            row.answer = select("— الجواب الصحيح —", mc ? ["a", "b", "c"] : spec.type === "mix" ? ["Richtig", "Falsch"] : letters, q.answer);
            if (row.text) c.appendChild(row.answer); else c.appendChild(line(no, row.answer));
            row.why = input("علاش؟ (اختياري — كيبان من بعد التصحيح)", q.why);
            row.why.dir = "auto";
            c.appendChild(row.why);
            right.appendChild(c);
            rows.push(row);
        }
        if (rows[0].text) spread(rows.map(function (r) { return r.text; }));

        return function collect() {
            const bad = [];
            const out = {
                texts: texts.map(function (t) { return { head: t.head ? text(t.head) : "", body: text(t.body), ar: text(t.ar) }; }),
                qs: rows.map(function (r) {
                    return { text: r.text ? text(r.text) : "", options: r.options ? r.options.map(text) : undefined, answer: pick(r.answer), why: text(r.why) };
                })
            };
            if (audio) {
                out.audio = text(audio);
                if (out.audio && !/^https:\/\//.test(out.audio)) bad.push("رابط الصوت خاصو يبدا بـ https://");
            }
            /* ف Hören: الصوت ولا النص، واحد فيهم خاصو يكون */
            if (!(hoeren && out.audio)) {
                out.texts.forEach(function (t, i) { if (!t.body) bad.push("عمّر النص " + (texts[i].tag || "")); });
            }
            if (bank) {
                out.bank = bank.map(text);
                out.bank.forEach(function (b, i) { if (!b) bad.push(spec.bankName + ": عمّر " + ABC[i]); });
            }
            const used = {};
            const once = function (k, no) {
                if (!spec.once || k == null) return;
                if (used[k]) bad.push("الحرف " + ABC[k] + " مختار ف " + used[k] + " و " + no);
                used[k] = no;
            };
            if (example) {
                out.example = { text: example.text ? text(example.text) : "", answer: pick(example.answer) };
                if ((example.text && !out.example.text) || out.example.answer == null) bad.push("عمّر المثال (Beispiel)");
                once(out.example.answer, "المثال");
            }
            out.qs.forEach(function (q, i) {
                const no = rows[i].no;
                if (rows[i].text && !q.text) bad.push("عمّر السؤال " + no);
                if (q.options && q.options.some(function (o) { return !o; })) bad.push("عمّر a, b, c ديال " + no);
                if (q.answer == null) bad.push("ختار الجواب ديال " + no);
                once(q.answer, no);
                if (spec.gaps && !new RegExp("\\[\\s*" + no + "\\s*\\]").test(out.texts[0].body)) bad.push("الفراغ [" + no + "] ماكاينش ف النص");
            });
            return { data: out, bad: bad };
        };
    }

    function pointFields(c, list, n) {
        const f = [];
        for (let i = 0; i < n; i++) {
            f.push(input("Punkt " + (i + 1), (list || [])[i]));
            c.appendChild(line(String(i + 1), f[i]));
        }
        return spread(f);
    }

    function writeForm(box, spec, d) {
        const c = card("Aufgabe");
        const task = area("Aufgabe (Situation)", d.task, 150);
        c.appendChild(task);
        const pts = pointFields(c, d.points, 4);
        const c2 = card("كيبانو ملي يبرك عليهم الطالب (اختياري)");
        const tips = area("Redemittel / جمل كتعاون", d.tips, 110);
        const model = area("Musterantwort — النموذج", d.model, 200);
        c2.append(tips, model);
        box.append(c, c2);
        return function () {
            const out = { task: text(task), points: pts.map(text), tips: text(tips), model: text(model) };
            const bad = [];
            if (!out.task) bad.push("عمّر Aufgabe");
            if (out.points.some(function (p) { return !p; })) bad.push("عمّر النقط الأربعة");
            return { data: out, bad: bad };
        };
    }

    function speakForm(box, spec, d) {
        const cols = el("div", "g-cols");
        box.appendChild(cols);
        const topics = [];
        for (let i = 0; i < spec.topics; i++) {
            const t = (d.topics || [])[i] || {};
            const c = card(spec.topics > 1 ? "Thema " + (i + 1) : "Thema");
            const title = input("Thema / Frage", t.title);
            c.appendChild(title);
            topics.push({ title: title, points: pointFields(c, t.points, 4) });
            cols.appendChild(c);
        }
        const c2 = card("كيبانو ملي يبرك عليهم الطالب (اختياري)");
        const tips = area("Redemittel / جمل كتعاون", d.tips, 110);
        const model = area("Beispiel — النموذج", d.model, 160);
        c2.append(tips, model);
        box.appendChild(c2);
        return function () {
            const out = { topics: topics.map(function (t) { return { title: text(t.title), points: t.points.map(text) }; }), tips: text(tips), model: text(model) };
            const bad = [];
            out.topics.forEach(function (t, i) {
                if (!t.title) bad.push("عمّر Thema " + (i + 1));
                if (!t.points.some(Boolean)) bad.push("زيد على الأقل نقطة وحدة ف Thema " + (i + 1));
            });
            return { data: out, bad: bad };
        };
    }

    function open(opts) {
        const spec = opts.spec;
        const item = opts.item;
        const KEY = "goethe-edit-" + (item ? item.id + "-" + item.rev : "new-" + opts.part);
        let kept = null;
        try { kept = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { /* */ }

        const bg = el("div", "ge-bg");
        bg.setAttribute("role", "dialog");
        bg.setAttribute("aria-modal", "true");
        const box = el("div", "ge-box");
        bg.appendChild(box);

        const top = el("div", "ge-top");
        const skill = spec.skill === "hoeren" ? "Hören" : spec.skill.charAt(0).toUpperCase() + spec.skill.slice(1);
        const x = el("button", "g-btn", "✕");
        x.type = "button";
        x.setAttribute("aria-label", "سد");
        top.append(el("b", "", (item ? "عدل" : "موضوع جديد") + " — Goethe B2 " + skill + " " + spec.name), x);
        box.appendChild(top);
        if (item && item.live) box.appendChild(el("p", "g-note", "هاد الموضوع منشور. الطلبة غادي يبقاو يشوفو النسخة القديمة حتى تبرك على «نشر»."));

        const body = el("div", "ge-body");
        const foot = el("div", "ge-foot");
        const draft = el("button", "g-btn", "💾 حفظ كمسودة (مخبي)");
        const pub = el("button", "g-btn is-main", "🌍 حفظ ونشر للطلبة");
        draft.type = pub.type = "button";
        const msg = el("p", "ge-msg");
        msg.setAttribute("role", "status");
        foot.append(draft, pub, msg);
        box.append(body, foot);

        let title, ar, free, collect, dirty = false;
        function build(v) {
            body.textContent = "";
            const names = el("div", "ge-names");
            title = input("اسم الموضوع (Titel)", v.title);
            ar = input("الاسم بالعربية (اختياري)", v.ar, "rtl");
            free = select("Premium 🔒", ["مجاني لگاع الناس"], v.locked === false ? 0 : null);
            names.append(title, ar, free);
            body.appendChild(names);
            const d = v.data || {};
            collect = (spec.type === "write" ? writeForm : spec.type === "speak" ? speakForm : quizForm)(body, spec, d);
        }
        const server = { title: item ? item.title : "", ar: item ? item.ar : "", locked: item ? item.locked : true, data: opts.data || {} };
        const snapshot = function () {
            const c = collect();
            return { title: text(title), ar: text(ar), locked: free.value === "", data: c.data, bad: c.bad };
        };
        const forget = function () { try { localStorage.removeItem(KEY); } catch (e) { /* */ } };

        build(kept || server);
        dirty = !!kept;
        if (kept) {
            const note = el("p", "g-note", "رجعنا الكتابة اللي ما كنتيش حفظتي. ");
            const drop = el("button", "g-btn", item ? "رجع لآخر حفظ" : "بدا من جديد");
            drop.type = "button";
            drop.addEventListener("click", function () { forget(); dirty = false; build(server); note.remove(); });
            note.appendChild(drop);
            box.insertBefore(note, body);
        }

        let keepTimer = 0;
        const keep = function () {
            clearTimeout(keepTimer);
            keepTimer = 0;
            const s = snapshot();
            delete s.bad;
            try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* */ }
        };
        const touched = function () { dirty = true; clearTimeout(keepTimer); keepTimer = setTimeout(keep, 400); };
        body.addEventListener("input", touched);
        body.addEventListener("change", touched);

        const warn = function (event) { if (dirty) { if (keepTimer) keep(); event.preventDefault(); } };
        window.addEventListener("beforeunload", warn);
        const before = document.activeElement;
        document.body.appendChild(bg);
        document.documentElement.style.overflow = "hidden";
        title.focus();

        function close() {
            window.removeEventListener("beforeunload", warn);
            bg.remove();
            document.documentElement.style.overflow = "";
            if (before && before.isConnected) before.focus();
        }
        /* السدان ما كيضيع والو: الكتابة كتبقى وكترجع ملي يتعاود يتحل */
        x.addEventListener("click", function () {
            if (draft.disabled) return;
            if (keepTimer) keep();
            close();
        });

        function say(t, bad) { msg.textContent = t; msg.className = "ge-msg" + (bad ? " is-bad" : ""); }

        async function save(publish) {
            const s = snapshot();
            if (!s.title) { title.focus(); return say("كتب اسم الموضوع.", true); }
            if (publish && s.bad.length) {
                return say("باش يتنشر خاص (" + s.bad.length + "): " + s.bad.slice(0, 4).join(" · ") + (s.bad.length > 4 ? " …" : ""), true);
            }
            if (publish && !window.confirm("«" + s.title + "» غادي يبان لگاع الطلبة. نشرو؟")) return;
            draft.disabled = pub.disabled = true;
            body.inert = true;
            say("كنحفظو…");
            try {
                const id = await opts.save({
                    id: item ? item.id : "", part: opts.part, title: s.title, ar: s.ar, locked: s.locked, ready: !s.bad.length, data: s.data
                }, publish, function () { say("كنتسناو Cloudflare يتزامن… (حتى لدقيقة، ما تسدش)"); });
                clearTimeout(keepTimer);
                forget();
                dirty = false;
                close();
                opts.saved(id, publish);
            } catch (err) {
                draft.disabled = pub.disabled = false;
                body.inert = false;
                say("ما تحفظش: " + opts.explain(err) + " (الكتابة ديالك باقا هنا)", true);
            }
        }
        draft.addEventListener("click", function () { save(false); });
        pub.addEventListener("click", function () { save(true); });
    }

    window.__goetheEditor = { open: open };
})();
