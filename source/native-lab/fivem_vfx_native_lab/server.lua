-- Isolated test servers only. This gate is not a production owner-ability permission system.
-- The command is deliberately disabled by default; it requires an ACE grant.
RegisterCommand('vfxlab', function(source)
    if source <= 0 then print('[FiveM VFX Lab] Run the command from a test client.'); return end
    if GetConvarInt('fivem_vfxlab_enabled', 0) ~= 1 then
        TriggerClientEvent('chat:addMessage', source, {args={'VFX Lab', 'Disabled: enable only on a development server.'}})
        return
    end
    TriggerClientEvent('fivem_vfxlab:open', source)
end, true)
