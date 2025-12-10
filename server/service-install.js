const path = require('path');
const Service = require('node-windows').Service;
const svc = new Service({
    name: 'OpEzeeLauncher',
    description: 'OpEzee Launcher Server',
    script: path.join(__dirname, 'app.js'),
    nodeOptions: ['--harmony', '--max_old_space_size=4096']
});

const action = process.argv[2];

if (action === 'install') {
    svc.on('install', function () {
        console.log('Service installed');
        svc.start();
    });
    svc.install();
} else if (action === 'uninstall') {
    svc.on('uninstall', function () {
        console.log('Service uninstalled');
    });
    svc.uninstall();
} else {
    console.log('Usage: node service-install.js [install|uninstall]');
}
