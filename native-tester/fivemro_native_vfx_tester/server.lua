RegisterCommand('vfxlab', function(source)
    if source > 0 then TriggerClientEvent('fivemro_vfxlab:open', source) end
end, true)
