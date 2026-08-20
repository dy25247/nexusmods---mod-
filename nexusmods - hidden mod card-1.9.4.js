// ==UserScript==
// @name         nexusmods - hidden mod card
// @name:zh-CN         nexusmods - 隐藏mod卡片
// @namespace    https://github.com/dy25247/nexusmods---mod-
// @version      0.1.0
// @description  on nexusmods web, u can choose to hide certain mod cards (originally created by DeepSeek, modified and improved by Doubao)
// @description:zh-CN  在nexusmods网站中,可选择隐藏某些mod卡片(DeepSeek制作,豆包修改完善)
// @icon https://next.nexusmods.com/assets/images/default/logo-emblem.svg
// @author       DeepSeek & Doubao
// @match        https://www.nexusmods.com/games/*/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @license      GPL-3.0
// @downloadURL https://update.greasyfork.org.cn/scripts/592240/nexusmods%20-%20hidden%20mod%20card.user.js
// @updateURL https://update.greasyfork.org.cn/scripts/592240/nexusmods%20-%20hidden%20mod%20card.meta.js
// ==/UserScript==
(function() {
    'use strict';
    // ============================================================
    // 语言包
    // ============================================================
    const LANG = {
        cn:{
            BTN_TEXT: '✕ 隐藏',
            UNHIDE_TEXT: '↩ 恢复',
            CLEAR_TEXT: '🗑 清空全部',
            RESCAN_TEXT: '🔄手动刷新名称',
            EMPTY_TEXT: '暂无隐藏mod',
            MENU_TITLE:'📦 管理隐藏mod',
            PANEL_HEAD:'📦 已隐藏mod',
            CONFIRM_CLEAR:'确定要显示所有隐藏mod吗?',
            TOAST_HIDE:'已隐藏',
            TOAST_SHOW:'已显示',
            TOAST_NO_HIDDEN:'没有已隐藏mod',
            TOAST_CLEAR:'已显示被隐藏的',
            TOAST_RESCAN:'手动刷新完成',
            LABEL_LANG:"语言",
        },
        en:{
            BTN_TEXT: '✕ hide',
            UNHIDE_TEXT: '↩ restore',
            CLEAR_TEXT: '🗑 clear all',
            RESCAN_TEXT: '🔄rescan names',
            EMPTY_TEXT: 'no hidden mods',
            MENU_TITLE:'📦 hidden mod manager',
            PANEL_HEAD:'📦 hidden mods',
            CONFIRM_CLEAR:'u sure u want to restore all hidden mods?',
            TOAST_HIDE:'hidden ',
            TOAST_SHOW:'restored ',
            TOAST_NO_HIDDEN:'no hidden mod',
            TOAST_CLEAR:'restored ',
            TOAST_RESCAN:'rescan finished',
            LABEL_LANG:"language",
        }
    };
    //读取保存语言，默认中文
    let currentLang = GM_getValue("nexus_script_lang","cn");
    function t(key){
        return LANG[currentLang][key];
    }
    function switchLang(){
        currentLang = currentLang === "cn" ? "en":"cn";
        GM_setValue("nexus_script_lang",currentLang);
        refreshAllUIText();
    }
    // ============================================================
    // 配置
    // ============================================================
    const CONFIG = {
        STORAGE_KEY: 'nexus_hidden_mods',
    };
    // ============================================================
    // 日志（简洁）
    // ============================================================
    const log = (...args) => console.log('[nexushide]', ...args);
    let scanLock = false;
    // ============================================================
    // 样式
    // ============================================================
    GM_addStyle(`
        .nexus-hide-btn {
            display: inline-block !important;
            margin-left: 8px !important;
            padding: 0 8px !important;
            font-size: 12px !important;
            font-weight: 500 !important;
            color: #e8e8e8 !important;
            background: rgba(40, 40, 40, 0.9) !important;
            border: 1px solid #666 !important;
            border-radius: 4px !important;
            cursor: pointer !important;
            user-select: none !important;
            line-height: 1.8 !important;
            vertical-align: middle !important;
            font-family: inherit !important;
            text-shadow: 0 1px 2px rgba(0,0,0,0.6) !important;
        }
        .nexus-hide-btn:hover {
            background: rgba(80, 80, 80, 0.9) !important;
            border-color: #888 !important;
        }
        .nexus-hide-btn.hidden {
            color: #6bff6b !important;
            border-color: #4a8a4a !important;
        }
        .nexus-hide-btn.hidden:hover {
            color: #ff6b6b !important;
            border-color: #ff6b6b !important;
        }
        .nexus-mod-hidden {
            display: none !important;
        }
        .nexus-menu-toggle {
            position: fixed;
            top: 70px;
            right: 20px;
            z-index: 999999;
            padding: 8px 16px;
            font-size: 14px;
            font-weight: 600;
            color: #fff;
            background: #2a2a2a;
            border: 1px solid #4a4a4a;
            border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 4px 16px rgba(0,0,0,0.5);
            font-family: 'Segoe UI', sans-serif;
            user-select: none;
        }
        .nexus-menu-toggle .badge {
            display: inline-block;
            margin-left: 6px;
            padding: 0 8px;
            font-size: 12px;
            font-weight: 700;
            color: #fff;
            background: #e74c3c;
            border-radius: 12px;
            line-height: 20px;
            min-width: 20px;
            text-align: center;
        }
        .nexus-menu-panel {
            position: fixed;
            top: 120px;
            right: 20px;
            z-index: 999998;
            width: 360px;
            max-height: 480px;
            background: #1e1e1e;
            border: 1px solid #3a3a3a;
            border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.7);
            padding: 16px 0;
            font-family: 'Segoe UI', sans-serif;
            color: #e0e0e0;
            display: none;
            overflow: hidden;
            flex-direction: column;
        }
        .nexus-menu-panel.open { display: flex; }
        .nexus-menu-panel .panel-header {
            display: flex;
            justify-content: space-between;
            padding: 0 18px 12px 18px;
            border-bottom: 1px solid #333;
            flex-shrink: 0;
        }
        .nexus-menu-panel .panel-header h3 { margin: 0; font-size: 16px; }
        .nexus-menu-panel .panel-header .close-btn {
            background: none;
            border: none;
            color: #888;
            font-size: 20px;
            cursor: pointer;
        }
        .nexus-menu-panel .panel-header .close-btn:hover { color: #fff; }
        .nexus-menu-panel .panel-list {
            flex: 1;
            overflow-y: auto;
            padding: 8px 12px;
            max-height: 320px;
        }
        .nexus-menu-panel .panel-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 10px;
            margin-bottom: 4px;
            background: #2a2a2a;
            border-radius: 6px;
        }
        .nexus-menu-panel .panel-item .mod-info {
            display: flex;
            flex-direction: column;
            overflow: hidden;
            flex: 1;
        }
        .nexus-menu-panel .panel-item .mod-name {
            font-size: 13px;
            font-weight: 500;
            color: #e8e8e8;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .nexus-menu-panel .panel-item .mod-game {
            font-size: 11px;
            color: #888;
        }
        .nexus-menu-panel .panel-item .unhide-btn {
            flex-shrink: 0;
            margin-left: 12px;
            padding: 2px 12px;
            font-size: 12px;
            color: #6bff6b;
            background: transparent;
            border: 1px solid #3a6a3a;
            border-radius: 4px;
            cursor: pointer;
        }
        .nexus-menu-panel .panel-item .unhide-btn:hover {
            background: rgba(107,255,107,0.12);
        }
        .nexus-menu-panel .panel-empty {
            padding: 32px 16px;
            text-align: center;
            color: #666;
            font-size: 14px;
        }
        .nexus-menu-panel .panel-footer {
            padding: 10px 18px 0 18px;
            border-top: 1px solid #333;
            flex-shrink: 0;
            display: flex;
            gap:8px;
            justify-content: flex-end;
            flex-wrap:wrap;
        }
        .nexus-menu-panel .lang-row{
            padding:8px 18px;
            border-top:1px solid #333;
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-shrink:0;
        }
        .nexus-menu-panel .lang-btn{
            padding:3px 10px;
            font-size:12px;
            background:#253850;
            border:1px solid #446088;
            border-radius:6px;
            color:#fff;
            cursor:pointer;
        }
        .nexus-menu-panel .lang-btn:hover{
            background:#304b6b;
        }
        .nexus-menu-panel .panel-footer .clear-btn,
        .nexus-menu-panel .panel-footer .rescan-btn {
            padding: 4px 14px;
            font-size: 12px;
            color: #ff6b6b;
            background: transparent;
            border: 1px solid #6a3a3a;
            border-radius: 4px;
            cursor: pointer;
        }
        .nexus-menu-panel .panel-footer .rescan-btn{
            color:#70c8ff;
            border-color:#2b5b80;
        }
        .nexus-menu-panel .panel-footer .clear-btn:hover {
            background: rgba(255,107,107,0.12);
        }
        .nexus-menu-panel .panel-footer .rescan-btn:hover{
            background:rgba(112,200,255,0.12);
        }
        @media (max-width: 600px) {
            .nexus-menu-panel { right: 10px; left: 10px; width: auto; top: 100px; }
            .nexus-menu-toggle { right: 10px; top: 60px; padding: 6px 12px; font-size: 12px; }
        }
        .nexus-toast{
            position: fixed;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 1000000;
            padding: 10px 24px;
            background: #1e1e1e;
            color: #e0e0e0;
            borderRadius: 8px;
            fontSize: 14px;
            fontFamily: 'Segoe UI, sans-serif';
            border: 1px solid #3a3a3a;
            boxShadow: 0 4px 20px rgba(0,0,0,0.6);
            opacity: 0;
            transition: opacity 0.3s ease;
            maxWidth: 90%;
            textAlign: center;
            pointer-events: none;
        }
    `);
    // ============================================================
    // 存储
    // ============================================================
    const storage = {
        get() {
            try {
                return JSON.parse(GM_getValue(CONFIG.STORAGE_KEY, '[]'));
            } catch { return []; }
        },
        set(list) {
            GM_setValue(CONFIG.STORAGE_KEY, JSON.stringify(list));
        },
        add(id, name, game) {
            const list = this.get();
            if (list.some(item => item.id === id)) return false;
            list.push({ id: String(id), name: name || null, game: game || '未知游戏' });
            this.set(list);
            return true;
        },
        remove(id) {
            const list = this.get();
            const filtered = list.filter(item => item.id !== String(id));
            if (filtered.length === list.length) return false;
            this.set(filtered);
            return true;
        },
        has(id) {
            return this.get().some(item => item.id === String(id));
        },
        clear() {
            this.set([]);
        },
        count() {
            return this.get().length;
        },
        updateModName(modId,newName){
            const list=this.get();
            const target=list.find(x=>x.id===String(modId));
            if(target && newName && newName.length>0){
                target.name=newName;
                this.set(list);
                return true;
            }
            return false;
        },
        updateGameName(modId,gameName){
            const list=this.get();
            const target=list.find(x=>x.id===String(modId));
            if(target && gameName && gameName.length>0){
                target.game=gameName;
                this.set(list);
                return false;
            }
            return false;
        },
        getById(id){
            return this.get().find(x=>x.id===String(id));
        }
    };
    // ============================================================
    // 工具函数
    // ============================================================
    // 已移除横杠拆分+首字母大写，直接原样返回slug
    function formatGameSlug(slug){
        return slug;
    }
    function cleanText(str){
        return str.replace(/[\n\r\t]+/g," ").replace(/\s+/g," ").trim();
    }
    function getGameByUrl(){
        const match = location.pathname.match(/^\/games\/([^\/]+)/);
        if(!match) return null;
        return formatGameSlug(match[1]);
    }
    function getModNameFromLink(link){
        let card=link.closest('li,article,.card,.mod-tile,[class*=mod-card],[class*=item-card]');
        const titleSelectors=[
            '.mod-tile__title a',
            '.mod-tile__title',
            'h3 a','h3','h4 a','h4','[data-testid*="title"]','.name','.mod-name'
        ];
        if(card){
            for(let sel of titleSelectors){
                const el=card.querySelector(sel);
                if(el){
                    const t=cleanText(el.textContent);
                    if(t.length>=2) return t;
                }
            }
        }
        if(link.title){
            const t=cleanText(link.title);
            if(t.length>=2) return t;
        }
        let rawText=cleanText(link.textContent);
        if(rawText.length>=2) return rawText;
        return null;
    }
    function getGameFromCard(link){
        const card=link.closest('li,article,.card,.mod-tile,[class*=mod-card]');
        if(!card) return null;
        const gameSelectors = ['.game-name','[data-game]','.mod-game','.tile-game'];
        for(let sel of gameSelectors){
            const el = card.querySelector(sel);
            if(el){
                const t = cleanText(el.textContent);
                if(t.length>=2) return t;
            }
        }
        return null;
    }
    function resolveGameName(link,href){
        let g = getGameFromCard(link);
        if(g) return g;
        g = getGameByUrl();
        if(g) return g;
        const gameMatch = href.match(/\/games\/([^/]+)\//);
        if(gameMatch){
            g = formatGameSlug(gameMatch[1]);
            return g;
        }
        return currentLang==="cn"?"未知游戏":"unknown game";
    }
    async function rescanCurrentPageNames(){
        if(scanLock) return;
        scanLock=true;
        await new Promise(r=>setTimeout(r,50));
        const links = document.querySelectorAll('a[href*="/mods/"]');
        let updateCount=0;
        links.forEach(link=>{
            const href=link.getAttribute('href');
            if(!href) return;
            const m=href.match(/\/mods\/(\d+)/);
            if(!m) return;
            const modId=m[1];
            const realName=getModNameFromLink(link);
            if(realName){
                const ok=storage.updateModName(modId,realName);
                if(ok) updateCount++;
            }
            const realGame = resolveGameName(link,href);
            if(realGame){
                storage.updateGameName(modId,realGame);
            }
        })
        renderPanel();
        scanLock=false;
        return updateCount;
    }
    // ============================================================
    // 主逻辑
    // ============================================================
    let menuOpen = false;
    //【新增】全局刷新全部卡片隐藏按钮文字(不是AI写这个干哈?)
    function refreshAllHideButtonText(){
        document.querySelectorAll('.nexus-hide-btn').forEach(btn=>{
            const mid = btn.dataset.modId;
            const hidden = storage.has(mid);
            if(hidden){
                btn.textContent = currentLang==="cn"?"已隐藏":"hidden";
            }else{
                btn.textContent = t("BTN_TEXT");
            }
        })
    }
    function refreshAllUIText(){
        const toggleBtn=document.getElementById('nexus-menu-toggle');
        if(toggleBtn){
            const badge=toggleBtn.querySelector('.badge');
            toggleBtn.innerHTML = `${t("MENU_TITLE")}<span class="badge">${storage.count()}</span>`;
        }
        const panelHead=document.querySelector(".nexus-menu-panel .panel-header h3");
        if(panelHead) panelHead.innerText = t("PANEL_HEAD");
        const rescanBtn=document.getElementById("nexus-rescan-name");
        if(rescanBtn) rescanBtn.innerText = t("RESCAN_TEXT");
        const clearBtn=document.getElementById("nexus-menu-clear");
        if(clearBtn) clearBtn.innerText = t("CLEAR_TEXT");
        const langLabel = document.querySelector(".nexus-lang-label");
        if(langLabel) langLabel.innerText = t("LABEL_LANG");
        const langBtn=document.getElementById("nexus-inner-lang-btn");
        if(langBtn) langBtn.innerText = currentLang==="cn"?"english":"中文";
        renderPanel();
        refreshAllHideButtonText();
    }
    function ensureSingleMenu(){
        if(!document.getElementById('nexus-menu-toggle') || !document.getElementById('nexus-menu-panel')){
            injectMenuUI();
            updateBadge();
        }
    }
    //【优化】只新增缺失按钮，不全部删除重建
    function renderHideButtons() {
        const processedModIds = new Set();
        const links = document.querySelectorAll('a[href*="/mods/"]');
        links.forEach(link => {
            const href = link.getAttribute('href');
            if (!href) return;
            const match = href.match(/\/mods\/(\d+)/);
            if (!match) return;
            const modId = match[1];
            if (processedModIds.has(modId)) return;
            processedModIds.add(modId);
            //已经存在按钮直接跳过，不再重建
            if(link.nextElementSibling?.dataset?.modId === modId) return;
            let modName = getModNameFromLink(link);
            if(modName){
                storage.updateModName(modId,modName);
            }
            let gameName = resolveGameName(link,href);
            const isHidden = storage.has(modId);
            const btn = document.createElement('button');
            btn.className = `nexus-hide-btn${isHidden ? ' hidden' : ''}`;
            btn.textContent = isHidden ? (currentLang==="cn"?"已隐藏":"hidden") : t("BTN_TEXT");
            btn.dataset.modId = modId;
            btn.dataset.modName = modName;
            btn.dataset.gameName = gameName;
            link.after(btn);
        });
        applyHiddenStyle();
    }
    //【全局事件委托】所有隐藏按钮点击在这里统一处理，彻底解决点击失效
    document.body.addEventListener("click",async function(e){
        const btn = e.target.closest(".nexus-hide-btn");
        if(!btn) return;
        e.stopPropagation();
        e.preventDefault();
        const id = btn.dataset.modId;
        if (storage.has(id)) {
            storage.remove(id);
            updateCardVisibility(id, false);
            updateBadge();
            renderPanel();
            const item = storage.getById(id);
            const dispName = item?.name ?? `mod ${id}`;
            showToast(`${t("TOAST_SHOW")}${dispName}`);
        } else {
            storage.add(id, btn.dataset.modName, btn.dataset.gameName);
            updateCardVisibility(id, true);
            updateBadge();
            await rescanCurrentPageNames();
            const item = storage.getById(id);
            const dispName = item?.name ?? `mod ${id}`;
            showToast(`${t("TOAST_HIDE")}${dispName}`);
            renderPanel();
        }
        updateSingleButtonState(id);
    })
    function updateCardVisibility(modId, hide) {
        const links = document.querySelectorAll('a[href*="/mods/' + modId + '"]');
        links.forEach(link => {
            let container = link.closest('li') || link.closest('article') || link.closest('.mod-tile') || link.closest('[class*="mod"]') || link.closest('.card') || link.closest('.item');
            if (container) {
                container.classList.toggle('nexus-mod-hidden', hide);
            }
        });
    }
    function updateSingleButtonState(modId) {
        const btns = document.querySelectorAll('.nexus-hide-btn[data-mod-id="' + modId + '"]');
        btns.forEach(btn => {
            const hidden = storage.has(modId);
            btn.textContent = hidden ? (currentLang==="cn"?"已隐藏":"hidden") : t("BTN_TEXT");
            btn.classList.toggle('hidden', hidden);
        });
    }
    function applyHiddenStyle(){
        const hiddenIds = storage.get().map(item => item.id);
        hiddenIds.forEach(id => {
            const links = document.querySelectorAll('a[href*="/mods/' + id + '"]');
            links.forEach(link => {
                let container = link.closest('li') || link.closest('article') || link.closest('.mod-tile') || link.closest('[class*="mod"]') || link.closest('.card') || link.closest('.item');
                if (container) {
                    container.classList.add('nexus-mod-hidden');
                }
            });
        });
    }
    function updateBadge() {
        const toggle = document.getElementById('nexus-menu-toggle');
        if (!toggle) return;
        const badge = toggle.querySelector('.badge');
        if (badge) {
            const count = storage.count();
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        }
    }
    function renderPanel() {
        const list = document.getElementById('nexus-menu-list');
        if (!list) return;
        const items = storage.get();
        if (items.length === 0) {
            list.innerHTML = `<div class="panel-empty">${t("EMPTY_TEXT")}</div>`;
            return;
        }
        let html = '';
        for (const item of items) {
            const displayName = item.name ?? `mod ${item.id}`;
            const game = item.game || (currentLang==="cn"?"未知游戏":"unknown game");
            const id = item.id;
            html += `
                <div class="panel-item" data-mod-id="${id}">
                    <div class="mod-info">
                        <span class="mod-name">${escapeHtml(displayName)}</span>
                        <span class="mod-game">${escapeHtml(game)}</span>
                    </div>
                    <button class="unhide-btn" data-mod-id="${id}">${t("UNHIDE_TEXT")}</button>
                </div>
            `;
        }
        list.innerHTML = html;
        list.querySelectorAll('.unhide-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id = this.dataset.modId;
                const item = storage.getById(id);
                if (item) {
                    storage.remove(id);
                    const links = document.querySelectorAll('a[href*="/mods/' + id + '"]');
                    links.forEach(link => {
                        let container = link.closest('li') || link.closest('article') || link.closest('.mod-tile') || link.closest('[class*="mod"]') || link.closest('.card') || link.closest('.item');
                        if (container) container.classList.remove('nexus-mod-hidden');
                    });
                    document.querySelectorAll('.nexus-hide-btn[data-mod-id="' + id + '"]').forEach(b => {
                        b.textContent = t("BTN_TEXT");
                        b.classList.remove('hidden');
                    });
                    updateBadge();
                    renderPanel();
                    const dispName = item.name ?? `mod ${id}`;
                    showToast(`${t("TOAST_SHOW")}${dispName}`);
                }
            });
        });
    }
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    function showToast(message) {
        const existing = document.querySelector('.nexus-toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.className = 'nexus-toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        requestAnimationFrame(() => { toast.style.opacity = '1'; });
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }
    function injectMenuUI() {
        document.getElementById('nexus-menu-toggle')?.remove();
        document.getElementById('nexus-menu-panel')?.remove();
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'nexus-menu-toggle';
        toggleBtn.className = 'nexus-menu-toggle';
        toggleBtn.innerHTML = `${t("MENU_TITLE")}<span class="badge">${storage.count()}</span>`;
        toggleBtn.addEventListener('click', async function() {
            const panel = document.getElementById('nexus-menu-panel');
            if (!panel) return;
            if (menuOpen) {
                panel.classList.remove('open');
                menuOpen = false;
            } else {
                panel.classList.add('open');
                menuOpen = true;
                await rescanCurrentPageNames();
                renderPanel();
            }
        });
        document.body.appendChild(toggleBtn);
        const panel = document.createElement('div');
        panel.id = 'nexus-menu-panel';
        panel.className = 'nexus-menu-panel';
        panel.innerHTML = `
            <div class="panel-header">
                <h3>${t("PANEL_HEAD")}</h3>
                <button class="close-btn" id="nexus-menu-close">✕</button>
            </div>
            <div class="panel-list" id="nexus-menu-list">
                <div class="panel-empty">${t("EMPTY_TEXT")}</div>
            </div>
            <div class="panel-footer">
                <button class="rescan-btn" id="nexus-rescan-name">${t("RESCAN_TEXT")}</button>
                <button class="clear-btn" id="nexus-menu-clear">${t("CLEAR_TEXT")}</button>
            </div>
            <div class="lang-row">
                <span class="nexus-lang-label">${t("LABEL_LANG")}</span>
                <button id="nexus-inner-lang-btn" class="lang-btn">${currentLang==="cn"?"english":"中文"}</button>
            </div>
        `;
        document.body.appendChild(panel);
        document.getElementById('nexus-menu-close').addEventListener('click', function() {
            document.getElementById('nexus-menu-panel').classList.remove('open');
            menuOpen = false;
        });
        document.getElementById("nexus-inner-lang-btn").addEventListener("click",switchLang);
        document.getElementById('nexus-rescan-name').addEventListener('click',async ()=>{
            await rescanCurrentPageNames();
            showToast(t("TOAST_RESCAN"));
        });
        document.getElementById('nexus-menu-clear').addEventListener('click', function() {
            if (storage.count() === 0) {
                showToast(t("TOAST_NO_HIDDEN"));
                return;
            }
            if (!confirm(t("CONFIRM_CLEAR"))) return;
            const items = storage.get();
            const ids = items.map(item => item.id);
            storage.clear();
            ids.forEach(id => {
                document.querySelectorAll('a[href*="/mods/' + id + '"]').forEach(link => {
                    let container = link.closest('li') || link.closest('article') || link.closest('.mod-tile') || link.closest('[class*="mod"]') || link.closest('.card') || link.closest('.item');
                    if (container) container.classList.remove('nexus-mod-hidden');
                });
                document.querySelectorAll('.nexus-hide-btn[data-mod-id="' + id + '"]').forEach(b => {
                    b.textContent = t("BTN_TEXT");
                    b.classList.remove('hidden');
                });
            });
            updateBadge();
            renderPanel();
            showToast(`${t("TOAST_CLEAR")}${ids.length}${currentLang==="cn"?"个mod":" mods"}`);
        });
        document.addEventListener('click', function(e) {
            const panel = document.getElementById('nexus-menu-panel');
            const toggle = document.getElementById('nexus-menu-toggle');
            if (menuOpen && panel && !panel.contains(e.target) && !toggle.contains(e.target)) {
                panel.classList.remove('open');
                menuOpen = false;
            }
        });
    }
    // 初始化
    function init() {
        log('脚本启动 v1.9.4');
        injectMenuUI();
        renderHideButtons();
        updateBadge();
        let observer = new MutationObserver(() => {
            clearTimeout(window._nexusTimer);
            window._nexusTimer = setTimeout(() => {
                ensureSingleMenu();
                renderHideButtons();
                updateBadge();
                if (menuOpen) renderPanel();
            },220);
        });
        observer.observe(document.body, { childList: true, subtree: true });
        let lastUrl = location.href;
        setInterval(() => {
            if(location.href !== lastUrl){
                lastUrl = location.href;
                setTimeout(()=>{
                    ensureSingleMenu();
                    renderHideButtons();
                    updateBadge();
                    if(menuOpen) renderPanel();
                },450)
            }
        },1000);
    }
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }
})();
