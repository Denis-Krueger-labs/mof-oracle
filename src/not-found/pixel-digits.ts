// "404" as pixel paths: solid fours and a hollow zero, because the lamp is missing.
const FOUR=['....##.','...###.','..#.##.','.#..##.','#...##.','#######','....##.','....##.','....##.'];
const ZERO=['.#####.','##...##','##...##','##...##','##...##','##...##','##...##','##...##','.#####.'];
const SCALE=3;
export const DIGITS_WIDTH=7*SCALE*3+2*2*SCALE+1;
export const DIGITS_HEIGHT=9*SCALE+1;

function path(rows: string[],left: number,hollow: boolean){
  const filled=(x: number,y: number)=>rows[Math.floor(y/SCALE)]?.[Math.floor(x/SCALE)]==='#';
  let d='';
  for(let y=0;y<rows.length*SCALE;y++)for(let x=0;x<rows[0].length*SCALE;x++){
    if(!filled(x,y))continue;
    if(hollow&&filled(x-1,y)&&filled(x+1,y)&&filled(x,y-1)&&filled(x,y+1))continue;
    d+=`M${left+x} ${y}h1v1h-1z`;
  }
  return d;
}
const step=(7+2)*SCALE;
export const FOURS=path(FOUR,0,false)+path(FOUR,step*2,false);
export const MISSING_ZERO=path(ZERO,step,true);
