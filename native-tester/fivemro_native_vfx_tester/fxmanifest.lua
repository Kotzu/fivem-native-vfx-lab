fx_version 'cerulean'
game 'gta5'
author 'FiveM.ro'
description 'Native VFX Lab 3.8 — persistent workspace, refined Kinetic Resonance and anatomical trails'
version '3.8.0'
ui_page 'html/index.html'
files {'html/index.html', 'html/style.css', 'html/app.js', 'html/catalog.json', 'world/assets/*.png','world/clips/*.json','world/clips/*.png','ember/assets/*.png'}
shared_scripts {'predator/config.lua','predator/shared.lua'}
client_scripts {'world/world-fx.js', 'world/client.js', 'ember/metadata.lua', 'ember/trail-core.js', 'ember/styles.js', 'ember/kinetic.js', 'ember/blood-peel.js', 'ember/auto-shoe.js', 'ember/client.js', 'predator/client.lua', 'catalog.lua', 'client.lua'}
server_scripts {'server.lua','predator/server.lua'}
nui_callback_strict_mode 'true'
