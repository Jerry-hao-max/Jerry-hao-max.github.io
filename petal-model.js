// Original 3D Bezier petal model; projected to Canvas2D, without solid fills.
const bez=(a,b,c,d,t)=>{const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;};
export function curve3D(p,u,side){
 return {x:bez(p.base,p.len*.30,p.len*1.30,p.len*.83,u),y:bez(0,side*p.width*.75,side*p.width*1.55+p.bend,p.bend*.42,u),z:bez(p.lift,p.lift-p.len*.08,p.lift+p.len*.20,p.lift+p.len*.57,u)};
}
export function transformPetal(p,v,age,clock,radius){
 const ca=Math.cos(p.a),sa=Math.sin(p.a);
 let x=ca*v.x-sa*v.y,y=sa*v.x+ca*v.y,z=v.z;
 const pivot=curve3D(p,.5,0),px=ca*pivot.x-sa*pivot.y,py=sa*pivot.x+ca*pivot.y,pz=pivot.z;
 x-=px;y-=py;z-=pz;
 // A detached petal tumbles about its own centre rather than rotating around the flower.
 const rx=age*(.35+p.seed*.5),ry=age*(p.seed-.5)*.8,rz=Math.sin(age*1.4+p.seed*5)*age*.15;
 let c=Math.cos(rx),s=Math.sin(rx),Y=y*c-z*s;z=y*s+z*c;y=Y;
 c=Math.cos(ry);s=Math.sin(ry);let X=x*c+z*s;z=-x*s+z*c;x=X;
 c=Math.cos(rz);s=Math.sin(rz);X=x*c-y*s;y=x*s+y*c;x=X;
 const drag=1.35,fall=radius*.85*(age-(1-Math.exp(-drag*age))/drag);
 const flutter=Math.sin(age*3+p.seed*9)-Math.sin(p.seed*9);
 x+=px+radius*(p.seed-.5)*age*.75+radius*.035*flutter*age;
 y+=py+fall;z+=pz+radius*.065*flutter*age;
 y+=Math.sin(clock*.9+p.seed*6)*radius*.003;
 return {x,y,z};
}
export function project(v,cx,cy,radius){
 const tilt=.34,y=v.y*Math.cos(tilt)-v.z*Math.sin(tilt),z=v.y*Math.sin(tilt)+v.z*Math.cos(tilt);
 const k=radius*3.5/(radius*3.5-z);
 return {x:cx+v.x*k,y:cy+y*k};
}
