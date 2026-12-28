fx_version 'cerulean'
game 'gta5'
author 'FiveM.ro'
description 'Native VFX Lab 2.0 — synchronized catalog and world-space renderer'
version '2.0.0'
ui_page 'html/index.html'
files {'html/index.html', 'html/style.css', 'html/app.js', 'html/catalog.json', 'world/assets/*.png'}
client_scripts {'world/world-fx.js', 'world/client.js', 'catalog.lua', 'client.lua'}
server_script 'server.lua'
nui_callback_strict_mode 'true'
