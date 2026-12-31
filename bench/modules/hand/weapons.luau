--!strict
local Weapon = {}
Weapon.__index = Weapon
Weapon.created = 0

type WeaponData = {
	name: string,
	damage: number,
	fireRate: number,
	magazine: number,
	ammo: number,
	lastFired: number,
}
export type Weapon = typeof(setmetatable({} :: WeaponData, Weapon))

function Weapon.create(class: any, name: string, damage: number, fireRate: number, magazine: number): any
	Weapon.created += 1
	return setmetatable({
		name = name,
		damage = damage,
		fireRate = fireRate,
		magazine = magazine,
		ammo = magazine,
		lastFired = -math.huge,
	}, class)
end

function Weapon.canFire(self: Weapon, now: number): boolean
	return self.ammo > 0 and now - self.lastFired >= 1 / self.fireRate
end

function Weapon.getDamage(self: Weapon): number
	error("getDamage is abstract")
end

function Weapon.fire(self: Weapon, now: number): number
	if not self:canFire(now) then
		return 0
	end
	self.ammo -= 1
	self.lastFired = now
	return self:getDamage()
end

function Weapon.reload(self: Weapon)
	self.ammo = self.magazine
end

function Weapon.getAmmo(self: Weapon): number
	return self.ammo
end

local Rifle = setmetatable({}, Weapon)
Rifle.__index = Rifle

function Rifle.new(name: string)
	return Weapon.create(Rifle, name, 22, 10, 30)
end

function Rifle.getDamage(self: Weapon): number
	return self.damage
end

local Shotgun = setmetatable({}, Weapon)
Shotgun.__index = Shotgun

function Shotgun.new(name: string)
	local self = Weapon.create(Shotgun, name, 9, 1.2, 6)
	self.pellets = 8
	return self
end

function Shotgun.getDamage(self: any): number
	return self.damage * self.pellets
end

local ChargeRifle = setmetatable({}, Rifle)
ChargeRifle.__index = ChargeRifle

function ChargeRifle.new(name: string)
	local self = Weapon.create(ChargeRifle, name, 22, 10, 30)
	self.charge = 0
	return self
end

function ChargeRifle.addCharge(self: any, amount: number)
	self.charge = math.min(self.charge + amount, 1)
end

function ChargeRifle.fire(self: any, now: number): number
	local damage = Weapon.fire(self, now) * (1 + self.charge * 2)
	self.charge = 0
	return damage
end

return { Weapon = Weapon, Rifle = Rifle, Shotgun = Shotgun, ChargeRifle = ChargeRifle }
