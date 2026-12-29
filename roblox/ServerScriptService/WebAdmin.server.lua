-- KNOCK 13 Web Admin bridge. Place in ServerScriptService.
-- Enable Game Settings > Security > Allow HTTP Requests.
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local MessagingService = game:GetService("MessagingService")
local DataStoreService = game:GetService("DataStoreService")

local CONFIG = {
    PLACE_ID = 126582659426068,
    UNIVERSE_ID = 10795627514,
    OWNER_USER_ID = 11983459582,
    API_BASE = "https://YOUR-VERCEL-DOMAIN.vercel.app/api/roblox",
    API_SECRET = "PASTE_THE_SAME_LONG_SECRET_FROM_VERCEL",
    POLL_SECONDS = 8,
    PLAYER_SYNC_SECONDS = 60,
}
local banStore = DataStoreService:GetDataStore("KNOCK13_WebAdminBans_v1")
local titleStore = DataStoreService:GetDataStore("KNOCK13_WebAdminTitles_v1")
local seen = {}

local function request(method, path, body)
    local ok, response = pcall(function()
        return HttpService:RequestAsync({
            Url = CONFIG.API_BASE .. path,
            Method = method,
            Headers = {
                ["Content-Type"] = "application/json",
                ["x-knock13-secret"] = CONFIG.API_SECRET,
            },
            Body = body and HttpService:JSONEncode(body) or nil,
        })
    end)
    if not ok then warn("[KNOCK13] HTTP error:", response); return nil end
    if not response.Success then warn("[KNOCK13] API status:", response.StatusCode, response.Body); return nil end
    local decodedOk, decoded = pcall(function() return HttpService:JSONDecode(response.Body) end)
    if decodedOk then return decoded end
    return nil
end

local function applyTitle(player, title, color)
    local character = player.Character
    if not character then return end
    local head = character:FindFirstChild("Head")
    if not head then return end
    local old = head:FindFirstChild("KNOCK13_WebTitle")
    if old then old:Destroy() end
    if not title or title == "" then return end
    local gui = Instance.new("BillboardGui")
    gui.Name = "KNOCK13_WebTitle"
    gui.Size = UDim2.fromOffset(180, 34)
    gui.StudsOffset = Vector3.new(0, 2.8, 0)
    gui.AlwaysOnTop = true
    gui.MaxDistance = 100
    gui.Parent = head
    local label = Instance.new("TextLabel")
    label.BackgroundTransparency = 1
    label.Size = UDim2.fromScale(1, 1)
    label.Font = Enum.Font.GothamBold
    label.Text = title
    label.TextScaled = true
    label.TextStrokeTransparency = 0.35
    label.TextColor3 = Color3.fromHex(color or "#D94B55")
    label.Parent = gui
end

local function process(command)
    local kind = command.type
    if kind == "announcement" then
        local text = "【" .. tostring(command.title or "KNOCK 13") .. "】\\n" .. tostring(command.message or "")
        for _, player in ipairs(Players:GetPlayers()) do
            -- Replace this with your existing announcement RemoteEvent/UI if your map already has one.
            player:SetAttribute("KNOCK13_Announcement", text)
        end
        pcall(function()
            MessagingService:PublishAsync("KNOCK13_Announcement", text)
        end)
        return true, "Announcement sent to this server and published."
    elseif kind == "kick" then
        local target = Players:GetPlayerByUserId(tonumber(command.userId))
        if target then target:Kick("KNOCK 13 Moderation: " .. tostring(command.reason or "Moderator action")) end
        return true, target and "Player kicked." or "Player is not in this server."
    elseif kind == "ban" then
        local userId = tonumber(command.userId)
        if not userId then return false, "Invalid UserId" end
        local duration = tonumber(command.duration) or 0
        local ok, err = pcall(function()
            Players:BanAsync({
                UserIds = { userId },
                Duration = duration,
                DisplayReason = tostring(command.reason or "KNOCK 13 moderation"),
                PrivateReason = "KNOCK13 web admin",
                ApplyToUniverse = true,
                ExcludeAltAccounts = false,
            })
        end)
        if not ok then return false, tostring(err) end
        return true, "Roblox ban applied."
    elseif kind == "unban" then
        local ok, err = pcall(function()
            Players:UnbanAsync({UserIds = {tonumber(command.userId)}, ApplyToUniverse = true})
        end)
        if not ok then return false, tostring(err) end
        return true, "Roblox unban applied."
    elseif kind == "title" then
        local userId = tonumber(command.userId)
        if command.action == "remove" then
            pcall(function() titleStore:RemoveAsync(tostring(userId)) end)
            local target = Players:GetPlayerByUserId(userId)
            if target then applyTitle(target, nil) end
        else
            local record = {title = tostring(command.title or ""):sub(1, 30), color = tostring(command.color or "#D94B55")}
            titleStore:SetAsync(tostring(userId), record)
            local target = Players:GetPlayerByUserId(userId)
            if target then applyTitle(target, record.title, record.color) end
        end
        return true, "Title updated."
    end
    return false, "Unknown command type."
end

local function syncPlayer(player)
    request("POST", "/player", {userId = player.UserId, username = player.Name, jobId = game.JobId})
end

Players.PlayerAdded:Connect(function(player)
    task.spawn(syncPlayer, player)
    player.CharacterAdded:Connect(function()
        task.wait(1)
        local ok, record = pcall(function() return titleStore:GetAsync(tostring(player.UserId)) end)
        if ok and record then applyTitle(player, record.title, record.color) end
    end)
end)
for _, player in ipairs(Players:GetPlayers()) do task.spawn(syncPlayer, player) end

task.spawn(function()
    while task.wait(CONFIG.POLL_SECONDS) do
        local result = request("GET", "/poll")
        if result and type(result.commands) == "table" then
            for _, command in ipairs(result.commands) do
                if command.id and not seen[command.id] then
                    seen[command.id] = true
                    local ok, detail = process(command)
                    request("POST", "/ack", {id = command.id, status = ok and "done" or "failed", detail = tostring(detail)})
                end
            end
        end
    end
end)

task.spawn(function()
    while task.wait(CONFIG.PLAYER_SYNC_SECONDS) do
        for _, player in ipairs(Players:GetPlayers()) do task.spawn(syncPlayer, player) end
    end
end)

if game.PlaceId ~= CONFIG.PLACE_ID then
    warn("[KNOCK13] PlaceId tidak cocok. Script tetap aktif hanya untuk game yang dikonfigurasi.")
end
if game.GameId ~= CONFIG.UNIVERSE_ID then
    warn("[KNOCK13] UniverseId tidak cocok. Periksa konfigurasi game.")
end
print("[KNOCK13] Web Admin bridge loaded. Owner UserId:", CONFIG.OWNER_USER_ID, "Job:", game.JobId)