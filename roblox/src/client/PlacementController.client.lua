--!strict
-- Starter PlacementController skeleton for Bibitopia TD (Client).
-- Raycasts pointer onto the board and sends PlaceGuardian requests to the server.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GuardianData = require(Shared:WaitForChild("GuardianData"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local placeRemote = Remotes:WaitForChild("PlaceGuardian") :: RemoteEvent

local localPlayer = Players.LocalPlayer
local selectedGuardianId: string? = "cipoalho" -- Default starter for quick testing

local function raycastBoard(screenPos: Vector2): Vector3?
	local camera = Workspace.CurrentCamera
	if not camera then
		return nil
	end

	local ray = camera:ViewportPointToRay(screenPos.X, screenPos.Y)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	if localPlayer.Character then
		params.FilterDescendantsInstances = { localPlayer.Character }
	end

	local result = Workspace:Raycast(ray.Origin, ray.Direction * 500, params)
	if result then
		return result.Position
	end
	return nil
end

UserInputService.InputBegan:Connect(function(input: InputObject, gameProcessed: boolean)
	if gameProcessed then
		return
	end

	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		if not selectedGuardianId then
			return
		end
		local def = GuardianData.Get(selectedGuardianId)
		if not def then
			return
		end

		local hitPos = raycastBoard(Vector2.new(input.Position.X, input.Position.Y))
		if hitPos then
			placeRemote:FireServer(def.id, hitPos)
		end
	end
end)

-- TODO: Add ScreenGui hotbar to switch selectedGuardianId, plus a local ghost preview & range ring.
