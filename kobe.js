let currentImgBase64 = "";

function showTab(tabId, el) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('text-blue-600');
        nav.classList.add('text-slate-400');
    });

    document.getElementById(tabId).classList.add('active');
    el.classList.remove('text-slate-400');
    el.classList.add('text-blue-600');

    document.getElementById('page-title').innerText = tabId.toUpperCase();
    window.scrollTo(0, 0);
}

function calculateRate() {
    const input = document.getElementById('calc-input').value;
    const rate = parseFloat(document.getElementById('manual-rate').value) || 0.215;

    try {
        const result = eval(input.replace(/[^-()\d/*+.]/g, ''));
        document.getElementById('calc-result').innerText =
            `NT$ ${Math.round(result * rate).toLocaleString()}`;
    } catch (e) {
        alert("計算格式錯誤");
    }
}

function handleImage(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {
        const img = new Image();

        img.onload = function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const scale = 300 / img.width;

            canvas.width = 300;
            canvas.height = img.height * scale;

            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            currentImgBase64 = canvas.toDataURL('image/jpeg', 0.5);
            document.getElementById('img-preview').src = currentImgBase64;
            document.getElementById('img-preview').classList.remove('hidden');
        };

        img.src = e.target.result;
    };

    reader.readAsDataURL(file);
}

function addExpense() {
    const name = document.getElementById('expense-name').value;
    const amount = document.getElementById('expense-amount').value;
    const rate = parseFloat(document.getElementById('manual-rate').value) || 0.215;

    if (!name || !amount) return;

    const expenses = JSON.parse(localStorage.getItem('shizuoka_expenses') || '[]');

    expenses.unshift({
        id: Date.now(),
        name,
        jpy: amount,
        twd: Math.round(amount * rate),
        img: currentImgBase64
    });

    localStorage.setItem('shizuoka_expenses', JSON.stringify(expenses));

    document.getElementById('expense-name').value = "";
    document.getElementById('expense-amount').value = "";
    document.getElementById('img-preview').classList.add('hidden');

    currentImgBase64 = "";

    renderExpenses();
}

function renderExpenses() {
    const expenses = JSON.parse(localStorage.getItem('shizuoka_expenses') || '[]');
    const container = document.getElementById('expense-list');

    if (!container) return;

    container.innerHTML = expenses.map(ex => `
        <div class="card p-3 flex items-center justify-between">
            <div class="flex items-center gap-3">
                ${ex.img
                    ? `<img src="${ex.img}" class="w-10 h-10 rounded object-cover">`
                    : '<i class="fas fa-receipt text-slate-300 ml-2"></i>'}
                <div>
                    <p class="text-xs font-bold">${ex.name}</p>
                    <p class="text-[10px] text-slate-400">¥${ex.jpy} ≈ NT$${ex.twd}</p>
                </div>
            </div>
            <button onclick="deleteEx(${ex.id})" class="text-slate-300 px-2 text-xl">×</button>
        </div>
    `).join('');
}

function deleteEx(id) {
    const expenses = JSON.parse(localStorage.getItem('shizuoka_expenses') || '[]')
        .filter(e => e.id !== id);

    localStorage.setItem('shizuoka_expenses', JSON.stringify(expenses));
    renderExpenses();
}

const defaultList = ["護照", "網卡/eSIM", "行動電源", "VJW QR Code", "日幣現金", "ICOCA"];

function renderChecklist() {
    let list = JSON.parse(localStorage.getItem('shizuoka_check')) ||
        defaultList.map(t => ({t, c: false}));

    const container = document.getElementById('checklist');
    if (!container) return;

    container.innerHTML = list.map((item, i) => `
        <label class="flex items-center gap-3 text-xs py-1">
            <input type="checkbox" ${item.c ? 'checked' : ''} onchange="toggleCheck(${i})">
            <span class="${item.c ? 'line-through text-slate-300' : ''}">${item.t}</span>
        </label>
    `).join('');

    localStorage.setItem('shizuoka_check', JSON.stringify(list));
}

function toggleCheck(i) {
    const list = JSON.parse(localStorage.getItem('shizuoka_check'));
    list[i].c = !list[i].c;

    localStorage.setItem('shizuoka_check', JSON.stringify(list));
    renderChecklist();
}

function saveMemo() {
    const val = document.getElementById('memo-input').value;

    localStorage.setItem('shizuoka_memo', val);

    const urls = val.match(/(https?:\/\/[^\s]+)/g) || [];

    document.getElementById('memo-links').innerHTML = urls.map(u =>
        `<a href="${u}" target="_blank" class="bg-blue-600 text-white px-3 py-1 rounded-full text-[10px]">連結</a>`
    ).join('');
}

let routeMap = null;

function initRouteMap() {
    const mapContainer = document.getElementById('route-map');
    if (!mapContainer || routeMap) return;

    routeMap = L.map('route-map').setView([34.70, 135.20], 11);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(routeMap);

    const locations = [
        { lat: 34.6328, lng: 135.2239, name: '神戶機場', color: 'orange' },
        { lat: 34.6951, lng: 135.1970, name: '三宮', color: 'blue' },
        { lat: 34.7015, lng: 135.1915, name: '北野', color: 'blue' },
        { lat: 34.7056, lng: 135.1956, name: '新神戶', color: 'blue' },
        { lat: 34.6885, lng: 135.1885, name: '南京町', color: 'blue' },
        { lat: 34.6826, lng: 135.1869, name: '神戶港塔', color: 'blue' },
        { lat: 34.6795, lng: 135.1820, name: 'Harborland', color: 'blue' },
        { lat: 34.8394, lng: 134.6939, name: '姬路城', color: 'orange' },
        { lat: 34.7970, lng: 135.2480, name: '有馬溫泉', color: 'orange' }
    ];

    locations.forEach(loc => {
        const markerColor = loc.color === 'orange' ? '#f97316' : '#3b82f6';

        L.circleMarker([loc.lat, loc.lng], {
            radius: 8,
            fillColor: markerColor,
            color: '#fff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(routeMap).bindPopup(loc.name);
    });
}

window.onload = () => {
    renderExpenses();
    renderChecklist();

    document.getElementById('memo-input').value =
        localStorage.getItem('shizuoka_memo') || "";

    saveMemo();

    document.getElementById('manual-rate').addEventListener('input', (e) => {
        document.getElementById('rate-display').innerText = e.target.value;
    });

    setTimeout(() => {
        initRouteMap();
    }, 100);
};

const dayDetails = {
    day1: '【交通】\n• 神戶機場入境後到港口線「神戸空港」站（P09）\n• [港口線] (P09 神戸空港) → (P01 三宮)，約 18 分\n• 大人 ¥340、小孩 ¥170，ICOCA 可刷\n• 搭往三宮的車。北埠頭方向不到三宮\n\n【住宿】\n三宮周邊（待訂）',

    day2: '【交通】\n• 三宮走路或市巴士到北野異人館\n• 市營地鐵到新神戶，轉纜車上布引香草園\n• 原路回三宮\n\n【景點】\n• 北野異人館\n• 布引香草園',

    day3: '【交通】\n• [JR 神戶線 新快速] (三宮) → (姬路)，約 40 分\n• 姬路站北口走路到姬路城\n• 回程同一條新快速回三宮\n\n【景點】\n• 姬路城\n• 好古園',

    day4: '【交通】\n• 元町走路到美利堅公園、神戶港塔\n• 繼續到 Harborland、umie、Mosaic\n• 累了改搭地鐵海岸線回三宮方向\n\n【景點】\n• 神戶港塔\n• Harborland\n• Mosaic',

    day5: '【交通】\n• 三宮搭神戶市巴士，或經六甲前往有馬溫泉\n• 街道散步後原路回三宮\n• 出發前用 NAVITIME 對當日末班\n\n【景點】\n• 有馬溫泉街道\n• 金之湯外觀',

    day6: '【前往機場】\n• [港口線] (P01 三宮) → (P09 神戸空港)，約 18 分\n• 月台標示要是「神戸空港」\n• 北埠頭、中埠頭那班不要搭\n\n【航班】\n• 3/15 神戶機場 → 台北，班次待訂\n• 松山沒有直飛神戶'
};

function initTransportModal() {
    // 修正：交通卡片在 transport，不是在 meal
    const transportSection = document.getElementById('transport');
    if (!transportSection) return;

    const cards = transportSection.querySelectorAll('.card[data-day]');

    const modal = document.getElementById('transport-modal');
    const modalTitle = document.getElementById('transport-modal-title');
    const modalBody = document.getElementById('transport-modal-body');
    const closeBtn = document.getElementById('transport-modal-close');

    if (!modal || !modalTitle || !modalBody || !closeBtn) return;

    cards.forEach(card => {
        card.addEventListener('click', () => {
            const dayKey = card.getAttribute('data-day');
            const titleEl = card.querySelector('h3');

            modalTitle.innerText = titleEl ? titleEl.innerText : 'Detail';
            modalBody.innerText = dayDetails[dayKey] || 'No details yet.';

            modal.classList.remove('hidden');
        });
    });

    const hideModal = () => {
        modal.classList.add('hidden');
    };

    closeBtn.addEventListener('click', hideModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });
}

window.addEventListener('load', initTransportModal);

function openTransportIframeModal(e, url, title) {
    if (e && e.stopPropagation) {
        e.stopPropagation();
    }

    const modal = document.getElementById('transport-iframe-modal');
    const frame = document.getElementById('transport-iframe-modal-frame');
    const titleEl = document.getElementById('transport-iframe-modal-title');

    if (modal && frame && titleEl) {
        titleEl.innerText = title;
        frame.src = url;
        modal.classList.remove('hidden');
    }
}

function closeTransportIframeModal() {
    const modal = document.getElementById('transport-iframe-modal');
    const frame = document.getElementById('transport-iframe-modal-frame');

    if (modal) {
        modal.classList.add('hidden');
    }

    if (frame) {
        frame.src = 'about:blank';
    }
}

function openTransportImageModal(e, url, title) {
    if (e && e.stopPropagation) {
        e.stopPropagation();
    }

    const modal = document.getElementById('transport-image-modal');
    const img = document.getElementById('transport-image-modal-img');
    const titleEl = document.getElementById('transport-image-modal-title');

    if (modal && img && titleEl) {
        titleEl.innerText = title;
        img.src = url;
        modal.classList.remove('hidden');
    }
}

function closeTransportImageModal() {
    const modal = document.getElementById('transport-image-modal');
    const img = document.getElementById('transport-image-modal-img');

    if (modal) {
        modal.classList.add('hidden');
    }

    if (img) {
        img.src = '';
    }
}

const ticketDetails = {
    'day1-transport': {
        title: 'Day 1 交通票：港口線',
        sections: [
            {
                title: '神戸空港 P09 → 三宮 P01',
                adult: '¥340（ICOCA 或單程票）',
                child: '¥170（ICOCA 或單程票）'
            }
        ]
    },

    'day2-ropeway': {
        title: 'Day 2 交通票：布引香草園',
        sections: [
            {
                title: '新神戶纜車到布引香草園',
                adult: '以官網當日票價為準',
                child: '以官網當日票價為準'
            }
        ]
    },

    'day3-jr': {
        title: 'Day 3 交通票：JR 神戶線',
        sections: [
            {
                title: '新快速 三宮 ↔ 姬路（單程約 40 分）',
                adult: 'ICOCA 實刷',
                child: 'ICOCA 實刷（兒童票）'
            }
        ]
    },

    'day3-castle': {
        title: 'Day 3 景點票：姬路城',
        sections: [
            {
                title: '姬路城天守閣',
                adult: '以官網當日票價為準',
                child: '以官網當日票價為準'
            }
        ]
    },

    'day4-port': {
        title: 'Day 4 景點票：神戶港塔',
        sections: [
            {
                title: '神戶港塔展望',
                adult: '以官網當日票價為準',
                child: '以官網當日票價為準'
            }
        ]
    },

    'day5-bus': {
        title: 'Day 5 交通票：有馬溫泉',
        sections: [
            {
                title: '三宮 ↔ 有馬溫泉（市巴士或六甲方向）',
                adult: 'ICOCA 實刷，出發前對末班',
                child: 'ICOCA 實刷（兒童票）'
            }
        ]
    },

    'day6-portliner': {
        title: 'Day 6 交通票：港口線回機場',
        sections: [
            {
                title: '三宮 P01 → 神戸空港 P09（只搭神戶空港方向）',
                adult: '¥340（ICOCA 或單程票）',
                child: '¥170（ICOCA 或單程票）'
            }
        ]
    }
};

function initTicketModal() {
    const section = document.getElementById('transport');
    if (!section) return;

    const items = section.querySelectorAll('.ticket-item[data-ticket]');

    const modal = document.getElementById('ticket-modal');
    const titleEl = document.getElementById('ticket-modal-title');
    const subtitleEl = document.getElementById('ticket-modal-subtitle');
    const contentEl = document.getElementById('ticket-modal-content');

    if (!modal || !titleEl || !subtitleEl || !contentEl) return;

    items.forEach(item => {
        item.addEventListener('click', () => {
            const key = item.getAttribute('data-ticket');
            const data = ticketDetails[key];

            if (!data) return;

            const parts = (data.title || '').split('：');

            titleEl.innerText = parts[0] ? parts[0] + '：' : '';
            subtitleEl.innerText = parts[1] || '';

            const sections = data.sections || [];

            contentEl.innerHTML = sections.map((sec, idx) => `
                <div class="space-y-1">
                    ${sec.title ? `<p class="font-semibold text-slate-900">${sec.title}</p>` : ''}
                    <p><span class="font-semibold text-slate-900">大人：</span>${sec.adult || '—'}</p>
                    <p><span class="font-semibold text-slate-900">小孩：</span>${sec.child || '—'}</p>
                </div>
                ${idx < sections.length - 1 ? '<hr class="border-slate-100">' : ''}
            `).join('');

            modal.classList.remove('hidden');
        });
    });
}

function closeTicketModal() {
    const modal = document.getElementById('ticket-modal');

    if (modal) {
        modal.classList.add('hidden');
    }
}

window.addEventListener('load', initTicketModal);
