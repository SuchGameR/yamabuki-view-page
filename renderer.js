(() => {
    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    const normalizeImage = (img, fallbackAlt = '', fallbackCaption = '') => {
        if (!img) return null;
        if (typeof img === 'string') {
            return img.trim() ? { src: img.trim(), alt: fallbackAlt, caption: fallbackCaption } : null;
        }
        if (typeof img === 'object' && typeof img.src === 'string' && img.src.trim()) {
            return {
                src: img.src.trim(),
                alt: img.alt || fallbackAlt,
                caption: img.caption || fallbackCaption
            };
        }
        return null;
    };

    const renderFigure = (imgData, className) => {
        const fig = el('figure', className);
        const img = el('img');
        img.src = imgData.src;
        img.alt = imgData.alt || '';
        img.loading = 'lazy';
        fig.appendChild(img);
        if (imgData.caption) {
            fig.appendChild(el('figcaption', null, imgData.caption));
        }
        return fig;
    };

    const renderNav = (items) => {
        const navList = document.getElementById('nav-links');
        if (!navList) return;
        navList.replaceChildren();
        items.forEach((item) => {
            const li = el('li');
            const a = el('a');
            a.href = item.href;
            if (item.icon) {
                const icon = el('i', `bx ${item.icon}`);
                icon.setAttribute('aria-hidden', 'true');
                a.appendChild(icon);
            }
            a.appendChild(document.createTextNode(item.label));
            li.appendChild(a);
            navList.appendChild(li);
        });
    };

    const renderHero = (hero) => {
        const imgData = normalizeImage(hero.image);
        const section = el('section', imgData ? 'hero hero-with-media' : 'hero');
        section.id = hero.id || 'overview';

        const content = el('div', 'hero-content');
        content.append(
            el('p', 'eyebrow', hero.eyebrow),
            el('h1', null, hero.title),
            el('p', 'lead', hero.lead)
        );

        if (hero.backLink?.href) {
            const back = el('a', 'hero-back');
            back.href = hero.backLink.href;
            const icon = el('i', 'bx bx-left-arrow-alt');
            icon.setAttribute('aria-hidden', 'true');
            back.append(icon, document.createTextNode(hero.backLink.label || '戻る'));
            content.appendChild(back);
        }

        section.appendChild(content);
        if (imgData) {
            section.appendChild(renderFigure(imgData, 'hero-media'));
        }
        return section;
    };

    const renderToc = (tocConfig, sections) => {
        if (tocConfig?.enabled === false || !sections.length) return null;

        const section = el('section', 'section-grid toc-section');
        section.id = 'toc';
        section.setAttribute('aria-label', tocConfig?.title || '目次');

        const head = el('div', 'section-head');
        head.append(el('span', 'num', 'INDEX'), el('h2', null, tocConfig?.title || '目次'));

        const body = el('div', 'section-body');
        const ol = el('ol', 'toc-list');
        sections.forEach((sec) => {
            const li = el('li');
            const a = el('a');
            a.href = `#${sec.id}`;
            a.append(el('span', 'toc-num', sec.num), el('span', 'toc-title', sec.title));
            li.appendChild(a);
            ol.appendChild(li);
        });
        body.appendChild(ol);

        section.append(head, body);
        return section;
    };

    const renderTable = (block) => {
        const wrap = el('div', 'table-wrap');
        const table = el('table');
        const thead = el('thead');
        const headRow = el('tr');

        const roleClass = {
            key: 'col-key',
            sub: 'col-sub',
            emphasis: 'col-emphasis',
            'half-key': 'col-half',
            'half-emphasis': 'col-half col-emphasis'
        };

        block.columns.forEach((col) => {
            const th = el('th', roleClass[col.role] || null, col.label);
            th.scope = 'col';
            headRow.appendChild(th);
        });
        thead.appendChild(headRow);

        const tbody = el('tbody');
        block.rows.forEach((row) => {
            const tr = el('tr');
            row.forEach((cell, idx) => {
                const role = block.columns[idx]?.role;
                const isRowHead = role === 'key' || role === 'half-key';
                const cellEl = el(isRowHead ? 'th' : 'td', roleClass[role] || null, cell);
                if (isRowHead) cellEl.scope = 'row';
                tr.appendChild(cellEl);
            });
            tbody.appendChild(tr);
        });

        table.append(thead, tbody);
        wrap.appendChild(table);
        return wrap;
    };

    const renderCompareTable = (block) => {
        const wrap = el('div', 'table-wrap');
        const table = el('table');
        const thead = el('thead');
        const headRow = el('tr');

        const thBefore = el('th', 'col-half', block.beforeLabel);
        thBefore.scope = 'col';
        const thArrow = el('th', 'col-arrow');
        thArrow.scope = 'col';
        thArrow.setAttribute('aria-hidden', 'true');
        const thAfter = el('th', 'col-half', block.afterLabel);
        thAfter.scope = 'col';
        headRow.append(thBefore, thArrow, thAfter);
        thead.appendChild(headRow);

        const tbody = el('tbody');
        block.rows.forEach(([before, after]) => {
            const tr = el('tr');
            const tdBefore = el('td', 'col-muted', before);
            const tdArrow = el('td', 'col-arrow', '→');
            tdArrow.setAttribute('aria-hidden', 'true');
            const tdAfter = el('td', 'col-emphasis', after);
            tr.append(tdBefore, tdArrow, tdAfter);
            tbody.appendChild(tr);
        });

        table.append(thead, tbody);
        wrap.appendChild(table);
        return wrap;
    };

    const renderChart = (block) => {
        const fig = el('figure', 'chart');
        if (block.title) {
            fig.appendChild(el('figcaption', 'chart-title', block.title));
        }

        const items = Array.isArray(block.items) ? block.items : [];
        const unit = block.unit || '';
        const total = Number(block.total) || 0;

        if (typeof window.Chart === 'function' && items.length) {
            const chartType = block.chartType || 'bar';
            const isDoughnut = chartType === 'doughnut' || chartType === 'pie';
            const wrap = el('div', isDoughnut ? 'chart-canvas-wrap chart-canvas-doughnut' : 'chart-canvas-wrap');
            const canvas = el('canvas');
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', block.title || 'グラフ');
            if (!isDoughnut) {
                wrap.style.height = `${Math.max(170, items.length * 42 + 48)}px`;
            }
            wrap.appendChild(canvas);
            fig.appendChild(wrap);

            const labels = items.map((it) => it.label);
            const values = items.map((it) => Number(it.value) || 0);
            const palette = ['#feda6a', '#fde68a', '#d4d4d8', '#a1a1aa', '#71717a', '#e4e4e7'];
            const bgColors = isDoughnut
                ? items.map((_, i) => palette[i % palette.length])
                : items.map((it) => (it.highlight ? '#feda6a' : '#d4d4d8'));
            const borderColors = isDoughnut
                ? '#ffffff'
                : items.map((it) => (it.highlight ? '#c9a11e' : '#a1a1aa'));

            new window.Chart(canvas.getContext('2d'), {
                type: chartType,
                data: {
                    labels,
                    datasets: [{
                        data: values,
                        backgroundColor: bgColors,
                        borderColor: borderColors,
                        borderWidth: isDoughnut ? 2 : 1,
                        borderRadius: isDoughnut ? 0 : 4,
                        barThickness: isDoughnut ? undefined : 20
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    indexAxis: isDoughnut ? undefined : 'y',
                    plugins: {
                        legend: {
                            display: isDoughnut,
                            position: 'bottom',
                            labels: {
                                color: '#18181b',
                                font: { family: '"Noto Sans JP", sans-serif', size: 12 },
                                boxWidth: 12,
                                padding: 14
                            }
                        },
                        tooltip: {
                            backgroundColor: '#18181b',
                            titleFont: { family: '"Noto Sans JP", sans-serif', size: 12 },
                            bodyFont: { family: '"Noto Sans JP", sans-serif', size: 12 },
                            callbacks: {
                                label: (ctx) => {
                                    const v = ctx.raw;
                                    const pct = total > 0 ? ` (${((v / total) * 100).toFixed(1)}%)` : '';
                                    return ` ${v}${unit}${pct}`;
                                }
                            }
                        }
                    },
                    scales: isDoughnut ? {} : {
                        x: {
                            beginAtZero: true,
                            suggestedMax: Number(block.max) > 0 ? Number(block.max) : undefined,
                            grid: { color: '#f4f4f5' },
                            ticks: {
                                color: '#52525b',
                                font: { family: '"Noto Sans JP", sans-serif', size: 11 },
                                callback: (v) => `${v}${unit}`
                            }
                        },
                        y: {
                            grid: { display: false },
                            ticks: {
                                color: '#18181b',
                                font: { family: '"Noto Sans JP", sans-serif', size: 12, weight: '500' }
                            }
                        }
                    }
                }
            });
        } else {
            const maxVal = Number(block.max) > 0
                ? Number(block.max)
                : Math.max(...items.map((it) => Number(it.value) || 0), 1);
            const list = el('ul', 'chart-list');
            items.forEach((item) => {
                const val = Number(item.value) || 0;
                const pct = Math.max(0, Math.min(100, (val / maxVal) * 100));
                const li = el('li', item.highlight ? 'chart-item chart-highlight' : 'chart-item');
                const row = el('div', 'chart-row');
                row.appendChild(el('span', 'chart-label', item.label));
                row.appendChild(el('span', 'chart-value', `${item.value}${unit}`));
                const track = el('div', 'chart-track');
                const bar = el('div', 'chart-bar');
                bar.style.width = `${pct}%`;
                track.appendChild(bar);
                li.append(row, track);
                if (item.note) li.appendChild(el('p', 'chart-note', item.note));
                list.appendChild(li);
            });
            fig.appendChild(list);
        }

        if (block.caption) {
            fig.appendChild(el('p', 'chart-caption', block.caption));
        }
        return fig;
    };

    const renderHint = (block) => {
        const details = el('details', 'hint');
        if (block.open) details.open = true;

        const summary = el('summary', 'hint-summary');
        const icon = el('i', 'bx bx-chevron-right hint-chevron');
        icon.setAttribute('aria-hidden', 'true');
        summary.append(icon, document.createTextNode(block.title || 'ヒント'));

        const body = el('div', 'hint-body');
        if (block.text) {
            body.appendChild(el('p', null, block.text));
        }
        if (Array.isArray(block.paragraphs)) {
            block.paragraphs.forEach((p) => body.appendChild(el('p', null, p)));
        }
        if (Array.isArray(block.items) && block.items.length) {
            const ul = el('ul', 'hint-list');
            block.items.forEach((item) => ul.appendChild(el('li', null, item)));
            body.appendChild(ul);
        }

        details.append(summary, body);
        return details;
    };

    const renderLinkBlock = (block) => {
        const box = el('div', 'link-banner');
        const textWrap = el('div', 'link-banner-body');
        if (block.title) textWrap.appendChild(el('p', 'link-banner-title', block.title));
        if (block.text) textWrap.appendChild(el('p', 'link-banner-text', block.text));

        const a = el('a', 'link-banner-cta');
        a.href = block.href;
        a.appendChild(document.createTextNode(block.buttonLabel || '詳しく見る'));
        const icon = el('i', 'bx bx-right-arrow-alt');
        icon.setAttribute('aria-hidden', 'true');
        a.appendChild(icon);

        box.append(textWrap, a);
        return box;
    };

    const renderSpecs = (block) => {
        const dl = el('dl', 'spec-list');
        (block.items || []).forEach((item) => {
            const row = el('div', 'spec-row');
            row.append(el('dt', 'spec-term', item.label), el('dd', 'spec-desc', item.value));
            dl.appendChild(row);
        });
        return dl;
    };

    const renderCode = (block) => {
        const fig = el('figure', 'code-block');
        if (block.lang || block.caption) {
            const bar = el('figcaption', 'code-header');
            if (block.lang) {
                bar.appendChild(el('span', 'code-lang', block.lang));
            }
            if (block.caption) {
                bar.appendChild(el('span', 'code-caption', block.caption));
            }
            fig.appendChild(bar);
        }
        const pre = el('pre');
        const code = el('code', null, block.code || '');
        pre.appendChild(code);
        fig.appendChild(pre);
        return fig;
    };

    const renderBlock = (block) => {
        switch (block.type) {
            case 'paragraph':
                return el('p', null, block.text);
            case 'subhead':
                return el('h3', 'subhead', block.text);
            case 'note':
                return el('p', 'note', block.text);
            case 'callout': {
                const box = el('div', 'callout');
                box.appendChild(el('p', null, block.text));
                return box;
            }
            case 'hint':
                return renderHint(block);
            case 'chart':
                return renderChart(block);
            case 'link':
                return renderLinkBlock(block);
            case 'specs':
                return renderSpecs(block);
            case 'code':
                return renderCode(block);
            case 'features': {
                const ul = el('ul', 'feature-list');
                block.items.forEach((item) => {
                    const li = el('li', 'feature');
                    const iconWrap = el('span', 'feature-icon');
                    const icon = el('i', `bx ${item.icon}`);
                    icon.setAttribute('aria-hidden', 'true');
                    iconWrap.appendChild(icon);

                    const body = el('div');
                    body.append(el('h3', null, item.title), el('p', null, item.text));
                    li.append(iconWrap, body);
                    ul.appendChild(li);
                });
                return ul;
            }
            case 'video': {
                const fig = el('figure', 'video-frame');
                const iframe = el('iframe');
                iframe.src = block.embedUrl;
                iframe.title = block.title || '';
                iframe.loading = 'lazy';
                iframe.allowFullscreen = true;
                fig.append(iframe, el('figcaption', null, block.caption));
                return fig;
            }
            case 'steps': {
                const ol = el('ol', 'steps');
                block.items.forEach((item) => {
                    const li = el('li', 'step');
                    li.append(el('h3', null, item.title), el('p', null, item.text));
                    const imgData = normalizeImage(
                        item.image,
                        item.imageAlt || item.title || '',
                        item.imageCaption || ''
                    );
                    if (imgData) {
                        li.appendChild(renderFigure(imgData, 'step-media'));
                    }
                    ol.appendChild(li);
                });
                return ol;
            }
            case 'table':
                return renderTable(block);
            case 'compareTable':
                return renderCompareTable(block);
            default:
                return null;
        }
    };

    const renderSection = (sec) => {
        const section = el('section', 'section-grid');
        section.id = sec.id;

        const head = el('div', 'section-head');
        head.append(el('span', 'num', sec.num), el('h2', null, sec.title));

        const body = el('div', 'section-body');
        (sec.blocks || []).forEach((block) => {
            const node = renderBlock(block);
            if (node) body.appendChild(node);
        });

        section.append(head, body);
        return section;
    };

    const setupJumpMenu = (hero, sections) => {
        const container = document.getElementById('jump-menu');
        const backdrop = document.getElementById('jump-backdrop');
        const panel = document.getElementById('jump-panel');
        const list = document.getElementById('jump-list');
        const toggle = document.getElementById('jump-toggle');
        const closeBtn = document.getElementById('jump-close');
        if (!container || !panel || !list || !toggle) return;
        const icon = toggle.querySelector('i');

        list.replaceChildren();
        if (hero) {
            const li = el('li');
            const a = el('a');
            a.href = `#${hero.id || 'overview'}`;
            a.append(el('span', 'jump-num', 'TOP'), el('span', null, hero.title || '概要'));
            li.appendChild(a);
            list.appendChild(li);
        }
        sections.forEach((sec) => {
            const li = el('li');
            const a = el('a');
            a.href = `#${sec.id}`;
            a.append(el('span', 'jump-num', sec.num), el('span', null, sec.title));
            li.appendChild(a);
            list.appendChild(li);
        });

        const setOpen = (open) => {
            panel.hidden = !open;
            if (backdrop) backdrop.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? '目次メニューを閉じる' : '目次メニューを開く');
            if (icon) icon.className = open ? 'bx bx-x' : 'bx bx-menu';
        };

        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            setOpen(panel.hidden);
        });

        if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
        if (backdrop) backdrop.addEventListener('click', () => setOpen(false));

        list.addEventListener('click', (e) => {
            if (e.target.closest('a')) setOpen(false);
        });

        document.addEventListener('click', (e) => {
            if (!panel.hidden && !container.contains(e.target)) {
                setOpen(false);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) {
                setOpen(false);
                toggle.focus();
            }
        });

        container.hidden = false;
    };

    const init = async () => {
        const main = document.getElementById('main');
        const source = main?.dataset.source || './content.json';
        try {
            const res = await fetch(source);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();

            if (data.meta?.title) document.title = data.meta.title;
            if (data.meta?.description) {
                const desc = document.querySelector('meta[name="description"]');
                if (desc) desc.setAttribute('content', data.meta.description);
            }

            renderNav(data.nav || []);
            main.replaceChildren();

            if (data.hero) main.appendChild(renderHero(data.hero));

            const tocSection = renderToc(data.toc, data.sections || []);
            if (tocSection) main.appendChild(tocSection);

            (data.sections || []).forEach((sec) => main.appendChild(renderSection(sec)));
            const footerEl = document.getElementById('footer-text');
            if (footerEl) footerEl.textContent = data.footer || '';

            setupJumpMenu(data.hero, data.sections || []);
        } catch (err) {
            const notice = el('section');
            const msg = el('p', null, `${source} を読み込めませんでした。ローカルサーバー経由（例: VS Code Live Server や python -m http.server）で開いてください。`);
            notice.appendChild(msg);
            main.replaceChildren(notice);
            console.error(err);
        }
    };

    init();
})();
