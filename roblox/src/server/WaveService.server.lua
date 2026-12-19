--!strict
-- Starter WaveService skeleton for Bibitopia TD (Server-Authoritative).
-- Owns wave state, enemy spawning, and path-progress ticks.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local EnemyData = require(Shared:WaitForChild("EnemyData"))
local GuardianData = require(Shared:WaitForChild("GuardianData"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local startWaveRemote = Remotes:FindFirstChild("StartWave") :: RemoteEvent?
if not startWaveRemote then
	local created = Instance.new("RemoteEvent")
	created.Name = "StartWave"
	created.Parent = Remotes
	startWaveRemote = created
end

export type ActiveEnemy = {
	id: string,
	kind: string,
	hp: number,
	maxHp: number,
	speed: number,
	armor: number,
	pathProgress: number,
}

-- Placeholder wave 1 ("Rota da Floresta" from src/game/data/waves.ts)
-- TODO: Replace with full WaveData ModuleScript ported from waves.ts.
local SAMPLE_WAVES = {
	[1] = {
		title = "Rota da Floresta",
		groups = {
			{ kind = "scout", count = 6, interval = 1.1 },
		},
	},
	[2] = {
		title = "Névoa da Torre",
		groups = {
			{ kind = "scout", count = 5, interval = 0.95 },
			{ kind = "wisp", count = 4, interval = 1.2 },
		},
	},
}

local currentWave = 0
local waveActive = false
local lives = GuardianData.Config.INITIAL_LIVES
local activeEnemies: { [string]: ActiveEnemy } = {}
local nextEnemyUid = 0

local function spawnEnemy(kind: string, waveNumber: number)
	local def = EnemyData.Defs[kind]
	if not def then
		warn("[WaveService] Unknown enemy kind:", kind)
		return
	end

	nextEnemyUid += 1
	local uid = string.format("enemy_%d_%d", waveNumber, nextEnemyUid)
	local scaledHp = EnemyData.ComputeScaledHp(kind, waveNumber, 1)

	activeEnemies[uid] = {
		id = uid,
		kind = kind,
		hp = scaledHp,
		maxHp = scaledHp,
		speed = def.speed,
		armor = def.armor,
		pathProgress = 0,
	}

	-- TODO: Instantiate enemy Model from ReplicatedStorage.Assets.Models[def.archetype]
	-- and replicate HP/position via Workspace folder or snapshot RemoteEvent.
end

local function runWave(waveNumber: number)
	local waveDef = SAMPLE_WAVES[waveNumber]
	if not waveDef then
		warn("[WaveService] No wave definition for wave", waveNumber)
		waveActive = false
		return
	end

	waveActive = true
	for _, group in ipairs(waveDef.groups) do
		for _ = 1, group.count do
			if not waveActive then
				return
			end
			spawnEnemy(group.kind, waveNumber)
			task.wait(group.interval)
		end
	end
end

if startWaveRemote then
	startWaveRemote.OnServerEvent:Connect(function(_player: Player)
		if waveActive then
			return
		end
		currentWave += 1
		task.spawn(runWave, currentWave)
	end)
end

RunService.Heartbeat:Connect(function(dt: number)
	if not waveActive then
		return
	end

	local remaining = 0
	for uid, enemy in pairs(activeEnemies) do
		enemy.pathProgress += enemy.speed * dt
		if enemy.pathProgress >= 1 then
			activeEnemies[uid] = nil
			lives = math.max(0, lives - 1)
			-- TODO: Broadcast updated lives / game-over state to clients.
		else
			remaining += 1
			-- TODO: Sample StageData waypoints at enemy.pathProgress and update Model CFrame.
		end
	end

	if remaining == 0 and waveActive then
		-- Note: In full implementation, also wait until spawn queue is empty.
	end
end)
