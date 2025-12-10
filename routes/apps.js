const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const PORT = process.env.PORT || 2354;
const DATA_FILE = path.join(__dirname, 'data', 'apps.json');

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use('/Launcher', express.static(path.join(__dirname, 'public', 'launcher')));

// simple in-memory map of running processes: id -> { pid, process }
const running = {};

// ensure data folder + file exist
if (!fs.existsSync(path.join(__dirname, 'data'))) fs.mkdirSync(path.join(__dirname, 'data'));
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');

function readApps() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
        return [];
    }
}
function writeApps(list) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), 'utf8');
}

// API
app.get('/api/apps', (req, res) => {
    const apps = readApps();
    res.json(apps);
});

app.post('/api/apps', (req, res) => {
    const { name, exePath, parameter } = req.body;
    if (!exePath) return res.status(400).json({ error: 'exePath required' });
    const apps = readApps();
    const newApp = { id: uuidv4(), name: name || path.basename(exePath), exePath, parameter: parameter || '' };
    apps.push(newApp);
    writeApps(apps);
    res.json(newApp);
});

app.delete('/api/apps/:id', (req, res) => {
    const id = req.params.id;
    let apps = readApps();
    apps = apps.filter(a => a.id !== id);
    writeApps(apps);
    res.json({ success: true });
});

app.post('/api/launch/:id', (req, res) => {
    const id = req.params.id;
    const apps = readApps();
    const appEntry = apps.find(a => a.id === id);
    if (!appEntry) return res.status(404).json({ error: 'App not found' });

    // if already running, return info
    if (running[id] && running[id].pid) {
        return res.json({ alreadyRunning: true, pid: running[id].pid });
    }

    // spawn app
    try {
        const args = (appEntry.parameter || '').split(' ').filter(Boolean);
        // On Windows, spawn the exe directly
        const spawned = spawn(appEntry.exePath, args, {
            detached: true,
            stdio: 'ignore'
        });
        spawned.unref();
        running[id] = { pid: spawned.pid, startedAt: Date.now() };
        console.log(`Launched ${appEntry.exePath} (pid=${spawned.pid})`);
        return res.json({ success: true, pid: spawned.pid });
    } catch (err) {
        console.error('launch error', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/api/stop/:id', (req, res) => {
    const id = req.params.id;
    if (!running[id] || !running[id].pid) return res.json({ success: false, reason: 'not running' });
    const pid = running[id].pid;
    try {
        // on windows use taskkill
        if (process.platform === 'win32') {
            const tkill = spawn('taskkill', ['/PID', String(pid), '/T', '/F']);
            tkill.on('close', code => {
                delete running[id];
                res.json({ success: true, code });
            });
        } else {
            process.kill(pid, 'SIGTERM');
            delete running[id];
            res.json({ success: true });
        }
    } catch (err) {
        console.error('stop error', err);
        res.status(500).json({ error: err.message });
    }
});

// small health / info
app.get('/api/status', (req, res) => {
    res.json({ ok: true, running });
});

// serve launcher SPA index.html at /Launcher
app.get('/Launcher', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'launcher', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`OpEzee Launcher server started on port ${PORT}`);
    console.log(`Open http://<server-ip>:${PORT}/Launcher from a client device`);
});
