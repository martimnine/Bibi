--!strict
-- Starter PlacementService skeleton for Bibitopia TD (Server-Authoritative).
-- Validates guardian placement, gold cost, team slot cap, and minimum spacing.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GuardianData = require(Shared:WaitForChild("GuardianData"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local placeRemote = Remotes:FindFirstChild("PlaceGuardian") :: RemoteEvent?
if not placeRemote then
	local created = Instance.new("RemoteEvent")
	created.Name = "PlaceGuardian"
	created.Parent = Remotes
	placeRemote = created
end

export type PlacedGuardian = {
	slotId: string,
	ownerUserId: number,
	guardianId: string,
	position: Vector3,
	stars: number,
	targeting: string,
}

local playerGold: { [number]: number } = {}
local placedGuardians: { PlacedGuardian } = {}
local nextSlotUid = 0

Players.PlayerAdded:Connect(function(player: Player)
	playerGold[player.UserId] = GuardianData.Config.INITIAL_GOLD
	player:SetAttribute("Gold", playerGold[player.UserId])
end)

Players.PlayerRemoving:Connect(function(player: Player)
	playerGold[player.UserId] = nil
end)

local function countPlayerGuardians(userId: number): number
	local count = 0
	for _, tower in ipairs(placedGuardians) do
		if tower.ownerUserId == userId then
			count += 1
		end
	end
	return count
end

local function isTooCloseToExisting(worldPos: Vector3): boolean
	local minStuds = GuardianData.Config.TOWER_MIN_SPACING * GuardianData.Config.STUDS_PER_UNIT
	for _, tower in ipairs(placedGuardians) do
		local flatDelta = Vector3.new(worldPos.X - tower.position.X, 0, worldPos.Z - tower.position.Z)
		if flatDelta.Magnitude < minStuds then
			return true
		end
	end
	return false
end

if placeRemote then
	placeRemote.OnServerEvent:Connect(function(player: Player, guardianId: unknown, worldPos: unknown)
		if typeof(guardianId) ~= "string" or typeof(worldPos) ~= "Vector3" then
			return
		end

		local def = GuardianData.Get(guardianId)
		if not def then
			warn("[PlacementService] Invalid guardianId:", guardianId)
			return
		end

		local gold = playerGold[player.UserId] or 0
		if gold < def.cost then
			return
		end

		if countPlayerGuardians(player.UserId) >= GuardianData.Config.MAX_TEAM_SLOTS then
			return
		end

		if isTooCloseToExisting(worldPos) then
			return
		end

		-- TODO: Validate board bounds, grid cell kind (block path/start/end), and obstacles from StageData.

		playerGold[player.UserId] = gold - def.cost
		player:SetAttribute("Gold", playerGold[player.UserId])

		nextSlotUid += 1
		local record: PlacedGuardian = {
			slotId = "slot_" .. tostring(nextSlotUid),
			ownerUserId = player.UserId,
			guardianId = def.id,
			position = worldPos,
			stars = 1,
			targeting = "first",
		}
		table.insert(placedGuardians, record)

		-- TODO: Spawn guardian 3D Model at worldPos and register with CombatService.
	end)
end
