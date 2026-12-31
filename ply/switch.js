function switchPly(){
    if(chartOpen||ledger||timetable)return;
    projectionPool.discard();
    plyOn=!plyOn;
    terrain[0]=nightTerrain[0]=plyOn?newLand:classicLand;
    trackingLayer=null;lastView=undefined;
    byID('plyLabel').textContent=plyOn?'Ply2D':'原版';
    byID('plySwitch').setAttribute('aria-pressed',String(plyOn));
    dirty=true;
  }
  byID('plySwitch').onclick=switchPly;
