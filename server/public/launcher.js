const API = location.origin.replace(/\/Launcher$/, '') + '/api';
const grid = document.getElementById('grid');
const loadingScreen = document.getElementById('loadingScreen');
const homeScreen = document.getElementById('homeScreen');
const settingsScreen = document.getElementById('settingsScreen');
const settingsBtn = document.getElementById('settingsBtn');
const backBtn = document.getElementById('backBtn');
const appsList = document.getElementById('appsList');
const openNativeDialogBtn = document.getElementById('openNativeDialog');

let currentLaunchedId = null;

async function loadApps() {
    const res = await fetch(API + '/apps');
    const apps = await res.json();
    grid.innerHTML = '';
    apps.forEach(a => {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.innerHTML = `<div style="font-size:24px">📦</div><div>${a.name}</div>`;
        tile.onclick = () => launchApp(a.id);
        grid.appendChild(tile);
    });

    // settings list
    appsList.innerHTML = '';
    apps.forEach(a => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${a.name}</strong> - ${a.exePath} ${a.parameter || ''} <button data-id="${a.id}">Delete</button>`;
        appsList.appendChild(li);
        li.querySelector('button').onclick = async (e) => {
            const id = e.target.dataset.id;
            await fetch(API + '/apps/' + id, { method: 'DELETE' });
            loadApps();
        }
    });
}

async function launchApp(id) {
    const res = await fetch(API + '/launch/' + id, { method: 'POST' });
    const data = await res.json();
    if (data.success || data.alreadyRunning) {
        currentLaunchedId = id;
        homeScreen.classList.add('hidden');
        loadingScreen.classList.remove('hidden');
    } else {
        alert('Launch error: ' + JSON.stringify(data));
    }
}

document.getElementById('homeBtn').onclick = async () => {
    if (currentLaunchedId) {
        await fetch(API + '/stop/' + currentLaunchedId, { method: 'POST' });
        currentLaunchedId = null;
    }
    loadingScreen.classList.add('hidden');
    homeScreen.classList.remove('hidden');
};

// settings UI wiring
settingsBtn.onclick = () => {
    homeScreen.classList.add('hidden');
    settingsScreen.classList.remove('hidden');
    loadApps();
};
backBtn.onclick = () => {
    settingsScreen.classList.add('hidden');
    homeScreen.classList.remove('hidden');
    loadApps();
};

document.getElementById('addApp').onclick = async () => {
    const name = document.getElementById('appName').value;
    const exePath = document.getElementById('exePath').value;
    const parameter = document.getElementById('appParam').value;
    if (!exePath) { alert('Exe path needed'); return; }
    await fetch(API + '/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, exePath, parameter })
    });
    document.getElementById('appName').value = '';
    document.getElementById('exePath').value = '';
    document.getElementById('appParam').value = '';
    loadApps();
};

// trigger native dialog helper (optional)
// this will open the electron helper if running on Windows host — it expects helper to call server API after selection
openNativeDialogBtn.onclick = async () => {
    // approach: the electron helper listens on a custom port or we simply ask the user to run helper on windows.
    alert('If you have the electron-helper running on the server machine it will open a native file dialog there and send the result automatically. Otherwise paste EXE path manually.');
};

loadApps();
