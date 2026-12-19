-- For support join my discord: https://discord.gg/Z9Mxu72zZ6

local config = {
    permissions = lib.load("data.permissions") or {},
    salaries = lib.load("data.salaries") or {},
    configuration = lib.load("data.configuration") or {
        characterLimit = 5,
        startingMoney = {
            cash = 0,
            bank = 0
        },
        paychecks = false,
        departments = false,
        blockSwitchWhileWanted = true,
        wantedResources = { "vMenu.Enhanced", "vMenu" },
        wantedStateKeys = { "vMenu:wanted", "mamba_wanted" }
    }
}

-- Shown as the only department when config.configuration.departments is false; never set as an ND job
local CIVILIAN = { name = "civilian", label = "Civilian" }

NDCore.enableMultiCharacter(true)

local function validateJob(source, job)
    if not job or not config.configuration.departments then return end

    local jobExists
    for k, v in pairs(config.permissions) do
        if k:lower() == job:lower() then
            jobExists = v
        end
    end

    if not jobExists then return end
    local info = NDCore.getPlayerServerInfo(source)
    local roles = info and info.discord and info.discord.roles or {}

    for i=1, #jobExists do
        local roleId = tostring(jobExists[i])
        if roleId == "0" or lib.table.contains(roles, roleId) then
            return true
        end
    end
end

-- Creating a new character.
lib.callback.register("ND_Characters:new", function(src, newCharacter)
    local count = 0
    local characters = NDCore.fetchAllCharacters(src)

    for _, __ in pairs(characters) do
        count += 1
    end

    if count >= config.configuration.characterLimit then return end

    local player = NDCore.newCharacter(src, {
        firstname = newCharacter.firstName,
        lastname = newCharacter.lastName,
        dob = newCharacter.dob,
        gender = newCharacter.gender,
        cash = config.configuration.startingMoney.cash,
        bank = config.configuration.startingMoney.bank,
        metadata = {
            ethnicity = newCharacter.ethnicity
        }
    })

    if validateJob(player.source, newCharacter.job) then
        player.jobInfo = player.setJob(newCharacter.job)
        if player.jobInfo then
            player.job = newCharacter.job
        end
    end

    player.save()
    return player
end)

lib.callback.register("ND_Characters:delete", function(src, characterId)
    local player = NDCore.fetchCharacter(characterId, src)
    return player and player.delete()
end)

local function getSalary(player)
    if not player or not player.job then return end
    
    local job = player.job:lower()
    for name, info in pairs(config.salaries) do
        if info.enabled and name:lower() == job then
            return info
        end
    end
end

CreateThread(function()
    -- No economy unless config.configuration.paychecks is true
    local payChecks = false
    for _, salary in pairs(config.configuration.paychecks and config.salaries or {}) do
        if salary.enabled then
            payChecks = true
            break
        end
    end

    local lastSalaryPayouts = {}
    while payChecks do
        Wait(60000)

        local time = os.time()
        for _, player in pairs(NDCore.getPlayers()) do
            local salaryInfo = getSalary(player) or config.salaries["default"] or config.salaries["DEFAULT"]
            local src = player.source
            local lastPayout = lastSalaryPayouts[src]

            if not lastPayout then
                lastSalaryPayouts[src] = time -- this will make it to where it won't pay the player until next interval which will prevent pay if switching characters everytime.
            end

            if salaryInfo and (not lastPayout or time-lastPayout > salaryInfo.interval*60) then                
                local salary = salaryInfo.amount or 100
                player.addMoney("bank", salary, "Salary")
                player.notify({
                    title = "Salary",
                    description = ("Received $%d."):format(salary),
                    type = "success",
                    icon = "sack-dollar"
                })
                lastSalaryPayouts[src] = time
            end

        end
    end
end)

lib.callback.register("ND_Characters:fetchCharacters", function(source)
    local characters = NDCore.fetchAllCharacters(source)
    local perms = {}
    local groups = NDCore.getConfig("groups") or {}

    if not config.configuration.departments then
        return characters, { CIVILIAN }
    end

    for job, _ in pairs(config.permissions) do
        if validateJob(source, job) then
            perms[#perms+1] = {
                name = job,
                label = groups[job]?.label or job
            }
        end
    end

    return characters, perms
end)

-- Wanted stars (0-5) of the player's current character: vMenu's server export first, then the player state bags
local function getWantedStars(src)
    for _, resource in ipairs(config.configuration.wantedResources or {}) do
        if GetResourceState(resource) == "started" then
            local ok, stars = pcall(function()
                return exports[resource]:getWantedStars(src)
            end)
            if ok and tonumber(stars) then
                return tonumber(stars)
            end
        end
    end

    local state = Player(src).state
    for _, key in ipairs(config.configuration.wantedStateKeys or {}) do
        local value = state[key]
        if type(value) == "table" then
            value = value.stars or value.level
        end
        if tonumber(value) and tonumber(value) > 0 then
            return tonumber(value)
        end
    end
    return 0
end

exports("getWantedStars", getWantedStars)

lib.callback.register("ND_Characters:canSwitch", function(src)
    if not config.configuration.blockSwitchWhileWanted then return true end
    return getWantedStars(src) <= 0
end)

RegisterNetEvent("ND_Characters:select", function(id)
    local src = source
    id = tonumber(id)
    if not id then return end

    -- Switching away from a wanted character is refused here too, so a modified client can't skip the client check
    local current = NDCore.getPlayer(src)
    if current and current.id ~= id and config.configuration.blockSwitchWhileWanted and getWantedStars(src) > 0 then
        TriggerClientEvent("ND_Characters:switchBlocked", src)
        return
    end

    NDCore.setActiveCharacter(src, id)
end)

RegisterNetEvent("ND_Characters:exitGame", function()
    local src = source
    DropPlayer(src, "Quit from main menu")
end)

RegisterNetEvent("ND_Characters:updateClothing", function(clothing)
    local src = source
    local player = NDCore.getPlayer(src)
    if not player or not clothing or type(clothing) ~= "table" then return end
    player.setMetadata("clothing", clothing)
end)
