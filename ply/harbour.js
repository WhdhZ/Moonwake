// Replay identical vegetation and props around the new station without
// changing the random stream used by the rest of the archipelago.
const classicLand=land;
const nextSeed=rnd.snapshot();
const newLand=new Stack(-160,267,-192,224,-4,224);
rnd.restore(startSeed);
pier(newLand);
HarbourPly.station(newLand);
plyMailbox(newLand);
rnd.restore(gardenSeed);
garden(newLand);
rnd.restore(backSeed);
backGarden(newLand);
promenade(newLand);
rnd.restore(nextSeed);
newLand.finish(false,1);
terrain.push(newLand);
partition(classicLand);
