// ========================================
// Allmer Network — contact graph
// Contacts link to the studios (or skills / locations) they belong to.
// ========================================
(() => {
    'use strict';

    // ---------- Constants ----------
    // Studio names and colors match the Simon Allmer Catalog
    const STUDIOS = [
        { id: 'comics', name: 'Allmer Comics', color: '#ef4444' },
        { id: 'films', name: 'Allmer Films', color: '#3b82f6' },
        { id: 'music', name: 'Allmer Music', color: '#fbbf24' },
        { id: 'games', name: 'Allmer Games', color: '#10b981' },
        { id: 'journals', name: 'Allmer Journals', color: '#8b4513' }
    ];
    const STUDIO_BY_ID = Object.fromEntries(STUDIOS.map(s => [s.id, s]));

    const SOCIALS = [
        { key: 'instagram', label: 'Instagram', url: h => `https://instagram.com/${h}` },
        { key: 'linkedin', label: 'LinkedIn', url: h => `https://www.linkedin.com/in/${h}` },
        { key: 'imdb', label: 'IMDb', url: null },
        { key: 'vimeo', label: 'Vimeo', url: h => `https://vimeo.com/${h}` },
        { key: 'youtube', label: 'YouTube', url: h => `https://www.youtube.com/@${h}` },
        { key: 'tiktok', label: 'TikTok', url: h => `https://www.tiktok.com/@${h}` },
        { key: 'other', label: 'Other link', url: null }
    ];

    const NEUTRAL = '#9ca3af';
    const LS_KEY = 'allmerNetwork.localChanges.v1';
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const MODE_FIELD = { skills: 'skills', locations: 'locations' };
    // share.html sets this: no ratings, no notes, read-only, ignores this browser's local edits
    const PUBLIC = !!window.NETWORK_PUBLIC;

    // ---------- Helpers ----------
    const $ = sel => document.querySelector(sel);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const initials = name => name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const splitList = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
    const toUrl = s => {
        s = String(s || '').trim();
        if (!s) return '';
        return /^https?:\/\//i.test(s) ? s : 'https://' + s;
    };
    const displayUrl = s => String(s || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
    const telHref = p => 'tel:' + p.replace(/[^\d+]/g, '');
    const waHref = p => 'https://wa.me/' + p.replace(/\D/g, '');
    const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'contact';
    const el = (tag, attrs = {}) => {
        const n = document.createElementNS(SVG_NS, tag);
        for (const k in attrs) n.setAttribute(k, attrs[k]);
        return n;
    };

    function socialHref(key, val) {
        val = String(val || '').trim();
        if (/^https?:\/\//i.test(val) || /^[\w.-]+\.[a-z]{2,}\//i.test(val)) return toUrl(val);
        const def = SOCIALS.find(s => s.key === key);
        const handle = val.replace(/^@/, '');
        return def && def.url ? def.url(handle) : toUrl(val);
    }

    function contactColors(c) {
        const cols = c.studios.map(id => STUDIO_BY_ID[id] && STUDIO_BY_ID[id].color).filter(Boolean);
        return cols.length ? cols : [NEUTRAL];
    }

    function normalize(c) {
        const list = v => Array.isArray(v) ? v.map(x => String(x).trim()).filter(Boolean) : splitList(v);
        return {
            id: c.id,
            name: String(c.name || 'Unnamed').trim(),
            studios: Array.isArray(c.studios) ? c.studios.filter(id => STUDIO_BY_ID[id]) : [],
            skills: list(c.skills),
            locations: list(c.locations),
            phone: c.phone || '',
            email: c.email || '',
            website: c.website || '',
            socials: c.socials && typeof c.socials === 'object' ? c.socials : {},
            rating: PUBLIC ? null : normRating(c.rating),
            review: PUBLIC ? '' : c.review || '',
            notes: PUBLIC ? '' : c.notes || ''
        };
    }

    // ---------- Ratings ----------
    // 1–5 stars for professionalism and artistic vision; null = not rated yet
    function normRating(v) {
        const n = Math.round(Number(v));
        return v !== null && v !== '' && n >= 1 && n <= 5 ? n : null;
    }
    const starText = r => '★'.repeat(r) + '☆'.repeat(5 - r);
    const starsHtml = (r, cls = '') => r
        ? `<span class="stars ${cls}" title="${r} of 5 stars" aria-label="${r} of 5 stars">${starText(r)}</span>`
        : '';

    // ---------- Projects ----------
    // projects.js lists productions and who fills each role (see that file)
    const str = v => String(v ?? '').trim();
    function normalizeProject(p) {
        const s = p.shoot && typeof p.shoot === 'object' ? p.shoot : {};
        return {
            id: str(p.id) || slug(p.title),
            title: str(p.title) || 'Untitled',
            studio: STUDIO_BY_ID[p.studio] ? p.studio : null,
            format: str(p.format),
            brand: str(p.brand),
            link: str(p.link),
            shoot: { from: str(s.from), to: str(s.to), backup: str(s.backup), note: str(s.note) },
            steps: (Array.isArray(p.steps) ? p.steps : []).map(t => ({
                task: str(t.task), contact: str(t.contact), name: str(t.name), done: !!t.done
            })).filter(t => t.task),
            credits: (Array.isArray(p.credits) ? p.credits : []).map(r => ({
                role: str(r.role), character: str(r.character), note: str(r.note),
                contact: str(r.contact), name: str(r.name)
            })),
            notes: PUBLIC ? '' : str(p.notes)
        };
    }
    let projects = [];
    const projectColor = p => p.studio ? STUDIO_BY_ID[p.studio].color : NEUTRAL;
    const roleLabel = r => r.role + (r.character ? ` (${r.character})` : '');
    const creditsOf = id => projects.flatMap(p => p.credits.filter(r => r.contact === id).map(r => ({ p, r })));
    const stepsOf = id => projects.flatMap(p => p.steps.filter(t => t.contact === id && !t.done).map(t => ({ p, t })));

    // Shoot dates: "2027-02-01" (a day) or "2027-01" (a month)
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    function parseDate(s) {
        const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(str(s));
        return m ? { y: +m[1], m: +m[2] - 1, d: m[3] ? +m[3] : null } : null;
    }
    function fmtDate(s, withYear = true) {
        const d = parseDate(s);
        if (!d) return str(s);
        if (d.d == null) return MONTHS_LONG[d.m] + (withYear ? ' ' + d.y : '');
        return `${d.d} ${MONTHS[d.m]}` + (withYear ? ' ' + d.y : '');
    }
    function fmtShoot(sh, short = false) {
        const a = parseDate(sh.from), b = parseDate(sh.to);
        let out = '';
        if (a && b && a.d != null && b.d != null && a.y === b.y && a.m === b.m) out = `${a.d}–${b.d} ${MONTHS[a.m]} ${a.y}`;
        else if (a && b) out = `${fmtDate(sh.from, a.y !== b.y)} – ${fmtDate(sh.to)}`;
        else if (sh.from) out = fmtDate(sh.from);
        if (short) return a ? (a.d == null ? `${MONTHS[a.m]} ${a.y}` : out) : '';
        if (sh.backup) out += `${out ? ', ' : ''}backup ${fmtDate(sh.backup, !a || parseDate(sh.backup)?.y !== a.y)}`;
        return out;
    }
    const shootKey = p => p.shoot.from || '9999';

    function wrapWords(text, max) {
        const lines = [];
        text.split(/\s+/).forEach(w => {
            const last = lines[lines.length - 1];
            if (last && (last + ' ' + w).length <= max) lines[lines.length - 1] = last + ' ' + w;
            else lines.push(w);
        });
        return lines.slice(0, 3);
    }

    // ---------- Storage ----------
    // contacts.js is the base list. Edits made in the app are layered on top
    // (kept in this browser) until exported back into contacts.js.
    const baseContacts = (window.CONTACTS || []).map(normalize);
    const baseById = new Map(baseContacts.map(c => [c.id, c]));
    // projects.js works the same way, in its own layer
    const baseProjects = (window.PROJECTS || []).map(normalizeProject);
    const baseProjectById = new Map(baseProjects.map(p => [p.id, p]));
    let local = loadLocal();

    function loadLocal() {
        const empty = () => ({ upserts: {}, deleted: [] });
        if (PUBLIC) return { ...empty(), projects: empty() };
        let v = null;
        try { v = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { /* storage unavailable */ }
        if (!v || !v.upserts || !Array.isArray(v.deleted)) v = empty();
        if (!v.projects || !v.projects.upserts || !Array.isArray(v.projects.deleted)) v.projects = empty();
        return v;
    }

    function saveLocal() {
        if (PUBLIC) return;
        try { localStorage.setItem(LS_KEY, JSON.stringify(local)); } catch (e) { /* storage unavailable */ }
        updateLocalBar();
    }

    // Drop local changes that contacts.js / projects.js already contain (after an export + replace)
    function pruneLayer(layer, baseMap, norm) {
        for (const id of Object.keys(layer.upserts)) {
            const base = baseMap.get(id);
            if (base && JSON.stringify(base) === JSON.stringify(norm(layer.upserts[id]))) delete layer.upserts[id];
        }
        layer.deleted = layer.deleted.filter(id => baseMap.has(id));
    }
    function pruneLocal() {
        pruneLayer(local, baseById, normalize);
        pruneLayer(local.projects, baseProjectById, normalizeProject);
        saveLocal();
    }

    function merged(base, baseMap, layer, norm) {
        const deleted = new Set(layer.deleted);
        const out = [];
        base.forEach(x => {
            if (deleted.has(x.id)) return;
            out.push(layer.upserts[x.id] ? norm(layer.upserts[x.id]) : x);
        });
        Object.values(layer.upserts).forEach(x => {
            if (!baseMap.has(x.id) && !deleted.has(x.id)) out.push(norm(x));
        });
        return out;
    }

    const getContacts = () => merged(baseContacts, baseById, local, normalize).sort((a, b) => a.name.localeCompare(b.name));
    const getProjects = () => merged(baseProjects, baseProjectById, local.projects, normalizeProject)
        .sort((a, b) => shootKey(a).localeCompare(shootKey(b)) || a.title.localeCompare(b.title));

    const contactChangeCount = () => Object.keys(local.upserts).length + local.deleted.length;
    const projectChangeCount = () => Object.keys(local.projects.upserts).length + local.projects.deleted.length;
    const localChangeCount = () => contactChangeCount() + projectChangeCount();

    // ---------- State ----------
    const state = {
        mode: 'studios',
        search: '',
        hiddenStudios: new Set(),
        minRating: 0, // 0 = show all; otherwise hide rated contacts below this (unrated stay)
        showUnprojected: false, // Projects view: show contacts who are in no project
        selected: null, // { type: 'contact' | 'hub', id }
        hover: null
    };

    let contacts = [];
    let hubs = [];
    let nodes = [];
    let links = [];
    const nodeById = new Map();
    const posMemory = new Map();
    const view = { x: 0, y: 0, k: 1 };
    let viewTarget = null;
    let alpha = 1;
    let autoFit = true;

    const svg = $('#graph');
    const viewport = $('#viewport');
    const linksLayer = $('#links');
    const nodesLayer = $('#nodes');

    // ---------- Graph model ----------
    function buildHubs() {
        if (state.mode === 'studios') {
            const hs = STUDIOS.map(s => ({
                key: 'studios:' + s.id, label: s.name, color: s.color, studio: s.id,
                members: contacts.filter(c => c.studios.includes(s.id))
            }));
            const none = contacts.filter(c => !c.studios.length);
            if (none.length) hs.push({ key: 'studios:none', label: 'No studio', color: NEUTRAL, members: none, unassigned: true });
            return hs;
        }
        if (state.mode === 'projects') {
            const hs = projects.map(p => {
                const ids = new Set(p.credits.map(r => r.contact).filter(Boolean));
                return {
                    key: 'projects:' + p.id, label: p.title, color: projectColor(p), project: p,
                    members: contacts.filter(c => ids.has(c.id))
                };
            });
            const inAny = new Set(projects.flatMap(p => p.credits.map(r => r.contact)).filter(Boolean));
            const none = contacts.filter(c => !inAny.has(c.id));
            if (none.length && state.showUnprojected) hs.push({ key: 'projects:none', label: 'Not in a project', color: NEUTRAL, members: none, unassigned: true });
            return hs;
        }
        const field = MODE_FIELD[state.mode];
        const map = new Map();
        const none = [];
        contacts.forEach(c => {
            if (!c[field].length) { none.push(c); return; }
            const seen = new Set();
            c[field].forEach(v => {
                const k = fold(v);
                if (seen.has(k)) return;
                seen.add(k);
                if (!map.has(k)) map.set(k, { key: state.mode + ':' + k, label: v, color: '#ffffff', members: [] });
                map.get(k).members.push(c);
            });
        });
        const hs = [...map.values()].sort((a, b) => b.members.length - a.members.length || a.label.localeCompare(b.label));
        if (none.length) {
            hs.push({
                key: state.mode + ':none', label: state.mode === 'skills' ? 'No skills listed' : 'No location',
                color: NEUTRAL, members: none, unassigned: true
            });
        }
        return hs;
    }

    const hubRadius = h => h.project ? 46 : state.mode === 'studios' ? 40 : 14 + 4 * Math.sqrt(h.members.length);
    const ringRadius = n => state.mode === 'studios' || state.mode === 'projects' ? 270 : Math.max(200, n * 20);

    // Placement for a new (non-hub) node: near the average of its hubs
    function place(n, myHubs) {
        const prev = posMemory.get(n.id);
        if (prev) { n.x = prev.x; n.y = prev.y; return; }
        const cx = myHubs.reduce((s, h) => s + h.tx, 0) / (myHubs.length || 1);
        const cy = myHubs.reduce((s, h) => s + h.ty, 0) / (myHubs.length || 1);
        n.x = cx * 0.8 + (Math.random() - 0.5) * 80;
        n.y = cy * 0.8 + (Math.random() - 0.5) * 80;
    }

    function rebuild() {
        contacts = getContacts();
        projects = getProjects();
        hubs = buildHubs();
        nodes = [];
        links = [];
        nodeById.clear();

        const R = ringRadius(hubs.length);
        hubs.forEach((h, i) => {
            const a = (i / hubs.length) * Math.PI * 2 - Math.PI / 2;
            const n = { id: h.key, type: 'hub', hub: h, tx: Math.cos(a) * R, ty: Math.sin(a) * R, vx: 0, vy: 0, r: hubRadius(h) };
            const prev = posMemory.get(n.id);
            n.x = prev ? prev.x : n.tx * 0.2;
            n.y = prev ? prev.y : n.ty * 0.2;
            nodes.push(n);
            nodeById.set(n.id, n);
        });

        contacts.forEach(c => {
            const id = 'contact:' + c.id;
            const myHubs = nodes.filter(n => n.type === 'hub' && n.hub.members.includes(c));
            if (state.mode === 'projects' && !myHubs.length) return; // hidden until shown from the legend
            const n = { id, type: 'contact', contact: c, hubs: myHubs, vx: 0, vy: 0, r: 20 };
            place(n, myHubs);
            nodes.push(n);
            nodeById.set(id, n);
            myHubs.forEach(h => links.push({ s: n, t: h, color: state.mode === 'studios' || h.hub.project ? h.hub.color : contactColors(c)[0] }));
        });

        // Projects view: roles not filled by a contact (open, or someone outside the network)
        if (state.mode === 'projects') {
            const ids = new Set(contacts.map(c => c.id));
            hubs.filter(h => h.project).forEach(h => {
                const hn = nodeById.get(h.key);
                h.project.credits.forEach((r, i) => {
                    if (r.contact && ids.has(r.contact)) return;
                    const n = { id: `role:${h.project.id}:${i}`, type: 'role', credit: r, project: h.project, hubs: [hn], vx: 0, vy: 0, r: 17 };
                    place(n, [hn]);
                    nodes.push(n);
                    nodeById.set(n.id, n);
                    links.push({ s: n, t: hn, color: r.name ? NEUTRAL : h.color, dashed: !r.name });
                });
            });
        }

        if (state.selected && !nodeById.has(state.selected.id) && !selectedContact()) state.selected = null;
        alpha = 1;
        renderGraph();
        renderLegend();
        renderPanel();
        applyClasses();
    }

    // ---------- Simulation ----------
    function tick() {
        if (alpha < 0.004) return false;
        const n = nodes.length;

        // Repulsion + collision
        for (let i = 0; i < n; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < n; j++) {
                const b = nodes[j];
                if (a.type === 'hub' && b.type === 'hub') continue;
                let dx = b.x - a.x, dy = b.y - a.y;
                let d2 = dx * dx + dy * dy;
                if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = dx * dx + dy * dy; }
                const d = Math.sqrt(d2);
                const f = (2600 / d2) * alpha;
                const ux = dx / d, uy = dy / d;
                a.vx -= ux * f; a.vy -= uy * f;
                b.vx += ux * f; b.vy += uy * f;

                const minD = a.r + b.r + (a.type !== 'hub' && b.type !== 'hub' ? 46 : 26);
                if (d < minD) {
                    const push = (minD - d) * 0.25;
                    if (a.type !== 'hub' && !a.fixed) { a.x -= ux * push; a.y -= uy * push; }
                    if (b.type !== 'hub' && !b.fixed) { b.x += ux * push; b.y += uy * push; }
                }
            }
        }

        // Springs between contacts and their hubs
        links.forEach(l => {
            const dx = l.t.x - l.s.x, dy = l.t.y - l.s.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            const L = l.t.r + (l.t.hub && l.t.hub.project ? 100 : 75);
            const f = (d - L) * 0.05 * alpha;
            l.s.vx += (dx / d) * f;
            l.s.vy += (dy / d) * f;
        });

        nodes.forEach(nd => {
            if (nd.type === 'hub') {
                if (!nd.fixed) {
                    nd.x += (nd.tx - nd.x) * 0.12;
                    nd.y += (nd.ty - nd.y) * 0.12;
                }
            } else if (!nd.fixed) {
                if (!nd.hubs.length) { nd.vx -= nd.x * 0.004 * alpha; nd.vy -= nd.y * 0.004 * alpha; }
                nd.vx *= 0.6; nd.vy *= 0.6;
                nd.x += nd.vx; nd.y += nd.vy;
            }
            nd.vx = nd.fixed ? 0 : nd.vx;
            nd.vy = nd.fixed ? 0 : nd.vy;
            posMemory.set(nd.id, { x: nd.x, y: nd.y });
        });

        alpha *= 0.985;
        if (autoFit && alpha < 0.05) { autoFit = false; fit(true); }
        return true;
    }

    // ---------- Rendering ----------
    function arcPath(r, a0, a1) {
        const large = a1 - a0 > Math.PI ? 1 : 0;
        return `M ${r * Math.cos(a0)} ${r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)}`;
    }

    function renderGraph() {
        linksLayer.textContent = '';
        nodesLayer.textContent = '';

        links.forEach(l => {
            l.el = el('line', { class: 'link', stroke: l.color });
            if (l.dashed) l.el.setAttribute('stroke-dasharray', '4 4');
            linksLayer.appendChild(l.el);
        });

        // Hubs first so contacts draw on top
        nodes.filter(n => n.type === 'hub').forEach(n => {
            const g = el('g', { class: 'node hub', 'data-id': n.id, tabindex: 0 });
            const h = n.hub;
            if (h.project) {
                // Project: dark disc with a ring and title in the medium's color
                g.appendChild(el('circle', { r: n.r, fill: '#15151d', stroke: h.color, 'stroke-width': 3, filter: 'url(#glow)' }));
                const lines = wrapWords(h.label, 12);
                const fmt = el('text', { class: 'hub-label', 'text-anchor': 'middle', y: -4 - (lines.length - 1) * 7, 'font-size': 8, opacity: 0.65 });
                fmt.textContent = h.project.format || 'Project';
                g.appendChild(fmt);
                lines.forEach((line, i) => {
                    const t = el('text', { class: 'hub-label project-title', 'text-anchor': 'middle', y: 12 + (i - (lines.length - 1) / 2) * 14, 'font-size': 13, style: `fill:${h.color}` });
                    t.textContent = line;
                    g.appendChild(t);
                });
                const when = fmtShoot(h.project.shoot, true);
                if (when) {
                    const d = el('text', { class: 'hub-label project-date', 'text-anchor': 'middle', y: n.r + 18 });
                    d.textContent = when;
                    g.appendChild(d);
                }
            } else if (state.mode === 'studios' && !h.unassigned) {
                g.appendChild(el('circle', { r: n.r, fill: h.color, filter: 'url(#glow)', opacity: 0.92 }));
                const [first, ...rest] = h.label.split(' ');
                const t1 = el('text', { class: 'hub-label', 'text-anchor': 'middle', y: -4, 'font-size': 9, opacity: 0.8 });
                t1.textContent = first;
                const t2 = el('text', { class: 'hub-label', 'text-anchor': 'middle', y: 11, 'font-size': 13 });
                t2.textContent = rest.join(' ');
                g.append(t1, t2);
            } else {
                g.appendChild(el('circle', {
                    r: n.r,
                    fill: h.unassigned ? 'rgba(156,163,175,0.12)' : 'rgba(255,255,255,0.14)',
                    stroke: h.unassigned ? NEUTRAL : 'rgba(255,255,255,0.7)',
                    'stroke-width': 1.5,
                    'stroke-dasharray': h.unassigned ? '4 4' : 'none',
                    filter: h.unassigned ? 'none' : 'url(#glow)'
                }));
                const count = el('text', { class: 'hub-label', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12 });
                count.textContent = h.members.length;
                const label = el('text', { class: 'hub-label', 'text-anchor': 'middle', y: n.r + 16 });
                label.textContent = h.label;
                g.append(count, label);
            }
            const title = el('title');
            title.textContent = `${h.label} — ${h.members.length} contact${h.members.length === 1 ? '' : 's'}`;
            g.appendChild(title);
            n.el = g;
            nodesLayer.appendChild(g);
        });

        nodes.filter(n => n.type === 'contact').forEach(n => {
            const c = n.contact;
            const g = el('g', { class: 'node contact', 'data-id': n.id, tabindex: 0 });
            const colors = contactColors(c);
            const ringR = 19;
            if (colors.length === 1) {
                g.appendChild(el('circle', { r: ringR, fill: 'none', stroke: colors[0], 'stroke-width': 3.5 }));
            } else {
                const seg = (Math.PI * 2) / colors.length;
                const gap = 0.12;
                colors.forEach((col, i) => {
                    const a0 = -Math.PI / 2 + i * seg + gap / 2;
                    g.appendChild(el('path', { d: arcPath(ringR, a0, a0 + seg - gap), fill: 'none', stroke: col, 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
                });
            }
            g.appendChild(el('circle', { class: 'contact-core', r: 15.5, fill: '#15151d' }));
            const ini = el('text', { class: 'contact-initials', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
            ini.textContent = initials(c.name);
            const name = el('text', { class: 'contact-name', 'text-anchor': 'middle', y: 37 });
            name.textContent = c.name;
            g.append(ini, name);
            if (c.rating) {
                const st = el('text', { class: 'contact-stars', 'text-anchor': 'middle', y: -27 });
                st.textContent = starText(c.rating);
                g.appendChild(st);
            }
            const sub = c.skills.slice(0, 2).join(' · ');
            if (sub) {
                const s = el('text', { class: 'contact-sub', 'text-anchor': 'middle', y: 51 });
                s.textContent = sub.length > 34 ? sub.slice(0, 33) + '…' : sub;
                g.appendChild(s);
            }
            n.el = g;
            nodesLayer.appendChild(g);
        });

        nodes.filter(n => n.type === 'role').forEach(n => {
            const r = n.credit;
            const open = !r.name;
            // Open role: dashed "?"; someone outside the network: grey (temporary colleague)
            const g = el('g', { class: 'node role ' + (open ? 'open' : 'guest'), 'data-id': n.id, tabindex: 0 });
            g.appendChild(el('circle', {
                r: n.r, fill: '#15151d',
                stroke: NEUTRAL, 'stroke-width': open ? 1.5 : 2.5, 'stroke-opacity': open ? 1 : 0.7,
                'stroke-dasharray': open ? '3 3' : 'none'
            }));
            const ini = el('text', { class: 'contact-initials', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
            ini.textContent = open ? '?' : initials(r.name);
            const name = el('text', { class: 'contact-name ' + (open ? 'open-role' : 'guest-name'), 'text-anchor': 'middle', y: 34 });
            name.textContent = open ? 'Open' : r.name;
            const sub = el('text', { class: 'contact-sub', 'text-anchor': 'middle', y: 48 });
            sub.textContent = roleLabel(r);
            const title = el('title');
            title.textContent = `${n.project.title}: ${roleLabel(r)} — ${open ? 'open role' : r.name}`;
            g.append(ini, name, sub, title);
            n.el = g;
            nodesLayer.appendChild(g);
        });

        updatePositions();
    }

    function updatePositions() {
        links.forEach(l => {
            l.el.setAttribute('x1', l.s.x);
            l.el.setAttribute('y1', l.s.y);
            l.el.setAttribute('x2', l.t.x);
            l.el.setAttribute('y2', l.t.y);
        });
        nodes.forEach(n => n.el.setAttribute('transform', `translate(${n.x},${n.y})`));
    }

    function applyView() {
        viewport.setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
    }

    // ---------- Filtering & highlight ----------
    function matchesSearch(c) {
        if (!state.search) return true;
        const hay = fold([
            c.name, c.skills.join(' '), c.locations.join(' '), c.email, c.phone, c.website, c.notes, c.review,
            c.studios.map(id => STUDIO_BY_ID[id].name).join(' '), Object.values(c.socials).join(' '),
            creditsOf(c.id).map(({ p, r }) => `${p.title} ${p.brand} ${roleLabel(r)}`).join(' ')
        ].join(' '));
        return fold(state.search).split(/\s+/).every(term => hay.includes(term));
    }

    // Placeholder roles in the Projects view (open or filled by someone outside the network)
    function roleVisible(n) {
        if (n.project.studio && state.hiddenStudios.has(n.project.studio)) return false;
        if (!state.search) return true;
        const hay = fold([n.credit.name, roleLabel(n.credit), n.credit.note, n.project.title, n.project.brand, n.credit.name ? '' : 'open'].join(' '));
        return fold(state.search).split(/\s+/).every(term => hay.includes(term));
    }

    function passesStudioFilter(c) {
        if (!state.hiddenStudios.size) return true;
        if (!c.studios.length) return !state.hiddenStudios.has('none');
        return c.studios.some(id => !state.hiddenStudios.has(id));
    }

    // Unrated contacts always pass; rated ones must meet the minimum
    const passesRatingFilter = c => !state.minRating || !c.rating || c.rating >= state.minRating;

    const isVisible = c => matchesSearch(c) && passesStudioFilter(c) && passesRatingFilter(c);
    const filtering = () => !!state.search || state.hiddenStudios.size > 0 || state.minRating > 0;

    function neighbours(id) {
        const set = new Set([id]);
        links.forEach(l => {
            if (l.s.id === id) set.add(l.t.id);
            if (l.t.id === id) set.add(l.s.id);
        });
        return set;
    }

    function applyClasses() {
        const focusId = state.hover || (state.selected && state.selected.id);
        const related = focusId && nodeById.has(focusId) ? neighbours(focusId) : null;
        const visible = new Set(nodes.filter(n => n.type === 'contact' && isVisible(n.contact)).map(n => n.id));

        const visibleRoles = new Set(nodes.filter(n => n.type === 'role' && roleVisible(n)).map(n => n.id));

        nodes.forEach(n => {
            let dim;
            if (n.type === 'contact') {
                dim = !visible.has(n.id) || (related && !related.has(n.id));
            } else if (n.type === 'role') {
                dim = !visibleRoles.has(n.id) || (related && !related.has(n.id));
            } else {
                const hasVisible = n.hub.members.some(c => visible.has('contact:' + c.id)) ||
                    (n.hub.project && nodes.some(m => m.type === 'role' && m.project === n.hub.project && visibleRoles.has(m.id)));
                dim = (filtering() && !hasVisible) || (related && !related.has(n.id));
            }
            n.el.classList.toggle('dim', !!dim);
            n.el.classList.toggle('selected', !!state.selected && state.selected.id === n.id);
        });

        links.forEach(l => {
            const dim = l.s.el.classList.contains('dim') || l.t.el.classList.contains('dim');
            l.el.classList.toggle('dim', dim);
            l.el.classList.toggle('hl', !!focusId && !dim && (l.s.id === focusId || l.t.id === focusId));
        });
    }

    // ---------- Legend ----------
    function renderLegend() {
        const counts = STUDIOS.map(s => ({ ...s, count: contacts.filter(c => c.studios.includes(s.id)).length }));
        const none = contacts.filter(c => !c.studios.length).length;
        let html = '<div class="legend-title">Studios</div>';
        counts.forEach(s => {
            html += `<button class="legend-item ${state.hiddenStudios.has(s.id) ? 'off' : ''}" data-studio="${s.id}" title="Show / hide ${esc(s.name)}">
                <span class="dot" style="background:${s.color}"></span>${esc(s.name)}<span class="count">${s.count}</span></button>`;
        });
        if (none) {
            html += `<button class="legend-item ${state.hiddenStudios.has('none') ? 'off' : ''}" data-studio="none">
                <span class="dot" style="background:${NEUTRAL}"></span>No studio<span class="count">${none}</span></button>`;
        }
        if (state.mode === 'projects') {
            const inAny = new Set(projects.flatMap(p => p.credits.map(r => r.contact)).filter(Boolean));
            const n = contacts.filter(c => !inAny.has(c.id)).length;
            html += `<div class="legend-title legend-gap">Projects view</div>
                <button class="legend-item ${state.showUnprojected ? '' : 'off'}" data-toggle="unprojected" title="${state.showUnprojected ? 'Hide' : 'Show'} contacts who are not in a project">
                    <span class="dot dashed"></span>Not in a project<span class="count">${n}</span></button>`;
        }
        const m = state.minRating;
        if (!PUBLIC) html += `<div class="legend-title legend-gap">Minimum rating</div>
            <div class="star-filter" role="group" aria-label="Minimum rating">
                ${[1, 2, 3, 4, 5].map(n => `<button class="star-btn ${n <= m ? 'on' : ''}" data-min="${n}" title="${n === m ? 'Show all ratings' : `Hide contacts rated below ${n} star${n === 1 ? '' : 's'}`}">★</button>`).join('')}
                <span class="star-filter-label">${m ? `${m}+` : 'All'}</span>
            </div>
            ${m ? '<div class="legend-hint">Unrated contacts stay visible</div>' : ''}`;
        $('#legend').innerHTML = html;
    }

    $('#legend').addEventListener('click', e => {
        if (e.target.closest('[data-toggle="unprojected"]')) {
            state.showUnprojected = !state.showUnprojected;
            autoFit = true;
            rebuild();
            return;
        }
        const sb = e.target.closest('[data-min]');
        if (sb) {
            const n = Number(sb.dataset.min);
            state.minRating = state.minRating === n ? 0 : n;
            renderLegend();
            renderPanel();
            applyClasses();
            return;
        }
        const b = e.target.closest('[data-studio]');
        if (!b) return;
        const id = b.dataset.studio;
        state.hiddenStudios.has(id) ? state.hiddenStudios.delete(id) : state.hiddenStudios.add(id);
        renderLegend();
        renderPanel();
        applyClasses();
    });

    // ---------- Side panel ----------
    function avatarStyle(c) {
        const cols = contactColors(c);
        if (cols.length === 1) return `background:${cols[0]}`;
        const step = 100 / cols.length;
        return `background:conic-gradient(${cols.map((col, i) => `${col} ${i * step}% ${(i + 1) * step}%`).join(',')})`;
    }

    function dirItem(c) {
        const sub = [c.skills.join(', '), c.locations.join(', ')].filter(Boolean).join(' — ');
        return `<button class="dir-item" data-action="select-contact" data-id="${esc(c.id)}">
            <span class="avatar" style="${avatarStyle(c)}"><span>${esc(initials(c.name))}</span></span>
            <span class="who"><strong>${esc(c.name)}${starsHtml(c.rating, 'small')}</strong><small>${esc(sub || 'No details yet')}</small></span>
        </button>`;
    }

    function renderPanel() {
        const body = $('#panelBody');
        const sel = state.selected;

        if (sel && sel.type === 'contact') {
            body.innerHTML = contactDetails(selectedContact());
            return;
        }

        if (sel && sel.type === 'hub' && nodeById.get(sel.id).hub.project) {
            body.innerHTML = projectDetails(nodeById.get(sel.id).hub.project);
            return;
        }

        if (sel && sel.type === 'hub') {
            const h = nodeById.get(sel.id).hub;
            const list = h.members.filter(isVisible);
            body.innerHTML = `
                <button class="back-link" data-action="back">← All contacts</button>
                <div class="panel-head">
                    <div>
                        <h2>${esc(h.label)}</h2>
                        <p class="muted">${h.members.length} contact${h.members.length === 1 ? '' : 's'}</p>
                    </div>
                    <button class="icon-btn" data-action="back" aria-label="Close">&times;</button>
                </div>
                <div class="directory">${list.map(dirItem).join('') || '<p class="empty">No contacts match the current filter.</p>'}</div>`;
            return;
        }

        const list = contacts.filter(isVisible);
        const projectList = state.mode === 'projects'
            ? `<div class="panel-head">
                   <div><h2>Projects</h2><p class="muted">${projects.length} project${projects.length === 1 ? '' : 's'}</p></div>
                   <button class="btn small" data-action="new-project">+ Project</button>
               </div>
               <div class="directory project-list">${projects.map(projectItem).join('') || '<p class="empty">No projects yet. Press “+ Project” to add one.</p>'}</div>
               <div class="panel-gap"></div>`
            : '';
        body.innerHTML = projectList + `
            <div class="panel-head">
                <div>
                    <h2>Directory</h2>
                    <p class="muted">${filtering() ? `${list.length} of ${contacts.length}` : contacts.length} contact${contacts.length === 1 ? '' : 's'}</p>
                </div>
            </div>
            <div class="directory">${list.map(dirItem).join('') || `<p class="empty">${contacts.length ? 'No contacts match.' : 'No contacts yet. Press “+ Contact” to add one.'}</p>`}</div>`;
    }

    const contactById = id => contacts.find(c => c.id === id);
    const filledCount = p => p.credits.filter(r => (r.contact && contactById(r.contact)) || r.name).length;

    // A person on a project: a contact (clickable), someone outside the network (grey), or open
    function personHtml(x, withStars = true) {
        const c = x.contact && contactById(x.contact);
        if (c) {
            return `<button class="credit-person" data-action="select-contact" data-id="${esc(c.id)}">
                <span class="avatar small" style="${avatarStyle(c)}"><span>${esc(initials(c.name))}</span></span>${esc(c.name)}${withStars ? starsHtml(c.rating, 'small') : ''}</button>`;
        }
        if (x.name) {
            return `<span class="credit-person guest" title="Not in the network — temporary colleague"><span class="avatar small outside"><span>${esc(initials(x.name))}</span></span>${esc(x.name)}</span>`;
        }
        return `<span class="credit-person open"><span class="avatar small open"><span>?</span></span>Open</span>`;
    }

    function projectItem(p) {
        const open = p.steps.filter(t => !t.done).length;
        const sub = [fmtShoot(p.shoot, true) || 'Date not set', p.format, p.brand,
            `${filledCount(p)}/${p.credits.length} roles`, open ? `${open} step${open === 1 ? '' : 's'} to do` : ''].filter(Boolean).join(' · ');
        return `<button class="dir-item" data-action="select-hub" data-mode="projects" data-key="${esc(p.id)}">
            <span class="avatar project-avatar" style="background:${projectColor(p)}"><span>${esc(initials(p.title))}</span></span>
            <span class="who"><strong style="color:${projectColor(p)}">${esc(p.title)}</strong><small>${esc(sub)}</small></span>
        </button>`;
    }

    function projectDetails(p) {
        const color = projectColor(p);
        const studio = p.studio ? STUDIO_BY_ID[p.studio] : null;
        const rows = p.credits.map(r => `<div class="credit">
                <div class="credit-role">${esc(r.role)}${r.character ? `<span class="character">as ${esc(r.character)}</span>` : ''}${r.note ? `<span class="credit-note">${esc(r.note)}</span>` : ''}</div>
                ${personHtml(r)}
            </div>`).join('');
        const filled = filledCount(p);
        const todo = p.steps.filter(t => !t.done);
        const steps = p.steps.map(t => `<div class="credit step ${t.done ? 'done' : ''}">
                <div class="credit-role"><span class="step-task">${t.done ? '✓ ' : ''}${esc(t.task)}</span></div>
                ${t.contact || t.name ? personHtml(t, false) : '<span class="credit-person open">Unassigned</span>'}
            </div>`).join('');
        const shoot = fmtShoot(p.shoot);

        return `
            <button class="back-link" data-action="back">← All projects</button>
            <div class="panel-head">
                <div>
                    <p class="eyebrow">${esc(p.format || 'Project')}</p>
                    <h2 style="color:${color}">${esc(p.title)}</h2>
                </div>
                <button class="icon-btn" data-action="back" aria-label="Close">&times;</button>
            </div>
            <div class="chips">
                ${studio ? `<button class="chip studio" style="background:${studio.color}33;border-color:${studio.color}" data-action="select-hub" data-mode="studios" data-key="${studio.id}">
                    <span class="dot" style="background:${studio.color}"></span>${esc(studio.name)}</button>` : ''}
                ${p.brand ? `<span class="chip brand">${esc(p.brand)}</span>` : ''}
            </div>
            ${p.brand ? `<p class="muted brand-line">Part of the ${esc(p.brand)} brand.</p>` : ''}
            <h3>Shoot</h3>
            <p class="shoot-line">${shoot ? esc(shoot) : '<span class="muted">Date not set</span>'}</p>
            ${p.shoot.note ? `<p class="muted">${esc(p.shoot.note)}</p>` : ''}
            ${p.link ? `<div class="contact-lines link-line"><a class="line-link" href="${esc(toUrl(p.link))}" target="_blank" rel="noopener"><span class="kind">Page</span>${esc(displayUrl(p.link))}</a></div>` : ''}
            <h3>Next steps ${p.steps.length ? `<span class="h3-count">${todo.length} to do</span>` : ''}</h3>
            <div class="credits">${steps || '<p class="empty">Nothing listed.</p>'}</div>
            <h3>Credits <span class="h3-count">${filled} of ${p.credits.length} filled</span></h3>
            <div class="credits">${rows || '<p class="empty">No roles listed yet.</p>'}</div>
            ${p.notes ? `<h3>Notes</h3><p class="notes">${esc(p.notes)}</p>` : ''}
            <div class="panel-actions">
                <button class="btn" data-action="edit-project" data-id="${esc(p.id)}">Edit</button>
                <button class="btn danger" data-action="delete-project" data-id="${esc(p.id)}">Delete</button>
            </div>`;
    }

    function contactDetails(c) {
        const studioChips = c.studios.map(id => {
            const s = STUDIO_BY_ID[id];
            return `<button class="chip studio" style="background:${s.color}33;border-color:${s.color}" data-action="select-hub" data-mode="studios" data-key="${id}">
                <span class="dot" style="background:${s.color}"></span>${esc(s.name)}</button>`;
        }).join('');

        const tagChips = (vals, mode) => vals.map(v =>
            `<button class="chip" data-action="select-hub" data-mode="${mode}" data-key="${esc(fold(v))}">${esc(v)}</button>`).join('');

        const lines = [];
        if (c.phone) {
            lines.push(`<a class="line-link" href="${esc(telHref(c.phone))}"><span class="kind">Phone</span>${esc(c.phone)}</a>`);
            if (c.phone.trim().startsWith('+')) {
                lines.push(`<a class="line-link" href="${esc(waHref(c.phone))}" target="_blank" rel="noopener"><span class="kind">WhatsApp</span>Message</a>`);
            }
        }
        if (c.email) lines.push(`<a class="line-link" href="mailto:${esc(c.email)}"><span class="kind">Email</span>${esc(c.email)}</a>`);
        if (c.website) lines.push(`<a class="line-link" href="${esc(toUrl(c.website))}" target="_blank" rel="noopener"><span class="kind">Website</span>${esc(displayUrl(c.website))}</a>`);

        const socials = SOCIALS.filter(s => c.socials[s.key]).map(s =>
            `<a class="line-link" href="${esc(socialHref(s.key, c.socials[s.key]))}" target="_blank" rel="noopener"><span class="kind">${esc(s.label)}</span>${esc(displayUrl(c.socials[s.key]))}</a>`);

        return `
            <button class="back-link" data-action="back">← All contacts</button>
            <div class="panel-head">
                <div>
                    <h2>${esc(c.name)}</h2>
                    ${c.locations.length ? `<p class="muted">${esc(c.locations.join(' · '))}</p>` : ''}
                </div>
                <button class="icon-btn" data-action="back" aria-label="Close">&times;</button>
            </div>
            ${studioChips ? `<div class="chips">${studioChips}</div>` : '<p class="muted">Not assigned to a studio yet.</p>'}
            ${PUBLIC ? '' : `<h3>Rating</h3>
            ${c.rating
                ? `<div class="rating">${starsHtml(c.rating, 'large')}<span class="muted">${c.rating}/5</span></div>${c.review ? `<p class="notes review">${esc(c.review)}</p>` : ''}`
                : `<p class="muted">Not rated yet.</p>${c.review ? `<p class="notes review">${esc(c.review)}</p>` : ''}`}`}
            ${(() => {
                const cr = creditsOf(c.id);
                const todo = stepsOf(c.id);
                return (cr.length ? `<h3>Projects</h3><div class="contact-lines">${cr.map(({ p, r }) =>
                    `<button class="line-link credit-link" data-action="select-hub" data-mode="projects" data-key="${esc(p.id)}">
                        <span class="kind" style="color:${projectColor(p)}">${esc(p.title)}</span>${esc(roleLabel(r))}</button>`).join('')}</div>` : '') +
                    (todo.length ? `<h3>To do</h3><div class="contact-lines">${todo.map(({ p, t }) =>
                    `<button class="line-link credit-link" data-action="select-hub" data-mode="projects" data-key="${esc(p.id)}">
                        <span class="kind" style="color:${projectColor(p)}">${esc(p.title)}</span>${esc(t.task)}</button>`).join('')}</div>` : '');
            })()}
            ${c.skills.length ? `<h3>Skills</h3><div class="chips">${tagChips(c.skills, 'skills')}</div>` : ''}
            ${c.locations.length ? `<h3>Locations</h3><div class="chips">${tagChips(c.locations, 'locations')}</div>` : ''}
            <h3>Contact</h3>
            <div class="contact-lines">${lines.join('') || '<p class="empty">No contact details yet.</p>'}</div>
            ${socials.length ? `<h3>Social media</h3><div class="contact-lines">${socials.join('')}</div>` : ''}
            ${c.notes ? `<h3>Notes</h3><p class="notes">${esc(c.notes)}</p>` : ''}
            <div class="panel-actions">
                <button class="btn" data-action="edit" data-id="${esc(c.id)}">Edit</button>
                <button class="btn danger" data-action="delete" data-id="${esc(c.id)}">Delete</button>
            </div>`;
    }

    $('#panelBody').addEventListener('click', e => {
        const b = e.target.closest('[data-action]');
        if (!b) return;
        const action = b.dataset.action;
        if (action === 'back') select(null);
        else if (action === 'select-contact') select('contact:' + b.dataset.id, true);
        else if (action === 'select-hub') {
            if (state.mode !== b.dataset.mode) setMode(b.dataset.mode);
            select(b.dataset.mode + ':' + b.dataset.key, true);
        } else if (action === 'edit') openForm(contacts.find(c => c.id === b.dataset.id));
        else if (action === 'edit-project') openProjectForm(projects.find(p => p.id === b.dataset.id));
        else if (action === 'new-project') openProjectForm(null);
        else if (action === 'delete-project') deleteProject(b.dataset.id);
        else if (action === 'delete') deleteContact(b.dataset.id);
    });

    // The selected contact, even when it has no node in the current view
    function selectedContact() {
        const sel = state.selected;
        if (!sel || sel.type !== 'contact') return null;
        return contacts.find(c => 'contact:' + c.id === sel.id) || null;
    }

    function select(id, centre = false) {
        if (id) setSheet(true);
        if (id && !nodeById.has(id) && id.startsWith('contact:') && contacts.some(c => 'contact:' + c.id === id)) {
            state.selected = { type: 'contact', id }; // not drawn in this view, but show the profile
        } else if (!id || !nodeById.has(id)) {
            state.selected = null;
        } else {
            let n = nodeById.get(id);
            // A placeholder role opens its project
            if (n.type === 'role') { id = 'projects:' + n.project.id; n = nodeById.get(id); }
            state.selected = { type: n.type, id };
            if (centre) centreOn(n);
        }
        renderPanel();
        applyClasses();
    }

    // ---------- Modes ----------
    function setMode(mode) {
        if (state.mode === mode) return;
        state.mode = mode;
        state.selected = null;
        document.querySelectorAll('.switch-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
        autoFit = true;
        rebuild();
    }

    document.querySelectorAll('.switch-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

    // ---------- Search ----------
    $('#search').addEventListener('input', e => {
        state.search = e.target.value.trim();
        renderPanel();
        applyClasses();
    });
    $('#search').addEventListener('focus', () => setSheet(true));

    // ---------- Phone layout ----------
    // On small screens the side panel becomes a sheet at the bottom (at the
    // side in landscape) that folds down to one bar, and the search moves into it.
    const MOBILE = matchMedia('(max-width: 900px), (max-height: 500px)');
    const panel = $('#panel');
    let sheetOpen = false;

    function setSheet(open) {
        if (open === sheetOpen) return;
        sheetOpen = open;
        panel.classList.toggle('collapsed', !open);
        const t = $('#sheetToggle');
        t.innerHTML = open ? 'Map <span class="chev">▾</span>' : 'List <span class="chev">▴</span>';
        t.setAttribute('aria-expanded', open);
        t.title = open ? 'Hide the list' : 'Show the list';
        if (MOBILE.matches) refocus();
    }

    // Fit the graph into the space the panel leaves free
    function refocus() {
        const n = state.selected && nodeById.get(state.selected.id);
        n ? centreOn(n) : fit(true);
    }

    function placeSearch() {
        const s = $('#search');
        const home = MOBILE.matches ? $('#sheetBar') : $('.top-actions');
        if (s.parentNode !== home) home.prepend(s);
    }

    $('#sheetToggle').addEventListener('click', () => setSheet(!sheetOpen));
    new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', $('.topbar').offsetHeight + 'px')).observe($('.topbar'));
    let resizeTimer;
    addEventListener('resize', () => {
        placeSearch();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(refocus, 150);
    });

    // ---------- View: pan / zoom / fit ----------
    function stageArea() {
        const top = $('.topbar').getBoundingClientRect().bottom + 4;
        const p = panel.getBoundingClientRect();
        let right = 0, bottom = 20;
        if (!MOBILE.matches) right = innerWidth - p.left + 20;
        else if (!sheetOpen || p.width > innerWidth * 0.6) {
            bottom = innerHeight - p.top + 8; // sheet along the bottom
            right = 44; // keep clear of the zoom column
        } else right = innerWidth - p.left + 12; // open sheet at the side (landscape)
        return { x: 0, y: top, w: innerWidth - right, h: Math.max(80, innerHeight - top - bottom) };
    }

    function fit(animate) {
        if (!nodes.length) return;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        nodes.forEach(n => {
            const pad = n.r + (n.type === 'contact' ? 60 : 30);
            x0 = Math.min(x0, n.x - pad); x1 = Math.max(x1, n.x + pad);
            y0 = Math.min(y0, n.y - pad); y1 = Math.max(y1, n.y + pad + 10);
        });
        const a = stageArea();
        const k = Math.max(0.2, Math.min(a.w / (x1 - x0), a.h / (y1 - y0), 1.5));
        const target = {
            k,
            x: a.x + a.w / 2 - ((x0 + x1) / 2) * k,
            y: a.y + a.h / 2 - ((y0 + y1) / 2) * k
        };
        if (animate) viewTarget = target;
        else { Object.assign(view, target); applyView(); }
    }

    function centreOn(n) {
        const a = stageArea();
        const k = Math.max(view.k, 0.8);
        viewTarget = { k, x: a.x + a.w / 2 - n.x * k, y: a.y + a.h / 2 - n.y * k };
    }

    function zoomAt(sx, sy, factor) {
        const k = Math.max(0.2, Math.min(4, view.k * factor));
        const wx = (sx - view.x) / view.k, wy = (sy - view.y) / view.k;
        view.k = k;
        view.x = sx - wx * k;
        view.y = sy - wy * k;
        viewTarget = null;
        autoFit = false;
        applyView();
    }

    const toWorld = e => {
        const r = svg.getBoundingClientRect();
        return { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k };
    };

    svg.addEventListener('wheel', e => {
        e.preventDefault();
        const r = svg.getBoundingClientRect();
        zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    $('#zoomIn').addEventListener('click', () => { const a = stageArea(); zoomAt(a.x + a.w / 2, a.y + a.h / 2, 1.25); });
    $('#zoomOut').addEventListener('click', () => { const a = stageArea(); zoomAt(a.x + a.w / 2, a.y + a.h / 2, 0.8); });
    $('#fitBtn').addEventListener('click', () => fit(true));

    // Drag nodes, pan background, click to select
    let drag = null;
    let pan = null;
    const pointers = new Map();
    let pinch = null;

    svg.addEventListener('pointerdown', e => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        svg.setPointerCapture(e.pointerId);
        if (pointers.size === 2) {
            const [p1, p2] = [...pointers.values()];
            pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y) };
            drag = null; pan = null;
            return;
        }
        const g = e.target.closest('.node');
        if (g) {
            drag = { node: nodeById.get(g.dataset.id), sx: e.clientX, sy: e.clientY, moved: false };
        } else {
            pan = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
            svg.classList.add('panning');
        }
    });

    svg.addEventListener('pointermove', e => {
        if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pointers.size === 2) {
            const [p1, p2] = [...pointers.values()];
            const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
            const r = svg.getBoundingClientRect();
            zoomAt((p1.x + p2.x) / 2 - r.left, (p1.y + p2.y) / 2 - r.top, d / pinch.d);
            pinch.d = d;
            return;
        }
        if (drag) {
            if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
            if (drag.moved) {
                const n = drag.node;
                const w = toWorld(e);
                n.fixed = true;
                n.x = w.x; n.y = w.y;
                if (n.type === 'hub') { n.tx = w.x; n.ty = w.y; }
                alpha = Math.max(alpha, 0.3);
                autoFit = false;
            }
        } else if (pan) {
            const dx = e.clientX - pan.sx, dy = e.clientY - pan.sy;
            if (!pan.moved && Math.hypot(dx, dy) > 4) pan.moved = true;
            if (pan.moved) {
                view.x = pan.vx + dx;
                view.y = pan.vy + dy;
                viewTarget = null;
                autoFit = false;
                applyView();
            }
        }
    });

    function endPointer(e) {
        pointers.delete(e.pointerId);
        if (pinch) { if (pointers.size < 2) pinch = null; return; }
        if (drag) {
            if (!drag.moved) select(drag.node.id);
            drag.node.fixed = false;
            drag = null;
        } else if (pan) {
            if (!pan.moved) select(null);
            pan = null;
            svg.classList.remove('panning');
        }
    }
    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);

    nodesLayer.addEventListener('pointerover', e => {
        const g = e.target.closest('.node');
        if (!g || drag || pan) return;
        state.hover = g.dataset.id;
        applyClasses();
    });
    nodesLayer.addEventListener('pointerout', e => {
        const g = e.target.closest('.node');
        if (!g || (e.relatedTarget && g.contains(e.relatedTarget))) return;
        state.hover = null;
        applyClasses();
    });
    nodesLayer.addEventListener('keydown', e => {
        const g = e.target.closest('.node');
        if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.id); }
    });

    // ---------- Add / edit form ----------
    const modal = $('#modal');
    const form = $('#contactForm');
    let editingId = null;

    $('#studioChecks').innerHTML = STUDIOS.map(s =>
        `<label class="check" style="--c:${s.color}"><input type="checkbox" name="studios" value="${s.id}"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</label>`).join('');
    $('#socialInputs').innerHTML = SOCIALS.map(s =>
        `<label class="field"><span>${esc(s.label)}</span><input name="social_${s.key}" placeholder="${s.key === 'other' || s.key === 'imdb' ? 'link' : '@handle or link'}"></label>`).join('');

    function openForm(c) {
        editingId = c ? c.id : null;
        $('#modalTitle').textContent = c ? `Edit ${c.name}` : 'New contact';
        form.reset();
        if (c) {
            form.name.value = c.name;
            form.skills.value = c.skills.join(', ');
            form.locations.value = c.locations.join(', ');
            form.phone.value = c.phone;
            form.email.value = c.email;
            form.website.value = c.website;
            form.notes.value = c.notes;
            form.rating.value = c.rating ? String(c.rating) : '';
            form.review.value = c.review;
            form.querySelectorAll('input[name="studios"]').forEach(cb => { cb.checked = c.studios.includes(cb.value); });
            SOCIALS.forEach(s => { form['social_' + s.key].value = c.socials[s.key] || ''; });
        }
        modal.classList.remove('hidden');
        setTimeout(() => form.name.focus(), 30);
    }

    function closeForm() {
        modal.classList.add('hidden');
        editingId = null;
    }

    function uniqueId(name) {
        const taken = new Set([...baseById.keys(), ...Object.keys(local.upserts)]);
        let id = slug(name), i = 2;
        while (taken.has(id)) id = `${slug(name)}-${i++}`;
        return id;
    }

    form.addEventListener('submit', e => {
        e.preventDefault();
        const name = form.name.value.trim();
        if (!name) return;
        const socials = {};
        SOCIALS.forEach(s => {
            const v = form['social_' + s.key].value.trim();
            if (v) socials[s.key] = v;
        });
        const contact = normalize({
            id: editingId || uniqueId(name),
            name,
            studios: [...form.querySelectorAll('input[name="studios"]:checked')].map(cb => cb.value),
            skills: splitList(form.skills.value),
            locations: splitList(form.locations.value),
            phone: form.phone.value.trim(),
            email: form.email.value.trim(),
            website: form.website.value.trim(),
            socials,
            rating: form.rating.value,
            review: form.review.value.trim(),
            notes: form.notes.value.trim()
        });
        local.upserts[contact.id] = contact;
        local.deleted = local.deleted.filter(id => id !== contact.id);
        saveLocal();
        closeForm();
        rebuild();
        select('contact:' + contact.id, true);
    });

    modal.addEventListener('click', e => {
        if (e.target === modal || e.target.closest('[data-close]')) closeForm();
    });
    $('#addBtn').addEventListener('click', () => openForm(null));

    function deleteContact(id) {
        const c = contacts.find(x => x.id === id);
        if (!c || !confirm(`Delete ${c.name} from the network?`)) return;
        delete local.upserts[id];
        if (baseById.has(id) && !local.deleted.includes(id)) local.deleted.push(id);
        saveLocal();
        state.selected = null;
        rebuild();
    }

    // ---------- Project form ----------
    const projectModal = $('#projectModal');
    const projectForm = $('#projectForm');
    let editingProjectId = null;

    $('#projectStudio').innerHTML = '<option value="">—</option>' +
        STUDIOS.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');

    // Person fields take a contact's name (linked) or any other name (grey guest)
    const personText = x => (x.contact && contactById(x.contact) ? contactById(x.contact).name : x.name) || '';
    function resolvePerson(text) {
        text = str(text);
        if (!text) return { contact: '', name: '' };
        const c = contacts.find(c => fold(c.name) === fold(text));
        return c ? { contact: c.id, name: '' } : { contact: '', name: text };
    }

    function stepRow(t = {}) {
        return `<div class="edit-row step-row">
            <label class="done-check" title="Done"><input type="checkbox" data-f="done" ${t.done ? 'checked' : ''}></label>
            <input data-f="task" placeholder="Task, e.g. Finish script" value="${esc(t.task || '')}">
            <input data-f="who" list="peopleList" placeholder="Who" value="${esc(personText(t))}">
            <button type="button" class="icon-btn row-del" data-del aria-label="Remove step">&times;</button>
        </div>`;
    }

    function creditRow(r = {}) {
        return `<div class="edit-row credit-row">
            <input data-f="role" placeholder="Role" value="${esc(r.role || '')}">
            <input data-f="character" placeholder="Character" value="${esc(r.character || '')}">
            <input data-f="who" list="peopleList" placeholder="Person (empty = open)" value="${esc(personText(r))}">
            <input data-f="note" placeholder="Note" value="${esc(r.note || '')}">
            <button type="button" class="icon-btn row-del" data-del aria-label="Remove role">&times;</button>
        </div>`;
    }

    function openProjectForm(p) {
        editingProjectId = p ? p.id : null;
        $('#projectModalTitle').textContent = p ? `Edit ${p.title}` : 'New project';
        projectForm.reset();
        $('#peopleList').innerHTML = contacts.map(c => `<option value="${esc(c.name)}">`).join('');
        const f = projectForm;
        f.title.value = p ? p.title : '';
        f.studio.value = p && p.studio ? p.studio : 'films';
        f.format.value = p ? p.format : '';
        f.brand.value = p ? p.brand : '';
        f.link.value = p ? p.link : '';
        f.shootFrom.value = p ? p.shoot.from : '';
        f.shootTo.value = p ? p.shoot.to : '';
        f.shootBackup.value = p ? p.shoot.backup : '';
        f.shootNote.value = p ? p.shoot.note : '';
        f.notes.value = p ? p.notes : '';
        $('#stepRows').innerHTML = (p ? p.steps : []).map(stepRow).join('');
        $('#creditRows').innerHTML = (p && p.credits.length ? p.credits : [{}]).map(creditRow).join('');
        projectModal.classList.remove('hidden');
        setTimeout(() => f.title.focus(), 30);
    }

    function closeProjectForm() {
        projectModal.classList.add('hidden');
        editingProjectId = null;
    }

    function uniqueProjectId(title) {
        const taken = new Set([...baseProjectById.keys(), ...Object.keys(local.projects.upserts)]);
        let id = slug(title), i = 2;
        while (taken.has(id)) id = `${slug(title)}-${i++}`;
        return id;
    }

    projectModal.addEventListener('click', e => {
        if (e.target === projectModal || e.target.closest('[data-close]')) { closeProjectForm(); return; }
        const add = e.target.closest('[data-add]');
        if (add) {
            const box = add.dataset.add === 'step' ? $('#stepRows') : $('#creditRows');
            box.insertAdjacentHTML('beforeend', add.dataset.add === 'step' ? stepRow() : creditRow());
            box.lastElementChild.querySelector('input:not([type=checkbox])').focus();
            return;
        }
        const del = e.target.closest('[data-del]');
        if (del) del.closest('.edit-row').remove();
    });

    projectForm.addEventListener('submit', e => {
        e.preventDefault();
        const f = projectForm;
        const title = f.title.value.trim();
        if (!title) return;
        const val = (row, k) => row.querySelector(`[data-f="${k}"]`).value.trim();
        const steps = [...$('#stepRows').children].map(row => ({
            task: val(row, 'task'), ...resolvePerson(val(row, 'who')), done: row.querySelector('[data-f="done"]').checked
        })).filter(t => t.task);
        const credits = [...$('#creditRows').children].map(row => ({
            role: val(row, 'role'), character: val(row, 'character'), note: val(row, 'note'), ...resolvePerson(val(row, 'who'))
        })).filter(r => r.role || r.contact || r.name);
        const project = normalizeProject({
            id: editingProjectId || uniqueProjectId(title),
            title, studio: f.studio.value, format: f.format.value, brand: f.brand.value, link: f.link.value,
            shoot: { from: f.shootFrom.value, to: f.shootTo.value, backup: f.shootBackup.value, note: f.shootNote.value },
            steps, credits, notes: f.notes.value
        });
        local.projects.upserts[project.id] = project;
        local.projects.deleted = local.projects.deleted.filter(id => id !== project.id);
        saveLocal();
        closeProjectForm();
        if (state.mode !== 'projects') setMode('projects'); else rebuild();
        select('projects:' + project.id, true);
    });

    function deleteProject(id) {
        const p = projects.find(x => x.id === id);
        if (!p || !confirm(`Delete the project “${p.title}”?`)) return;
        delete local.projects.upserts[id];
        if (baseProjectById.has(id) && !local.projects.deleted.includes(id)) local.projects.deleted.push(id);
        saveLocal();
        state.selected = null;
        rebuild();
    }

    // ---------- Local changes bar / export ----------
    function updateLocalBar() {
        const n = localChangeCount();
        $('#localBar').classList.toggle('hidden', n === 0);
        $('#localText').textContent = `${n} change${n === 1 ? '' : 's'} saved in this browser only`;
        const files = [contactChangeCount() && 'contacts.js', projectChangeCount() && 'projects.js'].filter(Boolean);
        $('#exportBtn').textContent = 'Export ' + (files.join(' + ') || 'contacts.js');
    }

    function download(name, text) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    }

    function contactsFile() {
        return `// Allmer Network — contact list (source of truth for the graph).
//
// studios: any of "comics", "films", "music", "games", "journals"
//          (a contact can belong to several, e.g. ["music", "films"])
// socials: { instagram, linkedin, imdb, vimeo, youtube, tiktok, other } — a handle or a full link
// rating:  1–5 stars for professionalism and artistic vision, or null if not rated yet
// review:  short private comment that goes with the rating
//
// Contacts added in the app are kept in the browser until you press
// "Export contacts.js" and replace this file with the downloaded one.

window.CONTACTS = ${JSON.stringify(getContacts(), null, 2)};
`;
    }

    function projectsFile() {
        return `// Allmer Network — projects (shown in the "Projects" view).
//
// studio:  the medium, which sets the title color: "comics", "films", "music", "games", "journals"
// format:  e.g. "Short film", "Feature film", "Album", "Board game"
// brand:   the Allmer brand the project belongs to, e.g. "Scaretales"
// link:    a page about the project
// shoot:   { from, to, backup, note } — dates as "2027-02-01" (a day) or "2027-01" (a month only)
// steps:   what still needs doing: { task, contact | name, done }
// credits: one entry per role
//   role:      the job, e.g. "Director", "Leading Actor"
//   character: for acting roles, the character's name
//   note:      casting or other note, e.g. "female"
//   contact:   id of a contact in contacts.js (links to their profile)
//   name:      a person who is not in contacts.js — shown in grey as a temporary colleague
//   Leave out both contact and name for a role that is still open.
//
// Projects added or edited in the app are kept in the browser until you press
// "Export" and replace this file with the downloaded projects.js.

window.PROJECTS = ${JSON.stringify(getProjects(), null, 2)};
`;
    }

    $('#exportBtn').addEventListener('click', () => {
        const files = [];
        if (contactChangeCount()) { download('contacts.js', contactsFile()); files.push('contacts.js'); }
        if (projectChangeCount()) { setTimeout(() => download('projects.js', projectsFile()), 300); files.push('projects.js'); }
        if (!files.length) return;
        alert(`Downloaded ${files.join(' and ')}.\n\nReplace the file${files.length > 1 ? 's' : ''} in the "Simon Allmer Network" folder with ${files.length > 1 ? 'them' : 'it'}. The next time you open the page, these browser-only changes clear themselves.`);
    });

    $('#clearLocalBtn').addEventListener('click', () => {
        if (!confirm('Discard all changes that were not exported?')) return;
        local = { upserts: {}, deleted: [], projects: { upserts: {}, deleted: [] } };
        saveLocal();
        rebuild();
    });

    // ---------- Keyboard ----------
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (!projectModal.classList.contains('hidden')) closeProjectForm();
            else if (!modal.classList.contains('hidden')) closeForm();
            else select(null);
        } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
            e.preventDefault();
            $('#search').focus();
        }
    });

    // ---------- Main loop ----------
    function frame() {
        if (tick() || drag) updatePositions();
        if (viewTarget) {
            const t = 0.15;
            view.x += (viewTarget.x - view.x) * t;
            view.y += (viewTarget.y - view.y) * t;
            view.k += (viewTarget.k - view.k) * t;
            if (Math.abs(viewTarget.x - view.x) < 0.5 && Math.abs(viewTarget.y - view.y) < 0.5 && Math.abs(viewTarget.k - view.k) < 0.002) {
                Object.assign(view, viewTarget);
                viewTarget = null;
            }
            applyView();
        }
        requestAnimationFrame(frame);
    }

    // ---------- Start ----------
    if (PUBLIC) document.body.classList.add('public');
    sheetOpen = true;
    setSheet(false); // phones start with the list folded away
    placeSearch();
    pruneLocal();
    rebuild();
    for (let i = 0; i < 150; i++) tick(); // settle before the first paint
    autoFit = false;
    updatePositions();
    fit(false);
    requestAnimationFrame(frame);
})();
