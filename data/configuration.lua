return {
    changeCharacterCommand = "changecharacter", -- this is the command to open the ui again and change your character, set to false if you want to disable.

    -- Character switching is refused while the current character is wanted (stars > 0), on the client (/changecharacter,
    -- the admin /character menu) and again on the server when a character is selected, so heat can't be dodged by
    -- swapping characters. Stars come from vMenu's wanted system (exports.vMenu:getWantedStars, then the state bags below).
    blockSwitchWhileWanted = true,
    wantedResources = { "vMenu.Enhanced", "vMenu" }, -- vMenu's resource name on your server; the first started one's getWantedStars export is used
    wantedStateKeys = { "vMenu:wanted", "mamba_wanted" }, -- player state bags holding the stars (a number, or a table with .stars)

    characterLimit = 5, -- max amount of characters that a player can create.

    logo = "logo.png", -- character screen logo.

    backgrounds = { -- background will randomly be set to one of these images.
        "background1.png",
        "background2.png",
        "background3.png"
    },

    -- ND is used for characters only, not as an economy: new characters start with nothing and no paychecks are paid.
    startingMoney = {
        cash = 0,
        bank = 0
    },
    paychecks = false, -- true pays the salaries in data/salaries.lua again.

    -- false: every character is a "Civilian" (LEO duty and permissions come from vMenu / ACE, not ND jobs).
    -- true: the department list from data/permissions.lua (Discord roles) is offered at creation again.
    departments = false,
}
