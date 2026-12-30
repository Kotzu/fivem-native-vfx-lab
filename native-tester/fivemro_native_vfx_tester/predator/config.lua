VFX_PREDATOR_CONFIG = {}
VFX_PREDATOR_CONFIG.Key = 'F7'
VFX_PREDATOR_CONFIG.Ace = 'fivemro.predator'
VFX_PREDATOR_CONFIG.TransitionMs = 1800
VFX_PREDATOR_CONFIG.AttackCooldownMs = 30000
VFX_PREDATOR_CONFIG.DamageCooldownMs = 5000
VFX_PREDATOR_CONFIG.Range = 100.0
VFX_PREDATOR_CONFIG.ScanMs = 250
VFX_PREDATOR_CONFIG.DefaultProfile = 'adaptive'
VFX_PREDATOR_CONFIG.Profiles = {
    adaptive = { idle = 0, walk = 51, run = 102 },
    ghost = { idle = 51, walk = 102, run = 153 }
}
VFX_PREDATOR_CONFIG.WalkSpeed = 0.15
VFX_PREDATOR_CONFIG.RunSpeed = 3.0
VFX_PREDATOR_CONFIG.DisableInVehicles = true
VFX_PREDATOR_CONFIG.DisableInWater = true
VFX_PREDATOR_CONFIG.Ptfx = {
    Enabled = true,
    Dictionary = 'core',
    Effect = 'ent_amb_foundry_heat_haze',
    LoadTimeoutMs = 4000,
    RetryMs = 10000,
    IdleAlpha = 0.06,
    WalkAlpha = 0.18,
    RunAlpha = 0.28,
    Bones = { { id = 24818, scale = 0.14 }, { id = 11816, scale = 0.12 } }
}
-- Test permissions: command.vfxlab, dedicated ACE or server-console `predatorgrant ID`. No database required.
-- Optional framework permissions are checked on the server only.
VFX_PREDATOR_CONFIG.JobAccess = { Enabled = false, RequireOnDuty = true, Jobs = { police = 3, swat = 0 } }
