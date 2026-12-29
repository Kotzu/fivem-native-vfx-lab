fx_version 'cerulean'
game 'gta5'
author 'FiveM.ro'
description 'Native VFX Lab 3.0 — synchronized catalog and world-space renderer'
version '3.0.0'
ui_page 'html/index.html'
files {'html/index.html', 'html/style.css', 'html/app.js', 'html/catalog.json', 'world/assets/*.png','world/clips/*.json','world/clips/*.png'}
client_scripts {'world/world-fx.js', 'world/client.js', 'catalog.lua', 'client.lua'}
server_script 'server.lua'
nui_callback_strict_mode 'true'
