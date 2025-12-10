const { app, BrowserWindow, dialog } = require('electron');
const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));

function createWindow() {
    const win = new BrowserWindow({
        width: 400,
        height: 140,
        webPreferences: { nodeIntegration: true }
    });
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
    <body>
      <h3>OpEzee File Selector</h3>
      <button id="pick">Select .exe</button>
      <script>
        const {ipcRenderer} = require('electron');
        document.getElementById('pick').onclick = () => ipcRenderer.send('pick-file');
      </script>
    </body>
  `));
}

app.whenReady().then(() => {
    const { ipcMain } = require('electron');
    createWindow();

    ipcMain.on('pick-file', async (event) => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [{ name: 'Executables', extensions: ['exe'] }]
        });
        if (!canceled && filePaths.length > 0) {
            const exePath = filePaths[0];
            // post to local server (change port if needed)
            fetch('http://localhost:2354/api/apps', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: require('path').basename(exePath), exePath })
            }).then(() => {
                event.sender.send('done', 'ok');
            }).catch(err => {
                event.sender.send('done', 'error:' + err.message);
            });
        }
    });
});
