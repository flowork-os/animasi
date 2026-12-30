export {
  getTankArmorBumpTexture,
  getTankArmorRoughnessTexture,
  getTankTrackTexture,
  getTankGrilleTexture,
  applyTankArmorFinish,
  createTankPalette,
  type TankMaterialPalette,
} from './tank/textures.ts';
export { addTankTrackAssembly, type TankTrackConfig } from './tank/tracks.ts';
export { addSmokeLauncherBank, addTurretBasketRack, addTankCannon } from './tank/turretParts.ts';
export {
  addRoofMachineGun,
  addCommanderSight,
  addTankDetails,
  addTankLights,
  buildArmoredWedge,
} from './tank/accessories.ts';
